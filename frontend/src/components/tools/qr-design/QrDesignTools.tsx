import React, { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { Camera, Check, Copy, Download, Lock, RefreshCw, Unlock } from "lucide-react";
import { contrastRatio, hexToRgb, hslToHex, rgbToHsl } from "../../../engines/image";
import { copyToClipboard, downloadBlob, downloadText } from "../../../lib/format";
import { Button } from "../../ui/Button";
import { FileDropzone } from "../../workspace/FileComponents";
export const QrGeneratorTool: React.FC = () => {
  const [preset, setPreset] = useState<"text" | "wifi" | "email">("text");
  const [textPayload, setTextPayload] = useState("https://bop.tools");
  const [wifiSsid, setWifiSsid] = useState("StudioGuest");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiEnc, setWifiEnc] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [emailTo, setEmailTo] = useState("hello@bop.tools");
  const [emailSubject, setEmailSubject] = useState("Hello from bop.");

  const [fgColor, setFgColor] = useState("#242522");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [ecLevel, setEcLevel] = useState<"L" | "M" | "Q" | "H">("M");
  const [margin, setMargin] = useState(2);

  const [svgMarkup, setSvgMarkup] = useState("");
  const [pngUrl, setPngUrl] = useState("");

  const effectivePayload = useMemo(() => {
    if (preset === "wifi") {
      return `WIFI:T:${wifiEnc};S:${wifiSsid};P:${wifiPass};;`;
    }
    if (preset === "email") {
      return `mailto:${emailTo}?subject=${encodeURIComponent(emailSubject)}`;
    }
    return textPayload || " ";
  }, [preset, textPayload, wifiEnc, wifiSsid, wifiPass, emailTo, emailSubject]);

  useEffect(() => {
    let active = true;
    const opts = {
      errorCorrectionLevel: ecLevel,
      margin,
      width: 512,
      color: { dark: fgColor, light: bgColor },
    };
    Promise.all([
      QRCode.toString(effectivePayload, { ...opts, type: "svg" }),
      QRCode.toDataURL(effectivePayload, opts),
    ])
      .then(([svg, dataUrl]) => {
        if (!active) return;
        setSvgMarkup(svg);
        setPngUrl(dataUrl);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [effectivePayload, fgColor, bgColor, ecLevel, margin]);

  const downloadPng = async () => {
    if (!pngUrl) return;
    const res = await fetch(pngUrl);
    const blob = await res.blob();
    downloadBlob(blob, "bop-qrcode.png");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
      <div className="lg:col-span-7 space-y-5">
        <div className="inline-flex p-1 rounded-[12px] bg-[#F4F2ED] border border-[#EAE8E1]">
          {[
            { id: "text" as const, label: "URL or Text" },
            { id: "wifi" as const, label: "Wi-Fi" },
            { id: "email" as const, label: "Email" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPreset(tab.id)}
              className={`px-4 py-2 rounded-[9px] text-[13.5px] font-medium cursor-pointer ${preset === tab.id ? "bg-[#FFFFFF] text-[#242522] shadow-xs" : "text-[#777871]"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {preset === "text" && (
          <div>
            <label className="block text-[13px] font-medium text-[#242522] mb-1.5">Link or text content</label>
            <textarea
              value={textPayload}
              onChange={(e) => setTextPayload(e.target.value)}
              rows={3}
              placeholder="https://example.com"
              className="w-full p-3.5 rounded-[12px] bg-[#FAF9F6] border border-[#DCD9D0] font-mono text-[14px] focus:bg-[#FFFFFF] focus:border-[#5579E8] focus:outline-none"
            />
          </div>
        )}

        {preset === "wifi" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12.5px] font-medium mb-1">Network name (SSID)</label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium mb-1">Password</label>
              <input
                type="text"
                value={wifiPass}
                onChange={(e) => setWifiPass(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium mb-1">Security</label>
              <select
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value as "WPA" | "WEP" | "nopass")}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0]"
              >
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">Open (No password)</option>
              </select>
            </div>
          </div>
        )}

        {preset === "email" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12.5px] font-medium mb-1">Recipient email</label>
              <input
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium mb-1">Subject</label>
              <input
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2">
          <div>
            <label className="block text-[12.5px] text-[#777871] mb-1">Foreground</label>
            <input
              type="color"
              value={fgColor}
              onChange={(e) => setFgColor(e.target.value)}
              className="w-full h-10 rounded-[10px] border border-[#DCD9D0] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[12.5px] text-[#777871] mb-1">Background</label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-full h-10 rounded-[10px] border border-[#DCD9D0] cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[12.5px] text-[#777871] mb-1">Error correction</label>
            <select
              value={ecLevel}
              onChange={(e) => setEcLevel(e.target.value as "L" | "M" | "Q" | "H")}
              className="w-full h-10 px-2.5 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] text-[13.5px]"
            >
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </div>
          <div>
            <label className="block text-[12.5px] text-[#777871] mb-1">Quiet margin ({margin})</label>
            <input
              type="range"
              min={0}
              max={6}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full mt-2 accent-[#5579E8]"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-[20px] bg-[#FAF9F6] border border-[#EAE8E1] p-6 flex flex-col items-center gap-5">
        {pngUrl && (
          <img
            src={pngUrl}
            alt="Generated QR code"
            className="w-[240px] h-[240px] rounded-[14px] border border-[#EAE8E1] bg-white shadow-xs"
          />
        )}
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button onClick={downloadPng}>
            <Download size={15} />
            Download PNG
          </Button>
          <Button
            variant="secondary"
            onClick={() => downloadText(svgMarkup, "bop-qrcode.svg", "image/svg+xml")}
          >
            Download SVG
          </Button>
        </div>
      </div>
    </div>
  );
};

export const QrReaderTool: React.FC = () => {
  const [decoded, setDecoded] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const decodeImageFile = (files: File[]) => {
    const file = files[0];
    setError(null);
    setDecoded(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        setError("Canvas decoding unavailable.");
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      URL.revokeObjectURL(url);
      if (code?.data) {
        setDecoded(code.data);
      } else {
        setError("No readable QR code was detected in this image. Try a sharper or closer crop.");
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Could not read image file.");
    };
    img.src = url;
  };

  const startCamera = async () => {
    setError(null);
    setDecoded(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const tick = () => {
          if (!videoRef.current || !ctx || !streamRef.current) return;
          if (videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            ctx.drawImage(videoRef.current, 0, 0);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const found = jsQR(imgData.data, imgData.width, imgData.height);
            if (found?.data) {
              setDecoded(found.data);
              stopCamera();
              return;
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 60);
    } catch {
      setError("Camera access was declined or unavailable. You can still upload a QR image below.");
    }
  };

  const isUrl = decoded ? /^https?:\/\//i.test(decoded) : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {!cameraActive ? (
          <Button variant="secondary" onClick={startCamera}>
            <Camera size={16} />
            Scan using camera
          </Button>
        ) : (
          <Button variant="danger" onClick={stopCamera}>
            Stop camera
          </Button>
        )}
      </div>

      {cameraActive ? (
        <div className="rounded-[18px] bg-[#FAF9F6] border border-[#EAE8E1] p-4 flex flex-col items-center">
          <video ref={videoRef} playsInline muted className="max-h-[340px] rounded-[12px] bg-[#242522]" />
          <p className="mt-2.5 text-[13px] text-[#777871]">Point a QR code at your camera—decoded locally.</p>
        </div>
      ) : (
        <FileDropzone
          accept={["image/png", "image/jpeg", "image/webp"]}
          maxSizeMB={15}
          label="Drop an image or screenshot containing a QR code"
          onFilesSelected={decodeImageFile}
          onValidationError={(errs) => setError(errs[0])}
        />
      )}

      {error && (
        <div role="alert" className="p-4 rounded-[14px] bg-[#FDF2F0] border border-[#EB897B]/40 text-[#9E3C2F] text-[14px]">
          {error}
        </div>
      )}

      {decoded && (
        <div className="p-5 rounded-[18px] bg-[#F4F8F6] border border-[#55A98B]/30 space-y-3">
          <p className="text-[13px] font-semibold text-[#2E7E63]">Decoded QR payload</p>
          <div className="p-4 rounded-[12px] bg-[#FFFFFF] border border-[#EAE8E1] font-mono text-[14px] break-all text-[#242522]">
            {decoded}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              size="sm"
              onClick={async () => {
                await copyToClipboard(decoded);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy payload"}
            </Button>
            {isUrl && (
              <a
                href={decoded}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center h-9 px-3.5 rounded-[10px] bg-[#FFFFFF] border border-[#DCD9D0] text-[13px] font-medium text-[#242522] hover:bg-[#F4F2ED]"
              >
                Open link safely
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

type HarmonyMode = "analogous" | "complementary" | "triadic" | "split" | "monochromatic";

function buildPalette(seedHex: string, mode: HarmonyMode): string[] {
  const rgb = hexToRgb(seedHex) || { r: 85, g: 121, b: 232 };
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const sat = Math.max(24, Math.min(82, s));
  const light = Math.max(36, Math.min(68, l));

  switch (mode) {
    case "complementary":
      return [
        hslToHex(h, sat, Math.min(86, light + 24)),
        hslToHex(h, sat, light),
        hslToHex(h, sat, Math.max(22, light - 18)),
        hslToHex(h + 180, sat, light),
        hslToHex(h + 180, Math.max(18, sat - 15), Math.min(84, light + 22)),
      ];
    case "triadic":
      return [
        hslToHex(h, sat, light),
        hslToHex(h + 120, sat, light),
        hslToHex(h + 240, sat, light),
        hslToHex(h + 120, Math.max(18, sat - 18), Math.min(86, light + 24)),
        hslToHex(h, Math.max(15, sat - 25), Math.max(22, light - 20)),
      ];
    case "split":
      return [
        hslToHex(h, sat, light),
        hslToHex(h + 150, sat, light),
        hslToHex(h + 210, sat, light),
        hslToHex(h + 150, Math.max(20, sat - 15), Math.min(85, light + 22)),
        hslToHex(h + 210, sat, Math.max(24, light - 18)),
      ];
    case "monochromatic":
      return [
        hslToHex(h, Math.max(16, sat - 20), 90),
        hslToHex(h, Math.max(22, sat - 10), 74),
        hslToHex(h, sat, 56),
        hslToHex(h, sat, 40),
        hslToHex(h, Math.min(90, sat + 8), 24),
      ];
    default: // analogous
      return [
        hslToHex(h - 32, sat, Math.min(76, light + 8)),
        hslToHex(h - 16, sat, light),
        hslToHex(h, sat, light),
        hslToHex(h + 18, sat, light),
        hslToHex(h + 36, sat, Math.max(30, light - 8)),
      ];
  }
}

export const ColorPaletteGeneratorTool: React.FC = () => {
  const [seed, setSeed] = useState("#5579E8");
  const [harmony, setHarmony] = useState<HarmonyMode>("analogous");
  const [swatches, setSwatches] = useState<string[]>(() => buildPalette("#5579E8", "analogous"));
  const [locked, setLocked] = useState<boolean[]>([false, false, false, false, false]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const regenerate = (nextSeed: string, nextHarmony: HarmonyMode) => {
    const fresh = buildPalette(nextSeed, nextHarmony);
    setSwatches((prev) => prev.map((c, idx) => (locked[idx] ? c : fresh[idx])));
  };

  const randomize = () => {
    const h = Math.floor(Math.random() * 360);
    const nextSeed = hslToHex(h, 58, 56);
    setSeed(nextSeed);
    regenerate(nextSeed, harmony);
  };

  const cssVars = `:root {\n${swatches.map((c, i) => `  --palette-${i + 1}: ${c};`).join("\n")}\n}`;

  const copyItem = async (id: string, text: string) => {
    await copyToClipboard(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1400);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 h-10 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] text-[13.5px]">
            <span>Seed</span>
            <input
              type="color"
              value={seed}
              onChange={(e) => {
                setSeed(e.target.value.toUpperCase());
                regenerate(e.target.value, harmony);
              }}
              className="h-6 w-7 cursor-pointer bg-transparent"
            />
          </label>

          <select
            value={harmony}
            onChange={(e) => {
              const next = e.target.value as HarmonyMode;
              setHarmony(next);
              regenerate(seed, next);
            }}
            aria-label="Color harmony rule"
            className="h-10 px-3 rounded-[10px] bg-[#FAF9F6] border border-[#DCD9D0] text-[13.5px]"
          >
            <option value="analogous">Analogous</option>
            <option value="complementary">Complementary</option>
            <option value="triadic">Triadic</option>
            <option value="split">Split-Complementary</option>
            <option value="monochromatic">Monochromatic</option>
          </select>
        </div>

        <Button onClick={randomize}>
          <RefreshCw size={15} />
          Randomize unlocked
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
        {swatches.map((hex, idx) => {
          const onWhite = contrastRatio(hex, "#FFFFFF");
          const onInk = contrastRatio(hex, "#242522");
          const textColor = onWhite >= onInk ? "#FFFFFF" : "#242522";
          const bestRatio = Math.max(onWhite, onInk);
          return (
            <div
              key={idx}
              className="rounded-[18px] border border-[#EAE8E1] overflow-hidden bg-[#FFFFFF] flex flex-col"
            >
              <div
                className="h-36 p-3.5 flex flex-col justify-between transition-colors"
                style={{ backgroundColor: hex, color: textColor }}
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setLocked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                    }
                    aria-label={locked[idx] ? `Unlock swatch ${hex}` : `Lock swatch ${hex}`}
                    className="h-8 w-8 rounded-[8px] inline-flex items-center justify-center bg-black/10 hover:bg-black/20 transition-colors cursor-pointer"
                  >
                    {locked[idx] ? <Lock size={14} /> : <Unlock size={14} />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => copyItem(`sw-${idx}`, hex)}
                  className="text-left font-mono text-[15px] font-semibold cursor-pointer"
                >
                  {copiedId === `sw-${idx}` ? "Copied!" : hex}
                </button>
              </div>
              <div className="px-3.5 py-2.5 text-[12px] text-[#777871] flex items-center justify-between font-mono tabular-nums">
                <span>{bestRatio.toFixed(1)}:1</span>
                <span>{bestRatio >= 7 ? "AAA" : bestRatio >= 4.5 ? "AA" : "AA Large"}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="rounded-[16px] bg-[#FAF9F6] border border-[#EAE8E1] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#242522]">CSS Variables</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => copyItem("css", cssVars)}>
              {copiedId === "css" ? <Check size={14} /> : <Copy size={14} />}
              {copiedId === "css" ? "Copied CSS" : "Copy CSS"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => copyItem("json", JSON.stringify(swatches, null, 2))}
            >
              {copiedId === "json" ? "Copied JSON" : "Copy JSON"}
            </Button>
          </div>
        </div>
        <pre className="font-mono text-[12.5px] text-[#575852] overflow-x-auto">{cssVars}</pre>
      </div>
    </div>
  );
};
