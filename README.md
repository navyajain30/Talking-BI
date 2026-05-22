# Talking BI

**Your data speaks. You listen.**

A production-grade, AI-powered Business Intelligence platform with voice narration, multi-agent analysis, real-time data insights, floating chat, chart drill-down, PDF export, and AI load narration.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), CSS Modules, Recharts |
| Backend | Python 3.11 + FastAPI (fully async) |
| AI | LangChain + LangGraph, Groq (LLaMA 3.3 70B + LLaMA 3.1 8B) |
| Database | Supabase (PostgreSQL) |
| Voice | Web Speech API (built-in, free) |
| PDF Export | html2canvas + jsPDF |

---

## Project Structure

```
talking-bi/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + all endpoints
│   │   ├── config.py            # Groq client + model names
│   │   ├── agents/
│   │   │   ├── data_agent.py    # 9 async Supabase fetch functions
│   │   │   ├── kpi_agent.py     # KPI computation from live data
│   │   │   ├── chart_decision_agent.py  # Groq decides chart types
│   │   │   ├── insight_agent.py # Groq generates 5 insights
│   │   │   ├── layout_agent.py  # CSS Grid layout calculator
│   │   │   └── conversation_agent.py   # LangGraph StateGraph chat
│   │   └── tools/
│   │       └── supabase_tool.py # Supabase client singleton
│   ├── .env                     # ← fill in your keys
│   └── requirements.txt
│
└── frontend/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx             # Landing page
    │   ├── configure/page.tsx   # Configure dashboard
    │   └── dashboard/page.tsx   # Live BI dashboard (with AI narration)
    ├── components/
    │   ├── Navbar/              # + Export Report button (PDF)
    │   ├── KPICard/             # Sparkline + trend badge
    │   ├── ChartCard/           # 7 chart types + voice hover + drill-down click
    │   ├── ChartDrillModal/     # [NEW] Full chart modal + table + CSV + AI analysis
    │   ├── InsightPanel/        # AI insights + severity badges (CRITICAL/HEALTHY/WATCH)
    │   ├── FloatingChatOrb/     # [NEW] Fixed bottom-right chat orb + slide-up modal
    │   ├── VoiceToggle/         # Global voice context
    │   └── DashboardGrid/       # CSS Grid layout engine
    ├── utils/
    │   └── exportPDF.ts         # [NEW] html2canvas + jsPDF export utility
    └── styles/globals.css
```

---

## Setup

### 1. Fill in `.env`
```
# backend/.env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_anon_key
GROQ_API_KEY=gsk_...
```

### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:3000
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | DB connectivity check |
| POST | `/api/generate` | Generate full dashboard (cached 5 min) |
| POST | `/api/chat` | Conversational BI query |
| GET | `/api/drilldown?chart_type=&metric=` | [NEW] Groq 3-sentence chart analysis (cached 10 min) |

---

## AI Agents

| Agent | Model | Role |
|-------|-------|------|
| data_agent | — | Fetches live data from Supabase |
| kpi_agent | — | Computes KPI metrics |
| chart_decision_agent | LLaMA 3.3 70B | Decides best chart types |
| insight_agent | LLaMA 3.3 70B | Generates business insights |
| layout_agent | — | Calculates CSS Grid layout |
| conversation_agent | LLaMA 3.1 8B | LangGraph chat (< 2s) + drilldown analysis |

---

## Database Schema

```sql
users       (user_id, name, email, city, country, signup_date, segment)
products    (product_id, product_name, category, sub_category, price)
orders      (order_id, user_id, order_date, status)
order_items (item_id, order_id, product_id, quantity, revenue)
payments    (payment_id, order_id, payment_method, payment_status, payment_date)
```

---

## Features

### 🔮 Floating Chat Orb
- Fixed bottom-right pulsing orb replaces the old side panel
- Click to open a slide-up modal with full chat history, suggestion chips, mic input, and send
- All `/api/chat` logic and voice narration preserved

### 🏷️ Insight Severity Badges
- Every insight card is classified client-side by keyword matching:
  - `cancel / drop / decrease / low` → **🔴 CRITICAL** (red left border)
  - `growth / increase / high / top` → **🟢 HEALTHY** (green left border)
  - default → **🟡 WATCH** (amber left border)
- Pill badge shown top-right of each card

### 📊 Chart Drill-Down Modal
- Click any chart card to expand it into a full-screen modal
- Modal contains: enlarged chart, AI-generated 3-sentence analysis, raw data table, CSV download
- Analysis served from `GET /api/drilldown` — Groq-powered, cached 10 min per chart type + metric

### 📄 PDF Export
- **Export Report** button in the Navbar
- Captures KPI cards + all charts + insight panel using html2canvas + jsPDF
- Dark-themed, paginated PDF — filename: `TalkingBI_Report_<date>.pdf`

### 🔊 AI Load Narration
- After dashboard loads, if Voice Mode is ON, a greeting is spoken once:
  > *"Good evening. Your revenue is ₹X, up Y%. Here are 3 things to watch: ..."*
- Built from live KPI data, uses existing Web Speech API
- Fires once per page load; skipped if Voice Mode is off

---

## Voice Features

- **Voice Mode toggle** in navbar (global Web Speech API)
- **AI Load Narration** — greeting spoken once on dashboard load with live KPI data
- **Chart hover narration** — hover any chart to hear AI description
- **Insight read-aloud** — click button on each insight card
- **Auto-narrate** — new chat replies spoken automatically when voice is on
- **Mic input** — 🎙️ button converts speech to text in the chat orb

---

*Zero mock data. Everything from live Supabase.*
