import type { ReactNode } from "react";
import type { ChartEnvelope, ObjectiveId, ObjectiveResult } from "@/types/research";
import {
  InfoNote,
  InsightNote,
  KpiStrip,
  ObjectiveHeader,
  ResearchEmptyState,
  SectionCard,
} from "./ResearchUi";
import {
  ConfusionMatrixTable,
  CorrelationSummary,
  GenericChartCard,
  ModelComparison,
  ModelMetricTable,
  RocCurves,
  ShapPanel,
  SupportMappingTable,
} from "./ResearchCharts";
import { formatFixed, formatInteger, formatPValue } from "./researchFormat";

type ObjectiveNumber = Exclude<ObjectiveId, "0">;

interface ObjectiveMeta {
  title: string;
  /** The objective as stated in the study — one sentence. */
  researchQuestion: string;
  /** Caption for the single-correlation visual, where one applies. */
  correlationCaption?: string;
}

const OBJECTIVE_META: Record<ObjectiveNumber, ObjectiveMeta> = {
  "1": {
    title: "Mental health and academic performance",
    researchQuestion:
      "To identify mental health factors that impact academic performance in undergraduates.",
    correlationCaption: "Mental-health score vs academic-performance score",
  },
  "2": {
    title: "Academic pressure and mental health",
    researchQuestion:
      "To examine academic pressures and their effects on students' mental health.",
  },
  "3": {
    title: "External factors and moderation",
    researchQuestion:
      "To assess external factors that influence the link between mental health and academic performance.",
  },
  "4": {
    title: "Hybrid predictive framework",
    researchQuestion:
      "Academic-performance risk prediction on the held-out test set: comparison metrics, class-level errors and discrimination.",
  },
  "5": {
    title: "Institutional support recommendations",
    researchQuestion:
      "To provide recommendations for institutions to improve student mental health and academic outcomes using predictive insights.",
  },
};

/**
 * Objective-level restriction wording. Both sentences restate the release's own
 * caveats (`c8` for Objective 2 and `c7` for Objective 5) rather than adding any
 * new claim.
 */
const STATUS_NOTES: Partial<Record<ObjectiveNumber, string>> = {
  "2": "Conditional result. The mapping from this objective to the PCA and K-means analysis is not declared in any source artifact, so the cluster charts must be read as exploratory rather than validated findings.",
  "5": "Conceptual recommendations only. They are proposed implications of observed associations and were not evaluated as interventions.",
};

const FRAMEWORK_STAGES = [
  {
    id: "S1",
    label: "Questionnaire processing",
    input: "Scored questionnaire responses",
    output: "Aggregate category / factor scores",
  },
  {
    id: "S2",
    label: "Feature engineering",
    input: "Aggregate category scores",
    output: "Engineered academic and mental-health features",
  },
  {
    id: "S3",
    label: "Statistical and ML analysis",
    input: "Engineered features",
    output: "Association estimates and academic-risk predictions",
  },
  {
    id: "S4",
    label: "Explainability",
    input: "Model outputs",
    output: "Feature-contribution summaries (provenance permitting)",
  },
  {
    id: "S5",
    label: "Institutional consideration of support",
    input: "Explainability summaries",
    output: "Proposed institutional support options",
  },
];

/* -----------------------------------
 * Payload readers (display only — values are never recomputed)
 * ----------------------------------- */

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function chartData(
  objective: ObjectiveResult,
  chartId: string,
): Record<string, unknown> | null {
  const chart = objective.charts.find((item) => item.chart_id === chartId);
  return asRecord(chart?.data);
}

/** Published sample size carried by a chart envelope (never recomputed). */
function chartSampleSize(objective: ObjectiveResult, chartId: string): number | null {
  const chart = objective.charts.find((item) => item.chart_id === chartId);
  return asNumber(chart?.sample_size);
}

function percent(value: number | null): string {
  return value === null ? "—" : `${formatFixed(value * 100, 1)}%`;
}

function silhouetteAtSelectedK(data: Record<string, unknown> | null): number | null {
  if (!data) return null;
  const selected = asNumber(data.selected_k);
  const scores = data.scores;
  if (selected === null || !Array.isArray(scores)) return null;
  for (const entry of scores) {
    const record = asRecord(entry);
    if (record && asNumber(record.k) === selected) {
      return asNumber(record.silhouette_score);
    }
  }
  return null;
}

/** Two to four headline values per objective, all read from the release. */
function objectiveKpis(
  objectiveId: ObjectiveNumber,
  objective: ObjectiveResult,
): { label: string; value: string; hint?: string }[] {
  if (objectiveId === "1") {
    const summary = chartData(objective, "O1-01");
    const model = chartData(objective, "O1-02");
    return [
      { label: "Pearson r", value: formatFixed(asNumber(summary?.pearson_r), 3) },
      { label: "p-value", value: formatPValue(asNumber(summary?.pearson_p_value)) },
      { label: "Sample size (n)", value: formatInteger(asNumber(summary?.n)) },
      {
        label: "Variance explained",
        value: percent(asNumber(model?.r_squared)),
        hint: "Nine-predictor model",
      },
    ];
  }

  if (objectiveId === "2") {
    const silhouette = chartData(objective, "O2-01");
    const pca = chartData(objective, "O2-02");
    const components = Array.isArray(pca?.components) ? pca.components : [];
    const first = asRecord(components[0]);
    return [
      {
        label: "Selected clusters (k)",
        value: formatInteger(asNumber(silhouette?.selected_k)),
      },
      {
        label: "Silhouette at selected k",
        value: formatFixed(silhouetteAtSelectedK(silhouette), 3),
      },
      {
        label: "PC1 explained variance",
        value: percent(asNumber(first?.explained_variance)),
      },
      { label: "Sessions clustered", value: formatInteger(chartSampleSize(objective, "O2-01")) },
    ];
  }

  if (objectiveId === "3") {
    const model = chartData(objective, "O3-01");
    const rows = objective.moderation_coefficients;
    const significant = rows.filter((row) => row.significant_after_adjustment).length;
    const adjusted = rows.map((row) => row.p_value_holm ?? row.p_value_raw);
    return [
      {
        label: "Interactions surviving Holm",
        value: `${formatInteger(significant)} of ${formatInteger(rows.length)}`,
      },
      {
        label: "Smallest adjusted p",
        value: adjusted.length > 0 ? formatPValue(Math.min(...adjusted)) : "—",
      },
      { label: "Sample size (n)", value: formatInteger(asNumber(model?.n)) },
      { label: "Model R-squared", value: percent(asNumber(model?.r_squared)) },
    ];
  }

  if (objectiveId === "4") {
    const rows = objective.metric_rows;
    if (rows.length === 0) return [];
    return [
      {
        label: "Best held-out accuracy",
        value: formatFixed(Math.max(...rows.map((row) => row.accuracy)), 3),
      },
      {
        label: "Best macro F1",
        value: formatFixed(Math.max(...rows.map((row) => row.macro_f1)), 3),
      },
      {
        label: "Held-out test records",
        value: formatInteger(rows[0].n),
        hint: rows[0].split.replace(/_/g, " "),
      },
      { label: "Models compared", value: formatInteger(rows.length) },
    ];
  }

  const mappings = objective.support_mappings;
  return [
    { label: "Proposed support mappings", value: formatInteger(mappings.length) },
    {
      label: "Evaluated intervention effects",
      value: formatInteger(
        mappings.filter((mapping) => mapping.is_intervention_effect_evaluated).length,
      ),
    },
    { label: "Basis", value: "Observed associations" },
  ];
}

/* -----------------------------------
 * Responsive two-column chart grid
 * ----------------------------------- */

interface Block {
  key: string;
  node: ReactNode;
  /** Span the full width (used for the objective's primary visualization). */
  wide?: boolean;
}

function BoardGrid({ blocks }: { blocks: Block[] }) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {blocks.map((block) => (
        <div
          key={block.key}
          className={block.wide ? "xl:col-span-2 h-full" : "h-full"}
        >
          {block.node}
        </div>
      ))}
    </div>
  );
}

function chartBlock(envelope: ChartEnvelope, wide = false): Block {
  return {
    key: envelope.chart_id,
    wide,
    node: <GenericChartCard envelope={envelope} />,
  };
}

/* -----------------------------------
 * Objective board
 * ----------------------------------- */

interface ObjectiveBoardProps {
  objectiveId: ObjectiveNumber;
  objective: ObjectiveResult | null;
}

export function ObjectiveBoard({ objectiveId, objective }: ObjectiveBoardProps) {
  const meta = OBJECTIVE_META[objectiveId];

  if (!objective) {
    return (
      <ResearchEmptyState
        title={`Objective ${objectiveId} — no approved results`}
        message="This release does not include an approved result set for this objective. Nothing is rendered rather than showing unvalidated values."
      />
    );
  }

  const chartById = new Map(
    objective.charts.map((chart) => [chart.chart_id, chart]),
  );
  const chart = (chartId: string): ChartEnvelope | null =>
    chartById.get(chartId) ?? null;
  const includeChart = (chartId: string) => chartById.has(chartId);

  const hasContent =
    objective.charts.length > 0 ||
    objective.metric_rows.length > 0 ||
    objective.confusion_matrix != null ||
    objective.roc_curves.length > 0 ||
    objective.correlations.length > 0 ||
    objective.regression_coefficients.length > 0 ||
    objective.moderation_coefficients.length > 0 ||
    objective.support_mappings.length > 0 ||
    objective.shap_importance != null;

  // Objective 2 publishes no `summary_finding`, so the primary chart's own
  // published interpretation is used as the insight instead.
  const primaryChart = chart(
    objectiveId === "1"
      ? "O1-02"
      : objectiveId === "2"
        ? "O2-01"
        : objectiveId === "3"
          ? "O3-01"
          : objectiveId === "4"
            ? "O4-01"
            : "O5-01",
  );
  const insight = objective.summary_finding ?? primaryChart?.interpretation ?? null;
  const statusNote = STATUS_NOTES[objectiveId] ?? null;

  const blocks: Block[] = [];

  if (objectiveId === "1") {
    if (includeChart("O1-02")) blocks.push(chartBlock(chart("O1-02")!, true));
    if (objective.correlations.length > 0) {
      blocks.push({
        key: "correlation-summary",
        node: (
          <CorrelationSummary
            cell={objective.correlations[0]}
            status={objective.validation_status}
            caption={meta.correlationCaption}
          />
        ),
      });
    }
    // The full coefficient table, standard errors and model specification are
    // published inside the O1-02 card's collapsed technical-details block, so
    // Objective 1 keeps a single ranked comparison plus the correlation visual.
    if (includeChart("O1-01")) blocks.push(chartBlock(chart("O1-01")!));
    if (includeChart("O1-03")) blocks.push(chartBlock(chart("O1-03")!));
    if (includeChart("O1-04")) blocks.push(chartBlock(chart("O1-04")!, true));
  }

  if (objectiveId === "2") {
    // Primary exploratory charts first, cluster and composition charts next.
    for (const chartId of ["O2-01", "O2-02", "O2-03", "O2-04"]) {
      const envelope = chart(chartId);
      if (envelope) blocks.push(chartBlock(envelope));
    }
    const composition = chart("O2-05");
    if (composition) blocks.push(chartBlock(composition, true));
  }

  if (objectiveId === "3") {
    // O3-01 carries the moderation coefficient plot; the complete interaction
    // table (raw and Holm-adjusted p-values, robust SEs, run and correction
    // method) lives in its collapsed technical-details block.
    if (includeChart("O3-01")) blocks.push(chartBlock(chart("O3-01")!, true));
    // Run B carries no published values and stays a compact pending panel.
    if (includeChart("O3-02")) blocks.push(chartBlock(chart("O3-02")!, true));
  }

  if (objectiveId === "4") {
    // Objective 4's model-comparison visualisations and confusion matrix are
    // preserved as-is; only their placement changes.
    if (objective.metric_rows.length > 0) {
      blocks.push({
        key: "model-comparison",
        node: <ModelComparison rows={objective.metric_rows} />,
      });
      blocks.push({
        key: "model-metric-table",
        node: <ModelMetricTable rows={objective.metric_rows} />,
      });
    }
    if (objective.confusion_matrix != null) {
      blocks.push({
        key: "confusion-matrix",
        node: <ConfusionMatrixTable matrix={objective.confusion_matrix} />,
      });
    }
    if (objective.roc_curves.length > 0) {
      blocks.push({
        key: "roc-curves",
        node: <RocCurves curves={objective.roc_curves} />,
      });
    }
    if (objective.shap_importance != null) {
      blocks.push({
        key: "shap",
        node: <ShapPanel shap={objective.shap_importance} />,
      });
    }
    for (const chartId of [
      "O4-01",
      "O4-03",
      "O4-05",
      "O4-06",
      "O4-07",
      "O4-08",
      "O4-02",
      "O4-04",
      "O4-09",
    ]) {
      const envelope = chart(chartId);
      if (!envelope) continue;
      blocks.push(chartBlock(envelope, chartId === "O4-01" || chartId === "O4-09"));
    }
  }

  if (objectiveId === "5") {
    if (objective.support_mappings.length > 0) {
      blocks.push({
        key: "support-mappings",
        wide: true,
        node: <SupportMappingTable rows={objective.support_mappings} />,
      });
    }
    blocks.push({
      key: "framework",
      wide: true,
      node: (
        <SectionCard
          title="Proposed support framework"
          subtitle="Conceptual pathway from questionnaire processing to institutional consideration"
          status="conceptual"
          footnote="This diagram is a proposed framework, not an empirical pipeline and not a live individual-risk prediction system."
          detailsTitle="Governance and privacy"
          details="Only aggregate, approved results reach this dashboard. No participant identifiers, raw responses or per-student predictions are used or displayed."
        >
          <ol className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
            {FRAMEWORK_STAGES.map((stage, index) => (
              <li
                key={stage.id}
                className="rounded-lg border border-gray-800 bg-gray-950/50 p-3"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-500/15 text-[10px] font-semibold text-purple-300 border border-purple-500/30">
                    {index + 1}
                  </span>
                  <span className="text-[10px] text-gray-500">{stage.id}</span>
                </div>
                <p className="text-xs text-gray-200 mt-1.5">{stage.label}</p>
                <p className="text-[10px] text-gray-500 mt-1">In: {stage.input}</p>
                <p className="text-[10px] text-gray-500">Out: {stage.output}</p>
              </li>
            ))}
          </ol>
        </SectionCard>
      ),
    });
    for (const chartId of ["O5-01", "O5-02"]) {
      const envelope = chart(chartId);
      if (envelope) blocks.push(chartBlock(envelope, true));
    }
  }

  return (
    <div className="space-y-5">
      <ObjectiveHeader
        objectiveId={objectiveId}
        title={meta.title}
        researchQuestion={meta.researchQuestion}
        status={objective.validation_status}
      />

      <KpiStrip items={objectiveKpis(objectiveId, objective)} />

      {insight && <InsightNote>{insight}</InsightNote>}

      {statusNote && (
        <InfoNote
          tone={objective.validation_status === "conceptual" ? "concept" : "warning"}
        >
          {statusNote}
        </InfoNote>
      )}

      {!hasContent ? (
        <ResearchEmptyState
          title="No approved charts for this objective in the current release"
          message="The objective is present, but no approved chart payloads, tables or coefficients are attached. Missing values are never replaced with zeros or placeholders."
        />
      ) : (
        <BoardGrid blocks={blocks} />
      )}
    </div>
  );
}
