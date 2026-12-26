from langchain_core.tools import tool
from rag import search_documents


@tool
def search_knowledge_base(query: str) -> str:
    """Search the knowledge base for relevant information about a topic.
    Use this tool when you need to find specific information from ingested documents."""
    results = search_documents(query, n_results=3)

    if not results:
        return "No relevant documents found in the knowledge base."

    context_parts = []
    for r in results:
        context_parts.append(f"[Source: {r['source']}]\n{r['content']}")

    return "\n\n---\n\n".join(context_parts)

@tool
def format_citations(sources: str) -> str:
    """Format source citations for the final answer.
    Use this after retrieving information to properly cite sources."""
    source_list = [s.strip() for s in sources.split(",")]
    formatted = "\n".join([f"- {s}" for s in source_list])
    return f"\nSources:\n{formatted}"