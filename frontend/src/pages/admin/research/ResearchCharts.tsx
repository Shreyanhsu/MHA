import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  ChartEnvelope,
  ConfusionMatrix,
  CorrelationCell,
  DatasetSummary,
  FactorScore,
  ModelMetricRow,
  ModerationCoefficient,
  RegressionCoefficient,
  ResearchValidationStatus,
  RiskClass,
  RocCurve,
  ShapImportance,
  SupportMapping,
} from "@/types/research";
import { RISK_CLASS_ORDER } from "@/types/research";
import {
  ChartStatusPanel,
  DetailsPanel,
  InfoNote,
  MissingPayloadNote,
  SectionCard,
} from "./ResearchUi";
import { resolveChartKind } from "./chartShapes";
import { formatFixed, formatInteger, formatPValue } from "./researchFormat";
import { classNames } from "@/utils/classNames";

/* -----------------------------------
 * Shared chart styling
 * ----------------------------------- */

const GRID_STROKE = "#1f2937";
const TICK = { fill: "#9ca3af", fontSize: 11 } as const;
const TOOLTIP_STYLE = {
  backgroundColor: "#111827",
  border: "1px solid #374151",
  borderRadius: 8,
  fontSize: 12,
} as const;
const TOOLTIP_LABEL_STYLE = { color: "#e5e7eb" } as const;

const COMPOSITION_COLORS = ["#14b8a6", "#8b5cf6"];
const MODEL_COLORS = ["#14b8a6", "#8b5cf6", "#facc15"];

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function correlationColor(r: number): string {
  const clamped = Math.max(-1, Math.min(1, r));
  if (clamped >= 0) return `rgba(20, 184, 166, ${0.10 + 0.65 * clamped})`;
  return `rgba(239, 68, 68, ${0.10 + 0.65 * Math.abs(clamped)})`;
}

/** Payload shape shared by every approved chart envelope (`data`). */
type ChartData = Record<string, unknown>;

function asRecord(value: unknown): ChartData | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as ChartData)
    : null;
}

function asRecordArray(value: unknown): ChartData[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  return value.every((item) => asRecord(item) !== null) ? (value as ChartData[]) : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asText(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumberMatrix(value: unknown): number[][] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rows: number[][] = [];
  for (const row of value) {
    if (!Array.isArray(row) || row.length === 0) return null;
    const cells: number[] = [];
    for (const cell of row) {
      const count = asNumber(cell);
      if (count === null) return null;
      cells.push(count);
    }
    rows.push(cells);
  }
  return rows;
}

/** Numeric entries of a flat `label → number` payload object. */
function asNumberMap(value: unknown): Record<string, number> {
  const record = asRecord(value);
  if (!record) return {};
  const output: Record<string, number> = {};
  for (const [key, raw] of Object.entries(record)) {
    const parsed = asNumber(raw);
    if (parsed !== null) output[key] = parsed;
  }
  return output;
}

function humanizeKey(key: string): string {
  return key
    .replace(/_mean$/, "")
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Horizontal confidence-interval range bar (forest-plot style). */
function CiRangeBar({
  estimate,
  low,
  high,
  domain,
}: {
  estimate: number;
  low: number;
  high: number;
  domain: { min: number; max: number };
}) {
  const span = domain.max - domain.min || 1;
  const left = clampPercent(((low - domain.min) / span) * 100);
  const width = clampPercent(((high - low) / span) * 100);
  const marker = clampPercent(((estimate - domain.min) / span) * 100);
  return (
    <div className="relative h-4 w-full min-w-[120px] rounded bg-gray-800/60">
      <div
        className="absolute inset-y-1 rounded bg-teal-500/40"
        style={{ left: `${left}%`, width: `${Math.max(width, 1)}%` }}
      />
      <div
        className="absolute inset-y-0 w-0.5 bg-teal-300"
        style={{ left: `${marker}%` }}
      />
      {domain.min < 0 && domain.max > 0 && (
        <div
          className="absolute inset-y-0 w-px bg-gray-600"
          style={{ left: `${clampPercent(((0 - domain.min) / span) * 100)}%` }}
        />
      )}
    </div>
  );
}

/** The release's own one-sentence reading of the published values. */
function ChartFootnote({ envelope }: { envelope: ChartEnvelope }) {
  if (!envelope.interpretation) return null;
  return <p className="text-gray-400">{envelope.interpretation}</p>;
}

function chartSubtitle(envelope: ChartEnvelope): string {
  const parts = [envelope.chart_id, envelope.chart_type];
  if (envelope.sample_size != null) parts.push(`n=${envelope.sample_size}`);
  if (envelope.evaluation_split) parts.push(envelope.evaluation_split);
  return parts.join(" · ");
}

/* -----------------------------------
 * OV-01 / OV-02 — study composition
 * ----------------------------------- */

export function QuestionnaireComposition({ dataset }: { dataset: DatasetSummary }) {
  const likert = dataset.likert_question_count;
  const openText = dataset.open_text_question_count;
  const total = dataset.question_count;
  const composition = [
    { name: "Likert items", value: likert },
    { name: "Open-text items", value: openText },
  ];
  const consistent = likert + openText === total;

  return (
    <SectionCard
      title="Questionnaire composition"
      subtitle={`Items by question type · denominator ${formatInteger(total)} questions`}
      footnote="Share of the questionnaire by question type. Hover a segment for the exact count."
    >
      {total === 0 ? (
        <MissingPayloadNote message="Question counts are not available in this release." />
      ) : (
        <>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={composition}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={3}
              >
                {composition.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={COMPOSITION_COLORS[index % COMPOSITION_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
          {!consistent && (
            <div className="mt-3">
              <InfoNote tone="warning">
                Item-type counts do not sum to the reported question total; the published
                values are shown unchanged.
              </InfoNote>
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
}

/* -----------------------------------
 * O4-01 — model comparison
 * ----------------------------------- */

const METRIC_OPTIONS = [
  { key: "accuracy", label: "Accuracy" },
  { key: "macro_f1", label: "Macro F1" },
  { key: "roc_curve_auc", label: "Macro-average ROC AUC" },
] as const;

type MetricKey = (typeof METRIC_OPTIONS)[number]["key"];

export function ModelComparison({ rows }: { rows: ModelMetricRow[] }) {
  const [metric, setMetric] = useState<MetricKey | "all">("all");

  const chartData = rows.map((row) => ({
    model: row.model,
    accuracy: row.accuracy,
    macro_f1: row.macro_f1,
    roc_curve_auc: row.roc_curve_auc,
  }));

  const visibleMetrics =
    metric === "all" ? METRIC_OPTIONS : METRIC_OPTIONS.filter((m) => m.key === metric);

  return (
    <SectionCard
      title="Model comparison on the held-out academic test set"
      subtitle="ANN, XGBoost and Hybrid evaluated on the same outcome and split"
      actions={
        <div className="flex flex-wrap gap-1">
          <MetricButton
            active={metric === "all"}
            onClick={() => setMetric("all")}
            label="All metrics"
          />
          {METRIC_OPTIONS.map((option) => (
            <MetricButton
              key={option.key}
              active={metric === option.key}
              onClick={() => setMetric(option.key)}
              label={option.label}
            />
          ))}
        </div>
      }
      footnote="Metric definitions are listed in the Overview study-methods panel. The hybrid is not the best model on every metric."
    >
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis dataKey="model" tick={TICK} />
          <YAxis domain={[0, 1]} tick={TICK} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            formatter={(value) =>
              typeof value === "number" ? value.toFixed(6) : String(value)
            }
          />
          <Legend />
          {visibleMetrics.map((option, index) => (
            <Bar
              key={option.key}
              dataKey={option.key}
              name={option.label}
              fill={MODEL_COLORS[index % MODEL_COLORS.length]}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

function MetricButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full px-2.5 py-1 text-[11px] bg-teal-500/15 text-teal-400 border border-teal-500/30"
          : "rounded-full px-2.5 py-1 text-[11px] text-gray-400 hover:text-gray-200 border border-gray-700"
      }
    >
      {label}
    </button>
  );
}

export function ModelMetricTable({ rows }: { rows: ModelMetricRow[] }) {
  return (
    <SectionCard
      title="Model metric table"
      subtitle="Exact values for the comparison chart above"
    >
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">Model</th>
              <th className="text-left font-medium py-2 pr-4">Outcome</th>
              <th className="text-right font-medium py-2 pr-4">Accuracy</th>
              <th className="text-right font-medium py-2 pr-4">Macro F1</th>
              <th className="text-right font-medium py-2 pr-4">ROC AUC*</th>
              <th className="text-right font-medium py-2 pr-4">n</th>
              <th className="text-left font-medium py-2">Split</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {rows.map((row) => (
              <tr key={row.model} className="border-t border-gray-800">
                <td className="py-2 pr-4 font-medium text-gray-200">{row.model}</td>
                <td className="py-2 pr-4">{row.outcome}</td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.accuracy)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.macro_f1)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {row.roc_curve_auc.toFixed(6)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{row.n}</td>
                <td className="py-2">{row.split}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-gray-500">
        * Area under the plotted macro-average ROC curve (
        {rows[0]?.roc_curve_auc_definition_id ?? "definition id not supplied"}). Not a
        different multiclass AUC averaging convention.
      </p>
    </SectionCard>
  );
}

/* -----------------------------------
 * O4-02 — confusion matrix
 * ----------------------------------- */

export function ConfusionMatrixTable({ matrix }: { matrix: ConfusionMatrix }) {
  const classOrder: RiskClass[] = matrix.class_order.length
    ? matrix.class_order
    : [...RISK_CLASS_ORDER];

  const lookup = new Map<string, number>();
  for (const cell of matrix.cells) {
    lookup.set(`${cell.actual_class}|${cell.predicted_class}`, cell.count);
  }

  const computedTotal = matrix.cells.reduce((sum, cell) => sum + cell.count, 0);
  const computedCorrect = matrix.cells.reduce(
    (sum, cell) => sum + (cell.actual_class === cell.predicted_class ? cell.count : 0),
    0,
  );
  const maxCount = matrix.cells.reduce((max, cell) => Math.max(max, cell.count), 0);
  const consistent =
    computedTotal === matrix.total_observations &&
    computedCorrect === matrix.correct_predictions;

  return (
    <SectionCard
      title="Confusion matrix"
      subtitle={`Rows are actual classes, columns predicted classes · canonical order ${classOrder.join(" → ")}`}
      footnote="Cell shading reflects the count. Row/column order is re-ordered to the canonical Low → Moderate → High sequence."
    >
      <div className="overflow-x-auto">
        <table className="text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-gray-500 font-medium">Actual ↓ / Predicted →</th>
              {classOrder.map((label) => (
                <th key={label} className="p-2 text-gray-500 font-medium whitespace-nowrap">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {classOrder.map((actual) => (
              <tr key={actual}>
                <th scope="row" className="p-2 text-left text-gray-400 font-medium whitespace-nowrap">
                  {actual}
                </th>
                {classOrder.map((predicted) => {
                  const count = lookup.get(`${actual}|${predicted}`);
                  const intensity = maxCount > 0 && count != null ? 0.12 + 0.68 * (count / maxCount) : 0;
                  return (
                    <td key={predicted} className="p-0">
                      <div
                        className="m-0.5 rounded px-3 py-2 text-center text-gray-100 tabular-nums"
                        style={{
                          backgroundColor: count != null ? `rgba(20, 184, 166, ${intensity})` : undefined,
                        }}
                        title={
                          count != null
                            ? `actual=${actual} · predicted=${predicted} · count=${count}`
                            : "no cell supplied"
                        }
                      >
                        {count != null ? count : "—"}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-gray-500">
        <span>Model: <span className="text-gray-300">{matrix.model}</span></span>
        <span>Split: <span className="text-gray-300">{matrix.split}</span></span>
        <span>Observations: <span className="text-gray-300">{matrix.total_observations}</span></span>
        <span>Correct: <span className="text-gray-300">{matrix.correct_predictions}</span></span>
        <span>Accuracy: <span className="text-gray-300">{matrix.accuracy.toFixed(6)}</span></span>
      </div>

      {!consistent && (
        <div className="mt-3">
          <InfoNote tone="warning">
            The supplied cell counts ({computedTotal} total, {computedCorrect} correct) do
            not reconcile with the reported totals. Values are shown as published.
          </InfoNote>
        </div>
      )}
    </SectionCard>
  );
}

/* -----------------------------------
 * O4-03 — macro-average ROC curves
 * ----------------------------------- */

export function RocCurves({ curves }: { curves: RocCurve[] }) {
  const chartData = useMemo(() => {
    const map = new Map<number, Record<string, number>>();
    for (const curve of curves) {
      for (const point of curve.points) {
        const entry = map.get(point.fpr) ?? { fpr: point.fpr };
        entry[curve.model] = point.tpr;
        map.set(point.fpr, entry);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.fpr - b.fpr);
  }, [curves]);

  return (
    <SectionCard
      title="Multiclass macro-average ROC curves"
      subtitle="ANN, XGBoost and Hybrid over all decision thresholds"
      footnote="Dashed diagonal is the random-classifier baseline. AUC values are listed below using the same definition as the comparison table."
    >
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={chartData} margin={{ top: 4, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey="fpr"
            type="number"
            domain={[0, 1]}
            tick={TICK}
            label={{ value: "False positive rate", position: "insideBottom", offset: -2, fill: "#6b7280", fontSize: 11 }}
          />
          <YAxis
            domain={[0, 1]}
            tick={TICK}
            label={{ value: "True positive rate", angle: -90, position: "insideLeft", fill: "#6b7280", fontSize: 11 }}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
          <Legend />
          <ReferenceLine
            segment={[
              { x: 0, y: 0 },
              { x: 1, y: 1 },
            ]}
            stroke="#4b5563"
            strokeDasharray="4 4"
          />
          {curves.map((curve, index) => (
            <Line
              key={curve.model}
              type="monotone"
              dataKey={curve.model}
              name={curve.model}
              stroke={MODEL_COLORS[index % MODEL_COLORS.length]}
              strokeWidth={2}
              dot={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">Model</th>
              <th className="text-right font-medium py-2 pr-4">Macro-average ROC AUC</th>
              <th className="text-right font-medium py-2 pr-4">n</th>
              <th className="text-left font-medium py-2">Split</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {curves.map((curve) => (
              <tr key={curve.model} className="border-t border-gray-800">
                <td className="py-2 pr-4 font-medium text-gray-200">{curve.model}</td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {curve.area_under_macro_curve.toFixed(6)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{curve.n}</td>
                <td className="py-2">{curve.split}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

/* -----------------------------------
 * O1-02 / O2-03 — correlation heatmap
 * ----------------------------------- */

export function CorrelationHeatmap({
  cells,
  caption,
}: {
  cells: CorrelationCell[];
  caption?: string;
}) {
  const rowFeatures = useMemo(
    () => Array.from(new Set(cells.map((cell) => cell.row_feature))),
    [cells],
  );
  const columnFeatures = useMemo(
    () => Array.from(new Set(cells.map((cell) => cell.column_feature))),
    [cells],
  );
  const lookup = useMemo(() => {
    const map = new Map<string, CorrelationCell>();
    for (const cell of cells) {
      map.set(`${cell.row_feature}\u0000${cell.column_feature}`, cell);
    }
    return map;
  }, [cells]);

  const method = cells[0]?.method ?? "method not supplied";

  return (
    <SectionCard
      title="Correlation heatmap"
      subtitle={`${method} correlation · hover a cell for r and pairwise n`}
      footnote={
        <span className="space-y-1 block">
          <span className="block">
            Teal indicates a positive correlation, red a negative correlation; colour
            intensity tracks |r|.{" "}
          </span>
          {caption && <span className="block">{caption}</span>}
        </span>
      }
    >
      <div className="overflow-x-auto">
        <table className="text-[11px]">
          <thead>
            <tr>
              <th className="p-2 text-left text-gray-500 font-medium">Feature</th>
              {columnFeatures.map((feature) => (
                <th key={feature} className="p-2 text-gray-500 font-medium whitespace-nowrap">
                  {feature}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowFeatures.map((rowFeature) => (
              <tr key={rowFeature}>
                <th scope="row" className="p-2 text-left text-gray-400 font-medium whitespace-nowrap">
                  {rowFeature}
                </th>
                {columnFeatures.map((columnFeature) => {
                  const cell = lookup.get(`${rowFeature}\u0000${columnFeature}`);
                  return (
                    <td key={columnFeature} className="p-0">
                      {cell ? (
                        <div
                          className="m-0.5 rounded px-2 py-1.5 text-center text-gray-100 tabular-nums"
                          style={{ backgroundColor: correlationColor(cell.r) }}
                          title={`r=${formatFixed(cell.r, 3)} · n=${formatInteger(cell.n)}${
                            cell.p_value != null ? ` · p=${formatPValue(cell.p_value)}` : ""
                          }`}
                        >
                          {formatFixed(cell.r, 2)}
                        </div>
                      ) : (
                        <div className="m-0.5 rounded px-2 py-1.5 text-center text-gray-600">—</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

/* -----------------------------------
 * O1-01 — single-correlation summary
 * ----------------------------------- */

/**
 * Compact visual for a single published correlation. The release publishes one
 * pairwise cell for Objective 1, so a one-by-one heatmap would leave most of
 * the card empty; this shows the coefficient, its position on the −1…+1 scale
 * and the published p-value instead.
 */
export function CorrelationSummary({
  cell,
  status,
  caption,
}: {
  cell: CorrelationCell;
  status?: ResearchValidationStatus;
  caption?: string;
}) {
  const marker = clampPercent(((Math.max(-1, Math.min(1, cell.r)) + 1) / 2) * 100);

  return (
    <SectionCard
      title={caption ?? "Correlation"}
      subtitle={`${cell.method} correlation · n = ${formatInteger(cell.n)}`}
      status={status}
    >
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <p className="text-[11px] text-gray-500">Correlation coefficient (r)</p>
          <p className="text-4xl font-bold text-white tabular-nums leading-none mt-1">
            {formatFixed(cell.r, 3)}
          </p>
          <p className="text-[11px] text-gray-500 mt-1.5">
            p = {formatPValue(cell.p_value)} · n = {formatInteger(cell.n)}
          </p>
        </div>

        <div className="min-w-[220px] flex-1">
          <div className="relative h-3 rounded bg-gradient-to-r from-red-500/50 via-gray-700 to-teal-500/50">
            <div className="absolute left-1/2 top-[-3px] h-[18px] w-0.5 bg-gray-400" />
            <div
              className="absolute top-[-4px] h-[20px] w-1.5 rounded-full bg-white shadow"
              style={{ left: `calc(${marker}% - 3px)` }}
              title={`r = ${formatFixed(cell.r, 6)}`}
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-500 mt-1">
            <span>−1</span>
            <span>0</span>
            <span>+1</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {cell.row_feature} × {cell.column_feature}
          </p>
        </div>
      </div>
    </SectionCard>
  );
}

/* -----------------------------------
 * O1-03 / O2-04 — regression coefficients
 * ----------------------------------- */

export function RegressionCoefficientTable({
  rows,
  outcomeLabel,
}: {
  rows: RegressionCoefficient[];
  outcomeLabel?: string;
}) {
  const domain = useMemo(() => {
    const lows = rows.map((row) => row.ci_low);
    const highs = rows.map((row) => row.ci_high);
    return {
      min: Math.min(...lows, 0),
      max: Math.max(...highs, 0),
    };
  }, [rows]);

  return (
    <SectionCard
      title="Regression coefficients"
      subtitle={outcomeLabel ? `Predicting ${outcomeLabel}` : "Adjusted association per predictor"}
      footnote="Association is conditional on the other predictors in the model and does not imply causation."
    >
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">Term</th>
              <th className="text-right font-medium py-2 pr-4">β</th>
              <th className="text-right font-medium py-2 pr-4">95% CI</th>
              <th className="text-right font-medium py-2 pr-4">p</th>
              <th className="text-right font-medium py-2 pr-4">n</th>
              <th className="text-left font-medium py-2 pr-4">SE</th>
              <th className="text-left font-medium py-2 min-w-[140px]">Interval</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {rows.map((row) => (
              <tr key={`${row.model_id}-${row.term}`} className="border-t border-gray-800">
                <td className="py-2 pr-4 text-gray-200">{row.term}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatFixed(row.coefficient, 4)}</td>
                <td className="py-2 pr-4 text-right tabular-nums whitespace-nowrap">
                  [{formatFixed(row.ci_low, 3)}, {formatFixed(row.ci_high, 3)}]
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatPValue(row.p_value)}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{row.n}</td>
                <td className="py-2 pr-4">{row.se_type ?? "—"}</td>
                <td className="py-2">
                  <CiRangeBar
                    estimate={row.coefficient}
                    low={row.ci_low}
                    high={row.ci_high}
                    domain={domain}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-gray-500">
        Model: {rows[0]?.model_id ?? "not supplied"} · n={rows[0]?.n ?? "—"}
      </p>
    </SectionCard>
  );
}

/* -----------------------------------
 * O3-01 — moderation interaction coefficients
 * ----------------------------------- */

export function ModerationCoefficientTable({
  rows,
}: {
  rows: ModerationCoefficient[];
}) {
  const domain = useMemo(
    () => ({
      min: Math.min(...rows.map((row) => row.ci_low), 0),
      max: Math.max(...rows.map((row) => row.ci_high), 0),
    }),
    [rows],
  );

  return (
    <SectionCard
      title="Moderation interaction coefficients"
      subtitle="Interaction terms from the corrected final moderation model (HC3 robust SE)"
      footnote="Raw p-values are shown alongside Holm-adjusted p-values. An interaction that is not significant after Holm adjustment must not be presented as a confirmed moderator."
    >
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">Moderator</th>
              <th className="text-right font-medium py-2 pr-4">Interaction β</th>
              <th className="text-right font-medium py-2 pr-4">Robust SE</th>
              <th className="text-right font-medium py-2 pr-4">95% CI</th>
              <th className="text-right font-medium py-2 pr-4">Raw p</th>
              <th className="text-right font-medium py-2 pr-4">Holm p</th>
              <th className="text-center font-medium py-2 pr-4">Significant*</th>
              <th className="text-left font-medium py-2 min-w-[140px]">Interval</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {rows.map((row) => (
              <tr key={`${row.model_spec_id}-${row.moderator}`} className="border-t border-gray-800">
                <td className="py-2 pr-4 text-gray-200">{row.moderator}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatFixed(row.interaction_beta, 4)}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatFixed(row.robust_se, 4)}</td>
                <td className="py-2 pr-4 text-right tabular-nums whitespace-nowrap">
                  [{formatFixed(row.ci_low, 3)}, {formatFixed(row.ci_high, 3)}]
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatPValue(row.p_value_raw)}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatPValue(row.p_value_holm)}</td>
                <td className="py-2 pr-4 text-center">
                  {row.significant_after_adjustment ? (
                    <span className="text-teal-400">Yes</span>
                  ) : (
                    <span className="text-gray-500">No</span>
                  )}
                </td>
                <td className="py-2">
                  <CiRangeBar
                    estimate={row.interaction_beta}
                    low={row.ci_low}
                    high={row.ci_high}
                    domain={domain}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-gray-500">
        * Significant after Holm adjustment. Model: {rows[0]?.model_spec_id ?? "not supplied"} ·
        n={rows[0]?.n ?? "—"}
      </p>
    </SectionCard>
  );
}

/* -----------------------------------
 * Factor-score summary (O1-04 / O2-01 / O3-02 / O5-03)
 * ----------------------------------- */

export function FactorScoreTable({
  rows,
  caption,
}: {
  rows: FactorScore[];
  caption?: string;
}) {
  const maxMean = rows.reduce((max, row) => Math.max(max, Math.abs(row.mean)), 0);

  return (
    <SectionCard title="Factor-score summary" subtitle={caption} footnote="Score direction is reported per factor — a higher score does not always mean 'better'.">
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">Factor</th>
              <th className="text-right font-medium py-2 pr-4">Mean</th>
              <th className="text-right font-medium py-2 pr-4">SD / 95% CI</th>
              <th className="text-right font-medium py-2 pr-4">n</th>
              <th className="text-left font-medium py-2 pr-4">Direction</th>
              <th className="text-left font-medium py-2 min-w-[140px]">Relative mean</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {rows.map((row) => (
              <tr key={row.factor_key} className="border-t border-gray-800">
                <td className="py-2 pr-4 text-gray-200">{row.label}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatFixed(row.mean, 3)}</td>
                <td className="py-2 pr-4 text-right tabular-nums whitespace-nowrap">
                  {row.sd != null
                    ? `SD ${formatFixed(row.sd, 3)}`
                    : row.ci_low != null && row.ci_high != null
                      ? `[${formatFixed(row.ci_low, 3)}, ${formatFixed(row.ci_high, 3)}]`
                      : "—"}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{row.n}</td>
                <td className="py-2 pr-4 text-gray-400">{row.score_direction}</td>
                <td className="py-2">
                  <div className="h-2 w-full rounded bg-gray-800/60">
                    <div
                      className="h-2 rounded bg-teal-500/70"
                      style={{
                        width: `${maxMean > 0 ? clampPercent((Math.abs(row.mean) / maxMean) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

/* -----------------------------------
 * O5-01 — evidence-to-support mapping (conceptual)
 * ----------------------------------- */

function FlowStep({
  step,
  label,
  tone = "neutral",
  children,
}: {
  step: number;
  label: string;
  tone?: "neutral" | "concept";
  children: ReactNode;
}) {
  const accent =
    tone === "concept"
      ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
      : "bg-gray-800 text-gray-400 border-gray-700";
  return (
    <li className="flex items-start gap-3">
      <span
        className={classNames(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
          accent,
        )}
      >
        {step}
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
          {label}
        </p>
        <p
          className={classNames(
            "text-xs mt-0.5",
            tone === "concept" ? "text-purple-200" : "text-gray-300",
          )}
        >
          {children}
        </p>
      </div>
    </li>
  );
}

export function SupportMappingTable({ rows }: { rows: SupportMapping[] }) {
  return (
    <SectionCard
      title="Observed findings → potential support actions"
      subtitle="Each finding is mapped to a proposed institutional support option"
      status="conceptual"
      footnote="Every row is a proposed implication derived from an observed association. These mappings were not evaluated as interventions, and no causal or treatment effect is claimed."
    >
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {rows.map((row) => (
          <div
            key={row.finding_id}
            className="rounded-lg border border-gray-800 bg-gray-950/50 p-4"
          >
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="rounded-md bg-gray-800 px-2 py-0.5 text-[10px] font-medium text-gray-400">
                {row.finding_id}
              </span>
              <span className="text-[11px] text-gray-500">
                Objective {row.objective_id}
              </span>
              {!row.is_intervention_effect_evaluated && (
                <span className="rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 text-[10px]">
                  Not evaluated as an intervention
                </span>
              )}
            </div>
            <ol className="space-y-3">
              <FlowStep step={1} label="Observed finding">
                {row.evidence_summary}
              </FlowStep>
              <FlowStep step={2} label="Evidence and limitation">
                {row.limitation}
              </FlowStep>
              <FlowStep step={3} label="Potential support action" tone="concept">
                {row.potential_support_action}
              </FlowStep>
            </ol>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* -----------------------------------
 * O4-04 — SHAP (withheld until provenance *and* model identity are confirmed)
 * ----------------------------------- */

/**
 * Shared withholding notice. The release contract exposes `provenance_confirmed`
 * but no explicit model-identity confirmation, so both required confirmations
 * cannot be established from the payload. Until they are, no SHAP numerical
 * result is rendered on any path — only this status card.
 */
function ShapWithheldNotice({ notes }: { notes?: string[] }) {
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-950/60 px-3 py-3">
      <p className="text-sm text-gray-300">SHAP figure withheld</p>
      <p className="text-xs text-gray-500 mt-1">
        Feature-importance bars, values and percentages are not displayed. SHAP importance
        is shown only once both its provenance (model run, evaluation split, class
        aggregation and feature-name mapping) and the model identity have been explicitly
        confirmed for this release.
      </p>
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

/**
 * Identifies the SHAP chart from the chart inventory (O4-04) so that a generic
 * chart envelope cannot render SHAP numbers by bypassing the dedicated
 * withholding logic.
 */
function isShapChart(envelope: ChartEnvelope): boolean {
  const chartId = envelope.chart_id.trim().toUpperCase();
  const chartType = envelope.chart_type.toLowerCase();
  const title = envelope.title.toLowerCase();
  return (
    chartId === "O4-04" ||
    chartId.includes("SHAP") ||
    chartType.includes("shap") ||
    title.includes("shap")
  );
}

export function ShapPanel({ shap }: { shap: ShapImportance }) {
  return (
    <SectionCard
      title="SHAP global importance"
      subtitle="Feature contributions withheld pending provenance and model-identity confirmation"
      status={shap.validation_status}
      footnote="The validation status above is shown for transparency; no SHAP numerical results are rendered from it."
    >
      <ShapWithheldNotice
        notes={shap.provenance_notes ? [shap.provenance_notes] : undefined}
      />
    </SectionCard>
  );
}

/* -----------------------------------
 * Generic approved chart envelope (spec `charts[]`)
 * ----------------------------------- */

export function GenericChartCard({ envelope }: { envelope: ChartEnvelope }) {
  const status = envelope.validation_status;
  const renderable = status === "validated" || status === "conditional" || status === "conceptual";
  const data = envelope.data ?? null;

  // The status is carried by the badge in the card header, so no second
  // conditional/conceptual explanation is repeated inside every card.
  const limitations =
    envelope.limitations.length > 0 ? (
      <ul className="list-disc list-inside space-y-1 text-[11px] text-gray-500">
        {envelope.limitations.map((limitation) => (
          <li key={limitation}>{limitation}</li>
        ))}
      </ul>
    ) : undefined;

  return (
    <SectionCard
      title={envelope.title}
      subtitle={chartSubtitle(envelope)}
      status={status}
      footnote={<ChartFootnote envelope={envelope} />}
      detailsTitle="Source limitations"
      details={limitations}
    >
      {isShapChart(envelope) ? (
        // Evaluated before the status switch: a `validated`, `conditional` or
        // `conceptual` SHAP envelope must not render numerical results.
        <ShapWithheldNotice notes={envelope.limitations} />
      ) : !renderable ? (
        <ChartStatusPanel status={status} notes={envelope.limitations} />
      ) : !data ? (
        status === "conceptual" ? (
          <ChartStatusPanel status={status} notes={envelope.limitations} />
        ) : (
          <MissingPayloadNote />
        )
      ) : (
        <ChartBody data={data} />
      )}
    </SectionCard>
  );
}

/* -----------------------------------
 * Per-shape bodies for `charts[]`
 * -----------------------------------
 * Every renderer reads values straight from the published payload; nothing is
 * interpolated, resampled or invented. A shape without a dedicated handler
 * resolves to `"unsupported"` and is surfaced visibly (never an empty chart).
 */

const SERIES_COLORS = [
  "#14b8a6",
  "#8b5cf6",
  "#facc15",
  "#38bdf8",
  "#f472b6",
  "#fb923c",
  "#a3e635",
];

const RISK_COLORS: Record<string, string> = {
  "Low Risk": "#14b8a6",
  "Moderate Risk": "#facc15",
  "High Risk": "#ef4444",
};

const KPI_LABELS: Record<string, string> = {
  unique_participants: "Unique participants",
  assessment_sessions: "Assessment / session records",
  question_count: "Questions",
  likert_question_count: "Likert items",
  open_text_question_count: "Open-text items",
};

function formatPercentValue(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value.toFixed(2)}%`
    : "—";
}

function StaticTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-950/50 p-3">
      <p className="text-[11px] text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-white mt-1 tabular-nums break-words">{value}</p>
    </div>
  );
}

/* OV-01 — study-context KPI group */

function KpiGroupBody({ data }: { data: ChartData }) {
  const entries = Object.entries(data)
    .map(([key, value]) => ({ key, value: asNumber(value) }))
    .filter((entry): entry is { key: string; value: number } => entry.value !== null);

  if (entries.length === 0) return <MissingPayloadNote />;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
      {entries.map((entry) => (
        <div
          key={entry.key}
          className="rounded-lg border border-gray-800 bg-gray-950/50 p-3"
        >
          <p className="text-[11px] text-gray-500">
            {KPI_LABELS[entry.key] ?? humanizeKey(entry.key)}
          </p>
          <p className="text-lg font-semibold text-white mt-1 tabular-nums">
            {formatInteger(entry.value)}
          </p>
          {entry.key === "assessment_sessions" && (
            <p className="text-[10px] text-gray-500 mt-0.5">Not unique students</p>
          )}
        </div>
      ))}
    </div>
  );
}

/* OV-02 / OV-03 — categorical risk-class counts */

function riskRank(label: string): number {
  const index = (RISK_CLASS_ORDER as readonly string[]).indexOf(label);
  return index === -1 ? RISK_CLASS_ORDER.length : index;
}

function RiskDistributionBody({ data }: { data: ChartData }) {
  const bars = Object.entries(asNumberMap(data))
    .map(([label, value]) => ({ label, value, fill: RISK_COLORS[label] ?? "#14b8a6" }))
    .sort((a, b) => riskRank(a.label) - riskRank(b.label));

  if (bars.length === 0) return <MissingPayloadNote />;

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={bars} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
        <XAxis dataKey="label" tick={TICK} />
        <YAxis tick={TICK} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
        <Bar dataKey="value" name="Sessions" radius={[4, 4, 0, 0]}>
          {bars.map((entry) => (
            <Cell key={entry.label} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* O1-03 — instrument structure by scored category */

function CategoryItemCountsBody({ data }: { data: ChartData }) {
  const bars = Object.entries(asNumberMap(data.category_item_counts)).map(
    ([label, value]) => ({ label: humanizeKey(label), value }),
  );
  const totalQuestions = asNumber(data.question_count);
  const likert = asNumber(data.likert_question_count);
  const openText = asNumber(data.open_text_question_count);

  if (bars.length === 0) return <MissingPayloadNote />;

  return (
    <div>
      <p className="text-[11px] text-gray-500 mb-3">
        Instrument totals: {formatInteger(totalQuestions)} questions ·{" "}
        {formatInteger(likert)} Likert items · {formatInteger(openText)} open-text items
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={bars} margin={{ top: 4, right: 8, left: -12, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey="label"
            tick={TICK}
            angle={-30}
            textAnchor="end"
            interval={0}
            height={80}
          />
          <YAxis tick={TICK} allowDecimals={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
          <Bar dataKey="value" name="Items" fill="#14b8a6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* O2-03 — cluster sizes */

function ClusterSizesBody({ data }: { data: ChartData }) {
  const clusters = asRecordArray(data.clusters) ?? [];
  const bars = clusters.flatMap((cluster) => {
    const count = asNumber(cluster.n);
    if (count === null) return [];
    const id = asNumber(cluster.cluster);
    const percentage = asNumber(cluster.percentage);
    return [
      {
        label: `Cluster ${id ?? "?"}${percentage === null ? "" : ` (${percentage}%)`}`,
        value: count,
      },
    ];
  });

  if (bars.length === 0) return <MissingPayloadNote />;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={bars} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
        <XAxis dataKey="label" tick={TICK} />
        <YAxis tick={TICK} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
        <Bar dataKey="value" name="Sessions" fill="#14b8a6" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* O2-04 — grouped cluster mean profiles */

function ClusterProfilesBody({ data }: { data: ChartData }) {
  const clusters = asRecordArray(data.clusters) ?? [];
  if (clusters.length === 0) return <MissingPayloadNote />;

  const metricKeys = Object.keys(clusters[0]).filter((key) => key.endsWith("_mean"));
  const series = clusters.map((cluster) => {
    const id = asNumber(cluster.cluster);
    return { name: `Cluster ${id ?? "?"}` };
  });

  const chartData = metricKeys.map((key) => {
    const row: Record<string, string | number> = { category: humanizeKey(key) };
    clusters.forEach((cluster, index) => {
      const value = asNumber(cluster[key]);
      if (value !== null) row[series[index].name] = value;
    });
    return row;
  });

  if (chartData.length === 0) return <MissingPayloadNote />;

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 70 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
        <XAxis
          dataKey="category"
          tick={TICK}
          angle={-25}
          textAnchor="end"
          interval={0}
          height={90}
        />
        <YAxis
          domain={[0, 5]}
          tick={TICK}
          label={{
            value: "Mean Likert score (1–5)",
            angle: -90,
            position: "insideLeft",
            fill: "#6b7280",
            fontSize: 11,
          }}
        />
        <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
        <Legend />
        {series.map((entry, index) => (
          <Bar
            key={entry.name}
            dataKey={entry.name}
            name={entry.name}
            fill={SERIES_COLORS[index % SERIES_COLORS.length]}
            radius={[3, 3, 0, 0]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/* O2-05 — within-cluster risk composition (stacked) */

function RiskCompositionBody({ data }: { data: ChartData }) {
  const dimensions = [
    { key: "mental_health_risk", label: "Mental-health risk" },
    { key: "academic_performance_risk", label: "Academic-performance risk" },
  ];
  const segments = [...RISK_CLASS_ORDER];

  const rendered = dimensions
    .map((dimension) => {
      const rows = asRecordArray(data[dimension.key]) ?? [];
      const chartData = rows.map((row) => {
        const id = asNumber(row.cluster);
        const entry: Record<string, string | number> = { cluster: `Cluster ${id ?? "?"}` };
        for (const segment of segments) {
          const value = asNumber(row[segment]);
          if (value !== null) entry[segment] = value * 100;
        }
        return entry;
      });
      return { ...dimension, chartData };
    })
    .filter((dimension) => dimension.chartData.length > 0);

  if (rendered.length === 0) return <MissingPayloadNote />;

  return (
    <div className="space-y-6">
      {rendered.map((dimension) => (
        <div key={dimension.key}>
          <p className="text-xs text-gray-400 mb-2">
            {dimension.label} — share of cluster (%)
          </p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dimension.chartData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="cluster" tick={TICK} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={TICK} unit="%" />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                formatter={formatPercentValue}
              />
              <Legend />
              {segments.map((segment) => (
                <Bar
                  key={segment}
                  dataKey={segment}
                  name={segment}
                  stackId="risk"
                  fill={RISK_COLORS[segment]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ))}
    </div>
  );
}

/* O2-02 — PCA explained variance */

function PcaVarianceBody({ data }: { data: ChartData }) {
  const components = asRecordArray(data.components) ?? [];
  const bars = components.flatMap((component) => {
    const explained = asNumber(component.explained_variance);
    if (explained === null) return [];
    const index = asNumber(component.component);
    const cumulative = asNumber(component.cumulative_variance);
    return [
      {
        label: `PC${index ?? "?"}`,
        explained: explained * 100,
        cumulative: cumulative === null ? null : cumulative * 100,
      },
    ];
  });

  if (bars.length === 0) return <MissingPayloadNote />;

  const last = bars[bars.length - 1];
  const componentCount = asNumber(data.n_components) ?? bars.length;

  return (
    <div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={bars} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis dataKey="label" tick={TICK} />
          <YAxis domain={[0, 50]} tick={TICK} unit="%" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            formatter={formatPercentValue}
          />
          <Bar dataKey="explained" name="Explained variance (%)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-3 text-[11px] text-gray-500">
        Cumulative variance reaches {formatFixed(last.cumulative, 2)}% across{" "}
        {formatInteger(componentCount)} components. Component loadings are not published
        in this release, so no loading plot is drawn.
      </p>
    </div>
  );
}

/* O2-01 — silhouette score by candidate k */

function SilhouetteLineBody({ data }: { data: ChartData }) {
  const points = (asRecordArray(data.scores) ?? [])
    .flatMap((score) => {
      const k = asNumber(score.k);
      const silhouette = asNumber(score.silhouette_score);
      if (k === null || silhouette === null) return [];
      return [{ k, silhouette }];
    })
    .sort((a, b) => a.k - b.k);

  if (points.length === 0) return <MissingPayloadNote />;

  const selectedK = asNumber(data.selected_k);
  const metric = asText(data.selection_metric) ?? "silhouette_score";

  return (
    <div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={points} margin={{ top: 4, right: 12, left: -12, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey="k"
            type="number"
            domain={["dataMin", "dataMax"]}
            allowDecimals={false}
            tick={TICK}
            label={{
              value: "Number of clusters (k)",
              position: "insideBottom",
              offset: -8,
              fill: "#6b7280",
              fontSize: 11,
            }}
          />
          <YAxis
            tick={TICK}
            label={{
              value: humanizeKey(metric),
              angle: -90,
              position: "insideLeft",
              fill: "#6b7280",
              fontSize: 11,
            }}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} />
          <Line
            type="monotone"
            dataKey="silhouette"
            name="Silhouette score"
            stroke="#14b8a6"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
      {selectedK !== null && (
        <p className="mt-2 text-[11px] text-gray-500">
          Selected solution: k = {formatInteger(selectedK)}.
        </p>
      )}
    </div>
  );
}

/* O1-01 — fitted association summary (no per-observation points published) */

function RegressionSummaryBody({ data }: { data: ChartData }) {
  const stats = [
    { label: "Pearson r", value: formatFixed(asNumber(data.pearson_r), 6) },
    { label: "p-value", value: formatPValue(asNumber(data.pearson_p_value)) },
    { label: "n", value: formatInteger(asNumber(data.n)) },
    { label: "OLS slope", value: formatFixed(asNumber(data.slope), 6) },
    { label: "Slope SE", value: formatFixed(asNumber(data.slope_std_error), 6) },
    {
      label: "Slope 95% CI",
      value: `[${formatFixed(asNumber(data.slope_ci_95_lower), 4)}, ${formatFixed(
        asNumber(data.slope_ci_95_upper),
        4,
      )}]`,
    },
    { label: "Intercept", value: formatFixed(asNumber(data.intercept), 6) },
    { label: "R-squared", value: formatFixed(asNumber(data.r_squared), 6) },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <StaticTile key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>
      <div className="mt-3">
        <InfoNote>
          The release publishes the fitted association summary (r, slope, its 95% CI and
          R-squared) but not the underlying session-level observation pairs, so no scatter
          of individual sessions is drawn. The coefficients are not re-plotted as if they
          were raw observations.
        </InfoNote>
      </div>
    </div>
  );
}

/* O1-02 / O3-01 — coefficient plot with confidence intervals */

interface CoefficientRow {
  label: string;
  estimate: number;
  stdError: number | null;
  low: number;
  high: number;
  pRaw: number | null;
  pHolm: number | null;
  significant: boolean | null;
}

function coefficientRows(data: ChartData): CoefficientRow[] {
  const coefficients = asRecordArray(data.coefficients);
  if (coefficients) {
    const rows: CoefficientRow[] = [];
    const intercept = asRecord(data.intercept);
    if (intercept) {
      const estimate = asNumber(intercept.coefficient);
      const low = asNumber(intercept.ci_95_lower);
      const high = asNumber(intercept.ci_95_upper);
      if (estimate !== null && low !== null && high !== null) {
        rows.push({
          label: "const (intercept)",
          estimate,
          stdError: asNumber(intercept.std_error),
          low,
          high,
          pRaw: asNumber(intercept.p_value),
          pHolm: null,
          significant: null,
        });
      }
    }
    for (const coefficient of coefficients) {
      const estimate = asNumber(coefficient.coefficient);
      const low = asNumber(coefficient.ci_95_lower);
      const high = asNumber(coefficient.ci_95_upper);
      if (estimate === null || low === null || high === null) continue;
      rows.push({
        label: asText(coefficient.term) ?? "term",
        estimate,
        stdError: asNumber(coefficient.std_error),
        low,
        high,
        pRaw: asNumber(coefficient.p_value),
        pHolm: null,
        significant: null,
      });
    }
    return rows;
  }

  const interactions = asRecordArray(data.interactions) ?? [];
  return interactions.flatMap((interaction) => {
    const estimate = asNumber(interaction.interaction_coefficient);
    const low = asNumber(interaction.ci_95_lower);
    const high = asNumber(interaction.ci_95_upper);
    if (estimate === null || low === null || high === null) return [];
    const significant = interaction.significant_after_holm;
    return [
      {
        label: asText(interaction.moderator) ?? "moderator",
        estimate,
        stdError: asNumber(interaction.robust_std_error),
        low,
        high,
        pRaw: asNumber(interaction.p_value_raw),
        pHolm: asNumber(interaction.p_value_holm_adjusted),
        significant: typeof significant === "boolean" ? significant : null,
      },
    ];
  });
}

const POSITIVE_COEFFICIENT_COLOR = "#14b8a6";
const NEGATIVE_COEFFICIENT_COLOR = "#ef4444";

/** The intercept is a model constant, not a ranked predictor. */
function isInterceptLabel(label: string): boolean {
  const lower = label.toLowerCase();
  return lower.includes("const") || lower.includes("intercept");
}

/**
 * Horizontal coefficient plot. Terms sit on the category axis, the estimate on
 * the value axis, the published 95% confidence interval is drawn as an
 * asymmetric error bar and a zero reference line separates positive from
 * negative estimates. Every plotted value comes straight from the payload.
 */
function HorizontalCoefficientPlot({
  rows,
  height,
  axisWidth,
  valueLabel,
}: {
  rows: CoefficientRow[];
  height: number;
  axisWidth: number;
  valueLabel: string;
}) {
  const data = rows.map((row) => ({
    label: row.label,
    estimate: row.estimate,
    error: [
      Math.max(row.estimate - row.low, 0),
      Math.max(row.high - row.estimate, 0),
    ] as [number, number],
    fill:
      row.estimate >= 0 ? POSITIVE_COEFFICIENT_COLOR : NEGATIVE_COEFFICIENT_COLOR,
    significant: row.significant === true,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        layout="vertical"
        data={data}
        margin={{ top: 4, right: 28, bottom: 26, left: 4 }}
      >
        <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
        <XAxis
          type="number"
          tick={TICK}
          stroke={GRID_STROKE}
          tickFormatter={(value: number) => value.toFixed(2)}
          label={{
            value: valueLabel,
            position: "insideBottom",
            offset: -16,
            fill: "#6b7280",
            fontSize: 11,
          }}
        />
        <YAxis
          type="category"
          dataKey="label"
          tick={TICK}
          stroke={GRID_STROKE}
          interval={0}
          width={axisWidth}
        />
        <ReferenceLine x={0} stroke="#6b7280" />
        <Tooltip
          cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={TOOLTIP_LABEL_STYLE}
          formatter={(value: unknown) => formatFixed(Number(value), 4)}
        />
        <Bar dataKey="estimate" barSize={14} radius={[0, 3, 3, 0]} isAnimationActive={false}>
          {data.map((datum) => (
            <Cell
              key={datum.label}
              fill={datum.fill}
              stroke={datum.significant ? "#f8fafc" : undefined}
              strokeWidth={datum.significant ? 1.5 : 0}
            />
          ))}
          <ErrorBar dataKey="error" width={4} stroke="#e5e7eb" strokeWidth={1.5} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function CoefficientPlotBody({ data }: { data: ChartData }) {
  const rows = coefficientRows(data);
  if (rows.length === 0) return <MissingPayloadNote />;

  const hasHolm = rows.some((row) => row.pHolm !== null);
  const predictors = rows.filter((row) => !isInterceptLabel(row.label));
  const plotted = predictors.length > 0 ? predictors : rows;
  const significantCount = rows.filter((row) => row.significant === true).length;
  const correction = asText(data.correction_method);
  const runLabel = asText(data.run_label);
  const modelSpec = asText(data.model_id) ?? asText(data.model_spec_id);
  const predictorCount = asNumber(data.predictor_count);
  const modelSpecText =
    modelSpec ??
    (predictorCount !== null
      ? `${formatInteger(predictorCount)}-predictor model`
      : runLabel);

  const summary = [
    { label: "n", value: formatInteger(asNumber(data.n)) },
    { label: "R-squared", value: formatFixed(asNumber(data.r_squared), 4) },
    {
      label: "Adjusted R-squared",
      value: formatFixed(asNumber(data.adjusted_r_squared), 4),
    },
    hasHolm
      ? {
          label: "Significant after Holm",
          value: `${formatInteger(significantCount)} of ${formatInteger(rows.length)}`,
        }
      : { label: "Overall p", value: formatPValue(asNumber(data.overall_p_value)) },
  ];

  const domain = {
    min: Math.min(...rows.map((row) => row.low), 0),
    max: Math.max(...rows.map((row) => row.high), 0),
  };

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summary.map((item) => (
          <StaticTile key={item.label} label={item.label} value={item.value} />
        ))}
      </div>

      <div className="mt-3">
        <HorizontalCoefficientPlot
          rows={plotted}
          height={Math.max(180, plotted.length * 30 + 60)}
          axisWidth={hasHolm ? 150 : 96}
          valueLabel={hasHolm ? "Interaction estimate (β)" : "Coefficient estimate (β)"}
        />
        <p className="mt-1 text-[11px] text-gray-500">
          Bars are the published point estimates; the whisker is the published 95%
          confidence interval. <span className="text-teal-400">Teal</span> = positive,{" "}
          <span className="text-red-400">red</span> = negative. The grey line marks zero.
          {hasHolm &&
            " White-outlined bars are the interactions that remain significant after Holm correction."}
          {predictors.length !== rows.length &&
            " The model intercept is excluded from this ranked comparison and kept in the table below."}
        </p>
      </div>

      <DetailsPanel title="Full coefficient table, standard errors and model specification">
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="text-gray-500">
                <th className="text-left font-medium py-2 pr-4">Term</th>
                <th className="text-right font-medium py-2 pr-4">β</th>
                <th className="text-right font-medium py-2 pr-4">95% CI</th>
                <th className="text-right font-medium py-2 pr-4">SE</th>
                <th className="text-right font-medium py-2 pr-4">p</th>
                {hasHolm && <th className="text-right font-medium py-2 pr-4">Holm p</th>}
                {hasHolm && (
                  <th className="text-center font-medium py-2 pr-4">Significant*</th>
                )}
                <th className="text-left font-medium py-2 min-w-[140px]">Interval</th>
              </tr>
            </thead>
            <tbody className="text-gray-300">
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-gray-800">
                  <td className="py-2 pr-4 text-gray-200 whitespace-nowrap">{row.label}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {formatFixed(row.estimate, 4)}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums whitespace-nowrap">
                    [{formatFixed(row.low, 3)}, {formatFixed(row.high, 3)}]
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {formatFixed(row.stdError, 4)}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {formatPValue(row.pRaw)}
                  </td>
                  {hasHolm && (
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {formatPValue(row.pHolm)}
                    </td>
                  )}
                  {hasHolm && (
                    <td className="py-2 pr-4 text-center">
                      {row.significant === null ? (
                        <span className="text-gray-500">—</span>
                      ) : row.significant ? (
                        <span className="text-teal-400">Yes</span>
                      ) : (
                        <span className="text-gray-500">No</span>
                      )}
                    </td>
                  )}
                  <td className="py-2">
                    <CiRangeBar
                      estimate={row.estimate}
                      low={row.low}
                      high={row.high}
                      domain={domain}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-3 space-y-1 text-[11px] text-gray-500">
          <div>
            <dt className="inline text-gray-400">Model specification: </dt>
            <dd className="inline">{modelSpecText ?? "not supplied"}</dd>
          </div>
          <div>
            <dt className="inline text-gray-400">F statistic: </dt>
            <dd className="inline">{formatFixed(asNumber(data.f_statistic), 4)}</dd>
          </div>
          <div>
            <dt className="inline text-gray-400">Overall model p: </dt>
            <dd className="inline">{formatPValue(asNumber(data.overall_p_value))}</dd>
          </div>
          {correction && (
            <div>
              <dt className="inline text-gray-400">Correction method: </dt>
              <dd className="inline">{correction}</dd>
            </div>
          )}
          {runLabel && (
            <div>
              <dt className="inline text-gray-400">Run: </dt>
              <dd className="inline">{runLabel}</dd>
            </div>
          )}
          <div>
            <dt className="inline text-gray-400">Standard errors: </dt>
            <dd className="inline">
              {hasHolm
                ? "HC3 robust. P-values are shown raw and Holm-adjusted."
                : "OLS standard errors; intervals are 95% confidence intervals."}
            </dd>
          </div>
        </dl>
      </DetailsPanel>
    </div>
  );
}

/* O4-01 / O4-05 — model and ablation metric comparison */

interface MetricRow {
  label: string;
  variant: string | null;
  accuracy: number | null;
  macroF1: number | null;
  weightedF1: number | null;
  kappa: number | null;
  rocOvr: number | null;
}

function MetricTableBody({ data }: { data: ChartData }) {
  const source = asRecordArray(data.models) ?? asRecordArray(data.ablations);
  if (!source) return <MissingPayloadNote />;

  const isAblation = asRecordArray(data.ablations) !== null;
  const rows: MetricRow[] = source.map((row) => {
    // Ablation rows carry both `ablation` (the variant) and `model` (the base
    // model); model rows carry only `model`. Labelling by `ablation` first keeps
    // ablation rows distinct instead of collapsing them onto the base model name.
    const ablation = asText(row.ablation);
    return {
      label: ablation ?? asText(row.model) ?? "model",
      variant: ablation ? asText(row.model) : null,
      accuracy: asNumber(row.accuracy),
      macroF1: asNumber(row.macro_f1),
      weightedF1: asNumber(row.weighted_f1),
      kappa: asNumber(row.cohen_kappa),
      rocOvr: asNumber(row.roc_auc_macro_ovr_mean),
    };
  });

  const chartData = rows.map((row) => ({
    label: row.label,
    accuracy: row.accuracy,
    macro_f1: row.macroF1,
  }));
  const testObservations = asNumber(data.test_observations);
  const hasOvrMean = rows.some((row) => row.rocOvr !== null);

  return (
    <div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis
            dataKey="label"
            tick={TICK}
            angle={-25}
            textAnchor="end"
            interval={0}
            height={90}
          />
          <YAxis domain={[0, 1]} tick={TICK} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            formatter={(value) => (typeof value === "number" ? value.toFixed(6) : String(value))}
          />
          <Legend />
          <Bar dataKey="accuracy" name="Accuracy" fill="#14b8a6" radius={[4, 4, 0, 0]} />
          <Bar dataKey="macro_f1" name="Macro F1" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">
                {isAblation ? "Ablation" : "Model"}
              </th>
              {isAblation && <th className="text-left font-medium py-2 pr-4">Base model</th>}
              <th className="text-right font-medium py-2 pr-4">Accuracy</th>
              <th className="text-right font-medium py-2 pr-4">Macro F1</th>
              <th className="text-right font-medium py-2 pr-4">Weighted F1</th>
              <th className="text-right font-medium py-2 pr-4">Kappa</th>
              {hasOvrMean && (
                <th className="text-right font-medium py-2 pr-4">ROC AUC (macro OvR mean)</th>
              )}
              <th className="text-right font-medium py-2">n</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {rows.map((row) => (
              <tr
                key={`${row.label}-${row.variant ?? ""}`}
                className="border-t border-gray-800"
              >
                <td className="py-2 pr-4 font-medium text-gray-200">{row.label}</td>
                {isAblation && <td className="py-2 pr-4">{row.variant ?? "—"}</td>}
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.accuracy, 6)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.macroF1, 6)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.weightedF1, 6)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{formatFixed(row.kappa, 6)}</td>
                {hasOvrMean && (
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {formatFixed(row.rocOvr, 6)}
                  </td>
                )}
                <td className="py-2 text-right tabular-nums">{formatInteger(testObservations)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hasOvrMean && (
        <p className="mt-3 text-[11px] text-gray-500">
          The macro one-vs-rest mean ROC AUC column is a different statistic from the
          macro-average curve AUC and is not interchangeable with it; it is shown in the
          table only and not charted against the curve statistic.
        </p>
      )}
    </div>
  );
}

/* O4-02 — confusion matrix heatmap */

function ConfusionMatrixBody({ data }: { data: ChartData }) {
  const matrix = asNumberMatrix(data.matrix);
  if (!matrix) return <MissingPayloadNote />;

  const rawOrder = data.class_order;
  const classOrder =
    Array.isArray(rawOrder) &&
    rawOrder.length > 0 &&
    rawOrder.every((item) => typeof item === "string")
      ? (rawOrder as string[])
      : [...RISK_CLASS_ORDER];
  const labels =
    classOrder.length === matrix.length ? classOrder : matrix.map((_, index) => `Class ${index + 1}`);

  const total = matrix.reduce((sum, row) => sum + row.reduce((inner, cell) => inner + cell, 0), 0);
  const correct = matrix.reduce((sum, row, index) => sum + (row[index] ?? 0), 0);
  const maxCount = matrix.reduce((max, row) => Math.max(max, ...row), 0);
  const publishedTotal = asNumber(data.total_observations);
  const publishedCorrect = asNumber(data.correct_predictions);
  const publishedAccuracy = asNumber(data.accuracy);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-gray-500 font-medium">
                Actual ↓ / Predicted →
              </th>
              {labels.map((label) => (
                <th key={label} className="p-2 text-gray-500 font-medium whitespace-nowrap">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rowIndex) => (
              <tr key={labels[rowIndex]}>
                <th
                  scope="row"
                  className="p-2 text-left text-gray-400 font-medium whitespace-nowrap"
                >
                  {labels[rowIndex]}
                </th>
                {row.map((count, columnIndex) => {
                  const intensity = maxCount > 0 ? 0.12 + 0.68 * (count / maxCount) : 0;
                  const isDiagonal = rowIndex === columnIndex;
                  return (
                    <td key={labels[columnIndex]} className="p-0">
                      <div
                        className={
                          "m-0.5 rounded px-3 py-2 text-center tabular-nums " +
                          (isDiagonal ? "text-white font-semibold" : "text-gray-100")
                        }
                        style={{
                          backgroundColor: `rgba(20, 184, 166, ${isDiagonal ? Math.min(1, intensity + 0.2) : intensity})`,
                        }}
                        title={`actual=${labels[rowIndex]} · predicted=${labels[columnIndex]} · count=${count}`}
                      >
                        {count}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-gray-500">
        <span>
          Observations: <span className="text-gray-300">{formatInteger(total)}</span>
        </span>
        <span>
          Correct predictions: <span className="text-gray-300">{formatInteger(correct)}</span>
        </span>
        {publishedAccuracy !== null && (
          <span>
            Accuracy: <span className="text-gray-300">{formatFixed(publishedAccuracy, 6)}</span>
          </span>
        )}
      </div>

      {(publishedTotal !== null && publishedTotal !== total) ||
      (publishedCorrect !== null && publishedCorrect !== correct) ? (
        <div className="mt-3">
          <InfoNote tone="warning">
            The published totals do not reconcile with the supplied cell counts; the cell
            values are shown exactly as published.
          </InfoNote>
        </div>
      ) : null}
    </div>
  );
}

/* O4-03 — macro-average AUC comparison (ROC point arrays not published) */

function AucComparisonBody({ data }: { data: ChartData }) {
  const bars = Object.entries(asNumberMap(data.macro_average_curve_auc)).map(([model, auc]) => ({
    model,
    auc,
  }));

  if (bars.length === 0) return <MissingPayloadNote />;

  const rawOrder = data.evaluation_class_order;
  const classOrder = Array.isArray(rawOrder)
    ? rawOrder.filter((item): item is string => typeof item === "string")
    : [];

  return (
    <div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={bars} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis dataKey="model" tick={TICK} />
          <YAxis domain={[0, 1]} tick={TICK} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            formatter={(value) => (typeof value === "number" ? value.toFixed(6) : String(value))}
          />
          <Bar
            dataKey="auc"
            name="Macro-average ROC AUC"
            fill="#14b8a6"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3">
        <InfoNote tone="warning">
          Only the macro-average AUC values are published for this chart. The per-threshold
          ROC point arrays (false-positive / true-positive rate pairs) are not part of this
          release, so a full ROC curve cannot be drawn. No points are interpolated or
          invented — the AUC comparison is shown instead.
        </InfoNote>
      </div>
      {classOrder.length > 0 && (
        <p className="mt-2 text-[11px] text-gray-500">
          Evaluation class order: {classOrder.join(" → ")}
        </p>
      )}
    </div>
  );
}

/* O4-07 — bootstrap confidence intervals */

function BootstrapIntervalsBody({ data }: { data: ChartData }) {
  const bootstrap = asRecord(data.bootstrap) ?? {};
  const rows = Object.entries(bootstrap).flatMap(([metric, raw]) => {
    const entry = asRecord(raw);
    if (!entry) return [];
    const mean = asNumber(entry.mean);
    const low = asNumber(entry.ci_95_lower);
    const high = asNumber(entry.ci_95_upper);
    if (mean === null || low === null || high === null) return [];
    // Degenerate intervals (e.g. the resample-count row) are not metrics.
    if (high - low < 1e-9) return [];
    return [{ metric, mean, low, high }];
  });

  if (rows.length === 0) return <MissingPayloadNote />;

  const domain = {
    min: Math.min(...rows.map((row) => row.low)),
    max: Math.max(...rows.map((row) => row.high)),
  };
  const validSamples = asNumber(data.valid_samples);

  return (
    <div>
      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.metric}
            className="grid grid-cols-1 sm:grid-cols-[9rem_1fr_auto] items-center gap-2"
          >
            <span className="text-xs text-gray-300">{row.metric}</span>
            <CiRangeBar estimate={row.mean} low={row.low} high={row.high} domain={domain} />
            <span className="text-xs text-gray-400 tabular-nums whitespace-nowrap">
              {formatFixed(row.mean, 4)} [{formatFixed(row.low, 4)}, {formatFixed(row.high, 4)}]
            </span>
          </div>
        ))}
      </div>
      {validSamples !== null && (
        <p className="mt-3 text-[11px] text-gray-500">
          Bounds are 95% percentile bootstrap intervals from{" "}
          {formatInteger(validSamples)} valid resamples. Bars are mean estimates; the whisker
          is the interval. Non-metric rows (e.g. resample counts) are excluded from the plot.
        </p>
      )}
    </div>
  );
}

/* O4-06 — calibration summary (Brier score + ECE) */

function CalibrationBody({ data }: { data: ChartData }) {
  const rows = (asRecordArray(data.calibration) ?? []).flatMap((entry) => {
    const brier = asNumber(entry.brier_score);
    const ece = asNumber(entry.expected_calibration_error);
    if (brier === null || ece === null) return [];
    return [
      {
        label: asText(entry.target) ?? asText(entry.model) ?? "model",
        brier,
        ece,
      },
    ];
  });

  if (rows.length === 0) return <MissingPayloadNote />;

  return (
    <div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis dataKey="label" tick={TICK} />
          <YAxis domain={[0, 1]} tick={TICK} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            formatter={(value) => (typeof value === "number" ? value.toFixed(6) : String(value))}
          />
          <Legend />
          <Bar dataKey="brier" name="Brier score" fill="#14b8a6" radius={[4, 4, 0, 0]} />
          <Bar
            dataKey="ece"
            name="Expected calibration error"
            fill="#8b5cf6"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3">
        <InfoNote>
          Both values are error metrics (lower is better). Bin-level predicted-versus-observed
          reliability points are not published, so a reliability curve is not drawn; only the
          two published calibration scalars are shown.
        </InfoNote>
      </div>
    </div>
  );
}

/* O4-08 — paired statistical comparison */

function StatisticalTestBody({ data }: { data: ChartData }) {
  const rows = (asRecordArray(data.tests) ?? []).flatMap((test) => {
    const baseline = asNumber(test.baseline_mean_log_loss);
    const comparison = asNumber(test.comparison_mean_log_loss);
    if (baseline === null || comparison === null) return [];
    return [
      {
        label: `${asText(test.baseline_model) ?? "baseline"} vs ${
          asText(test.comparison_model) ?? "comparison"
        }`,
        baseline,
        comparison,
        difference: asNumber(test.mean_paired_difference),
        statistic: asNumber(test.wilcoxon_statistic),
        p: asNumber(test.wilcoxon_p_value),
      },
    ];
  });

  if (rows.length === 0) return <MissingPayloadNote />;

  const chartData = rows.map((row) => ({
    label: row.label,
    baseline: row.baseline,
    comparison: row.comparison,
  }));

  return (
    <div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
          <XAxis dataKey="label" tick={TICK} />
          <YAxis tick={TICK} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            formatter={(value) => (typeof value === "number" ? value.toFixed(6) : String(value))}
          />
          <Legend />
          <Bar dataKey="baseline" name="Baseline mean log loss" fill="#14b8a6" radius={[4, 4, 0, 0]} />
          <Bar
            dataKey="comparison"
            name="Comparison mean log loss"
            fill="#8b5cf6"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="text-gray-500">
              <th className="text-left font-medium py-2 pr-4">Comparison</th>
              <th className="text-right font-medium py-2 pr-4">Mean paired difference*</th>
              <th className="text-right font-medium py-2 pr-4">Wilcoxon statistic</th>
              <th className="text-right font-medium py-2">p</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-gray-800">
                <td className="py-2 pr-4 text-gray-200">{row.label}</td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.difference, 6)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {formatFixed(row.statistic, 2)}
                </td>
                <td className="py-2 text-right tabular-nums">{formatPValue(row.p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 0 && (
        <p className="mt-2 text-[11px] text-gray-500">
          * Sign convention is exactly as published in the release; no sign is inferred.
        </p>
      )}
    </div>
  );
}

/* Fallback — a valid shape with no dedicated handler is surfaced, never hidden */

function UnsupportedChartBody({ data }: { data: ChartData }) {
  return (
    <div>
      <InfoNote tone="warning">
        This approved payload uses a shape the chart renderer has no explicit handler for,
        so no chart is drawn. The published values are listed below for audit rather than
        being silently discarded or replaced.
      </InfoNote>
      <p className="mt-3 text-[11px] text-gray-500">
        Recognised keys: {Object.keys(data).join(", ") || "none"}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-[11px] text-gray-400">
          Show published payload
        </summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-gray-950 border border-gray-800 p-3 text-[11px] leading-relaxed text-gray-300">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

/**
 * Dispatches an approved chart payload to an explicit renderer based on its
 * published shape. The classification lives in `chartShapes.ts` (pure and unit
 * tested) so an unrecognised-but-valid shape is reported as such.
 */
function ChartBody({ data }: { data: ChartData }) {
  switch (resolveChartKind(data)) {
    case "kpi_group":
      return <KpiGroupBody data={data} />;
    case "risk_distribution":
      return <RiskDistributionBody data={data} />;
    case "category_item_counts":
      return <CategoryItemCountsBody data={data} />;
    case "cluster_sizes":
      return <ClusterSizesBody data={data} />;
    case "cluster_profiles":
      return <ClusterProfilesBody data={data} />;
    case "risk_composition":
      return <RiskCompositionBody data={data} />;
    case "pca_variance":
      return <PcaVarianceBody data={data} />;
    case "silhouette_line":
      return <SilhouetteLineBody data={data} />;
    case "regression_summary":
      return <RegressionSummaryBody data={data} />;
    case "coefficient_table":
      return <CoefficientPlotBody data={data} />;
    case "metric_table":
      return <MetricTableBody data={data} />;
    case "confusion_matrix":
      return <ConfusionMatrixBody data={data} />;
    case "auc_comparison":
      return <AucComparisonBody data={data} />;
    case "bootstrap_intervals":
      return <BootstrapIntervalsBody data={data} />;
    case "calibration":
      return <CalibrationBody data={data} />;
    case "statistical_test":
      return <StatisticalTestBody data={data} />;
    case "unsupported":
      return <UnsupportedChartBody data={data} />;
  }
}
