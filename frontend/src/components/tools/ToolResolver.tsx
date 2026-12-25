import React, { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import { useCatalogStore } from "../../stores/useCatalogStore";
import { ServerToolWorkspace } from "./ServerToolWorkspace";
const PdfMergeTool = lazy(() =>
  import("./pdf/PdfTools").then((m) => ({ default: m.PdfMergeTool }))
);
const PdfSplitTool = lazy(() =>
  import("./pdf/PdfTools").then((m) => ({ default: m.PdfSplitTool }))
);
const PdfCompressTool = lazy(() =>
  import("./pdf/PdfTools").then((m) => ({ default: m.PdfCompressTool }))
);
const PdfRotateTool = lazy(() =>
  import("./pdf/PdfTools").then((m) => ({ default: m.PdfRotateTool }))
);
const PdfExtractTool = lazy(() =>
  import("./pdf/PdfTools").then((m) => ({ default: m.PdfExtractTool }))
);
const PdfToImagesTool = lazy(() =>
  import("./pdf/PdfTools").then((m) => ({ default: m.PdfToImagesTool }))
);

const ImageResizeTool = lazy(() =>
  import("./image/ImageTools").then((m) => ({ default: m.ImageResizeTool }))
);
const ImageCompressTool = lazy(() =>
  import("./image/ImageTools").then((m) => ({ default: m.ImageCompressTool }))
);
const ImageCropTool = lazy(() =>
  import("./image/ImageTools").then((m) => ({ default: m.ImageCropTool }))
);
const ImageFormatConverterTool = lazy(() =>
  import("./image/ImageTools").then((m) => ({ default: m.ImageFormatConverterTool }))
);
const ColorPickerTool = lazy(() =>
  import("./image/ImageTools").then((m) => ({ default: m.ColorPickerTool }))
);
const ImageToBase64Tool = lazy(() =>
  import("./image/ImageTools").then((m) => ({ default: m.ImageToBase64Tool }))
);

const JsonFormatterTool = lazy(() =>
  import("./developer/DeveloperTools").then((m) => ({ default: m.JsonFormatterTool }))
);
const JsonValidatorTool = lazy(() =>
  import("./developer/DeveloperTools").then((m) => ({ default: m.JsonValidatorTool }))
);
const Base64Tool = lazy(() =>
  import("./developer/DeveloperTools").then((m) => ({ default: m.Base64Tool }))
);
const UuidGeneratorTool = lazy(() =>
  import("./developer/DeveloperTools").then((m) => ({ default: m.UuidGeneratorTool }))
);
const JwtDecoderTool = lazy(() =>
  import("./developer/DeveloperTools").then((m) => ({ default: m.JwtDecoderTool }))
);
const RegexTesterTool = lazy(() =>
  import("./developer/DeveloperTools").then((m) => ({ default: m.RegexTesterTool }))
);

const WordCounterTool = lazy(() =>
  import("./text/TextTools").then((m) => ({ default: m.WordCounterTool }))
);
const CharacterCounterTool = lazy(() =>
  import("./text/TextTools").then((m) => ({ default: m.CharacterCounterTool }))
);
const CaseConverterTool = lazy(() =>
  import("./text/TextTools").then((m) => ({ default: m.CaseConverterTool }))
);
const TextDiffTool = lazy(() =>
  import("./text/TextTools").then((m) => ({ default: m.TextDiffTool }))
);

const PercentageCalculatorTool = lazy(() =>
  import("./calculators/CalculatorTools").then((m) => ({ default: m.PercentageCalculatorTool }))
);
const EmiCalculatorTool = lazy(() =>
  import("./calculators/CalculatorTools").then((m) => ({ default: m.EmiCalculatorTool }))
);
const GstCalculatorTool = lazy(() =>
  import("./calculators/CalculatorTools").then((m) => ({ default: m.GstCalculatorTool }))
);
const AgeCalculatorTool = lazy(() =>
  import("./calculators/CalculatorTools").then((m) => ({ default: m.AgeCalculatorTool }))
);
const CompoundInterestCalculatorTool = lazy(() =>
  import("./calculators/CalculatorTools").then((m) => ({
    default: m.CompoundInterestCalculatorTool,
  }))
);

const QrGeneratorTool = lazy(() =>
  import("./qr-design/QrDesignTools").then((m) => ({ default: m.QrGeneratorTool }))
);
const QrReaderTool = lazy(() =>
  import("./qr-design/QrDesignTools").then((m) => ({ default: m.QrReaderTool }))
);
const ColorPaletteGeneratorTool = lazy(() =>
  import("./qr-design/QrDesignTools").then((m) => ({ default: m.ColorPaletteGeneratorTool }))
);

const TOOL_COMPONENTS: Record<string, React.LazyExoticComponent<React.FC>> = {
  "pdf-merge": PdfMergeTool,
  "pdf-split": PdfSplitTool,
  "pdf-compress": PdfCompressTool,
  "pdf-rotate": PdfRotateTool,
  "extract-pdf-pages": PdfExtractTool,
  "pdf-to-images": PdfToImagesTool,
  "image-resize": ImageResizeTool,
  "image-compress": ImageCompressTool,
  "image-crop": ImageCropTool,
  "image-format-converter": ImageFormatConverterTool,
  "color-picker": ColorPickerTool,
  "image-to-base64": ImageToBase64Tool,
  "json-formatter": JsonFormatterTool,
  "json-validator": JsonValidatorTool,
  "base64-encoder-decoder": Base64Tool,
  "uuid-generator": UuidGeneratorTool,
  "jwt-decoder": JwtDecoderTool,
  "regex-tester": RegexTesterTool,
  "word-counter": WordCounterTool,
  "character-counter": CharacterCounterTool,
  "case-converter": CaseConverterTool,
  "text-diff": TextDiffTool,
  "percentage-calculator": PercentageCalculatorTool,
  "emi-calculator": EmiCalculatorTool,
  "gst-calculator": GstCalculatorTool,
  "age-calculator": AgeCalculatorTool,
  "compound-interest-calculator": CompoundInterestCalculatorTool,
  "qr-generator": QrGeneratorTool,
  "qr-reader": QrReaderTool,
  "color-palette-generator": ColorPaletteGeneratorTool,
};

export const ToolResolver: React.FC<{ slug: string }> = ({ slug }) => {
  const Component = TOOL_COMPONENTS[slug];
  const backendTool = useCatalogStore((s) => s.backendToolsById[slug]);

  if (!Component) {
    if (backendTool?.server_executable) {
      return <ServerToolWorkspace toolId={backendTool.id} />;
    }
    return (
      <div className="py-10 text-center text-[#777871]">
        This utility is currently unavailable.
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="py-16 flex items-center justify-center gap-2.5 text-[14px] text-[#777871]">
          <Loader2 size={18} className="animate-spin text-[#5579E8]" />
          Loading utility workspace...
        </div>
      }
    >
      <Component />
    </Suspense>
  );
};
