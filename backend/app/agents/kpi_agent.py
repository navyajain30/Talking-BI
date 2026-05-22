"""
kpi_agent.py — computes all KPI values from pre-fetched data.
Returns structured dict with value, formatted string,
trend, change_pct, and last-6-month sparkline.
"""
from collections import defaultdict


def _fmt_currency(val: float) -> str:
    """Format as Indian Rupee style: ₹1,23,456"""
    val = int(round(val))
    s = str(abs(val))
    if len(s) <= 3:
        result = s
    else:
        last3 = s[-3:]
        rest = s[:-3]
        parts = []
        while len(rest) > 2:
            parts.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.append(rest)
        result = ",".join(reversed(parts)) + "," + last3
    return ("₹" if val >= 0 else "-₹") + result


def _fmt_pct(val: float) -> str:
    return f"{val:.1f}%"


def _sparkline_from_monthly(timeseries: list[dict], n: int = 6) -> list[float]:
    """Extract last n months revenue values."""
    return [round(r["revenue"], 2) for r in timeseries[-n:]]


async def compute_kpis(selected_kpis: list[str], all_data: dict | None = None) -> dict:
    # Accept pre-fetched data or fetch if not provided
    if all_data is None:
        from app.agents import data_agent
        all_data = await data_agent.fetch_all_data()

    ts = all_data["revenue_timeseries"]
    cat_rev = all_data["category_revenue"]
    top_prods = all_data["top_products"]
    city_rev = all_data["city_revenue"]
    segments = all_data["segment_data"]
    payments = all_data["payment_breakdown"]
    subcat = all_data["subcategory_revenue"]
    order_status = all_data["order_status"]
    new_users = all_data["monthly_new_users"]

    # Pre-compute totals
    total_revenue = sum(r["revenue"] for r in ts)
    monthly_revs = [r["revenue"] for r in ts]

    status_map = {s["status"]: s["count"] for s in order_status}
    completed_count = status_map.get("completed", 0)
    cancelled_count = status_map.get("cancelled", 0)
    total_orders = completed_count + cancelled_count

    aov = total_revenue / completed_count if completed_count else 0

    # Monthly growth (current vs prev month)
    if len(monthly_revs) >= 2:
        curr = monthly_revs[-1]
        prev = monthly_revs[-2]
        growth_pct = ((curr - prev) / prev * 100) if prev else 0
    else:
        growth_pct = 0.0

    cancellation_rate = (cancelled_count / total_orders * 100) if total_orders else 0

    kpi_map = {
        "Total Revenue": {
            "value": round(total_revenue, 2),
            "formatted": _fmt_currency(total_revenue),
            "trend": "up" if growth_pct >= 0 else "down",
            "change_pct": round(growth_pct, 1),
            "sparkline": _sparkline_from_monthly(ts),
        },
        "Monthly Revenue Growth": {
            "value": round(growth_pct, 2),
            "formatted": _fmt_pct(growth_pct),
            "trend": "up" if growth_pct >= 0 else "down",
            "change_pct": round(growth_pct, 1),
            "sparkline": _sparkline_from_monthly(ts),
        },
        "Average Order Value": {
            "value": round(aov, 2),
            "formatted": _fmt_currency(aov),
            "trend": "up" if aov > 0 else "neutral",
            "change_pct": 0.0,
            "sparkline": _sparkline_from_monthly(ts),
        },
        "Cancellation Rate": {
            "value": round(cancellation_rate, 2),
            "formatted": _fmt_pct(cancellation_rate),
            "trend": "down" if cancellation_rate > 10 else "up",
            "change_pct": round(cancellation_rate, 1),
            "sparkline": [cancellation_rate] * 6,
        },
        "Top Selling Products": {
            "value": len(top_prods),
            "formatted": top_prods[0]["product_name"] if top_prods else "N/A",
            "trend": "up",
            "change_pct": 0.0,
            "sparkline": [p["revenue"] for p in top_prods[:6]],
            "items": top_prods[:5],
        },
        "Customer Segments": {
            "value": len(segments),
            "formatted": f"{len(segments)} Segments",
            "trend": "neutral",
            "change_pct": 0.0,
            "sparkline": [s["revenue"] for s in segments[:6]],
            "items": segments,
        },
        "Payment Method Breakdown": {
            "value": len(payments),
            "formatted": f"{len(payments)} Methods",
            "trend": "neutral",
            "change_pct": 0.0,
            "sparkline": [p["count"] for p in payments[:6]],
            "items": payments,
        },
        "New vs Returning Customers": {
            "value": sum(s["count"] for s in segments),
            "formatted": f"{sum(s['count'] for s in segments)} Orders",
            "trend": "up",
            "change_pct": 0.0,
            "sparkline": [s["count"] for s in segments[:6]],
            "items": segments,
        },
        "Revenue by City": {
            "value": city_rev[0]["revenue"] if city_rev else 0,
            "formatted": city_rev[0]["city"] if city_rev else "N/A",
            "trend": "up",
            "change_pct": 0.0,
            "sparkline": [c["revenue"] for c in city_rev[:6]],
            "items": city_rev,
        },
        "Revenue by Category": {
            "value": len(cat_rev),
            "formatted": f"{len(cat_rev)} Categories",
            "trend": "neutral",
            "change_pct": 0.0,
            "sparkline": [c["revenue"] for c in cat_rev[:6]],
            "items": cat_rev,
        },
        "Revenue by Sub-Category": {
            "value": len(subcat),
            "formatted": f"{len(subcat)} Sub-Categories",
            "trend": "neutral",
            "change_pct": 0.0,
            "sparkline": [s["revenue"] for s in subcat[:6]],
            "items": subcat,
        },
        "Order Volume Over Time": {
            "value": total_orders,
            "formatted": f"{total_orders:,} Orders",
            "trend": "up" if growth_pct >= 0 else "down",
            "change_pct": round(growth_pct, 1),
            "sparkline": _sparkline_from_monthly(ts),
        },
    }

    result = {}
    for kpi in selected_kpis:
        if kpi in kpi_map:
            result[kpi] = kpi_map[kpi]

    # Also return raw data for chart agent
    result["_raw"] = all_data
    return result
