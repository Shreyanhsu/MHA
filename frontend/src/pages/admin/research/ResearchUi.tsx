import type { ReactNode } from "react";
import type {
  ResearchPreviewStatus,
  ResearchValidationStatus,
} from "@/types/research";
import { classNames } from "@/utils/classNames";

/* -----------------------------------
 * Status presentation
 * ----------------------------------- */

interface StatusMeta {
  label: string;
  className: string;
  /** Shown when the chart/card body cannot be rendered as an approved result. */
  panelTitle: string;
  panelBody: string;
  /** Single-sentence form for compact status panels. */
  shortBody: string;
}

const STATUS_META: Record<ResearchValidationStatus, StatusMeta> = {
  validated: {
    label: "Validated",
    className: "bg-teal-500/15 text-teal-400 border border-teal-500/30",
    panelTitle: "Validated",
    panelBody: "This result is approved for display.",
    shortBody: "Approved for display.",
  },
  pending: {
    label: "Pending validation",
    className: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    panelTitle: "Awaiting validation",
    panelBody:
      "Numerical results are withheld until the final analysis, evaluation split and metric definitions are confirmed.",
    shortBody:
      "No numerical results are published: the analysis, split and metric definitions are not yet confirmed.",
  },
  conditional: {
    label: "Conditional",
    className: "bg-yellow-500/15 text-yellow-300 border border-yellow-500/30",
    panelTitle: "Approved with restrictions",
    panelBody:
      "This result is shown with restrictions and must not be presented as fully validated.",
    shortBody:
      "Exploratory result shown with restrictions; not fully validated.",
  },
  excluded: {
    label: "Excluded",
    className: "bg-gray-700/40 text-gray-400 border border-gray-600/40",
    panelTitle: "Not part of the approved result set",
    panelBody:
      "This output is excluded from the approved inventory and is not rendered as a finding.",
    shortBody: "Excluded from the approved result set; no values are rendered.",
  },
  conceptual: {
    label: "Conceptual",
    className: "bg-purple-500/15 text-purple-300 border border-purple-500/30",
    panelTitle: "Proposed framework",
    panelBody:
      "Proposed interpretation aid only — not an empirical result and not evidence that an intervention is effective.",
    shortBody:
      "Proposed interpretation aid only; not an empirical result and not evidence of intervention effectiveness.",
  },
};

export function StatusBadge({ status }: { status: ResearchValidationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={classNames(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

/* -----------------------------------
 * Layout primitives
 * ----------------------------------- */

interface SectionCardProps {
  title?: string;
  subtitle?: string;
  status?: ResearchValidationStatus;
  actions?: ReactNode;
  footnote?: ReactNode;
  /** Title for the collapsed technical-details block. Omit to hide the block. */
  detailsTitle?: string;
  details?: ReactNode;
  children: ReactNode;
}

export function SectionCard({
  title,
  subtitle,
  status,
  actions,
  footnote,
  detailsTitle,
  details,
  children,
}: SectionCardProps) {
  return (
    <section className="rounded-xl bg-gray-900 border border-gray-800 p-4 lg:p-5">
      {(title || actions || status) && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
            )}
            {subtitle && (
              <p className="text-[11px] text-gray-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {actions}
            {status && <StatusBadge status={status} />}
          </div>
        </div>
      )}
      {children}
      {footnote && <div className="mt-3 text-xs text-gray-500">{footnote}</div>}
      {details && (
        <DetailsPanel title={detailsTitle ?? "Technical details"}>
          {details}
        </DetailsPanel>
      )}
    </section>
  );
}

/* -----------------------------------
 * Collapsible technical details
 * ----------------------------------- */

/**
 * Native disclosure block used to keep extended statistics, definitions and
 * source limitations available without letting them dominate the page. It is
 * collapsed by default and carries every value the release publishes.
 */
export function DetailsPanel({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group mt-3 rounded-lg border border-gray-800 bg-gray-950/40"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[11px] font-medium text-gray-400 hover:text-gray-200">
        <span className="transition-transform group-open:rotate-90">›</span>
        {title}
      </summary>
      <div className="border-t border-gray-800 px-3 py-3">{children}</div>
    </details>
  );
}

/* -----------------------------------
 * Dashboard layout blocks
 * ----------------------------------- */

/**
 * Compact objective header: identifier, title, the one-sentence research
 * question and the release's own validation-status badge.
 */
export function ObjectiveHeader({
  objectiveId,
  title,
  researchQuestion,
  status,
}: {
  objectiveId: string;
  title: string;
  researchQuestion: string;
  status: ResearchValidationStatus;
}) {
  return (
    <div className="rounded-xl bg-gray-900 border border-gray-800 px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-teal-400">
            Objective {objectiveId}
          </p>
          <h2 className="text-lg font-bold text-white mt-0.5">{title}</h2>
        </div>
        <StatusBadge status={status} />
      </div>
      <p className="text-xs text-gray-400 mt-2 max-w-3xl">{researchQuestion}</p>
    </div>
  );
}

/** Compact KPI strip: two to four headline values for the objective. */
export function KpiStrip({
  items,
}: {
  items: { label: string; value: string; hint?: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl bg-gray-900 border border-gray-800 px-4 py-3"
        >
          <p className="text-[11px] text-gray-500">{item.label}</p>
          <p className="text-2xl font-bold text-white mt-1 tabular-nums break-words">
            {item.value}
          </p>
          {item.hint && (
            <p className="text-[11px] text-gray-500 mt-0.5">{item.hint}</p>
          )}
        </div>
      ))}
    </div>
  );
}

/** One- or two-sentence reading of the evidence already published. */
export function InsightNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-teal-500/25 bg-teal-500/5 px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-teal-400">
        What this shows
      </p>
      <p className="text-xs text-gray-300 mt-1">{children}</p>
    </div>
  );
}

interface MetricStatProps {
  label: string;
  value: string;
  hint?: string;
}

export function MetricStat({ label, value, hint }: MetricStatProps) {
  return (
    <div className="rounded-xl bg-gray-900 border border-gray-800 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-white mt-1 tabular-nums">{value}</p>
      {hint && <p className="text-[11px] text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

export function InfoNote({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "warning" | "concept";
}) {
  const tones = {
    neutral: "bg-gray-800/50 border-gray-700 text-gray-300",
    warning: "bg-amber-500/10 border-amber-500/30 text-amber-200",
    concept: "bg-purple-500/10 border-purple-500/30 text-purple-200",
  } as const;
  return (
    <div className={classNames("rounded-lg border px-4 py-3 text-xs", tones[tone])}>
      {children}
    </div>
  );
}

export function DefinitionList({
  items,
}: {
  items: { term: string; definition: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <dl className="space-y-2">
      {items.map((item) => (
        <div key={item.term} className="text-xs">
          <dt className="text-gray-400 font-medium">{item.term}</dt>
          <dd className="text-gray-500 mt-0.5">{item.definition}</dd>
        </div>
      ))}
    </dl>
  );
}

/* -----------------------------------
 * Non-renderable / empty / error states
 * ----------------------------------- */

/**
 * Compact status panel for results that carry no publishable numbers. It keeps
 * the validation state (and the reason) visible in a small footprint, and moves
 * the longer source notes into a collapsed disclosure.
 */
export function ChartStatusPanel({
  status,
  notes,
}: {
  status: ResearchValidationStatus;
  notes?: string[];
}) {
  const meta = STATUS_META[status];
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-950/60 px-3 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={status} />
        <p className="text-xs font-medium text-gray-300">{meta.panelTitle}</p>
      </div>
      <p className="text-xs text-gray-500 mt-2">{meta.shortBody}</p>
      {notes && notes.length > 0 && (
        <details className="group mt-2">
          <summary className="cursor-pointer list-none text-[11px] text-gray-500 hover:text-gray-300">
            Source note{notes.length > 1 ? "s" : ""}
          </summary>
          <ul className="mt-1.5 space-y-1 text-[11px] text-gray-500 list-disc list-inside">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function MissingPayloadNote({ message }: { message?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-700 px-4 py-4 text-center">
      <p className="text-xs text-gray-500">
        {message ??
          "No approved aggregate payload is attached to this chart in the current release."}
      </p>
    </div>
  );
}

export function ResearchEmptyState({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-center min-h-[320px]">
      <div className="max-w-md text-center">
        <p className="text-base font-semibold text-gray-200">{title}</p>
        <p className="text-sm text-gray-500 mt-2">{message}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}

export function ResearchErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex items-center justify-center min-h-[320px]">
      <div className="max-w-md text-center">
        <p className="text-sm text-red-400">⚠️ {message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 text-xs text-teal-400 hover:text-teal-300 underline"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

/* -----------------------------------
 * Local development preview provenance
 * ----------------------------------- */

/**
 * Prominent, non-dismissible notice shown only when the backend reports that the
 * displayed results come from a local release file rather than a published
 * database release. It deliberately states the real database publication status
 * (which is never 'published' in preview mode) so the two can never be confused.
 */
export function LocalPreviewBanner({ status }: { status: ResearchPreviewStatus }) {
  const notice = status.notice ?? "LOCAL PREVIEW — NOT PUBLISHED";
  const hashVerified = status.hash_verified === true;

  const items: { term: string; definition: string }[] = [
    {
      term: "Source",
      definition:
        status.source === "local_file"
          ? "Local release file (not the database)"
          : status.source,
    },
    { term: "Release", definition: status.release_id ?? "unknown" },
    { term: "Release file", definition: status.release_file ?? "unknown" },
  ];

  if (status.release_dir) {
    items.push({ term: "Directory", definition: status.release_dir });
  }
  if (status.payload_sha256) {
    items.push({
      term: "Payload SHA-256",
      definition: `${status.payload_sha256.slice(0, 16)}… (${hashVerified ? "matches manifest" : "NOT verified"})`,
    });
  }

  items.push({
    term: "Contract validation",
    definition:
      status.payload_validated === true
        ? "Passed the ResearchRelease model"
        : "Not verified",
  });
  items.push({
    term: "Database publication status",
    definition: status.database_publication_status ?? "unknown",
  });
  items.push({
    term: "Database write performed",
    definition: status.database_write_performed ? "Yes" : "No",
  });

  return (
    <div
      role="status"
      className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold tracking-wider text-amber-300 border border-amber-500/40">
          {notice}
        </span>
        <span className="text-xs text-amber-200">
          Read from a local release file. Nothing was published to or written to the
          database.
        </span>
        <span className="text-[11px] text-amber-200/70">
          Release {status.release_id ?? "unknown"} ·{" "}
          {hashVerified ? "payload hash matches manifest" : "payload hash not verified"}
        </span>
      </div>

      <details className="group mt-2">
        <summary className="cursor-pointer list-none text-[11px] text-amber-300/80 hover:text-amber-200">
          Provenance detail
        </summary>
        <dl className="mt-2 grid gap-x-6 gap-y-1 text-[11px] sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.term} className="min-w-0">
              <dt className="text-amber-300/80">{item.term}</dt>
              <dd className="text-amber-100/90 break-words">{item.definition}</dd>
            </div>
          ))}
        </dl>
        {status.message && status.message !== notice && (
          <p className="mt-2 text-[11px] text-amber-200/80">
            Preview detail: {status.message}
          </p>
        )}
      </details>
    </div>
  );
}

