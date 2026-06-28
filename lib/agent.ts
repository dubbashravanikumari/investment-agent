import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { StateGraph, END, START } from "@langchain/langgraph";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

// ── Agent State ────────────────────────────────────────────────────────────────
const AgentState = Annotation.Root({
  company: Annotation<string>(),
  steps: Annotation<string[]>({
    reducer: (a, b) => [...a, ...b],
    default: () => [],
  }),
  companyProfile: Annotation<string>(),
  financialData: Annotation<string>(),
  newsAndSentiment: Annotation<string>(),
  competitiveAnalysis: Annotation<string>(),
  riskAnalysis: Annotation<string>(),
  verdict: Annotation<VerdictResult | null>({
    reducer: (_a, b) => b,
    default: () => null,
  }),
  error: Annotation<string>(),
});

export interface VerdictResult {
  decision: "INVEST" | "PASS" | "WATCH";
  confidence: number; // 0-100
  summary: string;
  scores: {
    financial: number;
    growth: number;
    moat: number;
    management: number;
    risk: number;
  };
  pros: string[];
  cons: string[];
  targetHorizon: string;
  analystNote: string;
}

export interface AgentProgress {
  type: "step" | "result" | "error";
  step?: string;
  data?: VerdictResult;
  error?: string;
  rawData?: {
    companyProfile: string;
    financialData: string;
    newsAndSentiment: string;
    competitiveAnalysis: string;
    riskAnalysis: string;
  };
}

// ── LLM Setup ─────────────────────────────────────────────────────────────────
function getLLM() {
  return new ChatGoogleGenerativeAI({
    model: "gemini-1.5-flash",
    apiKey: process.env.GEMINI_API_KEY!,
    temperature: 0.3,
    maxOutputTokens: 2048,
  });
}

async function askGemini(system: string, user: string): Promise<string> {
  const llm = getLLM();
  const response = await llm.invoke([
    new SystemMessage(system),
    new HumanMessage(user),
  ]);
  return response.content as string;
}

// ── Node 1: Company Profile ────────────────────────────────────────────────────
async function researchCompanyProfile(state: typeof AgentState.State) {
  const profile = await askGemini(
    `You are a senior equity research analyst. Provide a comprehensive company profile based on your training knowledge. 
     Be specific, factual, and detailed. Include founding year, headquarters, business model, products/services, 
     revenue model, key markets, and current scale. If the company is not well known or doesn't exist, clearly state that.`,
    `Research and provide a detailed company profile for: ${state.company}
     
     Cover:
     1. Business overview and core products/services
     2. Revenue model and monetization
     3. Key markets and customer segments
     4. Company size (employees, revenue range if known)
     5. Geographic presence
     6. Recent major developments or milestones`
  );

  return {
    companyProfile: profile,
    steps: [`✅ Company profile researched for ${state.company}`],
  };
}

// ── Node 2: Financial Analysis ─────────────────────────────────────────────────
async function analyzeFinancials(state: typeof AgentState.State) {
  const financial = await askGemini(
    `You are a CFA-certified financial analyst specializing in equity research. 
     Analyze financial performance based on publicly available knowledge. 
     Be specific about numbers where known, use ranges where uncertain. 
     Always indicate if data is estimated or approximate.`,
    `Analyze the financial health of ${state.company}.
     
     Context about the company: ${state.companyProfile}
     
     Assess:
     1. Revenue trajectory and growth rate (past 2-3 years if known)
     2. Profitability status (profitable, path to profitability, or burning cash)
     3. Key financial metrics (P/E ratio, revenue multiples, margins if known)
     4. Balance sheet strength (cash position, debt levels)
     5. Unit economics (if applicable — CAC, LTV, etc.)
     6. Recent funding rounds or IPO status (for private companies)
     7. Overall financial health score rationale`
  );

  return {
    financialData: financial,
    steps: ["✅ Financial analysis completed"],
  };
}

// ── Node 3: News & Sentiment ───────────────────────────────────────────────────
async function analyzeNewsSentiment(state: typeof AgentState.State) {
  const news = await askGemini(
    `You are a market intelligence analyst tracking news, regulatory changes, and market sentiment. 
     Synthesize recent developments, controversies, and market perception based on your knowledge.
     Be balanced — cover both positive and negative developments.`,
    `Analyze recent news, sentiment, and market perception for ${state.company}.
     
     Context: ${state.companyProfile}
     
     Cover:
     1. Recent major news (product launches, partnerships, controversies)
     2. Regulatory environment and any legal issues
     3. Leadership changes or management quality signals
     4. Market/analyst sentiment (bullish, bearish, mixed)
     5. Social media and public perception
     6. Any recent ESG or governance concerns
     7. Industry tailwinds or headwinds affecting the company`
  );

  return {
    newsAndSentiment: news,
    steps: ["✅ News & sentiment analysis completed"],
  };
}

// ── Node 4: Competitive Analysis ───────────────────────────────────────────────
async function analyzeCompetition(state: typeof AgentState.State) {
  const competitive = await askGemini(
    `You are a strategy consultant specializing in competitive intelligence. 
     Analyze market positioning, competitive advantages, and industry dynamics.`,
    `Conduct a competitive analysis for ${state.company}.
     
     Context: ${state.companyProfile}
     
     Analyze:
     1. Top 3-5 direct competitors and relative positioning
     2. Competitive moat (network effects, switching costs, IP, brand, scale)
     3. Market share and growth trajectory vs. competitors
     4. Differentiation and unique value proposition
     5. Barriers to entry protecting the business
     6. Disruption risk (from new entrants or technology shifts)
     7. Industry growth rate and TAM (Total Addressable Market)`
  );

  return {
    competitiveAnalysis: competitive,
    steps: ["✅ Competitive analysis completed"],
  };
}

// ── Node 5: Risk Analysis ──────────────────────────────────────────────────────
async function analyzeRisks(state: typeof AgentState.State) {
  const risks = await askGemini(
    `You are a risk analyst at a hedge fund. Identify and quantify investment risks objectively.
     Be direct about downside scenarios. Do not sugarcoat risks.`,
    `Identify key investment risks for ${state.company}.
     
     Context:
     - Profile: ${state.companyProfile}
     - Financials: ${state.financialData}
     - Competitive: ${state.competitiveAnalysis}
     
     Assess:
     1. Business model risks (revenue concentration, customer churn, pricing power)
     2. Macro & market risks (interest rates, recession sensitivity, FX exposure)
     3. Competitive risks (disruption, market share loss)
     4. Regulatory & legal risks
     5. Execution risks (management, scaling challenges)
     6. Technology risks (obsolescence, cybersecurity)
     7. Overall risk rating: LOW / MEDIUM / HIGH / VERY HIGH with justification`
  );

  return {
    riskAnalysis: risks,
    steps: ["✅ Risk analysis completed"],
  };
}

// ── Node 6: Investment Verdict ─────────────────────────────────────────────────
async function generateVerdict(state: typeof AgentState.State) {
  const verdictRaw = await askGemini(
    `You are the Chief Investment Officer of a top-tier investment fund. 
     You synthesize all research into a clear, actionable investment decision.
     You MUST respond with ONLY valid JSON — no markdown, no explanation outside the JSON.`,
    `Based on comprehensive research, generate an investment verdict for ${state.company}.

     RESEARCH SUMMARY:
     === COMPANY PROFILE ===
     ${state.companyProfile}
     
     === FINANCIAL ANALYSIS ===
     ${state.financialData}
     
     === NEWS & SENTIMENT ===
     ${state.newsAndSentiment}
     
     === COMPETITIVE ANALYSIS ===
     ${state.competitiveAnalysis}
     
     === RISK ANALYSIS ===
     ${state.riskAnalysis}

     Return ONLY this JSON structure (no markdown, no backticks, just raw JSON):
     {
       "decision": "INVEST" | "PASS" | "WATCH",
       "confidence": <number 0-100>,
       "summary": "<2-3 sentence executive summary of the investment thesis>",
       "scores": {
         "financial": <0-10>,
         "growth": <0-10>,
         "moat": <0-10>,
         "management": <0-10>,
         "risk": <0-10>
       },
       "pros": ["<pro 1>", "<pro 2>", "<pro 3>"],
       "cons": ["<con 1>", "<con 2>", "<con 3>"],
       "targetHorizon": "<e.g. 3-5 years, short-term speculative, etc.>",
       "analystNote": "<1 unique insight or contrarian observation about this investment>"
     }
     
     DECISION GUIDE:
     - INVEST: Strong fundamentals, clear moat, acceptable risk, good entry opportunity
     - WATCH: Promising but needs monitoring — re-evaluate in 6-12 months  
     - PASS: Too risky, overvalued, weak moat, or better alternatives exist`
  );

  // Parse JSON from Gemini response
  let verdict: VerdictResult;
  try {
    // Strip any accidental markdown fences
    const cleaned = verdictRaw
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();
    verdict = JSON.parse(cleaned);
  } catch {
    // Fallback if JSON parsing fails
    verdict = {
      decision: "WATCH",
      confidence: 50,
      summary: `Analysis completed for ${state.company}. Further research recommended due to data parsing issues.`,
      scores: {
        financial: 5,
        growth: 5,
        moat: 5,
        management: 5,
        risk: 5,
      },
      pros: ["Requires further analysis"],
      cons: ["Insufficient structured data"],
      targetHorizon: "Undetermined",
      analystNote: verdictRaw.slice(0, 200),
    };
  }

  return {
    verdict,
    steps: ["✅ Investment verdict generated"],
  };
}

// ── Build the LangGraph ────────────────────────────────────────────────────────
function buildGraph() {
  const graph = new StateGraph(AgentState)
    .addNode("profile", researchCompanyProfile)
    .addNode("financials", analyzeFinancials)
    .addNode("sentiment", analyzeNewsSentiment)
    .addNode("competition", analyzeCompetition)
    .addNode("risks", analyzeRisks)
    .addNode("verdict", generateVerdict)
    .addEdge(START, "profile")
    .addEdge("profile", "financials")
    .addEdge("financials", "sentiment")
    .addEdge("sentiment", "competition")
    .addEdge("competition", "risks")
    .addEdge("risks", "verdict")
    .addEdge("verdict", END);

  return graph.compile();
}

// ── Streaming Runner ───────────────────────────────────────────────────────────
export async function* runInvestmentAgent(
  company: string
): AsyncGenerator<AgentProgress> {
  const app = buildGraph();

  const stepMessages: Record<string, string> = {
    profile: "🔍 Researching company profile...",
    financials: "📊 Analyzing financials & metrics...",
    sentiment: "📰 Scanning news & market sentiment...",
    competition: "⚔️ Mapping competitive landscape...",
    risks: "⚠️ Evaluating investment risks...",
    verdict: "🧠 Generating investment verdict...",
  };

  let lastState: typeof AgentState.State | null = null;

  try {
    const stream = await app.stream(
      { company, steps: [] },
      { streamMode: "updates" }
    );

    for await (const chunk of stream) {
      const nodeName = Object.keys(chunk)[0];
      const stepMsg = stepMessages[nodeName];

      if (stepMsg) {
        yield { type: "step", step: stepMsg };
      }

      // Keep track of state
      if (chunk[nodeName]) {
        lastState = chunk[nodeName];
      }
    }

    // Emit final result
    if (lastState?.verdict) {
      yield {
        type: "result",
        data: lastState.verdict,
        rawData: {
          companyProfile: lastState.companyProfile || "",
          financialData: lastState.financialData || "",
          newsAndSentiment: lastState.newsAndSentiment || "",
          competitiveAnalysis: lastState.competitiveAnalysis || "",
          riskAnalysis: lastState.riskAnalysis || "",
        },
      };
    }
  } catch (err) {
    yield {
      type: "error",
      error: err instanceof Error ? err.message : "Unknown error occurred",
    };
  }
}
