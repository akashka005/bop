const SESSION_STORAGE_KEY = "bop_anonymous_session_v1";
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "";

export interface ApiErrorEnvelope {
  error?: {
    code: string;
    message: string;
    request_id?: string;
    details?: Record<string, unknown>;
  };
}

export class BopApiError extends Error {
  code: string;
  status: number;
  requestId?: string;
  details?: Record<string, unknown>;

  constructor(
    message: string,
    opts: { code: string; status: number; requestId?: string; details?: Record<string, unknown> }
  ) {
    super(message);
    this.name = "BopApiError";
    this.code = opts.code;
    this.status = opts.status;
    this.requestId = opts.requestId;
    this.details = opts.details;
  }
}

export interface BackendHealth {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

export interface BackendCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  tool_count: number;
}

export interface BackendTool {
  id: string;
  name: string;
  description: string;
  category: string;
  keywords: string[];
  synonyms: string[];
  example_intents: string[];
  related_tools: string[];
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  processing_mode: "local" | "server" | "ai";
  privacy_mode: "device-only" | "server-temporary" | "third-party-ai";
  privacy_disclosure: string;
  engine: string;
  server_executable: boolean;
  version: string;
  supported_mime_types: string[];
  max_input_bytes: number | null;
  retention_seconds: number | null;
  availability: "stable" | "beta" | "deprecated";
}

export interface BackendSearchMatch {
  tool: BackendTool;
  score: number;
  match_reasons: string[];
}

export interface BackendFileUpload {
  file_id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  created_at: string;
  expires_at: string;
  privacy_notice: string;
}

export interface BackendJobCreate {
  job_id: string;
  tool_id: string;
  tool_version: string;
  status: string;
  created_at: string;
  status_url: string;
}

export interface BackendJobResultInfo {
  filename: string;
  mime_type: string;
  size_bytes: number;
  download_url: string;
  download_token: string;
  download_token_expires_in_seconds: number;
  metadata: Record<string, unknown>;
}

export interface BackendJobStatus {
  job_id: string;
  tool_id: string;
  tool_version: string;
  status: "queued" | "running" | "cancelling" | "completed" | "failed" | "cancelled" | "expired";
  progress_indeterminate: boolean;
  progress_percent: number | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  expires_at: string;
  error_code: string | null;
  error_message: string | null;
  result: BackendJobResultInfo | null;
}

export interface BackendAiOperation {
  operation: string;
  name: string;
  description: string;
  max_input_chars: number;
  quota_units: number;
  privacy_disclosure: string;
  supported_options: Record<string, string>;
}

export interface BackendAiOperationsResponse {
  enabled: boolean;
  provider: string;
  items: BackendAiOperation[];
}

export interface BackendAiResult {
  operation: string;
  provider: string;
  model: string;
  output_text: string;
  usage: {
    input_chars: number;
    output_chars: number;
    estimated_tokens: number;
    quota_units_charged: number;
  };
  privacy_disclosure: string;
  metadata: Record<string, unknown>;
}

export interface BackendUsage {
  session_id: string;
  ai_quota: {
    used: number;
    limit: number;
    remaining: number;
    window: string;
  };
  jobs_submitted: number;
  files_uploaded: number;
  generated_at: string;
}

function getSessionToken(): string | null {
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveSessionToken(token: string | null): void {
  if (!token) return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, token);
  } catch {
  }
}

function clearSessionToken(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const headers = new Headers(init.headers);
  const session = getSessionToken();
  if (session && !headers.has("X-BOP-Session")) {
    headers.set("X-BOP-Session", session);
  }

  const resp = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const returnedSession = resp.headers.get("X-BOP-Session");
  if (returnedSession) {
    saveSessionToken(returnedSession);
  }

  if (!resp.ok) {
    let parsed: ApiErrorEnvelope | null = null;
    try {
      parsed = (await resp.json()) as ApiErrorEnvelope;
    } catch {
      parsed = null;
    }
    const errCode = parsed?.error?.code || "HTTP_ERROR";
    if (
      resp.status === 401 &&
      !retried &&
      session &&
      (errCode === "INVALID_TOKEN" || errCode === "TOKEN_EXPIRED" || errCode === "INVALID_SESSION")
    ) {
      clearSessionToken();
      return apiRequest<T>(path, init, true);
    }
    throw new BopApiError(
      parsed?.error?.message || `Request failed with HTTP ${resp.status}.`,
      {
        code: errCode,
        status: resp.status,
        requestId: parsed?.error?.request_id,
        details: parsed?.error?.details,
      }
    );
  }

  return (await resp.json()) as T;
}

export const bopApi = {
  getHealth: () => apiRequest<BackendHealth>("/api/v1/health"),

  getCategories: () =>
    apiRequest<{ items: BackendCategory[]; total: number }>("/api/v1/categories"),

  getTools: () => apiRequest<{ items: BackendTool[]; total: number }>("/api/v1/tools"),

  searchTools: (query: string, limit = 15) =>
    apiRequest<{ query: string; items: BackendSearchMatch[]; total: number }>(
      `/api/v1/search?q=${encodeURIComponent(query)}&limit=${limit}`
    ),

  uploadFile: async (file: File): Promise<BackendFileUpload> => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<BackendFileUpload>("/api/v1/files/upload", {
      method: "POST",
      body: form,
    });
  },

  deleteFile: (fileId: string) =>
    apiRequest<{ file_id: string; deleted: boolean }>(`/api/v1/files/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
    }),

  createJob: (payload: {
    tool_id: string;
    tool_version?: string;
    input?: {
      file_id?: string;
      file_ids?: string[];
      text?: string;
      secondary_text?: string;
    };
    options?: Record<string, unknown>;
  }) =>
    apiRequest<BackendJobCreate>("/api/v1/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tool_id: payload.tool_id,
        tool_version: payload.tool_version || "1.0.0",
        input: payload.input || {},
        options: payload.options || {},
      }),
    }),

  getJobStatus: (jobId: string) =>
    apiRequest<BackendJobStatus>(`/api/v1/jobs/${encodeURIComponent(jobId)}`),

  cancelJob: (jobId: string) =>
    apiRequest<{ job_id: string; status: string; message: string }>(
      `/api/v1/jobs/${encodeURIComponent(jobId)}/cancel`,
      { method: "POST" }
    ),

  downloadJobResult: async (downloadUrl: string): Promise<{ blob: Blob; contentType: string }> => {
    const headers = new Headers();
    const session = getSessionToken();
    if (session) headers.set("X-BOP-Session", session);
    const resp = await fetch(`${API_BASE}${downloadUrl}`, { headers });
    if (!resp.ok) {
      throw new BopApiError(`Failed to download result (HTTP ${resp.status}).`, {
        code: "DOWNLOAD_FAILED",
        status: resp.status,
      });
    }
    const blob = await resp.blob();
    return {
      blob,
      contentType: resp.headers.get("content-type") || blob.type || "application/octet-stream",
    };
  },

  getAiOperations: () => apiRequest<BackendAiOperationsResponse>("/api/v1/ai/operations"),

  runAiOperation: (
    operation: string,
    payload: { input_text: string; options?: Record<string, unknown>; consent_third_party_ai?: boolean }
  ) =>
    apiRequest<BackendAiResult>(`/api/v1/ai/${encodeURIComponent(operation)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input_text: payload.input_text,
        options: payload.options || {},
        consent_third_party_ai: payload.consent_third_party_ai ?? true,
      }),
    }),

  getUsage: () => apiRequest<BackendUsage>("/api/v1/usage"),
};