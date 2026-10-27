// src/types/research.ts

/**
 * Research-results data contract for the MHA Research Analytics Dashboard.
 *
 * Mirrors backend/schemas/research.py. Aggregate-only payloads; no participant or
 * student identifiers, names, emails, raw answers or individual feature vectors.
 * No chart data is embedded here — these are type definitions only.
 */

/* -----------------------------------
 * Enumerations (string unions — the project enables `erasableSyntaxOnly`)
 * ----------------------------------- */

export type ResearchValidationStatus =
  | "validated"
  | "pending"
  | "conditional"
  | "excluded"
  | "conceptual";

export const RISK_CLASS_ORDER = ["Low Risk", "Moderate Risk", "High Risk"] as const;
export type RiskClass = (typeof RISK_CLASS_ORDER)[number];

export const ACADEMIC_MODEL_NAMES = ["ANN", "XGBoost", "Hybrid ANN–XGBoost"] as const;
export type AcademicModelName = (typeof ACADEMIC_MODEL_NAMES)[number];

/** '0' = overview; '1'-'5' = research objectives. */
export type ObjectiveId = "0" | "1" | "2" | "3" | "4" | "5";

/* -----------------------------------
 * Release metadata + study overview
 * ----------------------------------- */

export interface ResearchReleaseMetadata {
  release_id: string;
  display_label: string;
  /** ISO-8601 timestamp. */
  published_at: string;
  source_identifier?: string | null;
  source_analysis_version?: string | null;
  validation_status: ResearchValidationStatus;
  notes: string[];
}

export interface DatasetSummary {
  unique_participants: number;
  /** Assessment session records. NOT a count of unique participants. */
  assessment_sessions: number;
  question_count: number;
  likert_question_count: number;
  open_text_question_count: number;
  /** Fixed label clarifying the unit of `assessment_sessions`. */
  assessment_unit: "session/assessment records";
}

/** Common metadata wrapper every chart consumes. */
export interface ChartEnvelope {
  chart_id: string;
  objective_id: ObjectiveId;
  chart_type: string;
  title: string;
  validation_status: ResearchValidationStatus;
  sample_size?: number | null;
  evaluation_split?: string | null;
  metric_definition_id?: string | null;
  interpretation?: string | null;
  limitations: string[];
  /** Aggregate payload only; absent while the chart is non-publishable. */
  data?: Record<string, unknown> | null;
}

export interface ObjectiveSummaryCard {
  objective_id: Exclude<ObjectiveId, "0">;
  headline: string;
  statistics: string[];
  validation_status: ResearchValidationStatus;
  chart_ids: string[];
}

export interface OverviewSection {
  charts: ChartEnvelope[];
  summary_cards: ObjectiveSummaryCard[];
}

/* -----------------------------------
 * Objective 4 — model performance
 * ----------------------------------- */

export interface ModelMetricRow {
  model: AcademicModelName;
  /** Task key, e.g. 'academic_performance_risk'. */
  outcome: string;
  /** Evaluation split, e.g. 'held_out_test'. */
  split: string;
  accuracy: number;
  macro_f1: number;
  /** Area under the plotted macro-average ROC curve. */
  roc_curve_auc: number;
  /** Explicit metric-definition identifier. */
  roc_curve_auc_definition_id: string;
  class_order: RiskClass[];
  n: number;
  metric_definition_id?: string | null;
}

/* -----------------------------------
 * Objectives 1–3 — correlation + coefficients
 * ----------------------------------- */

export interface CorrelationCell {
  row_feature: string;
  column_feature: string;
  r: number;
  p_value?: number | null;
  n: number;
  method: string;
}

export interface RegressionCoefficient {
  term: string;
  coefficient: number;
  ci_low: number;
  ci_high: number;
  p_value: number;
  se_type?: string | null;
  model_id: string;
  n: number;
}

/** Objective 3 interaction term from the corrected final moderation model. */
export interface ModerationCoefficient {
  moderator: string;
  interaction_beta: number;
  /** HC3 robust standard error. */
  robust_se: number;
  ci_low: number;
  ci_high: number;
  p_value_raw: number;
  p_value_holm: number;
  significant_after_adjustment: boolean;
  model_spec_id: string;
  n: number;
}

/* -----------------------------------
 * Objective 4 — confusion matrix + ROC
 * ----------------------------------- */

export interface ConfusionMatrixCell {
  actual_class: RiskClass;
  predicted_class: RiskClass;
  count: number;
}

export interface ConfusionMatrix {
  model: AcademicModelName;
  cells: ConfusionMatrixCell[];
  class_order: RiskClass[];
  total_observations: number;
  correct_predictions: number;
  accuracy: number;
  split: string;
  n: number;
  model_id?: string | null;
}

export interface RocCurvePoint {
  fpr: number;
  tpr: number;
}

export interface RocCurve {
  model: AcademicModelName;
  points: RocCurvePoint[];
  area_under_macro_curve: number;
  roc_curve_auc_definition_id: string;
  class_order: RiskClass[];
  split: string;
  n: number;
  model_id?: string | null;
}

/* -----------------------------------
 * Objective 4 — SHAP
 * ----------------------------------- */

export interface ShapFeature {
  feature_key: string;
  feature_label: string;
  feature_group: string;
  mean_abs_shap: number;
  /**
   * Share of summed absolute SHAP importance. NOT the share of model accuracy
   * explained.
   */
  group_share_percent?: number | null;
  model_id: string;
  split: string;
  shap_method: string;
  n: number;
}

export interface ShapImportance {
  items: ShapFeature[];
  validation_status: ResearchValidationStatus;
  provenance_confirmed: boolean;
  provenance_notes?: string | null;
  model_id?: string | null;
  split?: string | null;
  shap_method?: string | null;
  n?: number | null;
}

/* -----------------------------------
 * Factor scores + institutional support
 * ----------------------------------- */

export interface FactorScore {
  factor_key: string;
  label: string;
  mean: number;
  sd?: number | null;
  ci_low?: number | null;
  ci_high?: number | null;
  n: number;
  /** Coding direction; higher does not always mean 'better'. */
  score_direction: string;
  question_ids: string[];
}

/** Proposed implication only — never a tested intervention effect. */
export interface SupportMapping {
  finding_id: string;
  objective_id: Exclude<ObjectiveId, "0">;
  evidence_summary: string;
  limitation: string;
  potential_support_action: string;
  is_intervention_effect_evaluated: false;
}

/* -----------------------------------
 * Objective grouping + top-level release
 * ----------------------------------- */

export interface ObjectiveResult {
  objective_id: Exclude<ObjectiveId, "0">;
  title: string;
  summary_finding?: string | null;
  validation_status: ResearchValidationStatus;
  metric_rows: ModelMetricRow[];
  correlations: CorrelationCell[];
  regression_coefficients: RegressionCoefficient[];
  moderation_coefficients: ModerationCoefficient[];
  confusion_matrix: ConfusionMatrix | null;
  roc_curves: RocCurve[];
  shap_importance: ShapImportance | null;
  factor_scores: FactorScore[];
  support_mappings: SupportMapping[];
  charts: ChartEnvelope[];
}

/** Aggregate-only release payload, grouped by research objective. */
export interface ResearchRelease {
  schema_version: string;
  release: ResearchReleaseMetadata;
  dataset: DatasetSummary;
  risk_classes: RiskClass[];
  metric_definitions: Record<string, string>;
  caveats: string[];
  overview: OverviewSection;
  /** Keys are objective identifiers '1'-'5'. */
  objectives: Record<string, ObjectiveResult>;
}

/**
 * Transport-only release metadata returned by `GET /admin/research/versions`.
 * Mirrors backend `ResearchReleaseSummary`. Carries no chart payload.
 */
export interface ResearchReleaseSummary {
  release_id: string;
  display_label: string;
  published_at: string;
  schema_version: string;
  source_identifier?: string | null;
  source_analysis_version?: string | null;
  validation_status: ResearchValidationStatus;
  is_active: boolean;
}

/**
 * Transport-only provenance metadata returned by `GET /admin/research/preview`.
 * Mirrors backend `ResearchPreviewStatus`. Contains no research values — it only
 * distinguishes a local development preview (served from a file on disk, never
 * published) from a release served by the database.
 */
export interface ResearchPreviewStatus {
  local_preview: boolean;
  notice?: string | null;
  source: string;
  release_dir?: string | null;
  release_file?: string | null;
  release_id?: string | null;
  payload_sha256?: string | null;
  hash_verified?: boolean | null;
  payload_validated?: boolean | null;
  database_write_performed: boolean;
  database_publication_status?: string | null;
  message?: string | null;
}
