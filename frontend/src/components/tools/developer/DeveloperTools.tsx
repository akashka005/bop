import React, { useMemo, useState } from "react";
import { AlertCircle, ArrowLeftRight, Check, CheckCircle2, Copy, Download, RefreshCw } from "lucide-react";
import { copyToClipboard, downloadText } from "../../../lib/format";
import { Button } from "../../ui/Button";

function sortJsonKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortJsonKeysDeep);
  if (val && typeof val === "object") {
    return Object.keys(val as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortJsonKeysDeep((val as Record<string, unknown>)[k]);
        return acc;
      }, {});
  }
  return val;
}

const SAMPLE_JSON = `{"product":"bop.","tagline":"The internet's little toolbox","privacy":{"localFirst":true,"uploads":"none"},"categories":["PDF","Images","Developer","Text","Calculators","QR"],"release":1}`;
export const JsonFormatterTool: React.FC = () => {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<string>("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [minified, setMinified] = useState(false);
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: "", error: null as string | null };
    try {
      const parsed = JSON.parse(input);
      const data = sortKeys ? sortJsonKeysDeep(parsed) : parsed;
      const space = minified ? 0 : indent === "tab" ? "\t" : Number(indent);
      return { output: JSON.stringify(data, null, space), error: null };
    } catch (e) {
      return { output: "", error: e instanceof Error ? e.message : "Invalid JSON" };
    }
  }, [input, indent, sortKeys, minified]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={indent}
            onChange={(e) => {
              setMinified(false);
              setIndent(e.target.value);
            }}
            aria-label="Indentation"
            className="h-9 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] text-[13px]"
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tabs</option>
          </select>
          <button
            type="button"
            onClick={() => setMinified((m) => !m)}
            className={`h-9 px-3 rounded-[10px] border text-[13px] font-medium cursor-pointer ${minified ? "bg-[#242522] text-[#FAF9F6] border-[#242522]" : "bg-[#FAF9F6] border-[#DCD9D0]"
              }`}
          >
            Minify
          </button>
          <button
            type="button"
            onClick={() => setSortKeys((s) => !s)}
            className={`h-9 px-3 rounded-[10px] border text-[13px] font-medium cursor-pointer ${sortKeys ? "bg-[#242522] text-[#FAF9F6] border-[#242522]" : "bg-[#FAF9F6] border-[#DCD9D0]"
              }`}
          >
            Sort keys A–Z
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setInput(SAMPLE_JSON)}>
            Load sample
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setInput("")}>
            Clear
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12.5px] font-medium text-[#777871] mb-1.5">Input JSON</label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
            placeholder="Paste raw JSON here..."
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13px] leading-relaxed text-[#242522] focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[12.5px] font-medium text-[#777871]">Formatted Output</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!output}
                onClick={async () => {
                  await copyToClipboard(output);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5579E8] disabled:opacity-40 cursor-pointer"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                disabled={!output}
                onClick={() => downloadText(output, "formatted.json", "application/json")}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#242522] disabled:opacity-40 cursor-pointer"
              >
                <Download size={14} />
                .json
              </button>
            </div>
          </div>
          {error ? (
            <div className="h-[312px] p-4 rounded-[14px] bg-[#FDF2F0] border border-[#EB897B]/40 text-[#9E3C2F] text-[13.5px] font-mono">
              <p className="font-sans font-semibold mb-1">Syntax Error</p>
              {error}
            </div>
          ) : (
            <textarea
              readOnly
              value={output}
              rows={14}
              spellCheck={false}
              className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] font-mono text-[13px] leading-relaxed text-[#242522] focus:outline-none"
            />
          )}
        </div>
      </div>
    </div>
  );
};
function inspectJsonStats(val: unknown): { keys: number; maxDepth: number; rootType: string } {
  let keys = 0;
  function walk(node: unknown, depth: number): number {
    if (Array.isArray(node)) {
      return node.reduce((m, item) => Math.max(m, walk(item, depth + 1)), depth);
    }
    if (node && typeof node === "object") {
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      return entries.reduce((m, [, v]) => Math.max(m, walk(v, depth + 1)), depth);
    }
    return depth;
  }
  const rootType = Array.isArray(val) ? "Array" : val === null ? "null" : typeof val;
  return { keys, maxDepth: walk(val, 1), rootType };
}

export const JsonValidatorTool: React.FC = () => {
  const [input, setInput] = useState(JSON.stringify(JSON.parse(SAMPLE_JSON), null, 2));

  const diagnosis = useMemo(() => {
    if (!input.trim()) return { status: "empty" as const };
    try {
      const parsed = JSON.parse(input);
      const stats = inspectJsonStats(parsed);
      return {
        status: "valid" as const,
        stats,
        bytes: new TextEncoder().encode(input).length,
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Invalid JSON";
      const posMatch = msg.match(/position\s+(\d+)/i);
      let location = "";
      if (posMatch) {
        const pos = Number(posMatch[1]);
        const upTo = input.slice(0, pos);
        const lines = upTo.split("\n");
        location = `Line ${lines.length}, Column ${lines[lines.length - 1].length + 1}`;
      }
      return { status: "invalid" as const, message: msg, location };
    }
  }, [input]);

  return (
    <div className="space-y-5">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={11}
        spellCheck={false}
        placeholder="Paste JSON to validate..."
        className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] leading-relaxed focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
      />

      {diagnosis.status === "valid" && (
        <div className="rounded-[16px] bg-[#F4F8F6] border border-[#55A98B]/30 p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[#2E7E63] font-semibold text-[15px]">
            <CheckCircle2 size={19} />
            Valid RFC 8259 JSON
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
            <div className="p-3 rounded-[10px] bg-[#FFFFFF] border border-[#EAE8E1]">
              <p className="text-[#777871]">Root type</p>
              <p className="mt-0.5 font-mono font-semibold text-[#242522]">{diagnosis.stats.rootType}</p>
            </div>
            <div className="p-3 rounded-[10px] bg-[#FFFFFF] border border-[#EAE8E1]">
              <p className="text-[#777871]">Total keys</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#242522]">{diagnosis.stats.keys}</p>
            </div>
            <div className="p-3 rounded-[10px] bg-[#FFFFFF] border border-[#EAE8E1]">
              <p className="text-[#777871]">Max depth</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#242522]">{diagnosis.stats.maxDepth}</p>
            </div>
            <div className="p-3 rounded-[10px] bg-[#FFFFFF] border border-[#EAE8E1]">
              <p className="text-[#777871]">UTF-8 size</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#242522]">{diagnosis.bytes} B</p>
            </div>
          </div>
        </div>
      )}

      {diagnosis.status === "invalid" && (
        <div role="alert" className="rounded-[16px] bg-[#FDF2F0] border border-[#EB897B]/40 p-5 flex items-start gap-3">
          <AlertCircle size={19} className="text-[#B94A3B] shrink-0 mt-0.5" />
          <div>
            <p className="text-[15px] font-semibold text-[#9E3C2F]">
              Invalid JSON {diagnosis.location ? `(${diagnosis.location})` : ""}
            </p>
            <p className="mt-1 font-mono text-[13px] text-[#7A352B]">{diagnosis.message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

function utf8ToBase64(str: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  let b64 = btoa(binary);
  if (urlSafe) b64 = b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return b64;
}

function base64ToUtf8(b64: string): string {
  let normalized = b64.trim().replace(/-/g, "+").replace(/_/g, "/");
  while (normalized.length % 4 !== 0) normalized += "=";
  const binary = atob(normalized);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export const Base64Tool: React.FC = () => {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [urlSafe, setUrlSafe] = useState(false);
  const [input, setInput] = useState("Hello from bop. — UTF-8 ready!");
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input) return { output: "", error: null as string | null };
    try {
      return {
        output: mode === "encode" ? utf8ToBase64(input, urlSafe) : base64ToUtf8(input),
        error: null,
      };
    } catch {
      return { output: "", error: "Input is not a valid Base64 string." };
    }
  }, [input, mode, urlSafe]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-[12px] bg-[#F4F2ED] border border-[#EAE8E1]">
          {(["encode", "decode"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium capitalize cursor-pointer ${mode === m ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
                }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {mode === "encode" && (
            <label className="inline-flex items-center gap-2 text-[13.5px] text-[#575852] cursor-pointer">
              <input
                type="checkbox"
                checked={urlSafe}
                onChange={(e) => setUrlSafe(e.target.checked)}
                className="accent-[#5579E8]"
              />
              URL-safe (RFC 4648)
            </label>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={!output}
            onClick={() => {
              setInput(output);
              setMode((m) => (m === "encode" ? "decode" : "encode"));
            }}
          >
            <ArrowLeftRight size={14} />
            Swap
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12.5px] font-medium text-[#777871] mb-1.5">
            {mode === "encode" ? "Plain text (UTF-8)" : "Base64 string"}
          </label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={8}
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[12.5px] font-medium text-[#777871]">
              {mode === "encode" ? "Encoded Base64" : "Decoded UTF-8 text"}
            </label>
            <button
              type="button"
              disabled={!output}
              onClick={async () => {
                await copyToClipboard(output);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1400);
              }}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5579E8] disabled:opacity-40 cursor-pointer"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {error ? (
            <div className="p-4 rounded-[14px] bg-[#FDF2F0] border border-[#EB897B]/40 text-[13.5px] text-[#9E3C2F]">
              {error}
            </div>
          ) : (
            <textarea
              readOnly
              value={output}
              rows={8}
              className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] font-mono text-[13.5px] focus:outline-none"
            />
          )}
        </div>
      </div>
    </div>
  );
};

function generateUuidV4(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function generateUuidV7(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const ts = BigInt(Date.now());
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const UuidGeneratorTool: React.FC = () => {
  const [version, setVersion] = useState<"v4" | "v7">("v7");
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [ids, setIds] = useState<string[]>(() => Array.from({ length: 5 }, generateUuidV7));
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const regenerate = (v = version, c = count) => {
    const gen = v === "v7" ? generateUuidV7 : generateUuidV4;
    setIds(Array.from({ length: Math.max(1, Math.min(100, c)) }, gen));
  };

  const formatted = ids.map((id) => {
    let out = noHyphens ? id.replace(/-/g, "") : id;
    if (uppercase) out = out.toUpperCase();
    return out;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex p-1 rounded-[12px] bg-[#F4F2ED] border border-[#EAE8E1]">
          {(["v7", "v4"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setVersion(v);
                regenerate(v, count);
              }}
              className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium cursor-pointer ${version === v ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
                }`}
            >
              UUID {v} {v === "v7" ? "(Time-sorted)" : "(Random)"}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-[13.5px] text-[#575852]">
          Quantity
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => {
              const n = Math.max(1, Math.min(100, Number(e.target.value) || 1));
              setCount(n);
              regenerate(version, n);
            }}
            className="w-20 h-10 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums"
          />
        </label>

        <label className="inline-flex items-center gap-2 text-[13.5px] text-[#575852] cursor-pointer">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="accent-[#5579E8]" />
          Uppercase
        </label>

        <label className="inline-flex items-center gap-2 text-[13.5px] text-[#575852] cursor-pointer">
          <input type="checkbox" checked={noHyphens} onChange={(e) => setNoHyphens(e.target.checked)} className="accent-[#5579E8]" />
          No hyphens
        </label>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button onClick={() => regenerate()}>
          <RefreshCw size={15} />
          Generate fresh batch
        </Button>
        <Button
          variant="secondary"
          onClick={async () => {
            await copyToClipboard(formatted.join("\n"));
            setCopiedAll(true);
            window.setTimeout(() => setCopiedAll(false), 1500);
          }}
        >
          {copiedAll ? <Check size={15} /> : <Copy size={15} />}
          {copiedAll ? "Copied all" : "Copy all"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => downloadText(JSON.stringify(formatted, null, 2), `uuids-${version}.json`, "application/json")}
        >
          Export JSON
        </Button>
      </div>

      <ul className="divide-y divide-[#EAE8E1] rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] overflow-hidden">
        {formatted.map((id, idx) => (
          <li key={`${id}-${idx}`} className="flex items-center justify-between px-4 py-3 font-mono text-[14px]">
            <span className="truncate text-[#242522]">{id}</span>
            <button
              type="button"
              onClick={async () => {
                await copyToClipboard(id);
                setCopiedIdx(idx);
                window.setTimeout(() => setCopiedIdx(null), 1200);
              }}
              className="text-[12.5px] font-sans font-medium text-[#5579E8] hover:underline ml-3 shrink-0 cursor-pointer"
            >
              {copiedIdx === idx ? "Copied" : "Copy"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzI5MDQiLCJuYW1lIjoiTWF5YSBMaW4iLCJyb2xlIjoiZWRpdG9yIiwiaWF0IjoxNzM1MDAwMDAwLCJleHAiOjE5MDAwMDAwMDB9.bop_local_inspection_signature";

export const JwtDecoderTool: React.FC = () => {
  const [token, setToken] = useState(SAMPLE_JWT);

  const decoded = useMemo(() => {
    const trimmed = token.trim();
    if (!trimmed) return null;
    const parts = trimmed.split(".");
    if (parts.length < 2) {
      return { error: "A JWT must contain at least Header and Payload segments separated by dots." };
    }
    try {
      const header = JSON.parse(base64ToUtf8(parts[0]));
      const payload = JSON.parse(base64ToUtf8(parts[1]));
      const expSec = typeof payload.exp === "number" ? payload.exp : null;
      const iatSec = typeof payload.iat === "number" ? payload.iat : null;
      const isExpired = expSec ? expSec * 1000 < Date.now() : null;
      return {
        header,
        payload,
        signature: parts[2] || "",
        expDate: expSec ? new Date(expSec * 1000).toLocaleString() : null,
        iatDate: iatSec ? new Date(iatSec * 1000).toLocaleString() : null,
        isExpired,
      };
    } catch {
      return { error: "Could not decode Base64URL header or payload JSON." };
    }
  }, [token]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <label className="text-[13px] font-medium text-[#777871]">Encoded JWT (decoded strictly locally)</label>
        <button
          type="button"
          onClick={() => setToken(SAMPLE_JWT)}
          className="text-[12.5px] font-medium text-[#5579E8] hover:underline cursor-pointer"
        >
          Load example token
        </button>
      </div>
      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        rows={4}
        spellCheck={false}
        placeholder="eyJhbGciOi..."
        className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13px] break-all focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
      />

      {decoded && "error" in decoded && (
        <div role="alert" className="p-4 rounded-[14px] bg-[#FDF2F0] border border-[#EB897B]/40 text-[#9E3C2F] text-[13.5px]">
          {decoded.error}
        </div>
      )}

      {decoded && !("error" in decoded) && (
        <div className="space-y-4">
          {decoded.expDate && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] px-4 py-3 rounded-[12px] bg-[#FAF9F6] border border-[#EAE8E1]">
              <span className={decoded.isExpired ? "font-semibold text-[#B94A3B]" : "font-semibold text-[#2E7E63]"}>
                {decoded.isExpired ? "Token expired" : "Token not yet expired"}
              </span>
              <span className="text-[#9A9A92]">·</span>
              <span className="text-[#575852]">Expires: {decoded.expDate}</span>
              {decoded.iatDate && (
                <>
                  <span className="text-[#9A9A92]">·</span>
                  <span className="text-[#575852]">Issued: {decoded.iatDate}</span>
                </>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] p-4">
              <p className="text-[12.5px] font-semibold text-[#C65B4C] mb-2">Header</p>
              <pre className="font-mono text-[13px] leading-relaxed overflow-x-auto text-[#242522]">
                {JSON.stringify(decoded.header, null, 2)}
              </pre>
            </div>
            <div className="rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] p-4">
              <p className="text-[12.5px] font-semibold text-[#744EC0] mb-2">Payload Claims</p>
              <pre className="font-mono text-[13px] leading-relaxed overflow-x-auto text-[#242522]">
                {JSON.stringify(decoded.payload, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RegexTesterTool: React.FC = () => {
  const [pattern, setPattern] = useState("([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})");
  const [flags, setFlags] = useState("gm");
  const [testText, setTestText] = useState(
    "Reach the design desk at hello@bop.tools or support@studio.example.org before 5pm."
  );
  const [replaceWith, setReplaceWith] = useState("$1 [at] $2");

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, "") : prev + f));
  };

  const result = useMemo(() => {
    if (!pattern) return { error: null as string | null, matches: [] as RegExpExecArray[], replaced: testText };
    try {
      const safeFlags = flags.includes("g") ? flags : flags + "g";
      const re = new RegExp(pattern, safeFlags);
      const matches: RegExpExecArray[] = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(testText)) !== null && guard < 200) {
        matches.push(m);
        if (m[0] === "") re.lastIndex++;
        guard++;
      }
      const replaceRe = new RegExp(pattern, flags);
      const replaced = testText.replace(replaceRe, replaceWith);
      return { error: null, matches, replaced };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Invalid regex", matches: [], replaced: testText };
    }
  }, [pattern, flags, testText, replaceWith]);

  const highlightedParts = useMemo(() => {
    if (result.error || result.matches.length === 0) return null;
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    result.matches.forEach((m, idx) => {
      const start = m.index ?? 0;
      if (start > cursor) nodes.push(<span key={`t-${idx}`}>{testText.slice(cursor, start)}</span>);
      nodes.push(
        <mark key={`m-${idx}`} className="bg-[#5579E8]/20 text-[#242522] rounded-[4px] px-0.5">
          {m[0]}
        </mark>
      );
      cursor = start + m[0].length;
    });
    if (cursor < testText.length) nodes.push(<span key="tail">{testText.slice(cursor)}</span>);
    return nodes;
  }, [result, testText]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 flex items-center rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] px-3 focus-within:border-[#5579E8] focus-within:bg-[#FFFFFF]">
          <span className="font-mono text-[#9A9A92]">/</span>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Regular expression..."
            aria-label="Regular expression pattern"
            className="flex-1 h-11 px-2 bg-transparent font-mono text-[14px] text-[#242522] focus:outline-none"
          />
          <span className="font-mono text-[#9A9A92]">/{flags}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {["g", "i", "m", "s", "u"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => toggleFlag(f)}
              className={`h-11 w-10 rounded-[10px] border font-mono text-[13.5px] cursor-pointer ${flags.includes(f)
                  ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                  : "bg-[#FAF9F6] text-[#777871] border-[#EAE8E1]"
                }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {result.error && (
        <div role="alert" className="p-3.5 rounded-[12px] bg-[#FDF2F0] border border-[#EB897B]/40 font-mono text-[13px] text-[#9E3C2F]">
          {result.error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12.5px] font-medium text-[#777871] mb-1.5">Test string</label>
          <textarea
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            rows={6}
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
          />
        </div>
        <div>
          <p className="text-[12.5px] font-medium text-[#777871] mb-1.5 tabular-nums">
            Highlighted matches ({result.matches.length})
          </p>
          <div className="min-h-[146px] p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] font-mono text-[13.5px] whitespace-pre-wrap break-words leading-relaxed">
            {highlightedParts || <span className="text-[#9A9A92]">{testText}</span>}
          </div>
        </div>
      </div>

      {result.matches.length > 0 && (
        <div className="rounded-[14px] border border-[#EAE8E1] overflow-hidden">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#FAF9F6] border-b border-[#EAE8E1] text-[#777871]">
              <tr>
                <th className="px-4 py-2.5 font-medium">#</th>
                <th className="px-4 py-2.5 font-medium">Match</th>
                <th className="px-4 py-2.5 font-medium">Index</th>
                <th className="px-4 py-2.5 font-medium">Capture groups</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE8E1] font-mono">
              {result.matches.slice(0, 20).map((m, i) => (
                <tr key={i}>
                  <td className="px-4 py-2.5 tabular-nums text-[#9A9A92]">{i + 1}</td>
                  <td className="px-4 py-2.5 text-[#242522]">{m[0]}</td>
                  <td className="px-4 py-2.5 tabular-nums text-[#777871]">{m.index}</td>
                  <td className="px-4 py-2.5 text-[#5579E8]">
                    {m.length > 1 ? m.slice(1).map((g, gi) => `$${gi + 1}: ${g ?? "undefined"}`).join("  ·  ") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pt-2 border-t border-[#EAE8E1] space-y-2.5">
        <label className="block text-[12.5px] font-medium text-[#777871]">Replace preview</label>
        <input
          type="text"
          value={replaceWith}
          onChange={(e) => setReplaceWith(e.target.value)}
          placeholder="Replacement pattern (supports $1, $2...)"
          className="w-full max-w-[420px] h-10 px-3.5 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px]"
        />
        <div className="p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#EAE8E1] font-mono text-[13px] whitespace-pre-wrap text-[#242522]">
          {result.replaced}
        </div>
      </div>
    </div>
  );
};