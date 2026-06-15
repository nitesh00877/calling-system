class ARIClient:

    def create_call(self, phone_number: str):

        return {
            "status": "calling",
            "phone_number": phone_number
        }

    def hangup_call(self, call_id: str):

        return {
            "status": "call_ended",
            "call_id": call_id
        }