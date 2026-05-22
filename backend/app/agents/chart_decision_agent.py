"""
chart_decision_agent.py — uses Groq LLaMA 3.3 70B to decide
the best chart configurations, then fetches real data for each.
Robust JSON parsing with fallback.
"""
import json
import re
from app.config import groq_client, SMART_MODEL

DATA_SOURCE_MAP = {
    "revenue_timeseries": "revenue_timeseries",
    "category_revenue": "category_revenue",
    "top_products": "top_products",
    "city_revenue": "city_revenue",
    "segment_data": "segment_data",
    "payment_breakdown": "payment_breakdown",
    "subcategory_revenue": "subcategory_revenue",
    "order_status": "order_status",
    "monthly_new_users": "monthly_new_users",
}

X_KEY_DEFAULTS = {
    "revenue_timeseries": "month",
    "category_revenue": "category",
    "top_products": "product_name",
    "city_revenue": "city",
    "segment_data": "segment",
    "payment_breakdown": "payment_method",
    "subcategory_revenue": "sub_category",
    "order_status": "status",
    "monthly_new_users": "month",
}

Y_KEY_DEFAULTS = {
    "revenue_timeseries": "revenue",
    "category_revenue": "revenue",
    "top_products": "revenue",
    "city_revenue": "revenue",
    "segment_data": "revenue",
    "payment_breakdown": "count",
    "subcategory_revenue": "revenue",
    "order_status": "count",
    "monthly_new_users": "new_users",
}


def _build_data_summary(all_data: dict) -> str:
    summary_parts = []
    for key, rows in all_data.items():
        if isinstance(rows, list) and rows:
            summary_parts.append(
                f"{key}: {len(rows)} records, keys={list(rows[0].keys())}, "
                f"sample={rows[0]}"
            )
    return "\n".join(summary_parts[:5])  # limit length


def _extract_json_array(text: str) -> list:
    """Extract first JSON array from text, stripping markdown fences."""
    # Remove markdown fences
    text = re.sub(r"```json\s*", "", text, flags=re.MULTILINE)
    text = re.sub(r"```\s*", "", text, flags=re.MULTILINE)
    text = text.strip()

    # Find the first [ ... ] block
    start = text.find("[")
    if start == -1:
        raise ValueError("No JSON array found in response")
    end = text.rfind("]")
    if end == -1:
        raise ValueError("Unclosed JSON array in response")
    return json.loads(text[start : end + 1])


def _fallback_charts(kpis: list[str], num_charts: int, all_data: dict) -> list[dict]:
    """Hard-coded fallback when Groq JSON fails."""
    sources = list(DATA_SOURCE_MAP.keys())
    charts = []
    sizes = ["full", "half", "half", "third", "third", "third", "third", "third", "third", "third"]
    chart_types = ["area", "bar", "pie", "line", "bar", "radar", "treemap", "bar", "line", "bar"]

    for i in range(min(num_charts, len(sources))):
        ds = sources[i]
        charts.append({
            "id": f"chart_{i}",
            "title": kpis[i] if i < len(kpis) else ds.replace("_", " ").title(),
            "chart_type": chart_types[i % len(chart_types)],
            "data_source": ds,
            "x_key": X_KEY_DEFAULTS[ds],
            "y_key": Y_KEY_DEFAULTS[ds],
            "description": f"Shows {ds.replace('_', ' ')} data.",
            "size": sizes[i % len(sizes)],
            "data": all_data.get(ds, []),
        })
    return charts


async def decide_charts(
    kpis: list[str],
    num_charts: int,
    all_data: dict,
) -> list[dict]:
    data_summary = _build_data_summary(all_data)

    prompt = f"""You are a data visualization expert for a BI dashboard.
Given this e-commerce data and selected KPIs, decide the BEST {num_charts} chart configurations.
Return ONLY a valid JSON array. No explanation, no markdown fences, no extra text.

Available chart types: line, bar, area, pie, radar, treemap

Data summary:
{data_summary}

Selected KPIs: {', '.join(kpis)}

Return JSON array where each object has EXACTLY:
{{"id":"c1","title":"Chart Title","chart_type":"bar","data_source":"category_revenue","x_key":"category","y_key":"revenue","description":"One sentence.","size":"half"}}

data_source must be one of: revenue_timeseries, category_revenue, top_products, city_revenue, segment_data, payment_breakdown, subcategory_revenue, order_status, monthly_new_users

Return {num_charts} objects total."""

    try:
        completion = groq_client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=SMART_MODEL,
            temperature=0.1,
            max_tokens=2000,
        )
        raw = completion.choices[0].message.content.strip()
        chart_configs = _extract_json_array(raw)
    except Exception as e:
        print(f"[chart_decision_agent] Groq/JSON error: {e} — using fallback")
        chart_configs = _fallback_charts(kpis, num_charts, all_data)
        return chart_configs

    # Attach real data to each chart
    result = []
    for chart in chart_configs[:num_charts]:
        ds = chart.get("data_source", "revenue_timeseries")
        if ds not in DATA_SOURCE_MAP:
            ds = "revenue_timeseries"
        chart["data_source"] = ds
        chart["data"] = all_data.get(ds, [])
        if not chart.get("x_key"):
            chart["x_key"] = X_KEY_DEFAULTS.get(ds, "name")
        if not chart.get("y_key"):
            chart["y_key"] = Y_KEY_DEFAULTS.get(ds, "value")
        result.append(chart)

    return result
