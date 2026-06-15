'''class IntentEngine:

    def detect_intent(self, message: str):

        text = message.lower()

        if "job" in text:
            return "job_inquiry"

        if "interview" in text:
            return "interview"

        if "sales" in text:
            return "sales"

        if "support" in text:
            return "support"

        if "hello" in text or "hi" in text:
            return "greeting"

        return "general"
'''

"""
Intent Detection Engine
Detects what the caller wants from their message.
"""


class IntentEngine:
    """
    Rule-based + keyword intent classifier.

    Fast and lightweight for voice AI calls.
    Can later be upgraded to:
    - embeddings
    - ML classifier
    - LLM-based intent detection
    """

    INTENT_KEYWORDS = {

        "greeting": [
            "hello", "hi", "hey", "good morning",
            "good afternoon", "namaste"
        ],

        "job_inquiry": [
            "job", "work", "position", "role",
            "vacancy", "opening", "hiring",
            "opportunity", "placement"
        ],

        "experience": [
            "years", "experience", "worked",
            "background", "resume", "cv"
        ],

        "skills": [
            "skill", "technology", "programming",
            "language", "tools", "expertise",
            "know", "python", "java", "react",
            "node", "sql", "ai", "ml"
        ],

        "salary": [
            "salary", "pay", "ctc", "package",
            "compensation", "lpa", "money"
        ],

        "interview": [
            "interview", "schedule", "meeting",
            "when", "call", "online", "offline"
        ],

        "availability": [
            "notice period", "join", "available",
            "availability", "immediately"
        ],

        "location": [
            "location", "city", "remote",
            "onsite", "hybrid", "relocate"
        ],

        "education": [
            "college", "degree", "btech",
            "mtech", "graduate", "university"
        ],

        "farewell": [
            "bye", "goodbye", "thanks",
            "thank you", "done",
            "ok thanks", "not interested"
        ],

        "sales": [
            "sell", "sales", "target",
            "client", "customer",
            "deal", "revenue"
        ],
    }

    # ─── Primary Intent Detection ───────────────────────────────────────────

    def detect(self, text: str) -> str:
        """
        Detect the most likely intent.
        """

        if not text:
            return "general"

        text_lower = text.lower().strip()

        scores = {}

        for intent, keywords in self.INTENT_KEYWORDS.items():

            score = 0

            for kw in keywords:
                if kw in text_lower:
                    score += 1

            if score > 0:
                scores[intent] = score

        if not scores:
            return "general"

        return max(scores, key=scores.get)

    # ─── Multi Intent Detection ─────────────────────────────────────────────

    def detect_all(self, text: str) -> list:
        """
        Return all matching intents sorted by score.
        """

        if not text:
            return []

        text_lower = text.lower().strip()

        results = []

        for intent, keywords in self.INTENT_KEYWORDS.items():

            score = 0

            for kw in keywords:
                if kw in text_lower:
                    score += 1

            if score > 0:
                results.append({
                    "intent": intent,
                    "score": score
                })

        return sorted(
            results,
            key=lambda x: x["score"],
            reverse=True
        )

    # ─── Utility ────────────────────────────────────────────────────────────

    def is_farewell(self, text: str) -> bool:
        """
        Detect if user wants to end conversation.
        """

        detected = self.detect(text)

        return detected == "farewell"


# Singleton
intent_engine = IntentEngine()