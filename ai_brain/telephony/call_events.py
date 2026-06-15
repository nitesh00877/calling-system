class CallEvents:

    def on_call_started(self, call_id: str):

        return {
            "event": "call_started",
            "call_id": call_id
        }

    def on_call_ended(self, call_id: str):

        return {
            "event": "call_ended",
            "call_id": call_id
        }