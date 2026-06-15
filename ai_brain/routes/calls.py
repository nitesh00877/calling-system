'''from fastapi import APIRouter
from pydantic import BaseModel

from .conversation.state_manager import StateManager

router = APIRouter()

state_manager = StateManager()


class CallStartRequest(BaseModel):
    call_id: str
    phone_number: str


@router.post("/start")
def start_call(data: CallStartRequest):

    state_manager.create_call_session(
        call_id=data.call_id,
        phone_number=data.phone_number
    )
    return {
        "status": "call_started",
        "call_id": data.call_id
    }


@router.get("/{call_id}")
def get_call(call_id: str):

    session = state_manager.get_call_session(call_id)

    return {
        "call": session
    }
  '''  
#AI Call Routes — Phase 4
#Handles AI calling pipeline with Whisper + Groq + TTS

#No Twilio / No Asterisk.
#Use with SIP or DID telephony carrier through your own media bridge.

import os
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from fastapi.responses import FileResponse
from pydantic import BaseModel

from services.ai_call_handler import ai_call_handler

router = APIRouter()

# Audio output folder
AUDIO_OUTPUT_DIR = Path("audio_output")
AUDIO_OUTPUT_DIR.mkdir(exist_ok=True)


# ─── Request Models ──────────────────────────────────────────────────────────

class CallStartRequest(BaseModel):
    call_id: str
    phone_number: str = ""


class TextTurnRequest(BaseModel):
    call_id: str
    message: str


class CallEndRequest(BaseModel):
    call_id: str


# ─── Call Lifecycle Endpoints ────────────────────────────────────────────────

@router.post("/start")
async def start_call(data: CallStartRequest):
    """
    Start a new AI call session.
    Returns opening greeting text + audio.
    """
    greeting = await ai_call_handler.generate_greeting(data.call_id)

    return {
        "status": "call_started",
        "call_id": data.call_id,
        "phone_number": data.phone_number,
        "greeting": greeting["response"],
        "audio_url": greeting["audio_url"],
        "audio_path": greeting["audio_path"],
    }


@router.post("/end")
def end_call(data: CallEndRequest):
    """End and cleanup a call session."""
    ai_call_handler.end_session(data.call_id)
    return {
        "status": "call_ended",
        "call_id": data.call_id,
    }


@router.get("/{call_id}")
def get_call(call_id: str):
    """Get current call session state."""
    session = ai_call_handler.get_session(call_id)
    if not session:
        raise HTTPException(status_code=404, detail="Call session not found")

    return {
        "call_id": call_id,
        "status": session.get("status"),
        "turns": session.get("turn_count", 0),
        "history_count": len(session.get("history", [])),
    }


# ─── AI Turn Endpoints ───────────────────────────────────────────────────────

@router.post("/turn/audio")
async def process_audio_turn(
    call_id: str = Form(...),
    audio: UploadFile = File(...),
):
    """
    Full AI pipeline turn with AUDIO input:
    Audio → Whisper STT → Intent → Groq LLM → TTS → Audio response

    Use multipart/form-data:
    - call_id: string
    - audio: uploaded audio file
    """
    audio_bytes = await audio.read()

    result = await ai_call_handler.process_audio_turn(
        call_id=call_id,
        audio_bytes=audio_bytes,
    )

    return {
        "status": "ok",
        "call_id": call_id,
        "user_said": result["user_text"],
        "intent": result["intent"],
        "ai_response": result["response"],
        "audio_url": result["audio_url"],
        "audio_path": result["audio_path"],
        "turn": result["turn"],
    }


@router.post("/turn/text")
async def process_text_turn(data: TextTurnRequest):
    """
    AI pipeline turn with TEXT input:
    Text → Intent → Groq LLM → TTS → Audio response
    """
    result = await ai_call_handler.process_text_turn(
        call_id=data.call_id,
        user_text=data.message,
    )

    return {
        "status": "ok",
        "call_id": data.call_id,
        "user_said": result["user_text"],
        "intent": result["intent"],
        "ai_response": result["response"],
        "audio_url": result["audio_url"],
        "audio_path": result["audio_path"],
        "turn": result["turn"],
    }


# ─── Audio File Server ───────────────────────────────────────────────────────

@router.get("/audio/{filename}")
def serve_audio(filename: str):
    """Serve generated TTS audio files to telephony system."""
    audio_path = AUDIO_OUTPUT_DIR / filename

    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")

    media_type = "audio/wav" if audio_path.suffix.lower() == ".wav" else "audio/mpeg"
    return FileResponse(str(audio_path), media_type=media_type)
