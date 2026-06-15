class MemoryManager:

    def __init__(self):
        self.memory_store = {}

    def save_message(self, session_id: str, role: str, message: str):

        if session_id not in self.memory_store:
            self.memory_store[session_id] = []

        self.memory_store[session_id].append({
            "role": role,
            "message": message
        })

    def get_memory(self, session_id: str):

        return self.memory_store.get(session_id, [])