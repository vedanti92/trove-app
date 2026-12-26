import os
from typing import Annotated, TypedDict
from dotenv import load_dotenv

from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode, tools_condition
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage

from tools import search_knowledge_base, format_citations

load_dotenv()

# Initialize the Gemini LLM with tool-calling support
llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=os.getenv("GOOGLE_API_KEY")
)

# Bind both tools so the LLM knows it can call them
tools = [search_knowledge_base, format_citations]
llm_with_tools = llm.bind_tools(tools)


# Define the state that flows between graph nodes
class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
    agent_steps: list
    
SYSTEM_PROMPT = """You are an AI Research Assistant with access to a knowledge base.
Your job is to answer questions accurately using information from your knowledge base.

Guidelines:
1. Always search the knowledge base first when answering factual questions.
2. Cite your sources clearly in your response.
3. If the knowledge base does not contain relevant information, say so honestly.
4. Provide comprehensive, well-structured answers.
5. Use the format_citations tool to properly format your sources."""


def agent_node(state: AgentState):
    messages = state["messages"]
    system_msg = SystemMessage(content=SYSTEM_PROMPT)
    response = llm_with_tools.invoke([system_msg] + messages)

    # Track what the agent decided to do for the frontend
    steps = state.get("agent_steps", [])
    if response.tool_calls:
        tool_names = [tc["name"] for tc in response.tool_calls]
        steps.append({"type": "tool_call", "tools": tool_names})
    else:
        steps.append({"type": "response", "status": "complete"})

    return {"messages": [response], "agent_steps": steps}

def build_agent_graph():
    graph_builder = StateGraph(AgentState)

    # Add nodes: one for the agent's reasoning, one for tool execution
    graph_builder.add_node("agent", agent_node)
    graph_builder.add_node("tools", ToolNode(tools=tools))

    # START -> agent (every query begins with the agent reasoning)
    graph_builder.add_edge(START, "agent")
    # Agent -> tools OR END (conditional based on whether tools were called)
    graph_builder.add_conditional_edges("agent", tools_condition)
    # Tools -> agent (after a tool runs, the agent reasons about the result)
    graph_builder.add_edge("tools", "agent")

    graph = graph_builder.compile()
    return graph


agent_graph = build_agent_graph()