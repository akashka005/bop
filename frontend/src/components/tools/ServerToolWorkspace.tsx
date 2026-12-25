import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  Play,
  Server,
  Trash2,
  XCircle,
} from "lucide-react";
import { bopApi, type BackendJobStatus } from "../../lib/api";
import { copyToClipboard } from "../../lib/format";
import { playSuccessChime } from "../../lib/sound";
import { useCatalogStore } from "../../stores/useCatalogStore";
import { Button } from "../ui/Button";
import { FileDropzone, FileInformation } from "../workspace/FileComponents";

type FieldKind = "text" | "textarea" | "number" | "select" | "boolean" | "password" | "json";

interface OptionField {
  key: string;
  label: string;
  kind: FieldKind;
  defaultValue: unknown;
  placeholder?: string;
  choices?: string[];
  min?: number;
  max?: number;
  step?: number;
}

interface ToolUiConfig {
  inputMode: "single-file" | "multi-file" | "text" | "dual-text" | "options-only" | "file-or-text";
  accept?: string[];
  textLabel?: string;
  textPlaceholder?: string;
  sampleText?: string;
  secondaryTextLabel?: string;
  fields?: OptionField[];
}

const SERVER_TOOL_CONFIGS: Record<string, ToolUiConfig> = {
  "pdf-text-extractor": {
    inputMode: "single-file",
    accept: ["application/pdf", ".pdf"],
    fields: [{ key: "format", label: "Output format", kind: "select", choices: ["txt", "json"], defaultValue: "txt" }],
  },
  "pdf-page-counter": { inputMode: "single-file", accept: ["application/pdf", ".pdf"] },
  "pdf-reverser": { inputMode: "single-file", accept: ["application/pdf", ".pdf"] },
  "pdf-metadata-stripper": { inputMode: "single-file", accept: ["application/pdf", ".pdf"] },
  "pdf-remove-pages": {
    inputMode: "single-file",
    accept: ["application/pdf", ".pdf"],
    fields: [{ key: "pages", label: "Pages to remove (1-based)", kind: "text", defaultValue: "1", placeholder: "e.g. 1,3-5" }],
  },
  "images-to-pdf": {
    inputMode: "multi-file",
    accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"],
  },
  "pdf-password-protect": {
    inputMode: "single-file",
    accept: ["application/pdf", ".pdf"],
    fields: [{ key: "password", label: "Encryption password (min 4 chars)", kind: "password", defaultValue: "", placeholder: "Enter strong password" }],
  },
  "image-metadata-viewer": { inputMode: "single-file", accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"] },
  "image-strip-exif": { inputMode: "single-file", accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"] },
  "favicon-generator": { inputMode: "single-file", accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"] },
  "image-rotator": {
    inputMode: "single-file",
    accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"],
    fields: [
      { key: "angle", label: "Angle (degrees)", kind: "select", choices: ["0", "90", "180", "270"], defaultValue: "90" },
      { key: "flip", label: "Flip", kind: "select", choices: ["none", "horizontal", "vertical"], defaultValue: "none" },
    ],
  },
  "image-filters": {
    inputMode: "single-file",
    accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"],
    fields: [
      { key: "filter", label: "Filter", kind: "select", choices: ["grayscale", "sepia", "blur", "sharpen", "contour", "invert"], defaultValue: "sepia" },
      { key: "radius", label: "Blur radius (if blur)", kind: "number", defaultValue: 3, min: 0.5, max: 25, step: 0.5 },
    ],
  },
  "image-watermark": {
    inputMode: "single-file",
    accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"],
    fields: [
      { key: "text", label: "Watermark text", kind: "text", defaultValue: "© bop.", placeholder: "Watermark text" },
      { key: "position", label: "Position", kind: "select", choices: ["bottom-right", "center", "top-left"], defaultValue: "bottom-right" },
      { key: "opacity", label: "Opacity (20-255)", kind: "number", defaultValue: 160, min: 20, max: 255 },
    ],
  },
  "image-palette-extractor": {
    inputMode: "single-file",
    accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"],
    fields: [{ key: "colors", label: "Number of colors", kind: "number", defaultValue: 6, min: 2, max: 16 }],
  },
  "social-image-resizer": {
    inputMode: "single-file",
    accept: ["image/png", "image/jpeg", "image/webp", ".png", ".jpg", ".jpeg", ".webp"],
    fields: [
      {
        key: "preset",
        label: "Social platform preset",
        kind: "select",
        choices: ["og-card", "youtube-thumbnail", "instagram-square", "instagram-story", "linkedin-banner", "x-header"],
        defaultValue: "youtube-thumbnail",
      },
    ],
  },
  "citation-generator": {
    inputMode: "options-only",
    fields: [
      { key: "title", label: "Title", kind: "text", defaultValue: "Attention Is All You Need", placeholder: "Paper or book title" },
      { key: "authors", label: "Authors (semicolon-separated)", kind: "text", defaultValue: "Ashish Vaswani; Noam Shazeer", placeholder: "Author One; Author Two" },
      { key: "year", label: "Publication year", kind: "text", defaultValue: "2017", placeholder: "2026" },
      { key: "publisher", label: "Journal / Publisher", kind: "text", defaultValue: "NeurIPS", placeholder: "Optional publisher" },
      { key: "doi", label: "DOI (optional)", kind: "text", defaultValue: "", placeholder: "10.1000/xyz123" },
      { key: "url", label: "URL (optional)", kind: "text", defaultValue: "", placeholder: "https://..." },
    ],
  },
  "gpa-calculator": {
    inputMode: "options-only",
    fields: [
      { key: "scale", label: "GPA Scale", kind: "select", choices: ["4.0", "10.0"], defaultValue: "4.0" },
      {
        key: "courses",
        label: "Courses (JSON array of {name, credits, grade})",
        kind: "json",
        defaultValue: JSON.stringify(
          [
            { name: "Data Structures", credits: 4, grade: "A" },
            { name: "Linear Algebra", credits: 3, grade: "A-" },
            { name: "Operating Systems", credits: 3, grade: "B+" },
          ],
          null,
          2
        ),
      },
    ],
  },
  "grade-needed-calculator": {
    inputMode: "options-only",
    fields: [
      { key: "current_grade", label: "Current grade (%)", kind: "number", defaultValue: 84, min: 0, max: 100, step: 0.5 },
      { key: "target_grade", label: "Target course grade (%)", kind: "number", defaultValue: 90, min: 0, max: 100, step: 0.5 },
      { key: "final_weight_percent", label: "Final exam weight (%)", kind: "number", defaultValue: 35, min: 1, max: 100, step: 1 },
    ],
  },
  "readability-analyzer": {
    inputMode: "text",
    textLabel: "Essay or speech text",
    textPlaceholder: "Paste your essay, abstract, or speech draft here...",
    sampleText:
      "Clear writing respects the reader's time. By breaking complex concepts into short, concrete sentences, university essays become easier to follow and far more persuasive.",
  },
  "study-schedule-builder": {
    inputMode: "options-only",
    fields: [
      { key: "subjects", label: "Subjects (JSON array)", kind: "json", defaultValue: JSON.stringify(["Algorithms", "Calculus II", "Physics", "Ethics"]) },
      { key: "days", label: "Days until exam", kind: "number", defaultValue: 7, min: 1, max: 60 },
      { key: "hours_per_day", label: "Study hours per day", kind: "number", defaultValue: 4, min: 0.5, max: 14, step: 0.5 },
    ],
  },
  "pomodoro-planner": {
    inputMode: "options-only",
    fields: [
      { key: "tasks", label: "Tasks (JSON array)", kind: "json", defaultValue: JSON.stringify(["Review Lecture 4", "Problem Set 3", "Flashcards"]) },
      { key: "cycles", label: "Pomodoro cycles", kind: "number", defaultValue: 4, min: 1, max: 20 },
      { key: "focus_minutes", label: "Focus block (min)", kind: "number", defaultValue: 25, min: 5, max: 90 },
      { key: "short_break_minutes", label: "Short break (min)", kind: "number", defaultValue: 5, min: 1, max: 30 },
    ],
  },
  "flashcard-exporter": {
    inputMode: "text",
    textLabel: "Study notes (one 'Front | Back' per line)",
    textPlaceholder: "Mitochondria | Powerhouse of the cell\nTCP | Connection-oriented transport protocol",
    sampleText: "Big-O O(log n) | Binary search time complexity\nHTTP 429 | Too Many Requests (rate limit exceeded)\nAES-256 | Symmetric encryption standard with 256-bit key",
    fields: [{ key: "format", label: "Export format", kind: "select", choices: ["anki-csv", "json"], defaultValue: "anki-csv" }],
  },

  "csv-to-json": {
    inputMode: "file-or-text",
    accept: ["text/plain", ".csv", ".txt"],
    textLabel: "CSV content (or upload .csv)",
    sampleText: "student,course,score\nMaya,Algorithms,96\nLiam,Systems,89",
    fields: [{ key: "delimiter", label: "Delimiter", kind: "text", defaultValue: "," }],
  },
  "json-to-csv": {
    inputMode: "file-or-text",
    accept: ["application/json", "text/plain", ".json", ".txt"],
    textLabel: "JSON array of objects",
    sampleText: JSON.stringify([{ student: "Maya", score: 96 }, { student: "Liam", score: 89 }], null, 2),
  },
  "csv-cleaner": {
    inputMode: "file-or-text",
    accept: ["text/plain", ".csv", ".txt"],
    textLabel: "Raw CSV to clean & deduplicate",
    sampleText: "name,email\n Alex , alex@uni.edu \nAlex,alex@uni.edu\n,\nSam,sam@uni.edu",
    fields: [{ key: "deduplicate", label: "Remove duplicate rows", kind: "boolean", defaultValue: true }],
  },
  "markdown-to-html": {
    inputMode: "file-or-text",
    accept: ["text/markdown", "text/plain", ".md", ".txt"],
    textLabel: "Markdown input",
    sampleText: "# Lecture Notes\n\n- **Key concept**: Local-first design\n- Inline `code` is escaped safely.",
  },
  "json-formatter-server": {
    inputMode: "file-or-text",
    accept: ["application/json", "text/plain", ".json", ".txt"],
    textLabel: "JSON payload",
    sampleText: '{"b":2,"a":1,"nested":{"ok":true}}',
    fields: [
      { key: "minify", label: "Minify output", kind: "boolean", defaultValue: false },
      { key: "sort_keys", label: "Sort keys alphabetically", kind: "boolean", defaultValue: true },
    ],
  },
  "xml-to-json": {
    inputMode: "file-or-text",
    accept: ["text/plain", ".xml", ".txt"],
    textLabel: "XML input",
    sampleText: "<course><title>Distributed Systems</title><credits>4</credits></course>",
  },
  "text-stats-cleaner": {
    inputMode: "file-or-text",
    accept: ["text/plain", ".txt"],
    textLabel: "Text lines to clean",
    sampleText: "banana\napple\nbanana\n\ncherry\napple",
    fields: [
      { key: "remove_duplicates", label: "Remove duplicate lines", kind: "boolean", defaultValue: true },
      { key: "remove_empty", label: "Remove empty lines", kind: "boolean", defaultValue: true },
      { key: "sort_lines", label: "Sort lines A-Z", kind: "boolean", defaultValue: true },
    ],
  },
  "sql-formatter": {
    inputMode: "file-or-text",
    accept: ["text/plain", ".sql", ".txt"],
    textLabel: "SQL query",
    sampleText: "select u.id, u.name, count(j.id) from users u left join jobs j on j.user_id = u.id where u.active = 1 group by u.id order by u.name limit 20",
  },
  "archive-inspector": { inputMode: "single-file", accept: ["application/zip", ".zip"] },
  "file-checksum": { inputMode: "single-file" },
  "zip-bundler": { inputMode: "multi-file" },
  "wifi-qr-generator": {
    inputMode: "options-only",
    fields: [
      { key: "ssid", label: "Wi-Fi Network Name (SSID)", kind: "text", defaultValue: "Campus-Guest", placeholder: "Network name" },
      { key: "password", label: "Password", kind: "password", defaultValue: "", placeholder: "Wi-Fi password" },
      { key: "encryption", label: "Security", kind: "select", choices: ["WPA", "WEP", "nopass"], defaultValue: "WPA" },
      { key: "format", label: "Output format", kind: "select", choices: ["png", "svg"], defaultValue: "png" },
    ],
  },
  "vcard-qr-generator": {
    inputMode: "options-only",
    fields: [
      { key: "full_name", label: "Full name", kind: "text", defaultValue: "Alex Rivera" },
      { key: "organization", label: "University / Organization", kind: "text", defaultValue: "Computer Science Dept." },
      { key: "email", label: "Email", kind: "text", defaultValue: "alex@university.edu" },
      { key: "phone", label: "Phone", kind: "text", defaultValue: "+1-555-0142" },
      { key: "format", label: "Output format", kind: "select", choices: ["png", "svg"], defaultValue: "png" },
    ],
  },
  "utm-builder": {
    inputMode: "options-only",
    fields: [
      { key: "url", label: "Destination URL", kind: "text", defaultValue: "https://bop.tools" },
      { key: "source", label: "utm_source", kind: "text", defaultValue: "newsletter" },
      { key: "medium", label: "utm_medium", kind: "text", defaultValue: "email" },
      { key: "campaign", label: "utm_campaign", kind: "text", defaultValue: "spring_launch" },
    ],
  },
  "password-strength-audit": {
    inputMode: "text",
    textLabel: "Candidate password to audit (never logged)",
    textPlaceholder: "Enter a sample password to check entropy & crack resistance...",
    sampleText: "velvet-cosmos-492-prism!",
  },
};

export const ServerToolWorkspace: React.FC<{ toolId: string }> = ({ toolId }) => {
  const backendTool = useCatalogStore((s) => s.backendToolsById[toolId]);
  const refreshUsage = useCatalogStore((s) => s.refreshUsage);

  const config: ToolUiConfig = useMemo(() => {
    if (SERVER_TOOL_CONFIGS[toolId]) return SERVER_TOOL_CONFIGS[toolId];
    return {
      inputMode: backendTool?.supported_mime_types?.length ? "single-file" : "text",
      accept: backendTool?.supported_mime_types,
    };
  }, [toolId, backendTool]);

  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState(config.sampleText || "");
  const [secondaryText, setSecondaryText] = useState("");
  const [options, setOptions] = useState<Record<string, unknown>>({});
  const [phase, setPhase] = useState<"idle" | "uploading" | "running" | "completed" | "failed">("idle");
  const [job, setJob] = useState<BackendJobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const activeJobIdRef = useRef<string | null>(null);

  useEffect(() => {
    setFiles([]);
    setText(config.sampleText || "");
    setSecondaryText("");
    setPhase("idle");
    setJob(null);
    setError(null);
    setPreviewText(null);
    setResultBlob(null);
    if (previewImageUrl) {
      URL.revokeObjectURL(previewImageUrl);
      setPreviewImageUrl(null);
    }
    const defaults: Record<string, unknown> = {};
    for (const f of config.fields || []) {
      defaults[f.key] = f.defaultValue;
    }
    setOptions(defaults);
  }, [toolId]);

  const handleRun = async () => {
    setError(null);
    setPreviewText(null);
    setResultBlob(null);
    if (previewImageUrl) {
      URL.revokeObjectURL(previewImageUrl);
      setPreviewImageUrl(null);
    }
    const parsedOptions: Record<string, unknown> = {};
    for (const field of config.fields || []) {
      const val = options[field.key];
      if (field.kind === "number") {
        parsedOptions[field.key] = Number(val);
      } else if (field.kind === "json") {
        try {
          parsedOptions[field.key] = JSON.parse(String(val || "[]"));
        } catch {
          setError(`Invalid JSON in field "${field.label}".`);
          return;
        }
      } else if (field.key === "angle" || field.key === "scale") {
        parsedOptions[field.key] = Number(val);
      } else {
        parsedOptions[field.key] = val;
      }
    }

    try {
      const uploadedIds: string[] = [];
      if (
        config.inputMode === "single-file" ||
        config.inputMode === "multi-file" ||
        (config.inputMode === "file-or-text" && files.length > 0)
      ) {
        if (files.length === 0) {
          setError("Please select at least one file first.");
          return;
        }
        setPhase("uploading");
        for (const f of files) {
          const uploaded = await bopApi.uploadFile(f);
          uploadedIds.push(uploaded.file_id);
        }
      }

      setPhase("running");
      const inputPayload: {
        file_id?: string;
        file_ids?: string[];
        text?: string;
        secondary_text?: string;
      } = {};

      if (config.inputMode === "multi-file") {
        inputPayload.file_ids = uploadedIds;
      } else if (uploadedIds.length === 1) {
        inputPayload.file_id = uploadedIds[0];
      }

      if (
        config.inputMode === "text" ||
        config.inputMode === "dual-text" ||
        (config.inputMode === "file-or-text" && uploadedIds.length === 0)
      ) {
        inputPayload.text = text;
      }
      if (config.inputMode === "dual-text") {
        inputPayload.secondary_text = secondaryText;
      }

      const created = await bopApi.createJob({
        tool_id: toolId,
        tool_version: backendTool?.version || "1.0.0",
        input: inputPayload,
        options: parsedOptions,
      });

      activeJobIdRef.current = created.job_id;
      let latest = await bopApi.getJobStatus(created.job_id);
      setJob(latest);
      while (latest.status === "queued" || latest.status === "running" || latest.status === "cancelling") {
        await new Promise((r) => window.setTimeout(r, 150));
        latest = await bopApi.getJobStatus(created.job_id);
        setJob(latest);
      }

      if (latest.status !== "completed" || !latest.result) {
        setPhase("failed");
        setError(latest.error_message || `Job ended with status: ${latest.status}`);
        return;
      }
      const { blob, contentType } = await bopApi.downloadJobResult(latest.result.download_url);
      setResultBlob(blob);

      if (contentType.startsWith("image/")) {
        setPreviewImageUrl(URL.createObjectURL(blob));
      } else if (
        contentType.includes("json") ||
        contentType.startsWith("text/") ||
        latest.result.filename.endsWith(".csv") ||
        latest.result.filename.endsWith(".sql") ||
        latest.result.filename.endsWith(".html")
      ) {
        const txt = await blob.text();
        setPreviewText(txt);
      }

      setPhase("completed");
      playSuccessChime();
      refreshUsage();
    } catch (e) {
      setPhase("failed");
      setError(e instanceof Error ? e.message : "Failed to run server job.");
    } finally {
      activeJobIdRef.current = null;
    }
  };

  const handleCancel = async () => {
    if (!activeJobIdRef.current) return;
    try {
      await bopApi.cancelJob(activeJobIdRef.current);
    } catch {
    }
  };

  const handleDownload = () => {
    if (!resultBlob || !job?.result) return;
    const url = URL.createObjectURL(resultBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = job.result.filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {(config.inputMode === "single-file" ||
        config.inputMode === "multi-file" ||
        config.inputMode === "file-or-text") && (
          <div className="space-y-3">
            <FileDropzone
              multiple={config.inputMode === "multi-file"}
              accept={config.accept}
              maxSizeMB={backendTool?.max_input_bytes ? Math.round(backendTool.max_input_bytes / (1024 * 1024)) : 50}
              label={
                config.inputMode === "multi-file"
                  ? "Drop one or more files here"
                  : config.inputMode === "file-or-text"
                    ? "Drop a file (or paste text below)"
                    : "Drop your file here"
              }
              sublabel="Validated by magic bytes on the BOP backend and deleted automatically"
              onFilesSelected={(selected) =>
                setFiles((prev) => (config.inputMode === "multi-file" ? [...prev, ...selected] : [selected[0]]))
              }
              onValidationError={(errs) => setError(errs[0])}
            />
            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((f, idx) => (
                  <FileInformation
                    key={`${f.name}-${idx}`}
                    file={f}
                    onRemove={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      {(config.inputMode === "text" ||
        config.inputMode === "dual-text" ||
        config.inputMode === "file-or-text") && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-medium text-[#575852]">
                {config.textLabel || "Input text"}
              </label>
              {config.sampleText && (
                <button
                  type="button"
                  onClick={() => setText(config.sampleText || "")}
                  className="text-[12.5px] font-medium text-[#5579E8] hover:underline cursor-pointer"
                >
                  Load sample
                </button>
              )}
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder={config.textPlaceholder || "Enter input..."}
              className="w-full p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1A1A1A] border-apple font-mono text-[13.5px] leading-relaxed text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FC4C01]/50"
            />
          </div>
        )}

      {config.inputMode === "dual-text" && (
        <div className="space-y-2">
          <label className="text-[13px] font-medium text-[#575852]">
            {config.secondaryTextLabel || "Comparison text"}
          </label>
          <textarea
            value={secondaryText}
            onChange={(e) => setSecondaryText(e.target.value)}
            rows={5}
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px] text-[#242522] focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
          />
        </div>
      )}
      {config.fields && config.fields.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {config.fields.map((field) => (
            <div
              key={field.key}
              className={field.kind === "json" || field.kind === "textarea" ? "sm:col-span-2" : ""}
            >
              {field.kind === "boolean" ? (
                <label className="flex items-center gap-2.5 h-10 text-[13.5px] font-medium text-[#242522] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(options[field.key])}
                    onChange={(e) => setOptions((prev) => ({ ...prev, [field.key]: e.target.checked }))}
                    className="h-4 w-4 rounded accent-[#242522]"
                  />
                  {field.label}
                </label>
              ) : (
                <label className="flex flex-col gap-1.5 text-[13px] font-medium text-black dark:text-white">
                  <span>{field.label}</span>
                  {field.kind === "select" ? (
                    <select
                      value={String(options[field.key] ?? field.defaultValue ?? "")}
                      onChange={(e) => setOptions((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#1A1A1A] border-apple text-[13.5px] font-normal text-black dark:text-white"
                    >
                      {(field.choices || []).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : field.kind === "json" || field.kind === "textarea" ? (
                    <textarea
                      rows={5}
                      value={String(options[field.key] ?? "")}
                      onChange={(e) => setOptions((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className="w-full p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#1A1A1A] border-apple font-mono text-[12.5px] font-normal text-black dark:text-white"
                    />
                  ) : (
                    <input
                      type={field.kind === "password" ? "password" : field.kind === "number" ? "number" : "text"}
                      value={String(options[field.key] ?? "")}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      placeholder={field.placeholder}
                      onChange={(e) => setOptions((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#1A1A1A] border-apple text-[13.5px] font-normal text-black dark:text-white"
                    />
                  )}
                </label>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleRun} disabled={phase === "uploading" || phase === "running"}>
          {phase === "uploading" || phase === "running" ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Play size={14} />
          )}
          {phase === "uploading"
            ? "Uploading securely..."
            : phase === "running"
              ? "Processing on server..."
              : `Run ${backendTool?.name || toolId}`}
        </Button>

        {phase === "running" && (
          <Button variant="danger" onClick={handleCancel}>
            <XCircle size={15} />
            Cancel
          </Button>
        )}

        {(files.length > 0 || resultBlob || error) && phase !== "running" && (
          <Button
            variant="ghost"
            onClick={() => {
              setFiles([]);
              setError(null);
              setJob(null);
              setPreviewText(null);
              setResultBlob(null);
              setPhase("idle");
            }}
          >
            <Trash2 size={14} />
            Reset
          </Button>
        )}

        <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-[#777871]">
          <Server size={13} className="text-[#9672D9]" />
          FastAPI Engine · {backendTool?.engine || "server"}
        </span>
      </div>

      {error && (
        <div role="alert" className="rounded-[14px] bg-[#FDF2F0] border border-[#EB897B]/40 p-4 flex items-start gap-3 text-[13.5px] text-[#9E3C2F]">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Processing error</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {phase === "completed" && job?.result && (
        <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1A1A1A] border-apple p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[13.5px] font-semibold text-black dark:text-white">{job.result.filename}</p>
              <p className="font-mono text-[12px] text-neutral-500">
                {job.result.mime_type} · {(job.result.size_bytes / 1024).toFixed(1)} KB
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {previewText && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await copyToClipboard(previewText);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              )}
              <Button size="sm" onClick={handleDownload}>
                <Download size={14} />
                Download
              </Button>
            </div>
          </div>

          {previewImageUrl && (
            <div className="rounded-xl bg-white dark:bg-[#121212] border-apple p-4 flex justify-center">
              <img
                src={previewImageUrl}
                alt={job.result.filename}
                className="max-h-[340px] object-contain rounded-lg"
              />
            </div>
          )}

          {previewText && (
            <pre className="max-h-[380px] overflow-auto p-4 rounded-xl bg-white dark:bg-[#0D0D0D] border-apple font-mono text-[12.5px] leading-relaxed text-black dark:text-neutral-200 whitespace-pre-wrap">
              {previewText}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};