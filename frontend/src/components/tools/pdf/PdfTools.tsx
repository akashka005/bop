import React, { useEffect, useState } from "react";
import { Download, Plus, RotateCw } from "lucide-react";
import {
  compressPdfFile,
  extractPdfPages,
  inspectPdf,
  mergePdfFiles,
  parsePageRangeExpression,
  renderPdfToImages,
  rotatePdfPages,
  splitPdfToFiles,
  type RenderedPdfPage,
  type SplitOutputItem,
} from "../../../engines/pdf";
import { downloadBlob, formatFileSize, stripExtension } from "../../../lib/format";
import type { WorkspaceExecutionState } from "../../../types/tool";
import { Button } from "../../ui/Button";
import {
  DownloadButton,
  FileDropzone,
  FileInformation,
  FileQueue,
  ProcessingIndicator,
  ResultPanel,
} from "../../workspace/FileComponents";

export const PdfMergeTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCounts, setPageCounts] = useState<string[]>([]);
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleAddFiles = async (incoming: File[]) => {
    setError(null);
    setResultBlob(null);
    setState("validating");
    const nextMeta: string[] = [];
    for (const f of incoming) {
      try {
        const info = await inspectPdf(f);
        nextMeta.push(`${info.pageCount} page${info.pageCount === 1 ? "" : "s"}`);
      } catch {
        setState("error");
        setError(`“${f.name}” could not be read as a valid PDF.`);
        return;
      }
    }
    setFiles((prev) => [...prev, ...incoming]);
    setPageCounts((prev) => [...prev, ...nextMeta]);
    setState("ready");
  };

  const moveFile = (from: number, to: number) => {
    setFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setPageCounts((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setResultBlob(null);
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPageCounts((prev) => prev.filter((_, i) => i !== idx));
    setResultBlob(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setState("error");
      setError("Please add at least two PDF files to merge.");
      return;
    }
    try {
      setState("processing");
      setError(null);
      setProgress(10);
      const blob = await mergePdfFiles(files, setProgress);
      setResultBlob(blob);
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Failed to merge PDFs.");
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={[".pdf", "application/pdf"]}
        multiple
        label={files.length ? "Add more PDF files" : "Drop PDF files here to merge"}
        sublabel="Select 2 or more PDFs · Up to 50 MB each · Processed locally"
        onFilesSelected={handleAddFiles}
        onValidationError={(errs) => {
          setState("error");
          setError(errs[0]);
        }}
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#242522] tabular-nums">
              Merge order ({files.length} file{files.length === 1 ? "" : "s"})
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFiles([]);
                setPageCounts([]);
                setResultBlob(null);
                setState("idle");
              }}
            >
              Clear all
            </Button>
          </div>

          <FileQueue
            files={files}
            metaByIndex={pageCounts}
            onMove={moveFile}
            onRemove={removeFile}
          />

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button onClick={handleMerge} disabled={files.length < 2 || state === "processing"}>
              Merge {files.length} PDFs
            </Button>
            {files.length === 1 && (
              <span className="text-[13px] text-[#777871]">Add at least one more PDF to merge.</span>
            )}
          </div>
        </div>
      )}

      <ProcessingIndicator state={state} progress={progress} error={error} message="Assembling merged PDF..." />

      {state === "completed" && resultBlob && (
        <ResultPanel
          title="PDFs merged cleanly"
          summary={`Combined ${files.length} documents · Output size ${formatFileSize(resultBlob.size)}`}
        >
          <DownloadButton blob={resultBlob} filename="bop-merged.pdf" label="Download merged PDF" />
        </ResultPanel>
      )}
    </div>
  );
};

export const PdfSplitTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<"each-page" | "ranges">("each-page");
  const [rangeText, setRangeText] = useState("1-2, 3-4");
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ items: SplitOutputItem[]; zipBlob: Blob } | null>(null);

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    setError(null);
    setResult(null);
    setState("validating");
    try {
      const info = await inspectPdf(f);
      setFile(f);
      setPageCount(info.pageCount);
      setRangeText(info.pageCount > 1 ? `1-${Math.ceil(info.pageCount / 2)}, ${Math.ceil(info.pageCount / 2) + 1}-${info.pageCount}` : "1");
      setState("ready");
    } catch {
      setState("error");
      setError("Could not inspect this PDF file.");
    }
  };

  const handleSplit = async () => {
    if (!file) return;
    const groups = rangeText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (mode === "ranges" && groups.length === 0) {
      setState("error");
      setError("Enter at least one valid page range, such as 1-2, 3-5.");
      return;
    }
    try {
      setState("processing");
      setError(null);
      setProgress(10);
      const out = await splitPdfToFiles(file, mode, groups, setProgress);
      if (out.items.length === 0) {
        setState("error");
        setError(`No valid pages matched in your range (document has ${pageCount} pages).`);
        return;
      }
      setResult(out);
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Failed to split PDF.");
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone
          accept={[".pdf", "application/pdf"]}
          label="Drop a PDF to split into pages or ranges"
          onFilesSelected={handleFile}
          onValidationError={(errs) => {
            setState("error");
            setError(errs[0]);
          }}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`${pageCount} page${pageCount === 1 ? "" : "s"}`}
            onRemove={() => {
              setFile(null);
              setResult(null);
              setState("idle");
            }}
          />

          <div className="space-y-3">
            <label className="block text-[13.5px] font-medium text-[#242522]">Split mode</label>
            <div className="inline-flex p-1 rounded-[12px] bg-[#F4F2ED] border border-[#EAE8E1]">
              <button
                type="button"
                onClick={() => setMode("each-page")}
                className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium transition-colors cursor-pointer ${mode === "each-page" ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
                  }`}
              >
                Every page separately ({pageCount} files)
              </button>
              <button
                type="button"
                onClick={() => setMode("ranges")}
                className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium transition-colors cursor-pointer ${mode === "ranges" ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
                  }`}
              >
                Custom ranges
              </button>
            </div>

            {mode === "ranges" && (
              <div>
                <label htmlFor="split-ranges" className="block text-[13px] text-[#777871] mb-1.5">
                  Comma-separated ranges (each range becomes its own PDF, e.g. 1-3, 4-6, 7):
                </label>
                <input
                  id="split-ranges"
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  className="w-full max-w-[420px] h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[14px] text-[#242522] focus:border-[#5579E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            )}
          </div>

          <Button onClick={handleSplit} disabled={state === "processing"}>
            Split PDF
          </Button>
        </div>
      )}

      <ProcessingIndicator state={state} progress={progress} error={error} message="Splitting PDF pages..." />

      {state === "completed" && result && (
        <ResultPanel
          title={`Created ${result.items.length} PDF file${result.items.length === 1 ? "" : "s"}`}
          summary={`Packaged archive size: ${formatFileSize(result.zipBlob.size)}`}
        >
          <div className="flex flex-wrap gap-2.5">
            <DownloadButton
              blob={result.zipBlob}
              filename={`${stripExtension(file?.name || "split")}-split.zip`}
              label="Download all as ZIP"
            />
          </div>
          <ul className="mt-3 divide-y divide-[#EAE8E1] rounded-[12px] bg-[#FFFFFF] border border-[#EAE8E1] overflow-hidden">
            {result.items.slice(0, 12).map((item) => (
              <li key={item.filename} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                <span className="truncate font-mono text-[#242522]">{item.filename}</span>
                <button
                  type="button"
                  onClick={() => downloadBlob(item.blob, item.filename)}
                  className="inline-flex items-center gap-1.5 text-[#5579E8] hover:underline font-medium shrink-0 ml-3 cursor-pointer"
                >
                  <Download size={14} />
                  {formatFileSize(item.blob.size)}
                </button>
              </li>
            ))}
          </ul>
        </ResultPanel>
      )}
    </div>
  );
};

export const PdfCompressTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<"structural" | "balanced" | "strong">("balanced");
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    setError(null);
    setResultBlob(null);
    setState("validating");
    try {
      const info = await inspectPdf(f);
      setFile(f);
      setPageCount(info.pageCount);
      setState("ready");
    } catch {
      setState("error");
      setError("This file does not appear to be a readable PDF.");
    }
  };

  const handleCompress = async () => {
    if (!file) return;
    try {
      setState("processing");
      setError(null);
      setProgress(8);
      const out = await compressPdfFile(file, mode, setProgress);
      setResultBlob(out);
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Compression failed.");
    }
  };

  const savingsPct =
    file && resultBlob
      ? Math.round(((file.size - resultBlob.size) / Math.max(1, file.size)) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone
          accept={[".pdf", "application/pdf"]}
          label="Drop a PDF to compress locally"
          onFilesSelected={handleFile}
          onValidationError={(errs) => {
            setState("error");
            setError(errs[0]);
          }}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`${pageCount} page${pageCount === 1 ? "" : "s"}`}
            onRemove={() => {
              setFile(null);
              setResultBlob(null);
              setState("idle");
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: "structural" as const,
                title: "Lossless Structure",
                desc: "Keeps crisp selectable vector text; strips metadata and compacts object streams.",
              },
              {
                id: "balanced" as const,
                title: "Balanced Compression",
                desc: "Re-encodes heavy pages at clean readability for substantial byte savings.",
              },
              {
                id: "strong" as const,
                title: "Maximum Shrink",
                desc: "Smallest file weight for email attachments and scanned multi-page packets.",
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`p-4 rounded-[14px] border text-left transition-all cursor-pointer ${mode === opt.id
                    ? "bg-[#FFFFFF] border-[#5579E8] ring-2 ring-[#5579E8]/15"
                    : "bg-[#FAF9F6] border-[#EAE8E1] hover:border-[#DCD9D0]"
                  }`}
              >
                <p className="text-[14px] font-semibold text-[#242522]">{opt.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#777871]">{opt.desc}</p>
              </button>
            ))}
          </div>

          <Button onClick={handleCompress} disabled={state === "processing"}>
            Compress PDF
          </Button>
        </div>
      )}

      <ProcessingIndicator state={state} progress={progress} error={error} message="Optimizing PDF pages..." />

      {state === "completed" && file && resultBlob && (
        <ResultPanel
          title={savingsPct > 0 ? `Reduced file size by ${savingsPct}%` : "PDF structure optimized"}
          summary={`Original: ${formatFileSize(file.size)} → Compressed: ${formatFileSize(resultBlob.size)}${savingsPct <= 0 ? " (Your original PDF was already highly compacted.)" : ""
            }`}
        >
          <DownloadButton
            blob={resultBlob}
            filename={`${stripExtension(file.name)}-compressed.pdf`}
            label="Download compressed PDF"
          />
        </ResultPanel>
      )}
    </div>
  );
};

export const PdfRotateTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [scope, setScope] = useState<"all" | "custom">("all");
  const [customRange, setCustomRange] = useState("1");
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    setError(null);
    setResultBlob(null);
    setState("validating");
    try {
      const info = await inspectPdf(f);
      setFile(f);
      setPageCount(info.pageCount);
      setState("ready");
    } catch {
      setState("error");
      setError("Could not open this PDF.");
    }
  };

  const handleRotate = async () => {
    if (!file) return;
    try {
      setState("processing");
      setError(null);
      const targets =
        scope === "all" ? "all" : parsePageRangeExpression(customRange, pageCount);
      if (targets !== "all" && targets.length === 0) {
        setState("error");
        setError("Enter at least one valid page number to rotate.");
        return;
      }
      const out = await rotatePdfPages(file, angle, targets, setProgress);
      setResultBlob(out);
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Failed to rotate PDF.");
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone
          accept={[".pdf", "application/pdf"]}
          label="Drop a PDF to fix page orientation"
          onFilesSelected={handleFile}
          onValidationError={(errs) => {
            setState("error");
            setError(errs[0]);
          }}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`${pageCount} page${pageCount === 1 ? "" : "s"}`}
            onRemove={() => {
              setFile(null);
              setResultBlob(null);
              setState("idle");
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-[13.5px] font-medium text-[#242522] mb-2">
                Clockwise rotation
              </label>
              <div className="flex gap-2">
                {([90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setAngle(deg)}
                    className={`flex-1 h-11 rounded-[12px] border text-[14px] font-mono tabular-nums cursor-pointer transition-colors ${angle === deg
                        ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                        : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1] hover:border-[#DCD9D0]"
                      }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[13.5px] font-medium text-[#242522] mb-2">
                Pages to rotate
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setScope("all")}
                  className={`flex-1 h-11 rounded-[12px] border text-[13.5px] font-medium cursor-pointer ${scope === "all"
                      ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                      : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                    }`}
                >
                  All pages
                </button>
                <button
                  type="button"
                  onClick={() => setScope("custom")}
                  className={`flex-1 h-11 rounded-[12px] border text-[13.5px] font-medium cursor-pointer ${scope === "custom"
                      ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                      : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                    }`}
                >
                  Specific pages
                </button>
              </div>
              {scope === "custom" && (
                <input
                  type="text"
                  value={customRange}
                  onChange={(e) => setCustomRange(e.target.value)}
                  placeholder="e.g. 1, 3-5"
                  className="mt-2.5 w-full h-10 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[13.5px]"
                />
              )}
            </div>
          </div>

          <Button onClick={handleRotate} disabled={state === "processing"}>
            <RotateCw size={16} />
            Rotate PDF {angle}°
          </Button>
        </div>
      )}

      <ProcessingIndicator state={state} progress={progress} error={error} message="Rotating pages..." />

      {state === "completed" && file && resultBlob && (
        <ResultPanel
          title="Orientation updated"
          summary={`Rotated ${scope === "all" ? "all pages" : `pages ${customRange}`} by ${angle}° · ${formatFileSize(resultBlob.size)}`}
        >
          <DownloadButton
            blob={resultBlob}
            filename={`${stripExtension(file.name)}-rotated.pdf`}
            label="Download rotated PDF"
          />
        </ResultPanel>
      )}
    </div>
  );
};

export const PdfExtractTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [expr, setExpr] = useState("");
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    setError(null);
    setResultBlob(null);
    setState("validating");
    try {
      const info = await inspectPdf(f);
      setFile(f);
      setPageCount(info.pageCount);
      setSelected([0]);
      setExpr("1");
      setState("ready");
    } catch {
      setState("error");
      setError("Could not read this PDF.");
    }
  };

  const togglePage = (zeroIdx: number) => {
    setSelected((prev) => {
      const exists = prev.includes(zeroIdx);
      const next = exists ? prev.filter((i) => i !== zeroIdx) : [...prev, zeroIdx].sort((a, b) => a - b);
      setExpr(next.map((i) => i + 1).join(", "));
      return next;
    });
  };

  const handleExtract = async () => {
    if (!file) return;
    const indices = expr.trim() ? parsePageRangeExpression(expr, pageCount) : selected;
    if (indices.length === 0) {
      setState("error");
      setError("Select at least one page to extract.");
      return;
    }
    try {
      setState("processing");
      setError(null);
      const blob = await extractPdfPages(file, indices, setProgress);
      setResultBlob(blob);
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Extraction failed.");
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone
          accept={[".pdf", "application/pdf"]}
          label="Drop a PDF to extract specific pages"
          onFilesSelected={handleFile}
          onValidationError={(errs) => {
            setState("error");
            setError(errs[0]);
          }}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`${pageCount} total page${pageCount === 1 ? "" : "s"}`}
            onRemove={() => {
              setFile(null);
              setResultBlob(null);
              setState("idle");
            }}
          />

          <div>
            <label htmlFor="extract-expr" className="block text-[13.5px] font-medium text-[#242522]">
              Pages to extract (tap tiles below or type ranges like 1, 3-5)
            </label>
            <input
              id="extract-expr"
              type="text"
              value={expr}
              onChange={(e) => {
                setExpr(e.target.value);
                setSelected(parsePageRangeExpression(e.target.value, pageCount));
              }}
              className="mt-2 w-full max-w-[420px] h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[14px]"
            />

            {pageCount <= 48 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {Array.from({ length: pageCount }, (_, idx) => {
                  const active = selected.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => togglePage(idx)}
                      className={`h-10 min-w-[42px] px-2.5 rounded-[10px] border font-mono text-[13px] tabular-nums cursor-pointer transition-colors ${active
                          ? "bg-[#5579E8] text-white border-[#5579E8]"
                          : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1] hover:border-[#DCD9D0]"
                        }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Button onClick={handleExtract} disabled={state === "processing"}>
            <Plus size={16} />
            Extract {selected.length || ""} selected page{selected.length === 1 ? "" : "s"}
          </Button>
        </div>
      )}

      <ProcessingIndicator state={state} progress={progress} error={error} message="Extracting selected pages..." />

      {state === "completed" && file && resultBlob && (
        <ResultPanel
          title="Pages extracted"
          summary={`Saved ${selected.length} page${selected.length === 1 ? "" : "s"} · ${formatFileSize(resultBlob.size)}`}
        >
          <DownloadButton
            blob={resultBlob}
            filename={`${stripExtension(file.name)}-extracted.pdf`}
            label="Download extracted PDF"
          />
        </ResultPanel>
      )}
    </div>
  );
};
export const PdfToImagesTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [format, setFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [scale, setScale] = useState<number>(1.5);
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ pages: RenderedPdfPage[]; zipBlob: Blob } | null>(null);

  useEffect(() => {
    return () => {
      result?.pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, [result]);

  const handleFile = async (incoming: File[]) => {
    const f = incoming[0];
    setError(null);
    result?.pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setResult(null);
    setState("validating");
    try {
      const info = await inspectPdf(f);
      setFile(f);
      setPageCount(info.pageCount);
      setState("ready");
    } catch {
      setState("error");
      setError("Could not read this PDF file.");
    }
  };

  const handleRender = async () => {
    if (!file) return;
    try {
      setState("processing");
      setError(null);
      setProgress(5);
      const out = await renderPdfToImages(file, format, scale, 0.9, setProgress);
      setResult(out);
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Rendering pages failed.");
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone
          accept={[".pdf", "application/pdf"]}
          maxSizeMB={40}
          label="Drop a PDF to render pages as crisp images"
          onFilesSelected={handleFile}
          onValidationError={(errs) => {
            setState("error");
            setError(errs[0]);
          }}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`${pageCount} page${pageCount === 1 ? "" : "s"}`}
            onRemove={() => {
              result?.pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
              setResult(null);
              setFile(null);
              setState("idle");
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13.5px] font-medium text-[#242522] mb-2">Output format</label>
              <div className="flex gap-2">
                {[
                  { label: "PNG", val: "image/png" as const },
                  { label: "JPEG", val: "image/jpeg" as const },
                  { label: "WebP", val: "image/webp" as const },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setFormat(opt.val)}
                    className={`flex-1 h-10 rounded-[10px] border text-[13.5px] font-medium cursor-pointer ${format === opt.val
                        ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                        : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[13.5px] font-medium text-[#242522] mb-2">Resolution scale</label>
              <div className="flex gap-2">
                {[
                  { label: "1× Web", val: 1 },
                  { label: "1.5× Crisp", val: 1.5 },
                  { label: "2× Retina", val: 2 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setScale(opt.val)}
                    className={`flex-1 h-10 rounded-[10px] border text-[13.5px] font-medium cursor-pointer ${scale === opt.val
                        ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                        : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Button onClick={handleRender} disabled={state === "processing"}>
            Render {pageCount} page{pageCount === 1 ? "" : "s"} to images
          </Button>
        </div>
      )}

      <ProcessingIndicator state={state} progress={progress} error={error} message="Rendering PDF pages on local canvas..." />

      {state === "completed" && file && result && (
        <ResultPanel
          title={`Rendered ${result.pages.length} page image${result.pages.length === 1 ? "" : "s"}`}
          summary={`ZIP bundle size: ${formatFileSize(result.zipBlob.size)}`}
        >
          <DownloadButton
            blob={result.zipBlob}
            filename={`${stripExtension(file.name)}-images.zip`}
            label="Download all pages (ZIP)"
          />

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {result.pages.map((p) => (
              <div
                key={p.pageNumber}
                className="rounded-[14px] bg-[#FFFFFF] border border-[#EAE8E1] p-3 flex flex-col justify-between gap-2.5"
              >
                <img
                  src={p.previewUrl}
                  alt={`Page ${p.pageNumber}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-contain bg-[#FAF9F6] rounded-[8px]"
                />
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-mono tabular-nums text-[#777871]">
                    Page {p.pageNumber} · {p.width}×{p.height}
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadBlob(p.blob, p.filename)}
                    className="inline-flex items-center gap-1 text-[#5579E8] font-medium hover:underline cursor-pointer"
                  >
                    <Download size={13} />
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>
        </ResultPanel>
      )}
    </div>
  );
};