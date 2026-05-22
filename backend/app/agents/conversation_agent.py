"""
conversation_agent.py — LangGraph StateGraph for chat.
Keyword-based intent detection (no LLM for classification)
+ always fetches the RIGHT data before answering.
Uses llama-3.1-8b-instant for speed.
"""
import json
import re
import asyncio
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from app.config import groq_client, FAST_MODEL
from app.agents import data_agent


class ConversationState(TypedDict):
    messages: Annotated[list, add_messages]
    intent: str
    data_fetched: dict
    answer: str
    question: str


# ── Keyword-based intent detection (no LLM, instant, reliable) ──
INTENT_KEYWORDS = {
    "cancellation": [
        "cancel", "cancellation", "cancelled", "cancellation rate",
        "how many cancelled", "cancel rate", "refund"
    ],
    "revenue": [
        "revenue", "total revenue", "how much money", "earnings",
        "sales total", "income", "how much did we make"
    ],
    "products": [
        "product", "products", "top product", "best selling",
        "popular product", "item", "items", "what sells"
    ],
    "city": [
        "city", "cities", "location", "where", "region",
        "which city", "top city", "city revenue"
    ],
    "payments": [
        "payment", "pay", "how do customers pay", "payment method",
        "credit card", "upi", "cash", "debit"
    ],
    "customers": [
        "customer", "segment", "user", "who buys",
        "customer type", "returning", "new customer", "premium"
    ],
    "trends": [
        "trend", "over time", "monthly", "growth",
        "month by month", "timeline", "history", "year"
    ],
}


def _detect_intent(question: str) -> str:
    q = question.lower()
    for intent, keywords in INTENT_KEYWORDS.items():
        if any(kw in q for kw in keywords):
            return intent
    return "general"


def classify_intent(state: ConversationState) -> ConversationState:
    intent = _detect_intent(state["question"])
    return {**state, "intent": intent}


async def fetch_relevant_data(state: ConversationState) -> ConversationState:
    intent = state.get("intent", "general")
    q = state["question"].lower()

    try:
        if intent == "cancellation":
            status = await data_agent.fetch_order_status_counts()
            # Pre-compute the rate and inject it
            status_map = {s["status"]: s["count"] for s in status}
            completed = status_map.get("completed", 0)
            cancelled = status_map.get("cancelled", 0)
            total = completed + cancelled
            rate = round(cancelled / total * 100, 1) if total else 0
            fetched = {
                "order_status": status,
                "computed": {
                    "total_orders": total,
                    "completed_orders": completed,
                    "cancelled_orders": cancelled,
                    "cancellation_rate_pct": rate,
                    "summary": (
                        f"Out of {total} total orders, {cancelled} were cancelled "
                        f"and {completed} were completed. "
                        f"Cancellation rate = {rate}%."
                    ),
                },
            }

        elif intent == "revenue":
            ts, cat = await asyncio.gather(
                data_agent.fetch_revenue_timeseries(),
                data_agent.fetch_category_revenue(),
            )
            total_rev = sum(r.get("revenue", 0) for r in ts)
            fetched = {
                "revenue_timeseries": ts,
                "category_revenue": cat,
                "computed": {
                    "total_revenue": round(total_rev, 2),
                    "total_revenue_formatted": f"₹{total_rev:,.0f}",
                    "num_months": len(ts),
                    "top_category": cat[0] if cat else {},
                },
            }

        elif intent == "products":
            prods = await data_agent.fetch_top_products(limit=10)
            fetched = {
                "top_products": prods,
                "computed": {
                    "top_5": prods[:5],
                    "top_product": prods[0] if prods else {},
                },
            }

        elif intent == "city":
            cities = await data_agent.fetch_city_revenue(limit=10)
            fetched = {
                "city_revenue": cities,
                "computed": {
                    "top_city": cities[0] if cities else {},
                    "top_5_cities": cities[:5],
                },
            }

        elif intent == "payments":
            pays = await data_agent.fetch_payment_breakdown()
            total_count = sum(p.get("count", 0) for p in pays)
            fetched = {
                "payment_breakdown": pays,
                "computed": {
                    "total_transactions": total_count,
                    "top_method": pays[0] if pays else {},
                    "methods_with_pct": [
                        {
                            **p,
                            "percentage": round(p["count"] / total_count * 100, 1)
                            if total_count else 0,
                        }
                        for p in pays
                    ],
                },
            }

        elif intent == "customers":
            segs = await data_agent.fetch_segment_data()
            fetched = {
                "segment_data": segs,
                "computed": {
                    "segments": segs,
                    "total_users": sum(s.get("count", 0) for s in segs),
                },
            }

        elif intent == "trends":
            ts, users = await asyncio.gather(
                data_agent.fetch_revenue_timeseries(),
                data_agent.fetch_monthly_new_users(),
            )
            recent = ts[-3:] if len(ts) >= 3 else ts
            fetched = {
                "revenue_timeseries": ts,
                "monthly_new_users": users,
                "computed": {
                    "recent_months": recent,
                    "latest_month": ts[-1] if ts else {},
                    "peak_month": max(ts, key=lambda x: x["revenue"]) if ts else {},
                },
            }

        else:
            # General — fetch broad overview
            ts, status, cats, prods = await asyncio.gather(
                data_agent.fetch_revenue_timeseries(),
                data_agent.fetch_order_status_counts(),
                data_agent.fetch_category_revenue(),
                data_agent.fetch_top_products(limit=5),
            )
            total_rev = sum(r.get("revenue", 0) for r in ts)
            status_map = {s["status"]: s["count"] for s in status}
            total_orders = sum(status_map.values())
            cancelled = status_map.get("cancelled", 0)
            fetched = {
                "revenue_timeseries": ts[-6:],
                "order_status": status,
                "category_revenue": cats,
                "top_products": prods,
                "computed": {
                    "total_revenue": round(total_rev, 2),
                    "total_revenue_formatted": f"₹{total_rev:,.0f}",
                    "total_orders": total_orders,
                    "cancellation_rate_pct": round(cancelled / total_orders * 100, 1)
                    if total_orders else 0,
                    "num_categories": len(cats),
                    "top_category": cats[0] if cats else {},
                },
            }

    except Exception as e:
        fetched = {"error": str(e), "note": "Data fetch failed — trying to answer from general knowledge."}

    return {**state, "data_fetched": fetched}


def generate_answer(state: ConversationState) -> ConversationState:
    question = state["question"]
    data = state.get("data_fetched", {})
    history = state.get("messages", [])
    intent = state.get("intent", "general")

    # Build compact history string (last 3 turns)
    history_text = ""
    for msg in history[-6:]:
        role = getattr(msg, "type", "human")
        content = getattr(msg, "content", str(msg))
        history_text += f"{role}: {content}\n"

    # Cap data to avoid token overflow but keep 'computed' always
    computed = data.get("computed", {})
    data_str = json.dumps({"computed": computed}, default=str)[:1500]
    if len(data_str) < 1200:
        # Add raw data too if there's room
        full_data = json.dumps(data, default=str)[:2200]
        data_str = full_data

    system_prompt = f"""You are a BI assistant for an e-commerce business analyzing real Supabase data.
You MUST use the provided data to answer. NEVER say the data is unavailable if numbers are present.
Be concise (2-3 sentences max). Use actual numbers from the data.
Format large numbers with commas. Format percentages with 1 decimal place (e.g., 29.7%).
Format currency as ₹X,XX,XXX (Indian Rupee format).

CRITICAL: The 'computed' field in the data contains pre-calculated accurate values — USE THEM DIRECTLY.

{"Previous conversation:" + chr(10) + history_text if history_text else ""}
Current question: {question}
Intent detected: {intent}

Real database data:
{data_str}"""

    try:
        resp = groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": question},
            ],
            model=FAST_MODEL,
            temperature=0.1,
            max_tokens=250,
        )
        answer = resp.choices[0].message.content.strip()
        answer = re.sub(r"^Answer:\s*", "", answer, flags=re.IGNORECASE).strip()
    except Exception as e:
        # Final fallback — answer directly from computed values if available
        computed = data.get("computed", {})
        if computed:
            answer = f"Based on the data: {json.dumps(computed, default=str)[:300]}"
        else:
            answer = f"Unable to process: {str(e)[:100]}"

    return {**state, "answer": answer}


def format_response(state: ConversationState) -> ConversationState:
    return state


def build_conversation_graph():
    builder = StateGraph(ConversationState)
    builder.add_node("classify", classify_intent)
    builder.add_node("fetch", fetch_relevant_data)
    builder.add_node("generate", generate_answer)
    builder.add_node("format", format_response)
    builder.add_edge(START, "classify")
    builder.add_edge("classify", "fetch")
    builder.add_edge("fetch", "generate")
    builder.add_edge("generate", "format")
    builder.add_edge("format", END)
    return builder.compile()


_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = build_conversation_graph()
    return _graph


async def chat(question: str, history: list[dict]) -> str:
    from langchain_core.messages import HumanMessage, AIMessage

    messages = []
    for h in history:
        if h.get("role") == "user":
            messages.append(HumanMessage(content=h["content"]))
        elif h.get("role") == "assistant":
            messages.append(AIMessage(content=h["content"]))

    initial_state: ConversationState = {
        "messages": messages,
        "intent": "",
        "data_fetched": {},
        "answer": "",
        "question": question,
    }

    graph = get_graph()
    result = await graph.ainvoke(initial_state)
    return result["answer"]
