import { create } from "zustand";
import {
  bopApi,
  type BackendAiOperation,
  type BackendCategory,
  type BackendTool,
  type BackendUsage,
} from "../lib/api";
import { CATEGORY_MAP } from "../registry/categories";
import { TOOLS as LOCAL_TOOLS, TOOL_MAP as LOCAL_TOOL_MAP } from "../registry/tools";
import type { CategorySlug, ToolMetadata } from "../types/tool";

const BACKEND_TO_LOCAL_SLUG_ALIAS: Record<string, string> = {
  "pdf-merger": "pdf-merge",
  "pdf-splitter": "pdf-split",
  "pdf-compressor": "pdf-compress",
  "pdf-rotator": "pdf-rotate",
  "pdf-page-extractor": "extract-pdf-pages",
  "image-resizer": "image-resize",
  "image-compressor": "image-compress",
  "image-cropper": "image-crop",
  "image-converter": "image-format-converter",
  "image-to-base64": "image-to-base64",
  "base64-codec": "base64-encoder-decoder",
  "json-formatter": "json-formatter",
  "uuid-generator": "uuid-generator",
  "jwt-decoder": "jwt-decoder",
  "regex-tester": "regex-tester",
  "word-counter": "word-counter",
  "case-converter": "case-converter",
  "text-diff": "text-diff",
  "percentage-calculator": "percentage-calculator",
  "emi-calculator": "emi-calculator",
  "gst-calculator": "gst-calculator",
  "age-calculator": "age-calculator",
  "compound-interest-calculator": "compound-interest-calculator",
  "qr-generator": "qr-generator",
  "qr-reader": "qr-reader",
  "color-palette-generator": "color-palette-generator",
};

const CATEGORY_DEFAULT_ICON: Record<string, string> = {
  "pdf-documents": "FileText",
  "image-studio": "Image",
  "video-audio": "Film",
  "developer-tools": "Code2",
  "text-writing": "Type",
  "calculators-converters": "Calculator",
  "ai-studio": "Sparkles",
  "security-privacy": "ShieldCheck",
  "qr-barcode": "QrCode",
  "design-color": "Palette",
  productivity: "CheckSquare",
  "social-marketing": "Share2",
};

function backendToolToMetadata(bt: BackendTool): ToolMetadata {
  const cat = (CATEGORY_MAP[bt.category as CategorySlug] ? bt.category : "developer-tools") as CategorySlug;
  const maxMB = bt.max_input_bytes ? Math.round(bt.max_input_bytes / (1024 * 1024)) : undefined;
  return {
    id: bt.id,
    slug: bt.id,
    name: bt.name,
    description: bt.description,
    longDescription: bt.description,
    category: cat,
    keywords: bt.keywords || [],
    synonyms: bt.synonyms || [],
    naturalQueries: bt.example_intents || [],
    processingMode: bt.processing_mode === "server" ? "server" : "local",
    privacyNote: bt.privacy_disclosure,
    acceptedFormats: bt.supported_mime_types.length > 0 ? bt.supported_mime_types : undefined,
    maxFileSizeMB: maxMB,
    iconName: CATEGORY_DEFAULT_ICON[cat] || "Wrench",
    status: "available",
    featured: [
      "images-to-pdf",
      "citation-generator",
      "gpa-calculator",
      "grade-needed-calculator",
      "favicon-generator",
      "social-image-resizer",
      "wifi-qr-generator",
      "csv-to-json",
    ].includes(bt.id),
    isNew: [
      "images-to-pdf",
      "citation-generator",
      "gpa-calculator",
      "study-schedule-builder",
      "flashcard-exporter",
      "favicon-generator",
      "image-palette-extractor",
      "wifi-qr-generator",
    ].includes(bt.id),
    instructions: [
      "Provide your file, text, or parameters in the workspace above.",
      `Click Run ${bt.name} to submit a verified job to the BOP backend.`,
      "Preview the result inline, copy it, or download the artifact with a signed token.",
    ],
    faqs: [
      {
        question: "How is my data handled?",
        answer: bt.privacy_disclosure,
      },
      {
        question: "Do I need an account?",
        answer:
          "No. BOP creates a signed anonymous session automatically so only your browser can access your job results.",
      },
    ],
    relatedSlugs: (bt.related_tools || []).map((id) => BACKEND_TO_LOCAL_SLUG_ALIAS[id] || id),
    seo: {
      title: `${bt.name} — Free Utility | bop.`,
      description: bt.description,
    },
  };
}

interface CatalogStoreState {
  hydrated: boolean;
  loading: boolean;
  backendOnline: boolean;
  backendVersion: string | null;
  backendCategories: BackendCategory[];
  backendToolsById: Record<string, BackendTool>;
  tools: ToolMetadata[];
  toolMap: Record<string, ToolMetadata>;
  aiEnabled: boolean;
  aiProvider: string;
  aiOperations: BackendAiOperation[];
  usage: BackendUsage | null;
  error: string | null;
  hydrate: () => Promise<void>;
  refreshUsage: () => Promise<void>;
}

const initialToolMap: Record<string, ToolMetadata> = { ...LOCAL_TOOL_MAP };

export const useCatalogStore = create<CatalogStoreState>((set, get) => ({
  hydrated: false,
  loading: false,
  backendOnline: false,
  backendVersion: null,
  backendCategories: [],
  backendToolsById: {},
  tools: LOCAL_TOOLS,
  toolMap: initialToolMap,
  aiEnabled: false,
  aiProvider: "connecting",
  aiOperations: [],
  usage: null,
  error: null,

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });

    try {
      const [health, catRes, toolRes, aiRes] = await Promise.all([
        bopApi.getHealth(),
        bopApi.getCategories(),
        bopApi.getTools(),
        bopApi.getAiOperations(),
      ]);

      const backendById: Record<string, BackendTool> = {};
      for (const bt of toolRes.items) {
        backendById[bt.id] = bt;
      }

      const mergedTools: ToolMetadata[] = [...LOCAL_TOOLS];
      const mergedMap: Record<string, ToolMetadata> = { ...LOCAL_TOOL_MAP };

      for (const bt of toolRes.items) {
        if (!bt.server_executable) continue;
        const localAlias = BACKEND_TO_LOCAL_SLUG_ALIAS[bt.id];
        if (localAlias && mergedMap[localAlias]) {
          mergedMap[bt.id] = mergedMap[localAlias];
          continue;
        }
        const meta = backendToolToMetadata(bt);
        mergedTools.push(meta);
        mergedMap[meta.slug] = meta;
      }

      set({
        hydrated: true,
        loading: false,
        backendOnline: health.status === "ok",
        backendVersion: health.version,
        backendCategories: catRes.items,
        backendToolsById: backendById,
        tools: mergedTools,
        toolMap: mergedMap,
        aiEnabled: aiRes.enabled,
        aiProvider: aiRes.provider,
        aiOperations: aiRes.items,
      });

      bopApi
        .getUsage()
        .then((u) => set({ usage: u }))
        .catch(() => { });
    } catch (err) {
      set({
        hydrated: true,
        loading: false,
        backendOnline: false,
        error: err instanceof Error ? err.message : "Unable to reach BOP backend.",
      });
    }
  },

  refreshUsage: async () => {
    try {
      const usage = await bopApi.getUsage();
      set({ usage });
    } catch {
    }
  },
}));
