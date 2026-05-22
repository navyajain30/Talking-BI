import asyncio
from supabase import create_client, Client
from app.config import SUPABASE_URL, SUPABASE_KEY

_client: Client | None = None

def get_supabase() -> Client:
    global _client
    if _client is None:
        if not SUPABASE_URL or not SUPABASE_KEY:
            raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set in .env")
        _client = create_client(SUPABASE_URL, SUPABASE_KEY)
    return _client

def _check_tables() -> dict:
    """Sync helper: probe each table."""
    client = get_supabase()
    results = {}
    for table in ["users", "products", "orders", "order_items", "payments"]:
        try:
            res = client.table(table).select("*").limit(1).execute()
            results[table] = {"status": "ok", "sample_rows": len(res.data)}
        except Exception as e:
            results[table] = {"status": "error", "error": str(e)}
    return results

async def test_connection() -> dict:
    """Async-safe connectivity test — runs sync calls in a thread."""
    return await asyncio.to_thread(_check_tables)
