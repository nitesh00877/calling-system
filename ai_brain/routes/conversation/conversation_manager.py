'''from .memory import MemoryManager

from services.intent_engine import IntentEngine
from services.rag import RAGEngine
from services.tools import ToolEngine
from services.llm import LLMEngine


class ConversationManager:

    def __init__(self):

        self.memory = MemoryManager()

        self.intent_engine = IntentEngine()
        self.rag_engine = RAGEngine()
        self.tool_engine = ToolEngine()
        self.llm_engine = LLMEngine()

    def handle_message(self, session_id: str, message: str):

        # Save user message
        self.memory.save_message(
            session_id=session_id,
            role="user",
            message=message
        )

        # Memory
        memory = self.memory.get_memory(session_id)

        # Intent Detection
        intent = self.intent_engine.detect_intent(message)

        # RAG Search
        rag_data = self.rag_engine.search(message)

        # Tool Calling
        tool_result = self.tool_engine.execute_tool(intent)

        # LLM Response
        response = self.llm_engine.generate_response(
            message=message,
            intent=intent,
            memory=memory,
            rag_data=rag_data,
            tool_result=tool_result
        )

        # Save AI response
        self.memory.save_message(
            session_id=session_id,
            role="assistant",
            message=response
        )

        return response
'''

from services.llm import llm

conversation_memory = []

def handle_conversation(user_text):

    conversation_memory.append({
        "role": "user",
        "content": user_text
    })

    ai_response = llm.generate_response_sync(user_text)

    conversation_memory.append({
        "role": "assistant",
        "content": ai_response
    })

    return ai_response