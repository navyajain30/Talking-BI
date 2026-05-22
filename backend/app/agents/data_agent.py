"""
data_agent.py — 9 async fetch functions querying live Supabase.
Uses Python-side joins since supabase-py doesn't support SQL JOINs.
All chunked for large datasets. All return JSON-serializable dicts.
Falls back to realistic mock data when Supabase is unreachable.
"""
import asyncio
from collections import defaultdict
import threading
import time
from app.tools.supabase_tool import get_supabase
from app.agents.mock_data import get_mock_all_data

# Track if Supabase is reachable; skip retries once known-down
_supabase_ok: bool | None = None

# Global cache to prevent Supabase statement timeouts when 9 threads request data simultaneously
_CACHE_LOCK = threading.Lock()
_ITEMS_CACHE = {"data": [], "timestamp": 0}


# ─────────────────────────────────────────────────────────────
# Helper: fetch order_items in chunks for given order_ids
# ─────────────────────────────────────────────────────────────

def _fetch_items_for_orders(client, order_ids: list, fields: str = "order_id, product_id, revenue, quantity") -> list:
    global _ITEMS_CACHE
    with _CACHE_LOCK:
        # If cache is younger than 5 seconds, instantly return it (shields DB from N+1 concurrent thread blasts)
        if time.time() - _ITEMS_CACHE["timestamp"] < 5.0 and _ITEMS_CACHE["data"]:
            return _ITEMS_CACHE["data"]
            
        all_items = []
        chunk_size = 100
        # Important: fetch ALL generic fields so cache is universally valid for any requesting thread
        universal_fields = "order_id, product_id, revenue, quantity"
        for i in range(0, len(order_ids), chunk_size):
            chunk = order_ids[i : i + chunk_size]
            res = client.table("order_items").select(universal_fields).in_("order_id", chunk).limit(10000).execute()
            all_items.extend(res.data)
            time.sleep(0.01)  # tiny sleep to prevent win sockets from clogging
            
        _ITEMS_CACHE["data"] = all_items
        _ITEMS_CACHE["timestamp"] = time.time()
        return all_items


# ─────────────────────────────────────────────────────────────
# 1. Revenue time-series (monthly, completed orders only)
# ─────────────────────────────────────────────────────────────
async def fetch_revenue_timeseries() -> list[dict]:
    def _fetch():
        client = get_supabase()
        orders_res = (
            client.table("orders")
            .select("order_id, order_date")
            .eq("status", "completed")
            .limit(10000).execute()
        )
        orders = orders_res.data
        if not orders:
            return []
        order_map = {o["order_id"]: o["order_date"] for o in orders}
        order_ids = list(order_map.keys())
        all_items = _fetch_items_for_orders(client, order_ids, "order_id, revenue")
        monthly: dict[str, float] = defaultdict(float)
        for item in all_items:
            raw_date = order_map.get(item["order_id"])
            if raw_date:
                month = str(raw_date)[:7]
                monthly[month] += float(item.get("revenue") or 0)
        return [{"month": k, "revenue": round(v, 2)} for k, v in sorted(monthly.items())]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 2. Revenue by category
# ─────────────────────────────────────────────────────────────
async def fetch_category_revenue() -> list[dict]:
    def _fetch():
        client = get_supabase()
        orders_res = client.table("orders").select("order_id").eq("status", "completed").limit(10000).execute()
        order_ids = [o["order_id"] for o in orders_res.data]
        if not order_ids:
            return []
        all_items = _fetch_items_for_orders(client, order_ids, "product_id, revenue")
        products_res = client.table("products").select("product_id, category").limit(10000).execute()
        prod_cat = {p["product_id"]: p["category"] for p in products_res.data}
        cat_rev: dict[str, float] = defaultdict(float)
        for item in all_items:
            cat = prod_cat.get(item["product_id"], "Unknown")
            cat_rev[cat] += float(item.get("revenue") or 0)
        return [
            {"category": k, "revenue": round(v, 2)}
            for k, v in sorted(cat_rev.items(), key=lambda x: -x[1])
            if k != "Unknown"
        ]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 3. Top products by revenue
# ─────────────────────────────────────────────────────────────
async def fetch_top_products(limit: int = 10) -> list[dict]:
    def _fetch():
        client = get_supabase()
        orders_res = client.table("orders").select("order_id").eq("status", "completed").limit(10000).execute()
        order_ids = [o["order_id"] for o in orders_res.data]
        if not order_ids:
            return []
        all_items = _fetch_items_for_orders(client, order_ids)
        products_res = client.table("products").select("product_id, product_name, category").limit(10000).execute()
        prod_info = {p["product_id"]: p for p in products_res.data}
        prod_agg: dict[str, dict] = defaultdict(lambda: {"revenue": 0.0, "quantity": 0})
        for item in all_items:
            pid = item.get("product_id")
            if pid:
                prod_agg[pid]["revenue"] += float(item.get("revenue") or 0)
                prod_agg[pid]["quantity"] += int(item.get("quantity") or 0)
        rows = []
        for pid, vals in prod_agg.items():
            info = prod_info.get(pid, {})
            rows.append({
                "product_name": info.get("product_name", pid),
                "category": info.get("category", ""),
                "revenue": round(vals["revenue"], 2),
                "quantity": vals["quantity"],
            })
        rows.sort(key=lambda x: -x["revenue"])
        return rows[:limit]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 4. Revenue by city (top N)
# ─────────────────────────────────────────────────────────────
async def fetch_city_revenue(limit: int = 10) -> list[dict]:
    def _fetch():
        client = get_supabase()
        users_res = client.table("users").select("user_id, city").limit(10000).execute()
        user_city = {u["user_id"]: u["city"] for u in users_res.data}
        orders_res = (
            client.table("orders").select("order_id, user_id").eq("status", "completed").limit(10000).execute()
        )
        order_user = {o["order_id"]: o["user_id"] for o in orders_res.data}
        order_ids = list(order_user.keys())
        if not order_ids:
            return []
        all_items = _fetch_items_for_orders(client, order_ids, "order_id, revenue")
        city_rev: dict[str, float] = defaultdict(float)
        for item in all_items:
            uid = order_user.get(item["order_id"])
            city = user_city.get(uid, "Unknown")
            city_rev[city] += float(item.get("revenue") or 0)
        rows = sorted(city_rev.items(), key=lambda x: -x[1])
        return [{"city": k, "revenue": round(v, 2)} for k, v in rows if k != "Unknown"][:limit]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 5. Revenue + order count by customer segment
# ─────────────────────────────────────────────────────────────
async def fetch_segment_data() -> list[dict]:
    def _fetch():
        client = get_supabase()
        users_res = client.table("users").select("user_id, segment").limit(10000).execute()
        user_seg = {u["user_id"]: u["segment"] for u in users_res.data}
        orders_res = (
            client.table("orders").select("order_id, user_id").eq("status", "completed").limit(10000).execute()
        )
        order_user = {o["order_id"]: o["user_id"] for o in orders_res.data}
        order_ids = list(order_user.keys())
        if not order_ids:
            return []
        all_items = _fetch_items_for_orders(client, order_ids, "order_id, revenue")
        seg_agg: dict[str, dict] = defaultdict(lambda: {"revenue": 0.0, "count": 0})
        for item in all_items:
            uid = order_user.get(item["order_id"])
            seg = user_seg.get(uid, "Unknown")
            seg_agg[seg]["revenue"] += float(item.get("revenue") or 0)
            seg_agg[seg]["count"] += 1
        return [
            {"segment": k, "revenue": round(v["revenue"], 2), "count": v["count"]}
            for k, v in sorted(seg_agg.items(), key=lambda x: -x[1]["revenue"])
            if k != "Unknown"
        ]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 6. Payment method breakdown (completed orders only)
# ─────────────────────────────────────────────────────────────
async def fetch_payment_breakdown() -> list[dict]:
    def _fetch():
        client = get_supabase()
        # Get completed order_ids
        orders_res = (
            client.table("orders").select("order_id").eq("status", "completed").limit(10000).execute()
        )
        completed_ids = {o["order_id"] for o in orders_res.data}

        # Get all payments
        payments_res = (
            client.table("payments")
            .select("payment_id, order_id, payment_method, payment_status")
            .limit(10000).execute()
        )

        # Revenue per completed order
        order_ids_list = list(completed_ids)
        all_items = _fetch_items_for_orders(client, order_ids_list, "order_id, revenue")
        order_revenue: dict[str, float] = defaultdict(float)
        for item in all_items:
            order_revenue[item["order_id"]] += float(item.get("revenue") or 0)

        method_agg: dict[str, dict] = defaultdict(lambda: {"count": 0, "revenue": 0.0})
        for pay in payments_res.data:
            oid = pay.get("order_id")
            if oid in completed_ids:
                method = pay.get("payment_method") or "Unknown"
                method_agg[method]["count"] += 1
                method_agg[method]["revenue"] += order_revenue.get(oid, 0)

        return [
            {"payment_method": k, "count": v["count"], "revenue": round(v["revenue"], 2)}
            for k, v in sorted(method_agg.items(), key=lambda x: -x[1]["count"])
            if k != "Unknown"
        ]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 7. Revenue by sub-category
# ─────────────────────────────────────────────────────────────
async def fetch_subcategory_revenue() -> list[dict]:
    def _fetch():
        client = get_supabase()
        orders_res = client.table("orders").select("order_id").eq("status", "completed").limit(10000).execute()
        order_ids = [o["order_id"] for o in orders_res.data]
        if not order_ids:
            return []
        all_items = _fetch_items_for_orders(client, order_ids, "product_id, revenue")
        products_res = client.table("products").select("product_id, sub_category").limit(10000).execute()
        prod_sub = {p["product_id"]: p.get("sub_category", "Unknown") for p in products_res.data}
        sub_rev: dict[str, float] = defaultdict(float)
        for item in all_items:
            sub = prod_sub.get(item.get("product_id"), "Unknown")
            sub_rev[sub] += float(item.get("revenue") or 0)
        return [
            {"sub_category": k, "revenue": round(v, 2)}
            for k, v in sorted(sub_rev.items(), key=lambda x: -x[1])
            if k != "Unknown"
        ]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 8. Order status counts (completed vs cancelled)
# ─────────────────────────────────────────────────────────────
async def fetch_order_status_counts() -> list[dict]:
    def _fetch():
        client = get_supabase()
        # Fetch all orders and count by status
        orders_res = client.table("orders").select("status").limit(10000).execute()
        counts: dict[str, int] = defaultdict(int)
        for o in orders_res.data:
            status = o.get("status", "unknown")
            counts[status] += 1
        return [{"status": k, "count": v} for k, v in counts.items()]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# 9. Monthly new users
# ─────────────────────────────────────────────────────────────
async def fetch_monthly_new_users() -> list[dict]:
    def _fetch():
        client = get_supabase()
        users_res = client.table("users").select("signup_date").limit(10000).execute()
        monthly: dict[str, int] = defaultdict(int)
        for u in users_res.data:
            sd = u.get("signup_date")
            if sd:
                month = str(sd)[:7]
                monthly[month] += 1
        return [{"month": k, "new_users": v} for k, v in sorted(monthly.items())]

    return await asyncio.to_thread(_fetch)


# ─────────────────────────────────────────────────────────────
# Fetch sequentially to prevent WinError 10035 socket exhaustion
# Falls back to mock data if Supabase is unreachable
# ─────────────────────────────────────────────────────────────
async def fetch_all_data() -> dict:
    global _supabase_ok

    # Quick connectivity probe on first call
    if _supabase_ok is None:
        try:
            def _probe():
                client = get_supabase()
                client.table("orders").select("order_id").limit(1).execute()
            await asyncio.to_thread(_probe)
            _supabase_ok = True
            print("[data_agent] Supabase connection OK — using live data.")
        except Exception as e:
            _supabase_ok = False
            print(f"[data_agent] Supabase unreachable ({e}) — using mock data.")

    if not _supabase_ok:
        print("[data_agent] Returning mock data (Supabase unavailable).")
        return get_mock_all_data()

    try:
        timeseries = await fetch_revenue_timeseries()
        cat_rev = await fetch_category_revenue()
        top_prods = await fetch_top_products()
        city_rev = await fetch_city_revenue()
        segments = await fetch_segment_data()
        payments = await fetch_payment_breakdown()
        subcat = await fetch_subcategory_revenue()
        order_status = await fetch_order_status_counts()
        new_users = await fetch_monthly_new_users()

        return {
            "revenue_timeseries": timeseries,
            "category_revenue": cat_rev,
            "top_products": top_prods,
            "city_revenue": city_rev,
            "segment_data": segments,
            "payment_breakdown": payments,
            "subcategory_revenue": subcat,
            "order_status": order_status,
            "monthly_new_users": new_users,
        }
    except Exception as e:
        print(f"[data_agent] Supabase fetch failed mid-way ({e}) — falling back to mock data.")
        _supabase_ok = False
        return get_mock_all_data()
