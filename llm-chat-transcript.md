# LLM Chat Transcript — AlphaLens Build Session

> This file documents the AI-assisted development process for AlphaLens.
> Conversations with Claude (Anthropic) were used throughout the build.

---

## Session 1 — Architecture Planning

**Me:** I need to build an AI Investment Research Agent for an internship assignment. It takes a company name, researches it, and gives an invest/pass verdict. Stack is React/Next.js + LangChain.js/LangGraph.js. What's the best architecture?

**Claude:** For a proper agent (not just a single prompt), I'd use LangGraph's StateGraph with sequential specialist nodes — each node has its own focused system prompt acting as a different analyst persona...

[Recommended 6-node architecture: Profile → Financials → Sentiment → Competition → Risks → Verdict]

**Me:** Why sequential instead of parallel?

**Claude:** Nodes 2+ benefit from context from prior nodes. The financials analysis is better when it already knows the business model. The verdict is dramatically better when it has all 5 research outputs in context. Trade-off is speed (~60s vs ~20s), but quality wins for an assignment submission...

---

## Session 2 — LangGraph State Design

**Me:** How do I design the LangGraph state so each node can read previous nodes' outputs?

**Claude:** Use `Annotation.Root` with individual string fields for each research output. The key insight is that each node returns only the fields it updates — LangGraph merges them into shared state automatically...

```typescript
const AgentState = Annotation.Root({
  company: Annotation<string>(),
  companyProfile: Annotation<string>(),
  financialData: Annotation<string>(),
  // ... etc
});
```

**Me:** What about the verdict field — it's not a string, it's a structured object?

**Claude:** Use a custom reducer that just takes the latest value. For nullable types you also need to provide a default...

---

## Session 3 — Gemini vs OpenAI Decision

**Me:** I only have a Gemini API key (free). Will LangChain.js work well with Gemini for structured JSON output?

**Claude:** Yes — `@langchain/google-genai` with `gemini-1.5-flash` works well. For structured JSON, the most reliable approach is: (1) system prompt saying "respond ONLY with valid JSON", (2) strip any markdown fences from the response, (3) JSON.parse with a fallback. Gemini Flash occasionally wraps output in backticks despite instructions, so always strip...

---

## Session 4 — Streaming Architecture

**Me:** How do I stream the agent's progress to the frontend as it runs each node?

**Claude:** Use Server-Sent Events (SSE) — perfect for one-way server→client streaming without WebSocket complexity. In Next.js App Router, return a `ReadableStream` with `Content-Type: text/event-stream`. On the frontend, read the response body as a stream and parse each `data:` line...

---

## Session 5 — UI Design

**Me:** What UI design would make this stand out for an internship evaluation?

**Claude:** Financial terminal aesthetic — dark background, monospace accents, green/red verdict colors. Key elements that differentiate:
1. Live progress tracker showing each agent node completing in real-time
2. Score bars that animate in on result (CSS `@keyframes growBar`)
3. Collapsible "raw research" section showing the full agent output per node
4. Contrarian "analyst note" as a distinct UI element — evaluators will notice this

Avoid generic card-with-chart templates. The live node-by-node progress is the signature element — it shows the architecture visually...

---

## Session 6 — TypeScript Fixes

**Me:** Getting type errors: LucideIcon `size` prop type mismatch, and LangGraph Annotation for nullable verdict field needs a `value` reducer.

**Claude:** Two fixes:
1. Import `LucideIcon` type from lucide-react and use it directly instead of `React.ComponentType<{size?: number}>`
2. Annotation for non-primitive types requires an explicit `reducer` alongside `default` — use `reducer: (_a, b) => b` for last-write-wins...

---

*End of transcript. Total build time: ~4 hours with AI assistance.*
