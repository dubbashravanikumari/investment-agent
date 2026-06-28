"use client";

import { useState, useRef, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Eye,
  Search,
  Zap,
  Shield,
  BarChart3,
  Target,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import type { VerdictResult, AgentProgress } from "@/lib/agent";

// ── Types ──────────────────────────────────────────────────────────────────────
interface RawResearch {
  companyProfile: string;
  financialData: string;
  newsAndSentiment: string;
  competitiveAnalysis: string;
  riskAnalysis: string;
}

type AppState = "idle" | "loading" | "done" | "error";

const EXAMPLE_COMPANIES = [
  "Apple", "Zepto", "Zomato", "Tesla", "Stripe", "OpenAI", "Reliance Industries",
];

// ── Verdict Config ─────────────────────────────────────────────────────────────
const VERDICT_CONFIG: Record<
  "INVEST" | "PASS" | "WATCH",
  {
    color: string;
    bg: string;
    border: string;
    glow: string;
    icon: LucideIcon;
    label: string;
    tagline: string;
  }
> = {
  INVEST: {
    color: "text-invest",
    bg: "bg-invest/10",
    border: "border-invest/30",
    glow: "glow-invest",
    icon: TrendingUp,
    label: "INVEST",
    tagline: "Strong buy signal",
  },
  PASS: {
    color: "text-pass",
    bg: "bg-pass/10",
    border: "border-pass/30",
    glow: "glow-pass",
    icon: TrendingDown,
    label: "PASS",
    tagline: "Not recommended",
  },
  WATCH: {
    color: "text-caution",
    bg: "bg-caution/10",
    border: "border-caution/30",
    glow: "glow-watch",
    icon: Eye,
    label: "WATCH",
    tagline: "Monitor closely",
  },
};

const SCORE_LABELS: Record<string, { label: string; icon: LucideIcon }> = {
  financial: { label: "Financials", icon: BarChart3 },
  growth: { label: "Growth", icon: TrendingUp },
  moat: { label: "Moat", icon: Shield },
  management: { label: "Management", icon: Target },
  risk: { label: "Risk", icon: AlertCircle },
};

// ── Score Bar ──────────────────────────────────────────────────────────────────
function ScoreBar({
  label,
  score,
  icon: Icon,
  delay = 0,
  invert = false,
}: {
  label: string;
  score: number;
  icon: LucideIcon;
  delay?: number;
  invert?: boolean;
}) {
  const pct = score * 10;
  const color =
    invert
      ? score <= 4
        ? "bg-invest"
        : score <= 6
        ? "bg-caution"
        : "bg-pass"
      : score >= 7
      ? "bg-invest"
      : score >= 5
      ? "bg-caution"
      : "bg-pass";

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 w-32 shrink-0">
        <Icon size={14} className="text-subtle" />
        <span className="text-sm text-subtle font-body">{label}</span>
      </div>
      <div className="flex-1 h-1.5 bg-muted/40 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full score-bar ${color}`}
          style={
            {
              "--score-width": `${pct}%`,
              "--delay": `${delay}s`,
            } as React.CSSProperties
          }
        />
      </div>
      <span className="text-sm font-mono text-bright w-8 text-right">
        {score}/10
      </span>
    </div>
  );
}

// ── Loading Steps ──────────────────────────────────────────────────────────────
function LoadingSteps({ steps, company }: { steps: string[]; company: string }) {
  const stepDefs = [
    "🔍 Researching company profile...",
    "📊 Analyzing financials & metrics...",
    "📰 Scanning news & market sentiment...",
    "⚔️ Mapping competitive landscape...",
    "⚠️ Evaluating investment risks...",
    "🧠 Generating investment verdict...",
  ];

  return (
    <div className="w-full max-w-lg mx-auto animate-fade-in">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-accent/10 border border-accent/20 rounded-full mb-4">
          <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          <span className="text-xs text-accent font-mono uppercase tracking-widest">
            Agent Running
          </span>
        </div>
        <h2 className="text-2xl font-display font-semibold text-bright">
          Researching <span className="text-accent">{company}</span>
        </h2>
        <p className="text-subtle text-sm mt-1">
          AI agent working through 6 research nodes
        </p>
      </div>

      <div className="space-y-3">
        {stepDefs.map((step, i) => {
          const done = steps.some((s) => s.includes(step.slice(2, 12)));
          const active = steps.length === i;

          return (
            <div
              key={i}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-all duration-500 ${
                done
                  ? "bg-invest/5 border-invest/20 opacity-100"
                  : active
                  ? "bg-accent/5 border-accent/20 opacity-100"
                  : "bg-panel border-border opacity-40"
              }`}
            >
              {done ? (
                <div className="w-5 h-5 rounded-full bg-invest/20 flex items-center justify-center shrink-0">
                  <span className="text-invest text-xs">✓</span>
                </div>
              ) : active ? (
                <div className="w-5 h-5 rounded-full border border-accent shrink-0 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border border-border shrink-0" />
              )}
              <span
                className={`text-sm font-body ${
                  done ? "text-text" : active ? "text-bright" : "text-muted"
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Result Card ────────────────────────────────────────────────────────────────
function ResultCard({
  verdict,
  company,
  rawData,
  onReset,
}: {
  verdict: VerdictResult;
  company: string;
  rawData?: RawResearch;
  onReset: () => void;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const [activeTab, setActiveTab] = useState<keyof RawResearch>("companyProfile");

  const cfg = VERDICT_CONFIG[verdict.decision];
  const VerdictIcon = cfg.icon;

  const confidenceColor =
    verdict.confidence >= 70
      ? "text-invest"
      : verdict.confidence >= 50
      ? "text-caution"
      : "text-pass";

  const rawTabs: { key: keyof RawResearch; label: string }[] = [
    { key: "companyProfile", label: "Profile" },
    { key: "financialData", label: "Financials" },
    { key: "newsAndSentiment", label: "Sentiment" },
    { key: "competitiveAnalysis", label: "Competition" },
    { key: "riskAnalysis", label: "Risks" },
  ];

  return (
    <div className="w-full max-w-2xl mx-auto animate-slide-up space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onReset}
          className="flex items-center gap-2 text-subtle hover:text-text transition-colors text-sm"
        >
          <RefreshCw size={14} />
          New research
        </button>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-invest" />
          <span className="text-xs text-subtle font-mono">Analysis complete</span>
        </div>
      </div>

      {/* Main verdict card */}
      <div
        className={`rounded-2xl border p-6 ${cfg.bg} ${cfg.border} ${cfg.glow} transition-all`}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs text-subtle font-mono uppercase tracking-widest mb-1">
              Investment Research
            </p>
            <h2 className="text-2xl font-display font-bold text-bright">
              {company}
            </h2>
          </div>
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-xl ${cfg.bg} border ${cfg.border}`}
          >
            <VerdictIcon size={18} className={cfg.color} />
            <span className={`font-display font-bold text-lg ${cfg.color}`}>
              {cfg.label}
            </span>
          </div>
        </div>

        {/* Tagline + confidence */}
        <div className="flex items-center gap-3 mb-5">
          <span className={`text-sm ${cfg.color}`}>{cfg.tagline}</span>
          <span className="text-border">·</span>
          <span className={`text-sm font-mono ${confidenceColor}`}>
            {verdict.confidence}% confidence
          </span>
          <span className="text-border">·</span>
          <span className="text-sm text-subtle">{verdict.targetHorizon}</span>
        </div>

        {/* Summary */}
        <p className="text-text text-sm leading-relaxed border-t border-border/50 pt-4">
          {verdict.summary}
        </p>
      </div>

      {/* Scores */}
      <div className="rounded-2xl border border-border bg-panel p-5 space-y-3">
        <h3 className="text-xs font-mono text-subtle uppercase tracking-widest mb-4">
          Research Scores
        </h3>
        {Object.entries(verdict.scores).map(([key, score], i) => {
          const meta = SCORE_LABELS[key as keyof typeof SCORE_LABELS];
          return (
            <ScoreBar
              key={key}
              label={meta.label}
              score={score}
              icon={meta.icon}
              delay={i * 0.1}
              invert={key === "risk"}
            />
          );
        })}
      </div>

      {/* Pros / Cons */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-invest/20 bg-invest/5 p-4">
          <h3 className="text-xs font-mono text-invest uppercase tracking-widest mb-3">
            Strengths
          </h3>
          <ul className="space-y-2">
            {verdict.pros.map((pro, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-text">
                <span className="text-invest mt-0.5 shrink-0">+</span>
                {pro}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-pass/20 bg-pass/5 p-4">
          <h3 className="text-xs font-mono text-pass uppercase tracking-widest mb-3">
            Concerns
          </h3>
          <ul className="space-y-2">
            {verdict.cons.map((con, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-text">
                <span className="text-pass mt-0.5 shrink-0">−</span>
                {con}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Analyst Note */}
      <div className="rounded-2xl border border-accent/20 bg-accent/5 p-4">
        <h3 className="text-xs font-mono text-accent uppercase tracking-widest mb-2">
          Analyst Note
        </h3>
        <p className="text-sm text-text leading-relaxed italic">
          "{verdict.analystNote}"
        </p>
      </div>

      {/* Raw Research Toggle */}
      {rawData && (
        <div className="rounded-2xl border border-border bg-panel overflow-hidden">
          <button
            onClick={() => setShowRaw(!showRaw)}
            className="w-full flex items-center justify-between p-4 hover:bg-surface transition-colors"
          >
            <div className="flex items-center gap-2">
              <Search size={14} className="text-subtle" />
              <span className="text-sm text-subtle font-mono">
                Raw research data
              </span>
            </div>
            {showRaw ? (
              <ChevronUp size={14} className="text-subtle" />
            ) : (
              <ChevronDown size={14} className="text-subtle" />
            )}
          </button>

          {showRaw && (
            <div className="border-t border-border">
              {/* Tabs */}
              <div className="flex border-b border-border overflow-x-auto">
                {rawTabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-2.5 text-xs font-mono whitespace-nowrap transition-colors ${
                      activeTab === tab.key
                        ? "text-accent border-b-2 border-accent bg-accent/5"
                        : "text-subtle hover:text-text"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="p-4 max-h-64 overflow-y-auto">
                <p className="text-xs text-text leading-relaxed font-body whitespace-pre-wrap">
                  {rawData[activeTab]}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function Home() {
  const [company, setCompany] = useState("");
  const [appState, setAppState] = useState<AppState>("idle");
  const [steps, setSteps] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<VerdictResult | null>(null);
  const [rawData, setRawData] = useState<RawResearch | undefined>();
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (appState === "idle") inputRef.current?.focus();
  }, [appState]);

  const handleAnalyze = async (companyName?: string) => {
    const name = companyName || company.trim();
    if (!name) return;

    setCompany(name);
    setAppState("loading");
    setSteps([]);
    setVerdict(null);
    setError("");
    setRawData(undefined);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: name }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Analysis failed");
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event: AgentProgress = JSON.parse(line.slice(6));
            if (event.type === "step" && event.step) {
              setSteps((prev) => [...prev, event.step!]);
            } else if (event.type === "result" && event.data) {
              setVerdict(event.data);
              setRawData(event.rawData);
              setAppState("done");
            } else if (event.type === "error") {
              throw new Error(event.error);
            }
          } catch (parseErr) {
            // skip malformed SSE lines
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setAppState("error");
    }
  };

  const handleReset = () => {
    setAppState("idle");
    setCompany("");
    setVerdict(null);
    setSteps([]);
    setError("");
  };

  return (
    <main className="min-h-screen bg-ink flex flex-col">
      {/* Nav */}
      <nav className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
            <Zap size={14} className="text-white" />
          </div>
          <span className="font-display font-semibold text-bright text-sm">
            AlphaLens
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-invest animate-pulse-slow" />
          <span className="text-xs text-subtle font-mono">
            Powered by Gemini + LangGraph
          </span>
        </div>
      </nav>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        {appState === "idle" && (
          <div className="w-full max-w-2xl animate-fade-in">
            {/* Hero */}
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-accent/10 border border-accent/20 rounded-full mb-6">
                <Zap size={12} className="text-accent" />
                <span className="text-xs text-accent font-mono uppercase tracking-widest">
                  AI Investment Research Agent
                </span>
              </div>
              <h1 className="text-5xl font-display font-bold text-bright leading-tight mb-4">
                Should you
                <br />
                <span className="text-accent">invest</span> or{" "}
                <span className="text-pass">pass</span>?
              </h1>
              <p className="text-subtle text-lg max-w-md mx-auto">
                Enter any company. Our AI agent runs 6 research nodes and delivers
                an analyst-grade verdict in under a minute.
              </p>
            </div>

            {/* Input */}
            <div className="relative mb-4">
              <Search
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                ref={inputRef}
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                placeholder="Enter company name (e.g. Tesla, Zomato, Stripe)"
                className="w-full bg-panel border border-border rounded-xl pl-10 pr-4 py-4 text-bright placeholder:text-muted outline-none focus:border-accent/50 focus:bg-surface transition-all font-body text-sm"
              />
              <button
                onClick={() => handleAnalyze()}
                disabled={!company.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-display font-medium hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Analyze
                <ArrowRight size={14} />
              </button>
            </div>

            {/* Examples */}
            <div className="flex flex-wrap gap-2 justify-center">
              {EXAMPLE_COMPANIES.map((c) => (
                <button
                  key={c}
                  onClick={() => handleAnalyze(c)}
                  className="px-3 py-1.5 text-xs text-subtle border border-border rounded-full hover:border-accent/40 hover:text-text transition-all font-body"
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Feature hints */}
            <div className="grid grid-cols-3 gap-3 mt-12">
              {[
                {
                  icon: BarChart3,
                  title: "6-Node Research",
                  desc: "Profile → Financials → Sentiment → Competition → Risks → Verdict",
                },
                {
                  icon: Shield,
                  title: "Structured Verdict",
                  desc: "INVEST / PASS / WATCH with confidence score and reasoning",
                },
                {
                  icon: Target,
                  title: "Analyst-Grade",
                  desc: "Pros, cons, score breakdown, and a contrarian analyst note",
                },
              ].map((f) => (
                <div
                  key={f.title}
                  className="bg-panel border border-border rounded-xl p-4"
                >
                  <f.icon size={16} className="text-accent mb-2" />
                  <p className="text-xs font-display font-semibold text-bright mb-1">
                    {f.title}
                  </p>
                  <p className="text-xs text-subtle leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {appState === "loading" && (
          <LoadingSteps steps={steps} company={company} />
        )}

        {appState === "done" && verdict && (
          <ResultCard
            verdict={verdict}
            company={company}
            rawData={rawData}
            onReset={handleReset}
          />
        )}

        {appState === "error" && (
          <div className="w-full max-w-md mx-auto text-center animate-fade-in">
            <div className="w-12 h-12 rounded-full bg-pass/10 border border-pass/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={20} className="text-pass" />
            </div>
            <h3 className="text-bright font-display font-semibold mb-2">
              Analysis failed
            </h3>
            <p className="text-subtle text-sm mb-6">{error}</p>
            <button
              onClick={handleReset}
              className="px-6 py-3 bg-panel border border-border rounded-xl text-text hover:border-accent/40 transition-all text-sm"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-4 text-center">
        <p className="text-xs text-muted font-mono">
          AlphaLens · AI research only — not financial advice · Built with
          LangGraph.js + Gemini
        </p>
      </footer>
    </main>
  );
}
