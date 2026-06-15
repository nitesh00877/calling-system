'''
from fastapi import APIRouter
from pydantic import BaseModel

from .conversation.conversation_manager import ConversationManager

router = APIRouter()

manager = ConversationManager()


class ChatRequest(BaseModel):
    session_id: str
    message: str


@router.post("/")
def chat(data: ChatRequest):

    response = manager.handle_message(
        session_id=data.session_id,
        message=data.message
    )
    return {
        "reply": response
    }

 '''   

from fastapi import APIRouter
from pydantic import BaseModel

from routes.conversation.conversation_manager import handle_conversation

router = APIRouter()

class ChatRequest(BaseModel):
    message: str

@router.post("/chat")
def chat(req: ChatRequest):

    response = handle_conversation(req.message)

    return {
        "response": response
    }