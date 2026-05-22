import sys
import asyncio
import json

sys.path.append(".")
from app.agents.data_agent import fetch_all_data

async def main():
    data = await fetch_all_data()
    length = len(json.dumps(data))
    print(f"Data Payload Size: {length} bytes")
    
if __name__ == "__main__":
    asyncio.run(main())
