import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  Server,
  Sparkles,
} from "lucide-react";
import { AiMarkdownRenderer } from "../components/rareui/AiMarkdownRenderer";
import { FluidOrb } from "../components/rareui/FluidOrb";
import { RareSpotlightCard } from "../components/rareui/RareSpotlightCard";
import { Button } from "../components/ui/Button";
import { bopApi, type BackendAiOperation, type BackendAiResult } from "../lib/api";
import { copyToClipboard, downloadText } from "../lib/format";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { playClick, playSuccessChime } from "../lib/sound";
import { useBopStore } from "../stores/useBopStore";
import { useCatalogStore } from "../stores/useCatalogStore";

const ORB_COLORS = ["#FC4C01", "#1A73F2", "#9672D9", "#34C759"];

const SAMPLE_BY_OP: Record<string, string> = {
  summarize:
    "BOP is a privacy-first, open-source utility platform that runs essential everyday tools directly on the user's device and uses a hardened FastAPI backend only for heavier document, image, and AI workflows.",
  translate: "Good morning! Our study group meets in the library at 3 PM to review algorithms.",
  rewrite: "hey just wanted to check if u got my assignment pdf from yesterday thx",
  grammar: "The students was very excited about there final project presentation.",
  "explain-code":
    "def fib(n, memo={}):\n    if n <= 1:\n        return n\n    if n not in memo:\n        memo[n] = fib(n - 1, memo) + fib(n - 2, memo)\n    return memo[n]",
  extract:
    "Meeting notes: Launch date is May 14. Owner: Maya. Budget cap: $2,500. Next review: Tuesday at 10 AM.",
  "email-writer":
    "Asking Professor Chen for a 48-hour extension on Lab 4 due to a family emergency, already completed 80%.",
  "title-generator":
    "An open-source local-first toolbox with 79 utilities for students, developers, and creators.",
  "study-notes":
    "TCP provides reliable, ordered, error-checked delivery using a three-way handshake (SYN, SYN-ACK, ACK) and congestion control. UDP is connectionless with minimal overhead, preferred for real-time video and DNS.",
  "quiz-generator":
    "Mitochondria generate ATP through oxidative phosphorylation. They contain their own circular DNA and double membrane.",
  eli5: "How does public-key cryptography (like RSA or HTTPS) allow two strangers to share secrets over an insecure network?",
  "outline-generator": "The impact of local-first software architecture on user privacy and cloud infrastructure costs.",
};

const AiOperationWorkspace: React.FC<{
  op: BackendAiOperation;
  provider: string;
}> = ({ op, provider }) => {
  const recordRecentTool = useBopStore((s) => s.recordRecentTool);
  const refreshUsage = useCatalogStore((s) => s.refreshUsage);
  const usage = useCatalogStore((s) => s.usage);

  const [text, setText] = useState("");
  const [options, setOptions] = useState<Record<string, string>>({});
  const [orbColor, setOrbColor] = useState("#FC4C01");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BackendAiResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    recordRecentTool(op.operation, "ai-tool");
    setText("");
    setOptions({});
    setResult(null);
    setError(null);
  }, [op.operation, recordRecentTool]);

  const handleRun = async () => {
    if (!text.trim()) {
      setError("Please enter text before running this AI operation.");
      return;
    }
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await bopApi.runAiOperation(op.operation, {
        input_text: text.trim(),
        options,
        consent_third_party_ai: true,
      });
      setResult(res);
      playSuccessChime();
      refreshUsage();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to run AI operation.");
    } finally {
      setLoading(false);
    }
  };

  const optionEntries = Object.entries(op.supported_options || {});

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-neutral-500">
        <Link to="/" className="hover:text-black dark:hover:text-white">Home</Link>
        <ChevronRight size={14} />
        <Link to="/ai-studio" className="hover:text-black dark:hover:text-white">AI Studio</Link>
        <ChevronRight size={14} />
        <span className="text-black dark:text-white font-medium">{op.name}</span>
      </nav>

      <header className="pb-6 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FluidOrb size={62} color={orbColor} active={loading} />
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-[#FC4C01]">
              <Server size={12} />
              <span>PROVIDER: {provider.toUpperCase()}</span>
              <span className="text-neutral-500">·</span>
              <span className="text-neutral-500">[{op.quota_units} UNIT{op.quota_units === 1 ? "" : "S"}]</span>
            </div>
            <h1 className="mt-1 font-runde text-[32px] sm:text-[40px] font-bold leading-tight text-black dark:text-white">
              {op.name}
            </h1>
            <p className="mt-1 text-[14.5px] text-neutral-600 dark:text-neutral-400 max-w-[60ch]">
              {op.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F5F5F7] dark:bg-[#171717] border-apple">
            {ORB_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Set orb color ${c}`}
                onClick={() => {
                  playClick();
                  setOrbColor(c);
                }}
                className={`h-4 w-4 rounded-full cursor-pointer transition-transform ${orbColor === c ? "scale-125 ring-2 ring-white/80" : "opacity-65 hover:opacity-100"
                  }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          {usage && (
            <div className="rounded-full bg-[#F5F5F7] dark:bg-[#171717] border-apple px-3.5 py-1.5 font-mono text-[11.5px] text-neutral-600 dark:text-neutral-300">
              Quota: <span className="text-[#FC4C01]">{usage.ai_quota.remaining}</span>/{usage.ai_quota.limit}
            </div>
          )}
        </div>
      </header>

      <section className="rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-6 sm:p-8 space-y-5">
        {optionEntries.length > 0 && (
          <div className="flex flex-wrap gap-4">
            {optionEntries.map(([key, hint]) => (
              <label key={key} className="flex flex-col gap-1.5 text-[13px] font-medium text-black dark:text-white min-w-[200px]">
                <span className="capitalize">{key.replace(/_/g, " ")}</span>
                <input
                  type="text"
                  value={options[key] || ""}
                  placeholder={hint}
                  onChange={(e) => setOptions((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#1A1A1A] border-apple text-[13.5px] font-normal text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FC4C01]/50"
                />
              </label>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[12px] text-neutral-500">
              INPUT TEXT (MAX {op.max_input_chars.toLocaleString()} CHARS)
            </label>
            {SAMPLE_BY_OP[op.operation] && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setText(SAMPLE_BY_OP[op.operation]);
                }}
                className="text-[12.5px] font-medium text-[#FC4C01] hover:underline cursor-pointer"
              >
                Load sample
              </button>
            )}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            placeholder={`Paste content for ${op.name}...`}
            className="w-full p-4 rounded-2xl bg-white dark:bg-[#1A1A1A] border-apple text-[14.5px] leading-relaxed text-black dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FC4C01]/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={handleRun} disabled={loading}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={15} />}
            {loading ? "Synthesizing..." : `Run ${op.name}`}
          </Button>
          {(text || result) && (
            <Button
              variant="ghost"
              onClick={() => {
                setText("");
                setResult(null);
                setError(null);
              }}
            >
              Reset
            </Button>
          )}
        </div>

        {error && (
          <div role="alert" className="rounded-2xl bg-red-500/10 border border-red-500/25 p-4 flex items-start gap-3 text-[13.5px] text-red-600 dark:text-red-400">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to complete AI request</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="rounded-2xl bg-white dark:bg-[#1A1A1A] border-apple p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[12px] text-neutral-500">
                <span className="font-semibold text-black dark:text-white">RESULT</span> · {result.provider} ({result.model}) · ~{result.usage.estimated_tokens} tokens
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await copyToClipboard(result.output_text);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#FC4C01] hover:underline cursor-pointer"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => downloadText(result.output_text, `bop-ai-${op.operation}.txt`)}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-black dark:text-white hover:text-[#FC4C01] cursor-pointer"
                >
                  <Download size={14} />
                  Download .txt
                </button>
              </div>
            </div>
            <div className="pt-1">
              <AiMarkdownRenderer content={result.output_text} />
            </div>
          </div>
        )}
      </section>

      <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#121212] border-apple px-5 py-4 flex items-start gap-3 text-[13px] text-neutral-600 dark:text-neutral-400">
        <Server size={16} className="text-[#FC4C01] shrink-0 mt-0.5" />
        <p>
          <strong className="text-black dark:text-white">AI processing disclosure:</strong>{" "}
          {op.privacy_disclosure}
        </p>
      </div>
    </div>
  );
};

export const AiStudioPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const aiOperations = useCatalogStore((s) => s.aiOperations);
  const aiProvider = useCatalogStore((s) => s.aiProvider);
  const backendOnline = useCatalogStore((s) => s.backendOnline);
  const usage = useCatalogStore((s) => s.usage);
  const [heroOrbColor, setHeroOrbColor] = useState("#FC4C01");

  const activeOp = slug ? aiOperations.find((o) => o.operation === slug) : undefined;

  usePageSeo({
    title: activeOp
      ? `${activeOp.name} — BOP AI Studio | bop.`
      : `AI Studio — ${aiOperations.length || 12} Live AI Operations | bop.`,
    description:
      activeOp?.description ||
      "Summarize, translate, write emails, proofread grammar, explain code, build study notes, and generate practice quizzes in BOP AI Studio.",
    canonicalPath: activeOp ? `/ai-studio/${activeOp.operation}` : "/ai-studio",
  });

  if (activeOp) {
    return (
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8"
      >
        <AiOperationWorkspace op={activeOp} provider={aiProvider} />

        <section className="mt-12 pt-8 border-t border-black/[0.06] dark:border-white/[0.08]">
          <h2 className="font-runde text-[24px] font-bold text-black dark:text-white mb-4">
            More in AI Studio
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {aiOperations
              .filter((o) => o.operation !== activeOp.operation)
              .slice(0, 4)
              .map((o) => (
                <RareSpotlightCard key={o.operation}>
                  <Link
                    to={`/ai-studio/${o.operation}`}
                    onClick={() => playClick()}
                    className="block p-4"
                  >
                    <p className="text-[14px] font-semibold text-black dark:text-white truncate">
                      {o.name}
                    </p>
                    <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-1">
                      {o.description}
                    </p>
                  </Link>
                </RareSpotlightCard>
              ))}
          </div>
        </section>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-10"
    >
      <section className="rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] uppercase tracking-[0.06em] text-[#FC4C01]">
            <Sparkles size={14} />
            <span>
              [AI STUDIO · {aiOperations.length} LIVE OPERATIONS · {aiProvider}]
            </span>
          </div>
          <h1 className="mt-3 font-runde text-[38px] sm:text-[50px] font-bold leading-[1.03] tracking-tight text-black dark:text-white">
            Calm intelligence for writing, code, and study.
          </h1>
          <p className="mt-3.5 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400 max-w-[56ch]">
            Every operation runs through BOP&apos;s allowlisted FastAPI AI orchestrator with explicit
            quotas, zero prompt logging, and transparent provider disclosure.
          </p>
          {usage && (
            <p className="mt-5 font-mono text-[12.5px] text-neutral-500">
              SESSION QUOTA: <span className="text-[#FC4C01]">{usage.ai_quota.remaining}</span> /{" "}
              {usage.ai_quota.limit} DAILY UNITS REMAINING
            </p>
          )}
        </div>
        <div className="lg:col-span-5 min-h-[280px] flex flex-col items-center justify-center p-8 border-t lg:border-t-0 lg:border-l border-black/[0.06] dark:border-white/[0.08] gap-5">
          <FluidOrb size={185} color={heroOrbColor} />
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-[#171717] border-apple">
            {ORB_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Change orb color ${c}`}
                onClick={() => {
                  playClick();
                  setHeroOrbColor(c);
                }}
                className={`h-4 w-4 rounded-full cursor-pointer transition-transform ${heroOrbColor === c ? "scale-125 ring-2 ring-black/30 dark:ring-white/80" : "opacity-65 hover:opacity-100"
                  }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </section>

      {!backendOnline && aiOperations.length === 0 ? (
        <div className="rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-10 text-center text-neutral-500">
          Connecting to BOP FastAPI backend for live AI Studio operations...
        </div>
      ) : (
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {aiOperations.map((op) => (
              <RareSpotlightCard key={op.operation} className="group">
                <Link
                  to={`/ai-studio/${op.operation}`}
                  onClick={() => playClick()}
                  className="flex flex-col justify-between h-full p-6"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#FC4C01]">
                        [{op.quota_units} UNIT{op.quota_units === 1 ? "" : "S"}]
                      </span>
                      <ArrowUpRight
                        size={17}
                        className="text-neutral-400 group-hover:text-[#FC4C01] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                    <h2 className="mt-4 font-runde text-[18px] font-bold text-black dark:text-white group-hover:text-[#FC4C01] transition-colors">
                      {op.name}
                    </h2>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {op.description}
                    </p>
                  </div>
                </Link>
              </RareSpotlightCard>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};