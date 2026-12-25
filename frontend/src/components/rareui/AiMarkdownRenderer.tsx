import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "../../lib/format";

interface AiMarkdownRendererProps {
  content: string;
}
function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-black/[0.06] dark:bg-white/[0.08] font-mono text-[12.5px] text-[#FC4C01]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-black dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*")) {
      nodes.push(
        <em key={key++} className="italic text-neutral-700 dark:text-neutral-300">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

const CodeBlock: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="my-4 rounded-2xl overflow-hidden bg-[#0D0D0E] border border-white/[0.09]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161618] border-b border-white/[0.07] font-mono text-[11.5px] text-neutral-400">
        <span>{lang || "code"}</span>
        <button
          type="button"
          onClick={async () => {
            await copyToClipboard(code);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-[#FC4C01] transition-colors cursor-pointer"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto font-mono text-[12.5px] leading-relaxed text-neutral-200">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const AiMarkdownRenderer: React.FC<AiMarkdownRendererProps> = ({ content }) => {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(<CodeBlock key={key++} lang={lang} code={codeLines.join("\n")} />);
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key++} className="my-5 border-black/[0.08] dark:border-white/[0.08]" />);
      i++;
      continue;
    }
    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      if (level === 1) {
        blocks.push(
          <h2
            key={key++}
            className="mt-5 first:mt-0 mb-2.5 font-runde text-[21px] font-bold tracking-tight text-black dark:text-white"
          >
            {renderInline(text)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={key++}
            className="mt-6 first:mt-0 mb-2.5 pb-1.5 border-b border-black/[0.06] dark:border-white/[0.08] font-runde text-[17.5px] font-bold tracking-tight text-black dark:text-white flex items-center gap-2"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#FC4C01] shrink-0" />
            <span>{renderInline(text)}</span>
          </h3>
        );
      } else {
        blocks.push(
          <h4
            key={key++}
            className="mt-4 first:mt-0 mb-1.5 font-runde text-[15px] font-semibold text-black dark:text-white"
          >
            {renderInline(text)}
          </h4>
        );
      }
      i++;
      continue;
    }
    if (trimmed.startsWith("|") && i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (r: string) =>
        r
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(tableLines[0]);
      const bodyRows = tableLines
        .slice(1)
        .filter((r) => !/^\|?[\s:-]+\|[\s|:-]*$/.test(r))
        .map(parseRow);

      blocks.push(
        <div key={key++} className="my-4 overflow-x-auto rounded-2xl border border-black/[0.08] dark:border-white/[0.08]">
          <table className="w-full text-left border-collapse text-[13.5px]">
            <thead>
              <tr className="bg-black/[0.03] dark:bg-white/[0.05] border-b border-black/[0.08] dark:border-white/[0.08]">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-4 py-2.5 font-semibold text-black dark:text-white">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 text-neutral-700 dark:text-neutral-300">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={key++}
          className="my-3.5 pl-4 py-2.5 pr-4 rounded-r-xl border-l-[3px] border-[#FC4C01] bg-[#FC4C01]/[0.06] text-[14px] leading-relaxed text-neutral-800 dark:text-neutral-200"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={key++} className="my-3 space-y-2">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[14.5px] leading-[1.68] text-neutral-800 dark:text-neutral-200"
            >
              <span className="mt-[9px] h-1.5 w-1.5 rounded-full bg-[#FC4C01]/80 shrink-0" />
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={key++} className="my-3 space-y-2.5">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 text-[14.5px] leading-[1.68] text-neutral-800 dark:text-neutral-200"
            >
              <span className="mt-0.5 h-5 min-w-5 px-1.5 rounded-md bg-[#FC4C01]/15 text-[#FC4C01] font-mono text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !lines[i].trim().startsWith("|") &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={key++} className="my-2.5 text-[14.5px] leading-[1.72] text-neutral-800 dark:text-neutral-200">
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
};
