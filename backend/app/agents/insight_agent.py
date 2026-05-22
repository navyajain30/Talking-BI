"""
insight_agent.py — uses Groq LLaMA 3.3 70B to generate
5 business insights with real numbers. Robust JSON extraction.
"""
import json
import re
from app.config import groq_client, SMART_MODEL


def _extract_json_array(text: str) -> list:
    text = re.sub(r"```json\s*", "", text, flags=re.MULTILINE)
    text = re.sub(r"```\s*", "", text, flags=re.MULTILINE)
    text = text.strip()
    start = text.find("[")
    end = text.rfind("]")
    if start == -1 or end == -1:
        raise ValueError("No JSON array in response")
    return json.loads(text[start : end + 1])


def _fallback_insights(kpi_values: dict, all_data: dict) -> list[dict]:
    ts = all_data.get("revenue_timeseries", [])
    total_rev = sum(r.get("revenue", 0) for r in ts)
    order_status = all_data.get("order_status", [])
    status_map = {s["status"]: s["count"] for s in order_status}
    completed = status_map.get("completed", 0)
    cancelled = status_map.get("cancelled", 0)
    total = completed + cancelled
    cancel_rate = round(cancelled / total * 100, 1) if total else 0
    cat_rev = all_data.get("category_revenue", [])
    top_cat = cat_rev[0] if cat_rev else {}

    return [
        {
            "icon": "💰",
            "title": "Total Revenue Overview",
            "description": f"The business has generated ₹{total_rev:,.0f} in total revenue from {completed} completed orders.",
            "sentiment": "positive",
            "voice_text": f"Total revenue stands at rupees {total_rev:,.0f} from {completed} completed orders.",
        },
        {
            "icon": "⚠️",
            "title": "Cancellation Rate Alert",
            "description": f"The cancellation rate is {cancel_rate}% with {cancelled} cancelled orders out of {total} total orders.",
            "sentiment": "negative" if cancel_rate > 10 else "neutral",
            "voice_text": f"The cancellation rate is {cancel_rate} percent, with {cancelled} orders cancelled.",
        },
        {
            "icon": "🏆",
            "title": f"Top Category: {top_cat.get('category', 'N/A')}",
            "description": f"{top_cat.get('category', 'N/A')} is the highest revenue category with ₹{top_cat.get('revenue', 0):,.0f}.",
            "sentiment": "positive",
            "voice_text": f"The top performing category is {top_cat.get('category', 'N/A')} generating rupees {top_cat.get('revenue', 0):,.0f}.",
        },
        {
            "icon": "📈",
            "title": "Revenue Trend",
            "description": f"Revenue data spans {len(ts)} months with consistent e-commerce activity recorded.",
            "sentiment": "positive",
            "voice_text": f"Revenue trend data spans {len(ts)} months of e-commerce activity.",
        },
        {
            "icon": "👥",
            "title": "Order Volume",
            "description": f"A total of {total} orders have been placed, with {completed} successfully completed.",
            "sentiment": "positive",
            "voice_text": f"{total} total orders placed. {completed} completed successfully.",
        },
    ]


async def generate_insights(kpi_values: dict, all_data: dict) -> list[dict]:
    ts = all_data.get("revenue_timeseries", [])
    cat_rev = all_data.get("category_revenue", [])
    order_status = all_data.get("order_status", [])

    status_map = {s["status"]: s["count"] for s in order_status}
    completed = status_map.get("completed", 0)
    cancelled = status_map.get("cancelled", 0)
    total = completed + cancelled
    cancel_rate = round(cancelled / total * 100, 1) if total else 0
    total_rev = sum(r.get("revenue", 0) for r in ts)
    top_category = cat_rev[0] if cat_rev else {}
    top_cat_pct = round(top_category.get("revenue", 0) / total_rev * 100, 1) if total_rev else 0
    peak_month = max(ts, key=lambda x: x["revenue"]) if ts else {}

    prompt = f"""You are a senior business analyst. Generate exactly 5 business insights as a JSON array.
Use the specific numbers provided below. Be direct and concise.
Return ONLY the JSON array. No markdown, no explanation, no extra text.

Data:
- Total Revenue: {total_rev:,.0f}
- Cancellation Rate: {cancel_rate}%
- Completed Orders: {completed}, Cancelled: {cancelled}
- Top Category: {top_category.get('category','N/A')} ({top_cat_pct}% of revenue)
- Peak Month: {peak_month.get('month','N/A')} with {peak_month.get('revenue',0):,.0f} revenue
- Recent months: {json.dumps(ts[-3:] if ts else [])}

Return this exact structure (5 objects):
[{{"icon":"📈","title":"Short title max 8 words","description":"2 sentences with specific numbers.","sentiment":"positive","voice_text":"Full sentence for TTS."}}]

sentiment must be: positive, negative, or neutral
icons: 📈 📉 🏆 ⚠️ 💡 🎯 💰 👥"""

    try:
        completion = groq_client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=SMART_MODEL,
            temperature=0.3,
            max_tokens=1200,
        )
        raw = completion.choices[0].message.content.strip()
        insights = _extract_json_array(raw)
        if len(insights) < 1:
            raise ValueError("Empty insights array")
        return insights[:5]
    except Exception as e:
        print(f"[insight_agent] Groq/JSON error: {e} — using fallback")
        return _fallback_insights(kpi_values, all_data)
