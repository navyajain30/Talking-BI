"""
main.py — FastAPI application with all endpoints.
Fully async with in-memory caching (5-min TTL).
"""
import asyncio
import time
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.tools.supabase_tool import test_connection
from app.agents import (
    data_agent,
    kpi_agent,
    chart_decision_agent,
    insight_agent,
    layout_agent,
    conversation_agent,
)

app = FastAPI(title="Talking BI API", version="1.0.0")

# ─── CORS ───────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── In-memory cache ─────────────────────────────────────────
_cache: dict[str, dict] = {}
CACHE_TTL = 300  # 5 minutes

# Drilldown cache — 10-min TTL
_drill_cache: dict[str, dict] = {}
DRILL_CACHE_TTL = 600  # 10 minutes


def _cache_key(kpis: list[str], num_charts: int, color_schema: str) -> str:
    return f"{','.join(sorted(kpis))}|{num_charts}|{color_schema}"


def _get_cached(key: str) -> Optional[dict]:
    entry = _cache.get(key)
    if entry and (time.time() - entry["ts"] < CACHE_TTL):
        return entry["data"]
    return None


def _set_cache(key: str, data: dict):
    _cache[key] = {"ts": time.time(), "data": data}


# ─── Request / Response models ───────────────────────────────
class GenerateRequest(BaseModel):
    kpis: list[str]
    num_charts: int = 5
    color_schema: str = "purple_dark"


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []


# ─── Endpoints ───────────────────────────────────────────────
@app.get("/api/health")
async def health():
    try:
        db_status = await test_connection()
        all_ok = all(v.get("status") == "ok" for v in db_status.values())
        return {
            "status": "ok",
            "db": "connected" if all_ok else "partial",
            "tables": db_status,
            "timestamp": datetime.utcnow().isoformat() + "Z",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/generate")
async def generate_dashboard(req: GenerateRequest):
    key = _cache_key(req.kpis, req.num_charts, req.color_schema)
    cached = _get_cached(key)
    if cached:
        return {**cached, "cached": True}

    try:
        # Step 1: Fetch all raw data in parallel
        all_data = await data_agent.fetch_all_data()

        # Step 2-4: Run KPI and chart decision in parallel (both async, reuse all_data)
        kpi_result, chart_configs = await asyncio.gather(
            kpi_agent.compute_kpis(req.kpis, all_data),
            chart_decision_agent.decide_charts(req.kpis, req.num_charts, all_data),
        )
        # layout_agent is pure sync — call directly
        layout_config = layout_agent.get_layout(req.num_charts)

        # Strip internal _raw key from KPI result before passing to insight agent
        raw_for_insights = kpi_result.pop("_raw", all_data)

        insights = await insight_agent.generate_insights(kpi_result, raw_for_insights)

        response = {
            "kpis": kpi_result,
            "charts": chart_configs,
            "insights": insights,
            "layout": layout_config,
            "cached": False,
            "generated_at": datetime.utcnow().isoformat() + "Z",
        }

        _set_cache(key, response)
        return response

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat")
async def chat_endpoint(req: ChatRequest):
    try:
        reply = await conversation_agent.chat(req.message, req.history)
        return {"reply": reply}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/drilldown")
async def drilldown(chart_type: str = "bar", metric: str = "revenue"):
    """Returns a 3-sentence Groq-generated analysis for a chart type + metric pair.
    Cached for 10 minutes per (chart_type, metric) pair."""
    cache_key = f"{chart_type}|{metric}"
    entry = _drill_cache.get(cache_key)
    if entry and (time.time() - entry["ts"] < DRILL_CACHE_TTL):
        return {"analysis": entry["data"], "cached": True}

    try:
        analysis = await conversation_agent.chat(
            f"In exactly 3 sentences, provide a concise business insight about a '{chart_type}' chart "
            f"showing '{metric}' data for an e-commerce business. "
            f"Focus on what the pattern typically indicates, what actions to consider, and one risk to watch.",
            history=[],
        )
        _drill_cache[cache_key] = {"ts": time.time(), "data": analysis}
        return {"analysis": analysis, "cached": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/test-data")
async def test_data():
    """Debug endpoint: verify all 7 data sources return real data."""
    try:
        (order_status, timeseries, categories, top_products, cities, payments, segments) = (
            await asyncio.gather(
                data_agent.fetch_order_status_counts(),
                data_agent.fetch_revenue_timeseries(),
                data_agent.fetch_category_revenue(),
                data_agent.fetch_top_products(limit=5),
                data_agent.fetch_city_revenue(limit=5),
                data_agent.fetch_payment_breakdown(),
                data_agent.fetch_segment_data(),
            )
        )
        total_rev = sum(r.get("revenue", 0) for r in timeseries)
        status_map = {s["status"]: s["count"] for s in order_status}
        total_orders = sum(status_map.values())
        cancelled = status_map.get("cancelled", 0)
        return {
            "order_status": order_status,
            "revenue_sample": timeseries[:3],
            "total_revenue": round(total_rev, 2),
            "categories": categories,
            "top_products": top_products,
            "cities": cities,
            "payments": payments,
            "segments": segments,
            "summary": {
                "total_orders": total_orders,
                "cancelled_orders": cancelled,
                "cancellation_rate_pct": round(cancelled / total_orders * 100, 1) if total_orders else 0,
                "total_revenue_formatted": f"₹{total_rev:,.0f}",
                "num_months_data": len(timeseries),
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

