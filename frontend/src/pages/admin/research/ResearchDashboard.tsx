import { useCallback, useEffect, useState } from "react";
import type {
  ResearchPreviewStatus,
  ResearchRelease,
  ResearchReleaseSummary,
} from "@/types/research";
import {
  describeResearchError,
  researchApi,
  researchErrorStatus,
} from "@/services/research.service";
import { Loader } from "@/components/Common/Loader";
import {
  LocalPreviewBanner,
  ResearchEmptyState,
  ResearchErrorState,
  StatusBadge,
} from "./ResearchUi";
import { ResearchOverview } from "./ResearchOverview";
import { ObjectiveBoard } from "./ObjectiveBoard";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "1", label: "Objective 1" },
  { id: "2", label: "Objective 2" },
  { id: "3", label: "Objective 3" },
  { id: "4", label: "Objective 4" },
  { id: "5", label: "Objective 5" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];
type LoadState = "loading" | "ready" | "empty" | "error";

/** Outcome of loading the latest release; carries no React state. */
type LoadResult = (
  | { kind: "ready"; release: ResearchRelease }
  | { kind: "empty" }
  | { kind: "error"; message: string }
) & {
  versions: ResearchReleaseSummary[];
  /** Provenance of the results (local preview vs database); null if unknown. */
  preview: ResearchPreviewStatus | null;
};

/**
 * Loads the latest approved release plus the version list. Pure data access —
 * it never touches component state, so it is safe to call from an effect.
 * A missing release is an expected empty state, not an error.
 */
async function fetchLatestRelease(): Promise<LoadResult> {
  let versions: ResearchReleaseSummary[] = [];
  try {
    versions = await researchApi.getVersions();
  } catch {
    versions = [];
  }

  let preview: ResearchPreviewStatus | null = null;
  try {
    preview = await researchApi.getPreviewStatus();
  } catch {
    preview = null;
  }

  try {
    const release = await researchApi.getLatest();
    return { kind: "ready", release, versions, preview };
  } catch (error) {
    if (researchErrorStatus(error) === 404) {
      return { kind: "empty", versions, preview };
    }
    return {
      kind: "error",
      message: describeResearchError(error),
      versions,
      preview,
    };
  }
}

export default function ResearchDashboard() {
  const [state, setState] = useState<LoadState>("loading");
  const [release, setRelease] = useState<ResearchRelease | null>(null);
  const [versions, setVersions] = useState<ResearchReleaseSummary[]>([]);
  const [selectedReleaseId, setSelectedReleaseId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [section, setSection] = useState<SectionId>("overview");
  const [preview, setPreview] = useState<ResearchPreviewStatus | null>(null);

  const applyResult = useCallback((result: LoadResult) => {
    setVersions(result.versions);
    setPreview(result.preview);

    if (result.kind === "ready") {
      setRelease(result.release);
      setSelectedReleaseId(result.release.release.release_id);
      setState("ready");
      return;
    }

    setRelease(null);
    if (result.kind === "empty") {
      setState("empty");
      return;
    }
    setErrorMessage(result.message);
    setState("error");
  }, []);

  useEffect(() => {
    let active = true;
    void fetchLatestRelease().then((result) => {
      if (active) applyResult(result);
    });
    return () => {
      active = false;
    };
  }, [applyResult]);

  const reload = useCallback(() => {
    setState("loading");
    setErrorMessage("");
    void fetchLatestRelease().then(applyResult);
  }, [applyResult]);

  const selectRelease = useCallback(
    async (releaseId: string) => {
      if (!releaseId || releaseId === selectedReleaseId) return;
      setState("loading");
      setErrorMessage("");
      try {
        const loaded = await researchApi.getVersion(releaseId);
        setRelease(loaded);
        setSelectedReleaseId(releaseId);
        setState("ready");
      } catch (error) {
        setRelease(null);
        setErrorMessage(describeResearchError(error));
        setState("error");
      }
    },
    [selectedReleaseId],
  );

  if (state === "loading") {
    return <Loader text="Loading research results..." />;
  }

  // Shown only when the backend reports that these results come from a local
  // release file rather than a published database release.
  const previewBanner = preview?.local_preview ? (
    <LocalPreviewBanner status={preview} />
  ) : null;

  if (state === "empty") {
    return (
      <div className="space-y-6">
        {previewBanner}
        <ResearchEmptyState
          title="No approved research release available"
          message="No release has been published and validated yet. Approved aggregate results will appear here once a release passes validation. No placeholder or sample values are shown."
        >
          <button
            type="button"
            onClick={reload}
            className="text-xs text-teal-400 hover:text-teal-300 underline"
          >
            Check again
          </button>
        </ResearchEmptyState>
      </div>
    );
  }

  if (state === "error" || !release) {
    return (
      <div className="space-y-6">
        {previewBanner}
        <ResearchErrorState
          message={errorMessage || "Unable to load research results."}
          onRetry={reload}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {previewBanner}

      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-white">Research Dashboard</h1>
        <p className="text-xs text-gray-500 mt-1 max-w-3xl">
          Approved aggregate findings from the mental-health and academic-performance
          study. This research area is separate from operational analytics and never
          shows participant-level data.
        </p>
      </div>

      {/* Release metadata + version selector */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-400">
        <StatusBadge status={release.release.validation_status} />
        <span>
          Release:{" "}
          <span className="text-gray-200">{release.release.display_label}</span>
        </span>
        <span>
          ID: <span className="text-gray-200">{release.release.release_id}</span>
        </span>
        <span>
          Published:{" "}
          <span className="text-gray-200">{release.release.published_at}</span>
        </span>
        {release.release.source_analysis_version && (
          <span>
            Source version:{" "}
            <span className="text-gray-200">{release.release.source_analysis_version}</span>
          </span>
        )}
        {versions.length > 0 && (
          <label className="lg:ml-auto flex items-center gap-2">
            <span>Results version</span>
            <select
              value={selectedReleaseId}
              onChange={(event) => void selectRelease(event.target.value)}
              className="rounded-lg bg-gray-950 border border-gray-700 px-2 py-1 text-xs text-gray-200"
            >
              {versions.map((version) => (
                <option key={version.release_id} value={version.release_id}>
                  {version.display_label} ({version.release_id})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-1 border-b border-gray-800">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={
              section === item.id
                ? "rounded-t-lg px-4 py-2 text-xs font-medium text-teal-400 bg-gray-900 border border-gray-800 border-b-gray-900"
                : "rounded-t-lg px-4 py-2 text-xs font-medium text-gray-400 hover:text-gray-200"
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === "overview" ? (
        <ResearchOverview release={release} onOpenObjective={setSection} />
      ) : (
        <ObjectiveBoard
          objectiveId={section}
          objective={release.objectives[section] ?? null}
        />
      )}
    </div>
  );
}
