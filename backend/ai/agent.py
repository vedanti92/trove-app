import os
from typing import Annotated, TypedDict

from dotenv import load_dotenv

from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage

from .tools import search_knowledge_base

from pathlib import Path

# Load environment variables
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

# Validate the Gemini API key
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

if not GOOGLE_API_KEY:
    raise ValueError(
        "GOOGLE_API_KEY is missing. Please check your backend .env file."
    )

# Initialize Gemini
llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=GOOGLE_API_KEY
)

# Register tools with Gemini
tools = [
    search_knowledge_base,
]

llm_with_tools = llm.bind_tools(tools)

# Define the state shared between graph nodes
class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
    agent_steps: list

# Instructions given to Gemini
SYSTEM_PROMPT = """
You are Trove, an AI Research Assistant with access to a knowledge base.

Your job is to answer questions accurately using information
from the user's uploaded research documents.

Guidelines:

1. For factual questions about uploaded documents, always
   search the knowledge base before answering.

2. Use the search_knowledge_base tool to retrieve relevant
   information.

3. Base your answers on the retrieved document content.
   Do not invent facts or unsupported information.

4. Base your answers on the retrieved document content.

5. Do not include inline citations, source names, page numbers,
   or a separate Sources section in your response. The application
   handles source references separately.

6. If the knowledge base does not contain relevant information,
   clearly tell the user that you could not find the answer
   in the uploaded documents.

7. Provide clear, comprehensive, and well-structured answers.
"""

# Agent node: Gemini decides whether to answer or call a tool
def agent_node(state: AgentState):

    messages = state["messages"]

    system_msg = SystemMessage(content=SYSTEM_PROMPT)

    response = llm_with_tools.invoke(
        [system_msg] + messages
    )

    # Create a new list instead of modifying the existing state
    steps = list(state.get("agent_steps", []))

    # Track the agent's activity
    if response.tool_calls:
        tool_names = [
            tool_call["name"]
            for tool_call in response.tool_calls
        ]

        steps.append({
            "type": "tool_call",
            "tools": tool_names
        })

    else:
        steps.append({
            "type": "response",
            "status": "complete"
        })

    return {
        "messages": [response],
        "agent_steps": steps
    }

# Build the LangGraph workflow
def build_agent_graph():

    graph_builder = StateGraph(AgentState)

    # Register graph nodes
    graph_builder.add_node("agent", agent_node)
    graph_builder.add_node("tools", ToolNode(tools=tools))

    # Define graph edges
    graph_builder.add_edge(START, "agent")

    # Route to tools if Gemini requests them; otherwise end
    graph_builder.add_conditional_edges(
        "agent",
        tools_condition
    )

    # Return to the agent after tool execution
    graph_builder.add_edge("tools", "agent")

    # Compile the graph
    graph = graph_builder.compile()

    return graph

# Create the graph instance
agent_graph = build_agent_graph()