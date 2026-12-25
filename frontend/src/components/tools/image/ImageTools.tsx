import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Unlink2 } from "lucide-react";
import {
  contrastRatio,
  convertImageFormat,
  cropImageCanvas,
  fileToDataUrl,
  hexToRgb,
  loadImageFile,
  resizeImageCanvas,
  rgbToHex,
  rgbToHsl,
  type LoadedImageInfo,
} from "../../../engines/image";
import {
  copyToClipboard,
  downloadText,
  formatFileSize,
  stripExtension,
} from "../../../lib/format";
import type { WorkspaceExecutionState } from "../../../types/tool";
import { Button } from "../../ui/Button";
import {
  DownloadButton,
  FileDropzone,
  FileInformation,
  FilePreview,
  ProcessingIndicator,
  ResultPanel,
} from "../../workspace/FileComponents";
export const ImageResizeTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<LoadedImageInfo | null>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [outputMime, setOutputMime] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [state, setState] = useState<WorkspaceExecutionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (info?.url) URL.revokeObjectURL(info.url);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [info, resultUrl]);

  const handleSelect = async (files: File[]) => {
    const f = files[0];
    setError(null);
    setResultBlob(null);
    setState("validating");
    try {
      const loaded = await loadImageFile(f);
      setFile(f);
      setInfo(loaded);
      setWidth(loaded.width);
      setHeight(loaded.height);
      setOutputMime(
        f.type === "image/jpeg" || f.type === "image/webp" ? f.type : "image/png"
      );
      setState("ready");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Could not load image.");
    }
  };

  const updateWidth = (nextW: number) => {
    const clamped = Math.max(1, Math.min(8000, nextW || 1));
    setWidth(clamped);
    if (lockRatio && info) {
      setHeight(Math.max(1, Math.round((clamped / info.width) * info.height)));
    }
  };

  const updateHeight = (nextH: number) => {
    const clamped = Math.max(1, Math.min(8000, nextH || 1));
    setHeight(clamped);
    if (lockRatio && info) {
      setWidth(Math.max(1, Math.round((clamped / info.height) * info.width)));
    }
  };

  const applyScalePreset = (factor: number) => {
    if (!info) return;
    setWidth(Math.max(1, Math.round(info.width * factor)));
    setHeight(Math.max(1, Math.round(info.height * factor)));
  };

  const handleResize = async () => {
    if (!info) return;
    try {
      setState("processing");
      const blob = await resizeImageCanvas(info.image, width, height, outputMime, 0.92);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResultBlob(blob);
      setResultUrl(URL.createObjectURL(blob));
      setState("completed");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Resize failed.");
    }
  };

  const ext = outputMime === "image/png" ? "png" : outputMime === "image/webp" ? "webp" : "jpg";

  return (
    <div className="space-y-6">
      {!file || !info ? (
        <FileDropzone
          accept={["image/png", "image/jpeg", "image/webp"]}
          maxSizeMB={30}
          label="Drop an image to resize"
          onFilesSelected={handleSelect}
          onValidationError={(errs) => {
            setState("error");
            setError(errs[0]);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-3">
            <FileInformation
              file={file}
              extra={`${info.width} × ${info.height} px`}
              onRemove={() => {
                setFile(null);
                setInfo(null);
                setResultBlob(null);
                setState("idle");
              }}
            />
            <FilePreview
              src={resultUrl || info.url}
              alt="Image preview"
              caption={
                resultBlob
                  ? `Resized: ${width} × ${height} px · ${formatFileSize(resultBlob.size)}`
                  : `Original: ${info.width} × ${info.height} px`
              }
            />
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="block text-[13px] font-medium text-[#242522] mb-1.5">Width (px)</label>
                <input
                  type="number"
                  min={1}
                  max={8000}
                  value={width}
                  onChange={(e) => updateWidth(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums text-[14.5px]"
                />
              </div>
              <button
                type="button"
                onClick={() => setLockRatio((l) => !l)}
                aria-label={lockRatio ? "Unlock aspect ratio" : "Lock aspect ratio"}
                title={lockRatio ? "Aspect ratio locked" : "Aspect ratio unlocked"}
                className={`h-11 w-11 inline-flex items-center justify-center rounded-[12px] border cursor-pointer shrink-0 ${lockRatio
                    ? "bg-[#5579E8]/10 border-[#5579E8]/30 text-[#3B5CC9]"
                    : "bg-[#FAF9F6] border-[#DCD9D0] text-[#777871]"
                  }`}
              >
                {lockRatio ? <Link2 size={17} /> : <Unlink2 size={17} />}
              </button>
              <div className="flex-1">
                <label className="block text-[13px] font-medium text-[#242522] mb-1.5">Height (px)</label>
                <input
                  type="number"
                  min={1}
                  max={8000}
                  value={height}
                  onChange={(e) => updateHeight(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums text-[14.5px]"
                />
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-medium text-[#242522] mb-2">Quick scale</span>
              <div className="flex flex-wrap gap-2">
                {[0.25, 0.5, 0.75, 1, 1.5, 2].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => applyScalePreset(f)}
                    className="h-9 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#EAE8E1] hover:border-[#DCD9D0] font-mono text-[12.5px] cursor-pointer"
                  >
                    {Math.round(f * 100)}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-medium text-[#242522] mb-2">Output format</span>
              <div className="flex gap-2">
                {[
                  { label: "PNG", val: "image/png" as const },
                  { label: "JPEG", val: "image/jpeg" as const },
                  { label: "WebP", val: "image/webp" as const },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setOutputMime(opt.val)}
                    className={`flex-1 h-10 rounded-[10px] border text-[13.5px] font-medium cursor-pointer ${outputMime === opt.val
                        ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                        : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button onClick={handleResize}>Apply resize</Button>
              {resultBlob && (
                <DownloadButton
                  blob={resultBlob}
                  filename={`${stripExtension(file.name)}-${width}x${height}.${ext}`}
                  label="Download resized"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <ProcessingIndicator state={state} error={error} />
    </div>
  );
};
export const ImageCompressTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<LoadedImageInfo | null>(null);
  const [quality, setQuality] = useState(78);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg">("image/webp");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (info?.url) URL.revokeObjectURL(info.url);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [info, resultUrl]);

  useEffect(() => {
    if (!info) return;
    let active = true;
    convertImageFormat(info.image, format, quality / 100)
      .then((blob) => {
        if (!active) return;
        setResultBlob(blob);
        setResultUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Compression failed."));
    return () => {
      active = false;
    };
  }, [info, quality, format]);

  const handleSelect = async (files: File[]) => {
    setError(null);
    try {
      const loaded = await loadImageFile(files[0]);
      setFile(files[0]);
      setInfo(loaded);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to decode image.");
    }
  };

  const savedPct =
    file && resultBlob
      ? Math.round(((file.size - resultBlob.size) / Math.max(1, file.size)) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {!file || !info ? (
        <FileDropzone
          accept={["image/png", "image/jpeg", "image/webp"]}
          maxSizeMB={30}
          label="Drop an image to compress"
          onFilesSelected={handleSelect}
          onValidationError={(errs) => setError(errs[0])}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-3">
            <FileInformation
              file={file}
              extra={`${info.width} × ${info.height} px`}
              onRemove={() => {
                setFile(null);
                setInfo(null);
                setResultBlob(null);
              }}
            />
            {resultUrl && (
              <FilePreview
                src={resultUrl}
                alt="Compressed preview"
                caption={`Live compressed preview · ${formatFileSize(resultBlob?.size || 0)}`}
              />
            )}
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="flex items-center justify-between text-[13.5px] font-medium mb-2">
                <span>Quality</span>
                <span className="font-mono tabular-nums text-[#5579E8]">{quality}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={98}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-[#5579E8]"
              />
            </div>

            <div>
              <span className="block text-[13.5px] font-medium mb-2">Compression codec</span>
              <div className="flex gap-2">
                {[
                  { label: "WebP (Smallest)", val: "image/webp" as const },
                  { label: "JPEG (Universal)", val: "image/jpeg" as const },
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

            {resultBlob && (
              <ResultPanel
                title={savedPct > 0 ? `Saved ${savedPct}% (${formatFileSize(file.size - resultBlob.size)})` : "Compressed output ready"}
                summary={`${formatFileSize(file.size)} → ${formatFileSize(resultBlob.size)}`}
              >
                <DownloadButton
                  blob={resultBlob}
                  filename={`${stripExtension(file.name)}-compressed.${format === "image/webp" ? "webp" : "jpg"}`}
                  label="Download compressed image"
                />
              </ResultPanel>
            )}
          </div>
        </div>
      )}
      {error && <ProcessingIndicator state="error" error={error} />}
    </div>
  );
};

export const ImageCropTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<LoadedImageInfo | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 300, height: 300 });
  const [aspect, setAspect] = useState<string>("free");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (info?.url) URL.revokeObjectURL(info.url);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [info, resultUrl]);

  const handleSelect = async (files: File[]) => {
    setError(null);
    setResultBlob(null);
    try {
      const loaded = await loadImageFile(files[0]);
      setFile(files[0]);
      setInfo(loaded);
      const w = Math.round(loaded.width * 0.8);
      const h = Math.round(loaded.height * 0.8);
      setCrop({
        x: Math.round((loaded.width - w) / 2),
        y: Math.round((loaded.height - h) / 2),
        width: w,
        height: h,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load image.");
    }
  };

  const applyAspectPreset = (preset: string) => {
    setAspect(preset);
    if (!info || preset === "free") return;
    const [rw, rh] = preset.split(":").map(Number);
    const targetRatio = rw / rh;
    let w = info.width;
    let h = Math.round(w / targetRatio);
    if (h > info.height) {
      h = info.height;
      w = Math.round(h * targetRatio);
    }
    setCrop({
      x: Math.round((info.width - w) / 2),
      y: Math.round((info.height - h) / 2),
      width: w,
      height: h,
    });
  };

  const handleExport = async () => {
    if (!info) return;
    try {
      const blob = await cropImageCanvas(info.image, crop, "image/png", 0.95);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResultBlob(blob);
      setResultUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Crop export failed.");
    }
  };

  return (
    <div className="space-y-6">
      {!file || !info ? (
        <FileDropzone
          accept={["image/png", "image/jpeg", "image/webp"]}
          maxSizeMB={30}
          label="Drop an image to crop"
          onFilesSelected={handleSelect}
          onValidationError={(errs) => setError(errs[0])}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <FileInformation
              file={file}
              extra={`${info.width} × ${info.height} px`}
              onRemove={() => {
                setFile(null);
                setInfo(null);
                setResultBlob(null);
              }}
            />
            <div className="rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] p-4 flex justify-center">
              <div className="relative inline-block max-w-full overflow-hidden rounded-[10px]">
                <img
                  src={info.url}
                  alt="Crop source"
                  referrerPolicy="no-referrer"
                  className="block max-h-[380px] w-auto select-none"
                />
                <div
                  className="absolute border-2 border-[#5579E8] bg-[#5579E8]/10 pointer-events-none shadow-[0_0_0_9999px_rgba(36,37,34,0.38)]"
                  style={{
                    left: `${(crop.x / info.width) * 100}%`,
                    top: `${(crop.y / info.height) * 100}%`,
                    width: `${(crop.width / info.width) * 100}%`,
                    height: `${(crop.height / info.height) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div>
              <span className="block text-[13.5px] font-medium text-[#242522] mb-2">Aspect ratio</span>
              <div className="flex flex-wrap gap-2">
                {["free", "1:1", "4:3", "16:9", "3:4"].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => applyAspectPreset(r)}
                    className={`h-9 px-3.5 rounded-[10px] border text-[13px] font-medium cursor-pointer ${aspect === r
                        ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                        : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                      }`}
                  >
                    {r === "free" ? "Free" : r}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "x" as const, label: "Left (X)", max: Math.max(0, info.width - crop.width) },
                { key: "y" as const, label: "Top (Y)", max: Math.max(0, info.height - crop.height) },
                { key: "width" as const, label: "Width", max: info.width - crop.x },
                { key: "height" as const, label: "Height", max: info.height - crop.y },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-[12.5px] text-[#777871] mb-1">{field.label} (px)</label>
                  <input
                    type="number"
                    min={field.key === "width" || field.key === "height" ? 10 : 0}
                    max={field.max}
                    value={crop[field.key]}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(field.max, Number(e.target.value) || 0));
                      setCrop((prev) => ({ ...prev, [field.key]: val }));
                    }}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono tabular-nums text-[14px]"
                  />
                </div>
              ))}
            </div>

            <Button onClick={handleExport}>Export cropped image</Button>

            {resultBlob && resultUrl && (
              <ResultPanel
                title="Crop ready"
                summary={`${crop.width} × ${crop.height} px · ${formatFileSize(resultBlob.size)}`}
              >
                <FilePreview src={resultUrl} alt="Cropped result" />
                <DownloadButton
                  blob={resultBlob}
                  filename={`${stripExtension(file.name)}-cropped.png`}
                  label="Download cropped PNG"
                />
              </ResultPanel>
            )}
          </div>
        </div>
      )}
      {error && <ProcessingIndicator state="error" error={error} />}
    </div>
  );
};

export const ImageFormatConverterTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<LoadedImageInfo | null>(null);
  const [target, setTarget] = useState<"image/png" | "image/jpeg" | "image/webp">("image/webp");
  const [quality, setQuality] = useState(90);
  const [matte, setMatte] = useState("#FFFFFF");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (info?.url) URL.revokeObjectURL(info.url);
    };
  }, [info]);

  const handleSelect = async (files: File[]) => {
    setError(null);
    setResultBlob(null);
    try {
      const loaded = await loadImageFile(files[0]);
      setFile(files[0]);
      setInfo(loaded);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load image.");
    }
  };

  const handleConvert = async () => {
    if (!info) return;
    try {
      const blob = await convertImageFormat(info.image, target, quality / 100, matte);
      setResultBlob(blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Conversion failed.");
    }
  };

  const ext = target === "image/png" ? "png" : target === "image/webp" ? "webp" : "jpg";

  return (
    <div className="space-y-6">
      {!file || !info ? (
        <FileDropzone
          accept={["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"]}
          maxSizeMB={30}
          label="Drop an image to convert format"
          onFilesSelected={handleSelect}
          onValidationError={(errs) => setError(errs[0])}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`${info.width} × ${info.height} px · ${file.type || "image"}`}
            onRemove={() => {
              setFile(null);
              setInfo(null);
              setResultBlob(null);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="block text-[13px] font-medium mb-2">Target format</span>
              <div className="flex gap-2">
                {[
                  { label: "PNG", val: "image/png" as const },
                  { label: "JPEG", val: "image/jpeg" as const },
                  { label: "WebP", val: "image/webp" as const },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => {
                      setTarget(opt.val);
                      setResultBlob(null);
                    }}
                    className={`flex-1 h-10 rounded-[10px] border text-[13.5px] font-medium cursor-pointer ${target === opt.val
                        ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                        : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {target !== "image/png" && (
              <div>
                <div className="flex justify-between text-[13px] font-medium mb-2">
                  <span>Quality</span>
                  <span className="font-mono tabular-nums">{quality}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-[#5579E8]"
                />
              </div>
            )}

            {target === "image/jpeg" && (
              <div>
                <label className="block text-[13px] font-medium mb-2">Transparency background</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={matte}
                    onChange={(e) => setMatte(e.target.value)}
                    className="h-10 w-12 rounded-[8px] border border-[#DCD9D0] cursor-pointer"
                  />
                  <span className="font-mono text-[13px] text-[#777871]">{matte}</span>
                </div>
              </div>
            )}
          </div>

          <Button onClick={handleConvert}>Convert to {ext.toUpperCase()}</Button>

          {resultBlob && (
            <ResultPanel
              title={`Converted to ${ext.toUpperCase()}`}
              summary={`${formatFileSize(file.size)} → ${formatFileSize(resultBlob.size)}`}
            >
              <DownloadButton
                blob={resultBlob}
                filename={`${stripExtension(file.name)}.${ext}`}
                label={`Download .${ext}`}
              />
            </ResultPanel>
          )}
        </div>
      )}
      {error && <ProcessingIndicator state="error" error={error} />}
    </div>
  );
};

export const ColorPickerTool: React.FC = () => {
  const [hex, setHex] = useState("#5579E8");
  const [swatches, setSwatches] = useState<string[]>([
    "#5579E8",
    "#9672D9",
    "#EB897B",
    "#55A98B",
    "#DDA64E",
    "#D77DAB",
  ]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [imgInfo, setImgInfo] = useState<LoadedImageInfo | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!imgInfo || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const maxW = 640;
    const scale = Math.min(1, maxW / imgInfo.width);
    canvas.width = Math.round(imgInfo.width * scale);
    canvas.height = Math.round(imgInfo.height * scale);
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(imgInfo.image, 0, 0, canvas.width, canvas.height);
  }, [imgInfo]);

  useEffect(() => {
    return () => {
      if (imgInfo?.url) URL.revokeObjectURL(imgInfo.url);
    };
  }, [imgInfo]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const sampled = rgbToHex(pixel[0], pixel[1], pixel[2]);
    setHex(sampled);
    setSwatches((prev) => [sampled, ...prev.filter((c) => c !== sampled)].slice(0, 12));
  };

  const rgb = hexToRgb(hex) || { r: 85, g: 121, b: 232 };
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const contrastWhite = contrastRatio(hex, "#FFFFFF");
  const contrastInk = contrastRatio(hex, "#242522");

  const copyVal = async (key: string, value: string) => {
    await copyToClipboard(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1400);
  };

  const formats = [
    { key: "HEX", val: hex.toUpperCase() },
    { key: "RGB", val: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
    { key: "HSL", val: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-semibold text-[#242522]">
            Sample from an image (optional)
          </h3>
          {imgInfo && (
            <Button variant="ghost" size="sm" onClick={() => setImgInfo(null)}>
              Remove image
            </Button>
          )}
        </div>

        {!imgInfo ? (
          <FileDropzone
            accept={["image/png", "image/jpeg", "image/webp"]}
            maxSizeMB={20}
            label="Drop an image to click & sample exact pixel colors"
            onFilesSelected={async (files) => {
              const loaded = await loadImageFile(files[0]);
              setImgInfo(loaded);
            }}
          />
        ) : (
          <div className="rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] p-3 text-center">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="max-w-full max-h-[380px] mx-auto rounded-[10px] cursor-crosshair"
            />
            <p className="mt-2 text-[12.5px] text-[#777871]">
              Click anywhere on the image to sample a pixel color.
            </p>
          </div>
        )}
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div
          className="h-32 rounded-[18px] border border-[#EAE8E1] flex items-end justify-between p-4 transition-colors"
          style={{ backgroundColor: hex }}
        >
          <span
            className="font-mono text-[16px] font-semibold"
            style={{ color: contrastWhite >= contrastInk ? "#FFFFFF" : "#242522" }}
          >
            {hex.toUpperCase()}
          </span>
          <input
            type="color"
            value={hex}
            aria-label="Choose custom color"
            onChange={(e) => {
              const next = e.target.value.toUpperCase();
              setHex(next);
            }}
            className="h-9 w-11 rounded-[8px] border border-white/60 cursor-pointer bg-transparent"
          />
        </div>

        <div className="space-y-2">
          {formats.map((f) => (
            <div
              key={f.key}
              className="flex items-center justify-between px-4 py-2.5 rounded-[12px] bg-[#FAF9F6] border border-[#EAE8E1]"
            >
              <div>
                <span className="text-[11.5px] text-[#9A9A92] mr-3">{f.key}</span>
                <span className="font-mono text-[13.5px] text-[#242522]">{f.val}</span>
              </div>
              <button
                type="button"
                onClick={() => copyVal(f.key, f.val)}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#5579E8] hover:underline cursor-pointer"
              >
                {copiedKey === f.key ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === f.key ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 text-[13px]">
          <div className="p-3 rounded-[12px] bg-[#FAF9F6] border border-[#EAE8E1]">
            <p className="text-[#777871]">Contrast on White</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#242522]">
              {contrastWhite.toFixed(2)}:1 · {contrastWhite >= 4.5 ? "AA Pass" : "Large only"}
            </p>
          </div>
          <div className="p-3 rounded-[12px] bg-[#FAF9F6] border border-[#EAE8E1]">
            <p className="text-[#777871]">Contrast on Ink</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#242522]">
              {contrastInk.toFixed(2)}:1 · {contrastInk >= 4.5 ? "AA Pass" : "Large only"}
            </p>
          </div>
        </div>

        <div>
          <p className="text-[12.5px] font-medium text-[#777871] mb-2">Sampled swatches</p>
          <div className="flex flex-wrap gap-2">
            {swatches.map((sw) => (
              <button
                key={sw}
                type="button"
                onClick={() => setHex(sw)}
                title={sw}
                aria-label={`Select swatch ${sw}`}
                className="h-9 w-9 rounded-[10px] border border-[#242522]/10 cursor-pointer transition-transform hover:scale-105"
                style={{ backgroundColor: sw }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ImageToBase64Tool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [dataUrl, setDataUrl] = useState("");
  const [format, setFormat] = useState<"data-uri" | "raw" | "html" | "css">("data-uri");
  const [copied, setCopied] = useState(false);

  const handleSelect = async (files: File[]) => {
    const f = files[0];
    const url = await fileToDataUrl(f);
    setFile(f);
    setDataUrl(url);
  };

  const rawBase64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const output =
    format === "data-uri"
      ? dataUrl
      : format === "raw"
        ? rawBase64
        : format === "html"
          ? `<img src="${dataUrl}" alt="${file?.name || "image"}" />`
          : `background-image: url("${dataUrl}");`;

  return (
    <div className="space-y-6">
      {!file ? (
        <FileDropzone
          accept={["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/gif"]}
          maxSizeMB={10}
          label="Drop an image to encode as Base64"
          onFilesSelected={handleSelect}
        />
      ) : (
        <div className="space-y-5">
          <FileInformation
            file={file}
            extra={`Base64 length: ${output.length.toLocaleString()} chars`}
            onRemove={() => {
              setFile(null);
              setDataUrl("");
            }}
          />

          <div className="flex flex-wrap gap-2">
            {[
              { id: "data-uri" as const, label: "Data URI" },
              { id: "raw" as const, label: "Raw Base64" },
              { id: "html" as const, label: "HTML <img>" },
              { id: "css" as const, label: "CSS background" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFormat(tab.id)}
                className={`h-9 px-3.5 rounded-[10px] border text-[13px] font-medium cursor-pointer ${format === tab.id
                    ? "bg-[#242522] text-[#FAF9F6] border-[#242522]"
                    : "bg-[#FAF9F6] text-[#242522] border-[#EAE8E1]"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <textarea
            readOnly
            value={output}
            rows={7}
            className="w-full p-4 rounded-[14px] bg-[#FAF9F6] border border-[#EAE8E1] font-mono text-[12.5px] text-[#242522] focus:outline-none"
          />

          <div className="flex flex-wrap gap-3">
            <Button
              onClick={async () => {
                await copyToClipboard(output);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              }}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? "Copied to clipboard" : "Copy output"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => downloadText(output, `${stripExtension(file.name)}-base64.txt`)}
            >
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};