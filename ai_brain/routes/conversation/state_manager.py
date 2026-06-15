class StateManager:

    def __init__(self):
        self.active_calls = {}

    def create_call_session(self, call_id: str, phone_number: str):

        self.active_calls[call_id] = {
            "call_id": call_id,
            "phone_number": phone_number,
            "status": "active"
        }

    def get_call_session(self, call_id: str):

        return self.active_calls.get(call_id, {})

    def end_call(self, call_id: str):

        if call_id in self.active_calls:
            self.active_calls[call_id]["status"] = "ended"