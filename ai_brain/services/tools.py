class ToolEngine:

    def execute_tool(self, intent: str):

        if intent == "job_inquiry":

            return {
                "tool": "job_lookup",
                "result": "Available jobs: Python Developer, Sales Executive"
            }

        if intent == "support":

            return {
                "tool": "support_ticket",
                "result": "Support ticket created successfully"
            }

        return {
            "tool": "none",
            "result": None
        }