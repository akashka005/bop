import React, { useMemo, useState } from "react";
import { diffChars, diffLines, diffWords } from "diff";
import { Check, Copy, Download } from "lucide-react";
import { copyToClipboard, downloadText } from "../../../lib/format";
import { Button } from "../../ui/Button";
export const WordCounterTool: React.FC = () => {
  const [text, setText] = useState(
    "A great digital tool stays quiet until you need it. Paste your draft here to check word count, reading duration, sentence balance, and recurring words—without sending a single character off your device."
  );

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, "").length;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;

    const readSeconds = Math.ceil((words.length / 225) * 60);
    const speakSeconds = Math.ceil((words.length / 135) * 60);

    const stop = new Set([
      "the", "and", "a", "an", "to", "of", "in", "on", "for", "with", "is", "are", "it", "you", "your", "that", "this", "as", "at", "by", "be",
    ]);
    const freq: Record<string, number> = {};
    words.forEach((w) => {
      const clean = w.toLowerCase().replace(/[^a-z0-9'-]/g, "");
      if (clean.length >= 3 && !stop.has(clean)) {
        freq[clean] = (freq[clean] || 0) + 1;
      }
    });
    const topWords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const formatDuration = (sec: number) => {
      if (sec === 0) return "0 sec";
      if (sec < 60) return `${sec} sec`;
      const mins = Math.floor(sec / 60);
      const rem = sec % 60;
      return rem ? `${mins}m ${rem}s` : `${mins} min`;
    };

    return {
      words: words.length,
      chars,
      charsNoSpace,
      sentences,
      paragraphs,
      readTime: formatDuration(readSeconds),
      speakTime: formatDuration(speakSeconds),
      topWords,
    };
  }, [text]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Words", value: stats.words.toLocaleString() },
          { label: "Characters", value: stats.chars.toLocaleString() },
          { label: "Sentences", value: stats.sentences.toLocaleString() },
          { label: "Paragraphs", value: stats.paragraphs.toLocaleString() },
          { label: "Reading time", value: stats.readTime },
          { label: "Speaking time", value: stats.speakTime },
        ].map((metric) => (
          <div key={metric.label} className="p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1]">
            <p className="text-[12px] text-[#777871]">{metric.label}</p>
            <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[#242522]">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={9}
        placeholder="Start typing or paste your text here..."
        className="w-full p-5 rounded-[16px] bg-[#FAF9F6] border border-[#DCD9D0] text-[15.5px] leading-[1.68] text-[#242522] focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
      />

      {stats.topWords.length > 0 && (
        <div className="pt-2">
          <p className="text-[13px] font-medium text-[#777871] mb-2.5">Most frequent words</p>
          <div className="flex flex-wrap gap-2">
            {stats.topWords.map(([word, count]) => (
              <span
                key={word}
                className="px-3 py-1.5 rounded-[10px] bg-[#FAF9F6] border border-[#EAE8E1] text-[13px] text-[#242522] font-mono tabular-nums"
              >
                {word} <span className="text-[#9A9A92]">×{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
const LIMITS = [
  { name: "SEO Page Title", limit: 60 },
  { name: "SEO Meta Description", limit: 160 },
  { name: "SMS Single Segment", limit: 160 },
  { name: "X / Twitter Post", limit: 280 },
  { name: "Instagram Bio", limit: 150 },
  { name: "LinkedIn Post", limit: 3000 },
];

export const CharacterCounterTool: React.FC = () => {
  const [text, setText] = useState(
    "bop. — Free, open-source, privacy-first digital utilities in one calm workspace."
  );

  const metrics = useMemo(() => {
    const chars = text.length;
    const noSpaces = text.replace(/\s/g, "").length;
    const bytes = new TextEncoder().encode(text).length;
    const lines = text ? text.split("\n").length : 0;
    return { chars, noSpaces, bytes, lines };
  }, [text]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total characters", value: metrics.chars },
          { label: "Without spaces", value: metrics.noSpaces },
          { label: "UTF-8 bytes", value: metrics.bytes },
          { label: "Lines", value: metrics.lines },
        ].map((m) => (
          <div key={m.label} className="p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1]">
            <p className="text-[12px] text-[#777871]">{m.label}</p>
            <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#242522]">
              {m.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder="Type or paste copy to check platform limits..."
        className="w-full p-4 rounded-[16px] bg-[#FAF9F6] border border-[#DCD9D0] text-[15px] leading-relaxed focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {LIMITS.map((item) => {
          const pct = Math.min(100, Math.round((metrics.chars / item.limit) * 100));
          const over = metrics.chars > item.limit;
          return (
            <div key={item.name} className="p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[#242522]">{item.name}</span>
                <span className={`font-mono tabular-nums ${over ? "text-[#B94A3B] font-semibold" : "text-[#777871]"}`}>
                  {metrics.chars}/{item.limit}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#EAE8E1] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${over ? "bg-[#EB897B]" : "bg-[#55A98B]"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
const MINOR_WORDS = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "per", "the", "to", "vs", "via"]);
function splitWords(input: string): string[] {
  return input
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_\-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function transformCase(text: string, mode: string): string {
  switch (mode) {
    case "sentence":
      return text
        .toLowerCase()
        .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    case "title":
      return text
        .toLowerCase()
        .split(/(\s+)/)
        .map((part, idx, arr) => {
          if (!part.trim()) return part;
          const isEdge = idx === 0 || idx === arr.length - 1;
          if (!isEdge && MINOR_WORDS.has(part)) return part;
          return part.charAt(0).toUpperCase() + part.slice(1);
        })
        .join("");
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "camel": {
      const words = splitWords(text);
      return words
        .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
        .join("");
    }
    case "pascal":
      return splitWords(text)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join("");
    case "snake":
      return splitWords(text)
        .map((w) => w.toLowerCase())
        .join("_");
    case "kebab":
      return splitWords(text)
        .map((w) => w.toLowerCase())
        .join("-");
    case "constant":
      return splitWords(text)
        .map((w) => w.toUpperCase())
        .join("_");
    default:
      return text;
  }
}

export const CaseConverterTool: React.FC = () => {
  const [text, setText] = useState("the internet's little toolbox for everyday clarity");
  const [copied, setCopied] = useState(false);

  const actions = [
    { id: "title", label: "Title Case" },
    { id: "sentence", label: "Sentence case" },
    { id: "upper", label: "UPPERCASE" },
    { id: "lower", label: "lowercase" },
    { id: "camel", label: "camelCase" },
    { id: "pascal", label: "PascalCase" },
    { id: "snake", label: "snake_case" },
    { id: "kebab", label: "kebab-case" },
    { id: "constant", label: "CONSTANT_CASE" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setText((prev) => transformCase(prev, a.id))}
            className="h-10 px-3.5 rounded-[10px] bg-[#FAF9F6] border border-[#EAE8E1] hover:border-[#5579E8] hover:bg-[#FFFFFF] text-[13.5px] font-medium text-[#242522] transition-colors cursor-pointer"
          >
            {a.label}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder="Paste text and click any case transformation above..."
        className="w-full p-4 rounded-[16px] bg-[#FAF9F6] border border-[#DCD9D0] text-[15px] leading-relaxed focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
      />

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={async () => {
            await copyToClipboard(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Copied" : "Copy text"}
        </Button>
        <Button variant="secondary" onClick={() => downloadText(text, "converted-text.txt")}>
          <Download size={15} />
          Download .txt
        </Button>
      </div>
    </div>
  );
};
export const TextDiffTool: React.FC = () => {
  const [original, setOriginal] = useState(
    "BOP is a collection of online utilities.\nFiles are processed quickly.\nEvery tool shares one clean layout."
  );
  const [revised, setRevised] = useState(
    "bop. is the internet's little toolbox.\nFiles are processed locally inside your browser.\nEvery tool shares one calm, fast layout."
  );
  const [granularity, setGranularity] = useState<"words" | "lines" | "chars">("words");
  const [ignoreCase, setIgnoreCase] = useState(false);

  const changes = useMemo(() => {
    if (granularity === "lines") {
      return ignoreCase
        ? diffLines(original.toLowerCase(), revised.toLowerCase())
        : diffLines(original, revised);
    }
    if (granularity === "chars") return diffChars(original, revised, { ignoreCase });
    return diffWords(original, revised, { ignoreCase });
  }, [original, revised, granularity, ignoreCase]);

  const counts = useMemo(() => {
    let added = 0;
    let removed = 0;
    changes.forEach((part) => {
      if (part.added) added += part.value.length;
      else if (part.removed) removed += part.value.length;
    });
    return { added, removed };
  }, [changes]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-[12px] bg-[#F4F2ED] border border-[#EAE8E1]">
          {(["words", "lines", "chars"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGranularity(g)}
              className={`px-4 py-2 rounded-[9px] text-[13px] font-medium capitalize cursor-pointer ${granularity === g ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
                }`}
            >
              By {g}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-[13.5px] text-[#575852] cursor-pointer">
          <input
            type="checkbox"
            checked={ignoreCase}
            onChange={(e) => setIgnoreCase(e.target.checked)}
            className="accent-[#5579E8]"
          />
          Ignore case
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12.5px] font-medium text-[#777871] mb-1.5">Original</label>
          <textarea
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            rows={7}
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] leading-relaxed focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[12.5px] font-medium text-[#777871] mb-1.5">Revised</label>
          <textarea
            value={revised}
            onChange={(e) => setRevised(e.target.value)}
            rows={7}
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] leading-relaxed focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-3 text-[13px] tabular-nums">
          <span className="font-medium text-[#242522]">Comparison output</span>
          <span className="text-[#2E7E63]">+{counts.added} chars added</span>
          <span className="text-[#9A9A92]">·</span>
          <span className="text-[#B94A3B]">−{counts.removed} chars removed</span>
        </div>
        <div className="p-5 rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] font-mono text-[13.5px] leading-[1.8] whitespace-pre-wrap break-words">
          {changes.map((part, idx) => {
            if (part.added) {
              return (
                <ins
                  key={idx}
                  className="no-underline bg-[#55A98B]/20 text-[#1F5E48] rounded-[3px] px-0.5"
                >
                  {part.value}
                </ins>
              );
            }
            if (part.removed) {
              return (
                <del
                  key={idx}
                  className="bg-[#EB897B]/25 text-[#9E3C2F] rounded-[3px] px-0.5"
                >
                  {part.value}
                </del>
              );
            }
            return <span key={idx} className="text-[#575852]">{part.value}</span>;
          })}
        </div>
      </div>
    </div>
  );
};