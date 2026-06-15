
class RAGEngine:

	def __init__(self):
		# Placeholder documents for simple retrieval
		self.documents = [
			"Our company offers Python developer positions and sales roles.",
			"For interviews, prepare to discuss past projects and system design.",
			"Contact support at support@example.com for help with orders."
		]

	def search(self, query: str):
		"""Perform a very small keyword-based retrieval over placeholder docs.

		Returns a list of matching document snippets or an empty list.
		"""
		query_lower = query.lower()
		results = []

		for doc in self.documents:
			if any(term in doc.lower() for term in query_lower.split()):
				results.append(doc)

		return results

