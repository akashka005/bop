export type AccentColorKey = "blue" | "violet" | "coral" | "mint" | "amber" | "rose";

export type CategorySlug =
  | "pdf-documents"
  | "image-studio"
  | "video-audio"
  | "developer-tools"
  | "text-writing"
  | "calculators-converters"
  | "ai-studio"
  | "security-privacy"
  | "qr-barcode"
  | "design-color"
  | "productivity"
  | "social-marketing";

export type ProcessingMode = "local" | "server" | "hybrid";

export type ToolStatus = "available" | "coming-soon";

export type WorkspaceExecutionState =
  | "idle"
  | "validating"
  | "ready"
  | "processing"
  | "completed"
  | "error"
  | "cancelled";

export interface CategoryMetadata {
  id: CategorySlug;
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  editorialLead: string;
  accent: AccentColorKey;
  iconName: string;
  featured: boolean;
  bentoSpan?: "wide" | "tall" | "standard";
  relatedCategories: CategorySlug[];
}

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolMetadata {
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  description: string;
  longDescription: string;
  category: CategorySlug;
  keywords: string[];
  synonyms: string[];
  naturalQueries: string[];
  processingMode: ProcessingMode;
  privacyNote: string;
  acceptedFormats?: string[];
  maxFileSizeMB?: number;
  iconName: string;
  status: ToolStatus;
  featured?: boolean;
  isNew?: boolean;
  instructions: string[];
  faqs: ToolFaq[];
  relatedSlugs: string[];
  seo: {
    title: string;
    description: string;
  };
}

export interface AiToolConfigOption {
  key: string;
  label: string;
  choices: string[];
  defaultValue: string;
}

export interface AiToolMetadata {
  id: string;
  slug: string;
  name: string;
  description: string;
  iconName: string;
  accent: AccentColorKey;
  inputType: "text" | "document" | "audio" | "image-or-document";
  placeholder: string;
  sampleInput?: string;
  options: AiToolConfigOption[];
  privacyNote: string;
  modelLabel: string;
  endpoint: "/api/ai/run" | "/api/ai/transcribe";
  keywords: string[];
}
