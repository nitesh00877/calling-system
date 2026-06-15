"""
Speech-to-Text (STT) Module
Phase 4: Real AI calling layer
Uses: faster-whisper
"""

import os
import io
import asyncio
from pathlib import Path
from faster_whisper import WhisperModel
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

# Default to tiny for fast CPU inference
MODEL_SIZE = os.getenv("WHISPER_MODEL", "tiny")

class SpeechToText:
    """
    STT Engine using faster-whisper.
    """

    def __init__(self):
        self.model = None

    def _get_model(self):
        if self.model is None:
            self.model = WhisperModel(MODEL_SIZE, device="cpu", compute_type="int8")
        return self.model

    async def transcribe_file(self, audio_bytes: bytes) -> dict:
        """
        Transcribe audio bytes to text asynchronously.
        """
        def _transcribe():
            try:
                audio_io = io.BytesIO(audio_bytes)
                model = self._get_model()
                segments, info = model.transcribe(audio_io, beam_size=5)
                text = " ".join([segment.text for segment in segments])
                return {"text": text.strip()}
            except Exception as e:
                print(f"STT Error: {e}")
                return {"text": ""}

        # Run the CPU-bound task in a separate thread
        return await asyncio.to_thread(_transcribe)

    def transcribe_file_sync(self, audio_bytes: bytes) -> dict:
        """
        Synchronous transcription (for testing).
        """
        return asyncio.run(self.transcribe_file(audio_bytes))
