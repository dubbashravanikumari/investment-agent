# AlphaLens — AI Investment Research Agent

> AI-powered investment research. Enter any company, get an analyst-grade verdict in under 60 seconds.

---

## Overview

AlphaLens is an AI investment research agent built with **Next.js**, **LangGraph.js**, and **Gemini 1.5 Flash**.

You type a company name. The agent spins up a **6-node LangGraph pipeline**, researches the company across multiple dimensions (profile, financials, sentiment, competition, risk), and delivers a structured verdict:

- **INVEST** — strong buy signal
- **WATCH** — promising but needs monitoring
- **PASS** — not recommended

The UI streams live progress as each research node completes, then renders a full report card with scores, pros/cons, confidence level, and a contrarian analyst note.

---

## How to Run

### 1. Prerequisites
- Node.js 18+
- A free Gemini API key from https://aistudio.google.com/app/apikey

### 2. Install
```bash
npm install
```

### 3. Set up environment
```bash
cp .env.local.example .env.local
# Edit .env.local and paste your Gemini API key
```

`.env.local`:
```
GEMINI_API_KEY=your_key_here
```

### 4. Run
```bash
npm run dev
# Open http://localhost:3000
```

### 5. Deploy to Vercel (bonus)
```bash
npm install -g vercel
vercel
# Add GEMINI_API_KEY in Vercel project settings → Environment Variables
```

---

## How It Works

### Architecture

```
User Input (Company Name)
         │
         ▼
   Next.js API Route (/api/analyze)
         │
         ▼
   LangGraph Pipeline (6 nodes, sequential)
         │
    ┌────┴──────────────────────────────────┐
    │                                       │
    ▼                                       │
[Node 1] Company Profile                   │ SSE Stream
    ▼      → Business model, scale         │ (live progress
[Node 2] Financial Analysis                │  to frontend)
    ▼      → Revenue, margins, metrics     │
[Node 3] News & Sentiment                  │
    ▼      → Developments, perception      │
[Node 4] Competitive Analysis              │
    ▼      → Moat, competitors, TAM        │
[Node 5] Risk Analysis                     │
    ▼      → Business/macro/execution      │
[Node 6] Investment Verdict                │
           → Structured JSON verdict       │
                                           │
         ▼                                 │
   Frontend renders report card ◄──────────┘
```

### Key Technologies
- **LangGraph.js** — Manages the stateful, multi-step agent graph. Each node reads from and writes to a shared `AgentState`, passing context forward.
- **Gemini 1.5 Flash** — LLM powering each research node. Different system prompts tune each node for its job (analyst, risk officer, CIO).
- **Server-Sent Events (SSE)** — API route streams progress events to the frontend as each node completes.
- **Next.js App Router** — Full-stack in one repo.

### LangGraph State
```typescript
AgentState = {
  company: string
  steps: string[]             // accumulated log
  companyProfile: string      // Node 1 output
  financialData: string       // Node 2 output
  newsAndSentiment: string    // Node 3 output
  competitiveAnalysis: string // Node 4 output
  riskAnalysis: string        // Node 5 output
  verdict: VerdictResult      // Node 6 output (structured JSON)
}
```

---

## Key Decisions & Trade-offs

| Decision | Rationale |
|---|---|
| LangGraph over a single prompt | Multi-node graph = real agent architecture. Each node has a focused persona and task. |
| Gemini 1.5 Flash | Free tier, fast, good instruction-following for research synthesis. |
| Sequential graph | Later nodes need earlier context. Verdict node needs all prior research. |
| SSE streaming | Users see live progress vs. blank spinner — critical UX for 30-60s operations. |
| JSON verdict from LLM | Enables score bars, pros/cons UI. Better than parsing unstructured text. |
| No vector DB / RAG | Gemini's training covers major companies well; Tavily integration noted as improvement. |

### What I left out
- Real-time financial data (Yahoo Finance API) — would improve accuracy; excluded for single-key setup
- Tavily web search — live news; excluded to keep zero-cost setup
- Caching — same company hit twice calls LLM twice; Redis would fix this

---

## Example Runs

### Apple → INVEST (85% confidence)
- Financial: 9/10 | Moat: 10/10 | Risk: 2/10
- Pros: Ecosystem lock-in, services diversification, pristine balance sheet
- Cons: China revenue concentration, regulatory scrutiny

### Zepto → WATCH (58% confidence)
- Financial: 5/10 | Growth: 9/10 | Risk: 7/10
- Pros: Explosive GMV growth, strong 10-min delivery execution
- Cons: Hypercompetitive market, thin margins, cash burn

### WeWork → PASS (90% confidence)
- Financial: 1/10 | Moat: 2/10 | Risk: 10/10
- Pros: Global footprint, brand recognition
- Cons: Bankruptcy 2023, broken unit economics, no moat

---

## What I Would Improve With More Time

1. **Live web search** — Tavily/Serper for real recent news
2. **Real financial data** — Yahoo Finance for public company P&L and ratios
3. **Parallel nodes** — Profile + News could run in parallel, cutting latency ~30%
4. **Company comparison** — "INVEST in A or B?" head-to-head mode
5. **PDF export** — Downloadable one-page investment memo
6. **Result history** — Save past analyses
7. **Better private company handling** — Detect and adjust prompts for unknown companies

---

## Project Structure

```
investment-agent/
├── app/
│   ├── api/analyze/route.ts   # SSE streaming API endpoint
│   ├── page.tsx               # Main UI
│   ├── layout.tsx             # Root layout
│   └── globals.css            # Tailwind + animations
├── lib/
│   └── agent.ts               # LangGraph agent (6 nodes)
├── .env.local.example
├── next.config.js
├── tailwind.config.js
└── package.json
```

*Built with LangGraph.js + Gemini 1.5 Flash + Next.js · Not financial advice*
