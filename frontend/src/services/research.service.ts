import { assessmentApi } from "@/lib/api";
import type {
  ResearchPreviewStatus,
  ResearchRelease,
  ResearchReleaseSummary,
} from "@/types/research";

/**
 * Administrator-only research-results API.
 *
 * Uses the shared `assessmentApi` axios client (bearer token attached, 401
 * handling). All three endpoints are protected by `require_admin` on the
 * backend; the frontend never reads research data from Supabase directly.
 */
const RESEARCH_BASE = "/admin/research";

export const researchApi = {
  /** Latest published + validated aggregate release. */
  getLatest: async (): Promise<ResearchRelease> => {
    const { data } = await assessmentApi.get(`${RESEARCH_BASE}/latest`);
    return data as ResearchRelease;
  },

  /** Metadata for the releases that are approved for display. */
  getVersions: async (): Promise<ResearchReleaseSummary[]> => {
    const { data } = await assessmentApi.get(`${RESEARCH_BASE}/versions`);
    return data as ResearchReleaseSummary[];
  },

  /** One approved release by id. */
  getVersion: async (releaseId: string): Promise<ResearchRelease> => {
    const { data } = await assessmentApi.get(
      `${RESEARCH_BASE}/versions/${encodeURIComponent(releaseId)}`,
    );
    return data as ResearchRelease;
  },

  /**
   * Where the displayed results actually come from (local file vs database).
   * Provenance only, so the UI can label a local development preview as
   * "LOCAL PREVIEW — NOT PUBLISHED" instead of implying a live release.
   */
  getPreviewStatus: async (): Promise<ResearchPreviewStatus> => {
    const { data } = await assessmentApi.get(`${RESEARCH_BASE}/preview`);
    return data as ResearchPreviewStatus;
  },
};

interface AxiosLikeError {
  response?: { status?: number; data?: { detail?: unknown } };
}

/** HTTP status of an axios-style error, if available. */
export function researchErrorStatus(error: unknown): number | undefined {
  return (error as AxiosLikeError)?.response?.status;
}

/**
 * Human-readable message for a research API failure. Backend error details are
 * already sanitized; we only add a friendly fallback per status code.
 */
export function describeResearchError(error: unknown): string {
  const detail = (error as AxiosLikeError)?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim().length > 0) {
    return detail;
  }

  switch (researchErrorStatus(error)) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "Your account does not have access to research results.";
    case 404:
      return "No approved research release is available.";
    case 502:
      return "The stored research release failed validation and cannot be served.";
    case 503:
      return "Research results are temporarily unavailable. Please try again later.";
    default:
      return "Unable to load research results.";
  }
}
