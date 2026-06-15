"""
Text-to-speech service for the AI call pipeline.

Primary provider: ElevenLabs.
Fallback provider: Microsoft Edge TTS.
Last resort: local silent WAV, so API calls do not fail when provider keys are invalid.
"""

import asyncio
import contextlib
import io
import os
import wave
from pathlib import Path

import httpx
from dotenv import load_dotenv

try:
    import edge_tts
except ImportError:
    edge_tts = None

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")
ELEVENLABS_VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID", "EXAVITQu4vr4xnSDxMaL")
EDGE_TTS_VOICE = os.getenv("EDGE_TTS_VOICE", "en-IN-NeerjaNeural")


class TextToSpeech:
    """
    Generates audio for AI call responses.
    """

    def __init__(self):
        self.api_key = ELEVENLABS_API_KEY
        self.voice_id = ELEVENLABS_VOICE_ID
        self.output_dir = "audio_output"
        os.makedirs(self.output_dir, exist_ok=True)

    def _audio_url(self, filename: str) -> str:
        return f"/calls/audio/{filename}"

    def _filename_with_extension(self, filename: str | None, extension: str) -> str:
        if not filename:
            return f"tts_{os.urandom(4).hex()}.{extension}"

        base, _ = os.path.splitext(filename)
        return f"{base}.{extension}"

    def _create_silent_wav(self, output_filename: str | None) -> dict:
        filename = self._filename_with_extension(output_filename, "wav")
        audio_path = os.path.join(self.output_dir, filename)

        with contextlib.closing(wave.open(audio_path, "wb")) as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(16000)
            wav_file.writeframes(b"\x00\x00" * 16000)

        return {
            "audio_path": audio_path,
            "audio_url": self._audio_url(filename),
            "voice_id": "silent_fallback",
            "provider": "silent_fallback",
            "tts_warning": "TTS providers failed; generated silent fallback audio.",
        }

    async def _generate_with_edge_tts(self, text: str, output_filename: str | None) -> dict:
        if edge_tts is None:
            raise RuntimeError("edge-tts is not installed")

        filename = self._filename_with_extension(output_filename, "mp3")
        audio_path = os.path.join(self.output_dir, filename)
        communicate = edge_tts.Communicate(text, voice=EDGE_TTS_VOICE)
        await communicate.save(audio_path)

        return {
            "audio_path": audio_path,
            "audio_url": self._audio_url(filename),
            "voice_id": EDGE_TTS_VOICE,
            "provider": "edge_tts",
        }

    async def _generate_with_edge_or_silent(self, text: str, output_filename: str | None) -> dict:
        try:
            return await self._generate_with_edge_tts(text, output_filename)
        except Exception as exc:
            print(f"Edge TTS failed, using silent fallback audio: {exc}")
            return self._create_silent_wav(output_filename)

    async def generate_voice(self, text: str, output_filename: str = None) -> dict:
        """
        Convert text to speech and save it to disk.
        Returns a dict with audio_path, audio_url, text, provider, and voice_id.
        """
        if not self.api_key:
            audio_result = await self._generate_with_edge_or_silent(text, output_filename)
            audio_result["text"] = text
            return audio_result

        url = f"https://api.elevenlabs.io/v1/text-to-speech/{self.voice_id}"
        headers = {
            "xi-api-key": self.api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        }
        payload = {
            "text": text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {
                "stability": 0.5,
                "similarity_boost": 0.75,
                "style": 0.3,
                "use_speaker_boost": True,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(url, headers=headers, json=payload)

            if response.status_code != 200:
                raise RuntimeError(
                    f"ElevenLabs TTS error: {response.status_code} - {response.text}"
                )
        except Exception as exc:
            print(f"ElevenLabs TTS failed, using fallback TTS: {exc}")
            audio_result = await self._generate_with_edge_or_silent(text, output_filename)
            audio_result["text"] = text
            return audio_result

        filename = output_filename or f"tts_{hash(text) % 100000}.mp3"
        audio_path = os.path.join(self.output_dir, filename)

        with open(audio_path, "wb") as file:
            file.write(response.content)

        return {
            "audio_path": audio_path,
            "audio_url": self._audio_url(filename),
            "text": text,
            "voice_id": self.voice_id,
            "provider": "elevenlabs",
        }

    async def generate_voice_bytes(self, text: str) -> bytes:
        """
        Return raw audio bytes for streaming.
        """
        if not self.api_key:
            return self._silent_wav_bytes()

        url = f"https://api.elevenlabs.io/v1/text-to-speech/{self.voice_id}"
        headers = {
            "xi-api-key": self.api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        }
        payload = {
            "text": text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {
                "stability": 0.5,
                "similarity_boost": 0.75,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(url, headers=headers, json=payload)

            if response.status_code == 200:
                return response.content

            raise RuntimeError(f"ElevenLabs TTS Bytes error: {response.status_code}")
        except Exception as exc:
            print(f"ElevenLabs TTS bytes failed, using silent bytes: {exc}")
            return self._silent_wav_bytes()

    def _silent_wav_bytes(self) -> bytes:
        buffer = io.BytesIO()
        with contextlib.closing(wave.open(buffer, "wb")) as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(16000)
            wav_file.writeframes(b"\x00\x00" * 16000)
        return buffer.getvalue()

    def generate_voice_sync(self, text: str) -> dict:
        return asyncio.run(self.generate_voice(text))


tts = TextToSpeech()
