'''class LLMEngine:

    def generate_response(
        self,
        message: str,
        intent: str,
        memory,
        rag_data,
        tool_result
    ):

        if intent == "greeting":
            return "Hello, how can I assist you today?"

        if intent == "job_inquiry":

            jobs = tool_result.get("result")

            return f"I found these jobs for you: {jobs}"

        if intent == "sales":

            return "Can you tell me your sales experience?"

        if intent == "interview":

            return "Sure, what position are you interviewing for?"

        if rag_data:

            return f"I found this information: {' '.join(rag_data)}"

        return "Can you please explain more?"
'''

"""
LLM Engine powered by Groq Llama 3
Phase 4: Real AI calling layer

Uses:
- Groq API
- Llama 3 models
- recruiter_prompt.txt persona
"""

import os
import asyncio
from pathlib import Path
from groq import AsyncGroq
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Recommended Groq model
DEFAULT_MODEL = os.getenv(
    "GROQ_MODEL",
    "llama-3.1-8b-instant"
)


class LLMEngine:
    """
    Groq-powered conversation engine.

    Features:
    - recruiter_prompt persona
    - conversation memory
    - optional RAG context
    - optional tool calling context
    """

    def __init__(self):
        self.client = AsyncGroq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

        self.model = DEFAULT_MODEL
        self.system_prompt = self._load_system_prompt()

    # ─── Prompt Loader ───────────────────────────────────────────────────────

    def _load_system_prompt(self) -> str:
        """Load recruiter persona from prompt file."""

        prompt_path = os.path.join(
            os.path.dirname(__file__),
            "..",
            "prompts",
            "recruiter_prompt.txt"
        )

        try:
            with open(prompt_path, "r", encoding="utf-8") as f:
                prompt = f.read().strip()

                if prompt:
                    return prompt

        except FileNotFoundError:
            pass

        return (
            "You are Aria, an AI HR Recruiter for TechRecruit. "
            "Help candidates professionally. "
            "Keep answers short, natural, and conversational for voice calls."
        )

    # ─── Core Response Generation ───────────────────────────────────────────

    async def generate_response(
        self,
        message: str,
        conversation_history: list = None,
        intent: str = None,
        rag_data: list = None,
        tool_result: dict = None,
    ) -> str:
        """
        Generate AI response using Groq Llama 3.
        """
        if self.client is None:
            return (
                "I'm sorry, the AI engine is not configured yet. "
                "Please set GROQ_API_KEY and try again."
            )

        messages = [
            {
                "role": "system",
                "content": self.system_prompt,
            }
        ]

        # Optional Intent Context
        if intent:
            messages.append({
                "role": "system",
                "content": f"Detected Intent: {intent}"
            })

        # Optional RAG Context
        if rag_data:
            rag_context = "\n".join(rag_data)

            messages.append({
                "role": "system",
                "content": f"Knowledge Base Context:\n{rag_context}"
            })

        # Optional Tool Result Context
        if tool_result and tool_result.get("result"):
            messages.append({
                "role": "system",
                "content": f"Tool Result:\n{tool_result['result']}"
            })

        # Conversation history
        if conversation_history:
            messages.extend(conversation_history)

        # Current user message
        messages.append({
            "role": "user",
            "content": message,
        })

        try:

            response = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.7,
                max_tokens=250,
            )

            ai_response = (
                response.choices[0]
                .message
                .content
                .strip()
            )

            return ai_response

        except Exception as e:

            print("Groq LLM Error:", str(e))

            return (
                "I'm sorry, I encountered a temporary issue. "
                "Could you please repeat that?"
            )

    # ─── Sync Wrapper ───────────────────────────────────────────────────────

    def generate_response_sync(
        self,
        message: str,
        conversation_history: list = None,
        intent: str = None,
        rag_data: list = None,
        tool_result: dict = None,
    ) -> str:

        return asyncio.run(
            self.generate_response(
                message=message,
                conversation_history=conversation_history,
                intent=intent,
                rag_data=rag_data,
                tool_result=tool_result,
            )
        )


# Singleton
llm = LLMEngine()
