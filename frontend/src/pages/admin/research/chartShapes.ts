/**
 * Chart-payload shape classification for the research dashboard.
 *
 * The approved release stores every chart's payload under a per-chart shape —
 * risk-class → count maps, component/cluster arrays, coefficient arrays, a
 * confusion-matrix `matrix`, a macro-average AUC map, bootstrap intervals, and
 * so on. None of those is the `{ labels, values }` pair the original generic
 * renderer assumed, which is why every chart degraded to a raw JSON dump.
 *
 * This module therefore classifies a payload into an *explicit* renderable kind
 * so the renderer can never silently fall back. Anything without a dedicated
 * handler resolves to `"unsupported"`, which the renderer surfaces as a visible
 * notice rather than an empty chart.
 *
 * It draws nothing, holds no payload values, and imports nothing, so it can be
 * unit tested directly against the real release payload.
 */

export type ChartKind =
  | "kpi_group"
  | "risk_distribution"
  | "category_item_counts"
  | "cluster_sizes"
  | "cluster_profiles"
  | "risk_composition"
  | "pca_variance"
  | "silhouette_line"
  | "regression_summary"
  | "coefficient_table"
  | "metric_table"
  | "confusion_matrix"
  | "auc_comparison"
  | "bootstrap_intervals"
  | "calibration"
  | "statistical_test"
  | "unsupported";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isObjectArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.length > 0 && value.every(isPlainObject);
}

function isNumberMatrix(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (row) => Array.isArray(row) && row.length > 0 && row.every(isFiniteNumber),
    )
  );
}

/**
 * Classify an approved chart payload into an explicit renderable kind.
 *
 * @param data the chart envelope's `data` object, exactly as published.
 * @returns the render kind, or `"unsupported"` when no handler exists.
 */
export function resolveChartKind(data: Record<string, unknown>): ChartKind {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(data, key);

  if (has("unique_participants") || has("assessment_sessions")) return "kpi_group";
  if (has("pearson_r") && has("slope")) return "regression_summary";
  if (isNumberMatrix(data.matrix)) return "confusion_matrix";
  if (isPlainObject(data.macro_average_curve_auc)) return "auc_comparison";
  if (isPlainObject(data.bootstrap)) return "bootstrap_intervals";
  if (isObjectArray(data.tests)) return "statistical_test";
  if (isObjectArray(data.calibration)) return "calibration";
  if (isObjectArray(data.coefficients) || isObjectArray(data.interactions)) {
    return "coefficient_table";
  }
  if (isObjectArray(data.models) || isObjectArray(data.ablations)) return "metric_table";
  if (isObjectArray(data.scores)) return "silhouette_line";
  if (isObjectArray(data.components)) return "pca_variance";
  if (isPlainObject(data.category_item_counts)) return "category_item_counts";

  const clusters = data.clusters;
  if (isObjectArray(clusters)) {
    const first = clusters[0];
    if (Object.prototype.hasOwnProperty.call(first, "n")) return "cluster_sizes";
    if (Object.keys(first).some((key) => key.endsWith("_mean"))) return "cluster_profiles";
  }

  if (isObjectArray(data.mental_health_risk) || isObjectArray(data.academic_performance_risk)) {
    return "risk_composition";
  }

  // Bare categorical map, e.g. { "Low Risk": 37, "Moderate Risk": 435, ... }.
  const entries = Object.entries(data);
  if (entries.length > 0 && entries.every(([, value]) => isFiniteNumber(value))) {
    return "risk_distribution";
  }

  return "unsupported";
}
