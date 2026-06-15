'''class StreamHandler:

    def start_stream(self, call_id: str):

        return {
            "call_id": call_id,
            "stream_status": "started"
        }

    def stop_stream(self, call_id: str):

        return {
            "call_id": call_id,
            "stream_status": "stopped"
        }

'''
#audio/stream_handler.py → Real-time streaming — Twilio/Asterisk/ other SIP platform ke WebSocket chunks handle karta hai
#services/ai_call_handler.py → Actual AI calling logic (LLM + TTS + STT Orchestration)
#ai_brain/ → Full AI calling brain (STT, LLM, TTS, memory, streaming, voice synthesis)
"""
Audio Stream Handler — Phase 4
Handles real-time audio streaming for live phone calls.

Transport-agnostic version:
- No Twilio
- No Asterisk
- Works with SIP/DID carrier audio through your telephony bridge/gateway
  (e.g., FreeSWITCH, custom SIP media bridge, RTP relay, etc.)
"""

import base64
from typing import Callable, Optional, Dict, Any

from audio.stt import SpeechToText
from audio.tts import TextToSpeech
from services.llm import LLMEngine
from services.intent_engine import IntentEngine


class AudioStreamHandler:
    """
    Real-time audio stream handler for phone calls.

    Generic flow:
    Audio chunks from telephony gateway
        -> buffer
        -> STT
        -> intent detection
        -> LLM response
        -> TTS
        -> return audio bytes for playback
    """

    def __init__(self):
        self.stt = SpeechToText()
        self.tts = TextToSpeech()
        self.llm = LLMEngine()
        self.intent_engine = IntentEngine()

        self._audio_buffer = bytearray()
        self._history = []
        self._active_call_id: Optional[str] = None

    # ─── Call Lifecycle ──────────────────────────────────────────────────────

    def start_call(self, call_id: str):
        """Initialize a new streaming session for a call."""
        self._active_call_id = call_id
        self._audio_buffer = bytearray()
        self._history = []

    def end_call(self):
        """Clear current call session state."""
        self._active_call_id = None
        self._audio_buffer = bytearray()
        self._history = []

    # ─── Buffer Management ───────────────────────────────────────────────────

    def add_audio_chunk(self, chunk: bytes):
        """Buffer incoming raw audio chunk bytes."""
        if chunk:
            self._audio_buffer.extend(chunk)

    def clear_buffer(self):
        """Clear audio buffer after processing."""
        self._audio_buffer = bytearray()

    def get_buffer_size(self) -> int:
        """Return current buffered audio size in bytes."""
        return len(self._audio_buffer)

    # ─── Core Pipeline ───────────────────────────────────────────────────────

    async def process_buffered_audio(
        self,
        call_id: str,
        on_response: Optional[Callable[[Dict[str, Any]], Any]] = None,
    ) -> dict:
        """
        Process accumulated audio buffer:
        1. STT
        2. Intent detection
        3. LLM response
        4. TTS
        """
        if not self._audio_buffer:
            return {"error": "No audio buffered", "call_id": call_id}

        audio_bytes = bytes(self._audio_buffer)
        self.clear_buffer()

        # STT
        stt_result = await self.stt.transcribe_file(audio_bytes)
        user_text = stt_result.get("text", "").strip()

        if not user_text:
            return {
                "call_id": call_id,
                "user_text": "",
                "response": None,
                "audio_bytes": None,
                "audio_b64": None,
                "intent": "unclear",
            }

        # Intent
        intent = self.intent_engine.detect(user_text)

        # LLM
        response_text = await self.llm.generate_response(
            message=user_text,
            # pyrefly: ignore [unexpected-keyword]
            conversation_history=self._history,
            intent=intent,
        )

        # Update history
        self._history.append({"role": "user", "content": user_text})
        self._history.append({"role": "assistant", "content": response_text})

        # keep last 20 messages only
        if len(self._history) > 20:
            self._history = self._history[-20:]

        # TTS
        audio_bytes_response = await self.tts.generate_voice_bytes(response_text)

        result = {
            "call_id": call_id,
            "user_text": user_text,
            "intent": intent,
            "response": response_text,
            "audio_bytes": audio_bytes_response,
            "audio_b64": base64.b64encode(audio_bytes_response).decode("utf-8"),
        }

        if on_response:
            await on_response(result)

        return result

    async def process_text_input(
        self,
        call_id: str,
        user_text: str,
        on_response: Optional[Callable[[Dict[str, Any]], Any]] = None,
    ) -> dict:
        """
        Text-based testing / fallback path.
        Useful when you want to test AI without live call audio.
        """
        if not user_text.strip():
            return {
                "call_id": call_id,
                "user_text": "",
                "response": None,
                "audio_bytes": None,
                "audio_b64": None,
                "intent": "unclear",
            }

        intent = self.intent_engine.detect(user_text)

        response_text = await self.llm.generate_response(
            message=user_text,
            # pyrefly: ignore [unexpected-keyword]
            conversation_history=self._history,
            intent=intent,
        )

        self._history.append({"role": "user", "content": user_text})
        self._history.append({"role": "assistant", "content": response_text})

        if len(self._history) > 20:
            self._history = self._history[-20:]

        audio_bytes_response = await self.tts.generate_voice_bytes(response_text)

        result = {
            "call_id": call_id,
            "user_text": user_text,
            "intent": intent,
            "response": response_text,
            "audio_bytes": audio_bytes_response,
            "audio_b64": base64.b64encode(audio_bytes_response).decode("utf-8"),
        }

        if on_response:
            await on_response(result)

        return result

    # ─── Telephony Gateway Hooks ─────────────────────────────────────────────

    async def handle_call_start(self, call_id: str) -> dict:
        """
        Called by your telephony bridge when a SIP/DID call is answered.
        """
        self.start_call(call_id)
        return {
            "action": "call_started",
            "call_id": call_id,
        }

    async def handle_audio_chunk(
        self,
        call_id: str,
        audio_chunk: bytes,
        on_response: Optional[Callable[[Dict[str, Any]], Any]] = None,
        process_threshold_bytes: int = 32000,
    ) -> dict:
        """
        Called repeatedly by your telephony bridge with raw audio bytes.

        Example use:
        - SIP media relay
        - FreeSWITCH/ESL bridge
        - RTP gateway
        - custom WebSocket bridge from your telephony layer
        """
        if self._active_call_id and self._active_call_id != call_id:
            self.start_call(call_id)

        self.add_audio_chunk(audio_chunk)

        if self.get_buffer_size() >= process_threshold_bytes:
            return await self.process_buffered_audio(call_id, on_response=on_response)

        return {
            "action": "buffering",
            "call_id": call_id,
            "buffer_size": self.get_buffer_size(),
        }

    async def handle_call_end(
        self,
        call_id: str,
        on_response: Optional[Callable[[Dict[str, Any]], Any]] = None,
    ) -> dict:
        """
        Called when the SIP/DID call ends.
        Flush remaining buffer if any.
        """
        result = {"action": "call_ended", "call_id": call_id}

        if self._audio_buffer:
            final_result = await self.process_buffered_audio(call_id, on_response=on_response)
            result["final_turn"] = final_result

        self.end_call()
        return result


# Singleton
audio_stream_handler = AudioStreamHandler()