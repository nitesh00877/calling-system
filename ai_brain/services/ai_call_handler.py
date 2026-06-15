#purpose 
#Main brain — pura pipeline orchestrate karta hai: Audio → STT → Intent → Groq → TTS → Audio
"""
AI Call Handler — Phase 4 Core Pipeline
Whisper + Groq → ElevenLabs TTS
"""

from typing import Optional

from audio.stt import SpeechToText
from audio.tts import TextToSpeech
from services.llm import LLMEngine
from services.intent_engine import IntentEngine


class AICallHandler:
    """
    Main pipeline for AI-powered phone calls:

    Caller Voice → [Whisper STT] → Text
                    → [Intent Engine] → Intent
                    → [Groq LLM] → AI Response Text
                    → [ElevenLabs TTS] → Voice Audio
                    → Play to Caller
    """

    def __init__(self):
        self.stt = SpeechToText()
        self.tts = TextToSpeech()
        self.llm = LLMEngine()
        self.intent_engine = IntentEngine()

        # In-memory session store: {call_id: {history, metadata}}
        self._sessions: dict = {}

    # ─── Session Management ───────────────────────────────────────────────────

    def create_session(self, call_id: str, phone_number: str = "") -> dict:
        """Initialize a new AI call session."""
        self._sessions[call_id] = {
            "call_id": call_id,
            "phone_number": phone_number,
            "history": [],
            "status": "active",
            "turn_count": 0,
        }
        return self._sessions[call_id]

    def get_session(self, call_id: str) -> Optional[dict]:
        return self._sessions.get(call_id)

    def end_session(self, call_id: str):
        if call_id in self._sessions:
            self._sessions[call_id]["status"] = "ended"

    # ─── Full Pipeline: Audio → Audio ─────────────────────────────────────────

    async def process_audio_turn(self, call_id: str, audio_bytes: bytes) -> dict:
        """
        Full turn pipeline:
        1. STT: Convert caller audio to text
        2. Intent: Detect what caller wants
        3. LLM: Generate AI response
        4. TTS: Convert response to audio
        """
        session = self.get_session(call_id)
        if not session:
            session = self.create_session(call_id)

        # Step 1: Speech to Text (Whisper)
        stt_result = await self.stt.transcribe_file(audio_bytes)
        user_text = (stt_result.get("text") or "").strip()

        if not user_text:
            fallback_text = "I didn't catch that. Could you please repeat?"

            audio_result = await self.tts.generate_voice(
                text=fallback_text,
                # pyrefly: ignore [unexpected-keyword]
                output_filename=f"{call_id}_repeat.mp3",
            )

            return {
                "call_id": call_id,
                "user_text": "",
                "intent": "unclear",
                "response": fallback_text,
                "audio_path": audio_result["audio_path"],
                "audio_url": audio_result["audio_url"],
                "turn": session["turn_count"],
            }

        return await self._process_text_turn(call_id, user_text, session)

    # ─── Pipeline: Text → Audio ───────────────────────────────────────────────

    async def process_text_turn(self, call_id: str, user_text: str) -> dict:
        """
        Text input pipeline (for testing or text-based channels):
        1. Intent Detection
        2. LLM Response
        3. TTS Audio
        """
        session = self.get_session(call_id)
        if not session:
            session = self.create_session(call_id)

        return await self._process_text_turn(call_id, user_text, session)

    async def _process_text_turn(self, call_id: str, user_text: str, session: dict) -> dict:
        """Internal: handle one conversation turn."""

        # Step 2: Detect Intent
        intent = self.intent_engine.detect(user_text)

        # Step 3: Generate AI Response (Groq)
        ai_response = await self.llm.generate_response(
            message=user_text,
            # pyrefly: ignore [unexpected-keyword]
            conversation_history=session["history"],
            intent=intent,
        )

        # Step 4: Update conversation history
        session["history"].append({"role": "user", "content": user_text})
        session["history"].append({"role": "assistant", "content": ai_response})
        session["turn_count"] += 1

        # Keep history manageable (last 20 messages = 10 turns)
        if len(session["history"]) > 20:
            session["history"] = session["history"][-20:]

        # Step 5: Convert response to speech (ElevenLabs / TTS)
        audio_result = await self.tts.generate_voice(
            text=ai_response,
            # pyrefly: ignore [unexpected-keyword]
            output_filename=f"{call_id}_turn_{session['turn_count']}.mp3",
        )

        return {
            "call_id": call_id,
            "user_text": user_text,
            "intent": intent,
            "response": ai_response,
            "audio_path": audio_result["audio_path"],
            "audio_url": audio_result["audio_url"],
            "turn": session["turn_count"],
        }

    # ─── Opening Greeting ─────────────────────────────────────────────────────

    async def generate_greeting(self, call_id: str) -> dict:
        """
        Generate the opening greeting when a call starts.
        """
        greeting_text = (
            "Hello! I'm Aria, your AI recruiter from TechRecruit. "
            "I'm here to help you find your next great opportunity. "
            "Could you start by telling me your name and what kind of role you're looking for?"
        )

        session = self.get_session(call_id)
        if not session:
            session = self.create_session(call_id)

        session["history"].append({"role": "assistant", "content": greeting_text})

        audio_result = await self.tts.generate_voice(
            text=greeting_text,
            # pyrefly: ignore [unexpected-keyword]
            output_filename=f"{call_id}_greeting.mp3",
        )

        return {
            "call_id": call_id,
            "response": greeting_text,
            "audio_path": audio_result["audio_path"],
            "audio_url": audio_result["audio_url"],
        }


# Singleton instance
ai_call_handler = AICallHandler()