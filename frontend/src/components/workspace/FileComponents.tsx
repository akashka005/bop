import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  File as FileIcon,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { downloadBlob, formatFileSize } from "../../lib/format";
import type { WorkspaceExecutionState } from "../../types/tool";
import { Button } from "../ui/Button";

/* 1. FileValidation helper */
export interface ValidationResult {
  validFiles: File[];
  errors: string[];
}

export function validateFiles(
  files: FileList | File[],
  options: { accept?: string[]; maxSizeMB?: number; maxCount?: number }
): ValidationResult {
  const arr = Array.from(files);
  const validFiles: File[] = [];
  const errors: string[] = [];
  const maxBytes = (options.maxSizeMB ?? 50) * 1024 * 1024;

  for (const file of arr) {
    if (options.accept && options.accept.length > 0) {
      const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
      const ok = options.accept.some((rule) => {
        if (rule.startsWith(".")) return ext === rule.toLowerCase();
        if (rule.endsWith("/*")) return file.type.startsWith(rule.replace("/*", "/"));
        return file.type === rule;
      });
      if (!ok) {
        errors.push(`“${file.name}” is not a supported format (${options.accept.join(", ")}).`);
        continue;
      }
    }
    if (file.size > maxBytes) {
      errors.push(`“${file.name}” exceeds the ${options.maxSizeMB ?? 50} MB limit.`);
      continue;
    }
    validFiles.push(file);
  }

  if (options.maxCount && validFiles.length > options.maxCount) {
    errors.push(`Selected ${validFiles.length} files; only the first ${options.maxCount} will be used.`);
    return { validFiles: validFiles.slice(0, options.maxCount), errors };
  }

  return { validFiles, errors };
}

/* 2. FileDropzone */
interface FileDropzoneProps {
  accept?: string[];
  multiple?: boolean;
  maxSizeMB?: number;
  label?: string;
  sublabel?: string;
  onFilesSelected: (files: File[]) => void;
  onValidationError?: (errors: string[]) => void;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  accept,
  multiple = false,
  maxSizeMB = 50,
  label = "Drop your file here, or browse",
  sublabel,
  onFilesSelected,
  onValidationError,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const { validFiles, errors } = validateFiles(fileList, {
      accept,
      maxSizeMB,
      maxCount: multiple ? 40 : 1,
    });
    if (errors.length > 0) onValidationError?.(errors);
    if (validFiles.length > 0) onFilesSelected(validFiles);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group relative rounded-[18px] border border-dashed p-8 sm:p-10 text-center transition-all duration-150 cursor-pointer ${
        dragging
          ? "border-[#5579E8] bg-[#5579E8]/[0.05] scale-[0.995]"
          : "border-[#DCD9D0] bg-[#FAF9F6] hover:border-[#5579E8]/60 hover:bg-[#F4F2ED]/60"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept?.join(",")}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <div className="mx-auto h-12 w-12 rounded-[14px] bg-[#FFFFFF] border border-[#EAE8E1] flex items-center justify-center text-[#5579E8] shadow-[0_2px_8px_rgba(36,37,34,0.04)] group-hover:-translate-y-0.5 transition-transform">
        <UploadCloud size={22} strokeWidth={1.75} />
      </div>
      <p className="mt-4 text-[15.5px] font-medium text-[#242522]">{label}</p>
      <p className="mt-1 text-[13px] text-[#777871]">
        {sublabel ||
          `${accept ? accept.join(", ") : "Any file"} · Up to ${maxSizeMB} MB · Runs locally on your device`}
      </p>
    </div>
  );
};

/* 3. FileInformation */
export const FileInformation: React.FC<{
  file: File;
  extra?: string;
  onRemove?: () => void;
}> = ({ file, extra, onRemove }) => (
  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1]">
    <div className="flex items-center gap-3 min-w-0">
      <span className="h-9 w-9 rounded-[10px] bg-[#FFFFFF] border border-[#EAE8E1] flex items-center justify-center text-[#5579E8] shrink-0">
        <FileIcon size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-[#242522] truncate">{file.name}</p>
        <p className="text-[12px] text-[#777871] font-mono tabular-nums">
          {formatFileSize(file.size)}
          {extra ? ` · ${extra}` : ""}
        </p>
      </div>
    </div>
    {onRemove && (
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
        className="h-9 w-9 inline-flex items-center justify-center rounded-[10px] text-[#777871] hover:text-[#B94A3B] hover:bg-[#FDF2F0] transition-colors cursor-pointer shrink-0"
      >
        <Trash2 size={16} />
      </button>
    )}
  </div>
);

/* 4. FileQueue (with reordering) */
export const FileQueue: React.FC<{
  files: File[];
  metaByIndex?: string[];
  onMove?: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}> = ({ files, metaByIndex, onMove, onRemove }) => (
  <ul className="space-y-2">
    {files.map((file, idx) => (
      <li
        key={`${file.name}-${file.size}-${idx}`}
        className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[12px] font-mono tabular-nums text-[#9A9A92] w-5 text-center shrink-0">
            {idx + 1}
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-medium text-[#242522] truncate">{file.name}</p>
            <p className="text-[12px] text-[#777871] font-mono tabular-nums">
              {formatFileSize(file.size)}
              {metaByIndex?.[idx] ? ` · ${metaByIndex[idx]}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onMove && (
            <>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => onMove(idx, idx - 1)}
                aria-label={`Move ${file.name} up`}
                className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#777871] hover:bg-[#EAE8E1]/60 disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                disabled={idx === files.length - 1}
                onClick={() => onMove(idx, idx + 1)}
                aria-label={`Move ${file.name} down`}
                className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#777871] hover:bg-[#EAE8E1]/60 disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown size={15} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onRemove(idx)}
            aria-label={`Remove ${file.name}`}
            className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] text-[#777871] hover:text-[#B94A3B] hover:bg-[#FDF2F0] cursor-pointer"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </li>
    ))}
  </ul>
);

/* 5. ProgressBar & ProcessingIndicator */
export const ProgressBar: React.FC<{ value: number; label?: string }> = ({ value, label }) => (
  <div className="space-y-1.5" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    {label && (
      <div className="flex items-center justify-between text-[12.5px] text-[#777871]">
        <span>{label}</span>
        <span className="font-mono tabular-nums">{Math.round(value)}%</span>
      </div>
    )}
    <div className="h-2 rounded-full bg-[#F4F2ED] overflow-hidden">
      <div
        className="h-full rounded-full bg-[#5579E8] transition-all duration-200"
        style={{ width: `${Math.max(4, Math.min(100, value))}%` }}
      />
    </div>
  </div>
);

export const ProcessingIndicator: React.FC<{
  state: WorkspaceExecutionState;
  progress?: number;
  message?: string;
  error?: string | null;
}> = ({ state, progress = 0, message, error }) => {
  if (state === "processing" || state === "validating") {
    return (
      <div className="rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] p-4 space-y-3" aria-live="polite">
        <div className="flex items-center gap-2.5 text-[14px] font-medium text-[#242522]">
          <Loader2 size={17} className="animate-spin text-[#5579E8]" />
          <span>{message || (state === "validating" ? "Validating file..." : "Processing locally...")}</span>
        </div>
        {progress > 0 && <ProgressBar value={progress} />}
      </div>
    );
  }

  if (state === "error" && error) {
    return (
      <div
        role="alert"
        className="rounded-[14px] bg-[#FDF2F0] border border-[#EB897B]/40 p-4 flex items-start gap-3 text-[13.5px] text-[#9E3C2F]"
      >
        <AlertCircle size={18} className="shrink-0 mt-0.5" />
        <div>
          <p className="font-medium">Something needs attention</p>
          <p className="mt-0.5 text-[#7A352B]">{error}</p>
        </div>
      </div>
    );
  }

  return null;
};

/* 6. FilePreview */
export const FilePreview: React.FC<{
  src: string;
  alt: string;
  caption?: string;
}> = ({ src, alt, caption }) => (
  <figure className="rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] p-3">
    <div className="flex items-center justify-center max-h-[340px] overflow-hidden rounded-[10px] bg-[#FFFFFF]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="max-h-[320px] w-auto object-contain"
      />
    </div>
    {caption && (
      <figcaption className="mt-2.5 text-[12px] text-[#777871] text-center font-mono tabular-nums">
        {caption}
      </figcaption>
    )}
  </figure>
);

/* 7. DownloadButton & ResultPanel */
export const DownloadButton: React.FC<{
  blob: Blob;
  filename: string;
  label?: string;
}> = ({ blob, filename, label = "Download file" }) => (
  <Button onClick={() => downloadBlob(blob, filename)}>
    <Download size={16} />
    {label}
  </Button>
);

export const ResultPanel: React.FC<{
  title: string;
  summary?: string;
  children?: React.ReactNode;
}> = ({ title, summary, children }) => (
  <div className="rounded-[18px] bg-[#F4F8F6] border border-[#55A98B]/30 p-5 space-y-4" aria-live="polite">
    <div className="flex items-start gap-3">
      <CheckCircle2 size={20} className="text-[#2E7E63] shrink-0 mt-0.5" />
      <div>
        <h3 className="text-[15.5px] font-semibold text-[#242522]">{title}</h3>
        {summary && <p className="mt-0.5 text-[13.5px] text-[#575852] tabular-nums">{summary}</p>}
      </div>
    </div>
    {children}
  </div>
);
