/**
 * Shape-resolver tests for the research chart renderer.
 *
 * These assert that every payload shape published in `research_release_v1.json`
 * resolves to the intended renderer, and — critically — that a shape the
 * renderer does not understand resolves to the explicit `unsupported` kind
 * instead of being silently swallowed or dumped as raw JSON.
 *
 * Run with the Node built-in test runner (Node 24 strips TypeScript types):
 *
 *   node --test tests/chartShapes.test.ts
 */

import assert from "node:assert/strict";
import test from "node:test";

import { resolveChartKind } from "../src/pages/admin/research/chartShapes.ts";

// Shapes below mirror the `data` objects in the validated release payload.
const RELEASE_SHAPES: Array<[string, Record<string, unknown>, string]> = [
  [
    "OV-01 dataset KPIs",
    {
      unique_participants: 611,
      assessment_sessions: 626,
      question_count: 39,
      likert_question_count: 36,
      open_text_question_count: 3,
    },
    "kpi_group",
  ],
  [
    "OV-02 mental-health risk distribution",
    { "Low Risk": 37, "Moderate Risk": 435, "High Risk": 154 },
    "risk_distribution",
  ],
  [
    "O1-01 correlation regression summary",
    {
      n: 626,
      pearson_r: 0.35194045,
      pearson_p_value: 1.085277987404e-19,
      slope: 0.31920567,
      intercept: 1.82448362,
      r_squared: 0.12386208,
    },
    "regression_summary",
  ],
  [
    "O1-02 / O3-01 coefficient table",
    {
      n: 626,
      r_squared: 0.230353,
      coefficients: [{ term: "academic_pressure", coefficient: 0.12 }],
    },
    "coefficient_table",
  ],
  [
    "O3-02 corrected-Q21 sensitivity run (interaction table)",
    {
      n: 626,
      run_label: "run_b_corrected_q21_category_risk_interactions",
      predictor_count: 9,
      interactions: [
        {
          moderator: "Behavioral Risk",
          interaction_coefficient: -0.12059,
          robust_std_error: 0.049249,
          p_value_raw: 0.014343,
          ci_95_lower: -0.217116,
          ci_95_upper: -0.024063,
          p_value_holm_adjusted: 0.05737,
          significant_after_holm: false,
        },
      ],
    },
    "coefficient_table",
  ],
  [
    "O1-03 instrument structure",
    {
      question_count: 39,
      category_item_counts: { academic_performance: 4, mental_health: 5 },
    },
    "category_item_counts",
  ],
  [
    "O2-01 silhouette by k",
    {
      selection_metric: "silhouette_score",
      scores: [{ k: 2, silhouette_score: 0.21368012 }],
      selected_k: 2,
    },
    "silhouette_line",
  ],
  [
    "O2-02 PCA explained variance",
    {
      components: [{ component: 1, explained_variance: 0.3, cumulative_variance: 0.3 }],
      n_components: 8,
    },
    "pca_variance",
  ],
  [
    "O2-03 cluster sizes",
    { clusters: [{ cluster: 0, n: 265, percentage: 42.33 }] },
    "cluster_sizes",
  ],
  [
    "O2-04 cluster profiles",
    { clusters: [{ cluster: 0, mental_health_mean: 2.691, protective_factors_mean: 2.309 }] },
    "cluster_profiles",
  ],
  [
    "O2-05 risk composition",
    {
      mental_health_risk: [{ Low: 0.2, Moderate: 0.6, High: 0.2 }],
      academic_performance_risk: [{ Low: 0.1, Moderate: 0.7, High: 0.2 }],
    },
    "risk_composition",
  ],
  [
    "O4-01 model metric table",
    {
      models: [{ model: "XGBoost", accuracy: 0.83, macro_f1: 0.81 }],
      test_observations: 94,
    },
    "metric_table",
  ],
  [
    "O4-02 confusion matrix",
    {
      class_order: ["Low Risk", "Moderate Risk", "High Risk"],
      matrix: [
        [11, 6, 0],
        [5, 56, 3],
        [0, 2, 11],
      ],
      total_observations: 94,
    },
    "confusion_matrix",
  ],
  [
    "O4-03 macro-average AUC comparison (no ROC points)",
    {
      macro_average_curve_auc: { ANN: 0.947087, XGBoost: 0.921667 },
      test_observations: 94,
    },
    "auc_comparison",
  ],
  [
    "O4-05 ablation metric table",
    { ablations: [{ ablation: "No Emotion", accuracy: 0.8 }], test_observations: 94 },
    "metric_table",
  ],
  [
    "O4-06 reliability diagram",
    {
      calibration: [{ target: "Hybrid ANN–XGBoost", model: "Hybrid ANN–XGBoost", brier_score: 0.2949 }],
      test_observations: 94,
    },
    "calibration",
  ],
  [
    "O4-07 bootstrap intervals",
    {
      bootstrap: { "Macro F1": { mean: 0.78, ci_95_lower: 0.7, ci_95_upper: 0.85 } },
      valid_samples: 1000,
    },
    "bootstrap_intervals",
  ],
  [
    "O4-08 paired statistical test",
    {
      tests: [{ baseline_model: "XGBoost", comparison_model: "Hybrid ANN–XGBoost" }],
      test_observations: 94,
    },
    "statistical_test",
  ],
];

test("every published release payload shape resolves to its renderer", () => {
  for (const [label, payload, expected] of RELEASE_SHAPES) {
    assert.equal(resolveChartKind(payload), expected, `${label} should resolve to ${expected}`);
  }
});

test("a valid but unrecognised shape is handled explicitly as unsupported", () => {
  // Numeric-looking but not a flat label→number map nor any known envelope.
  const unrecognised: Record<string, unknown> = {
    volcano_plot: [{ x: 1, y: 2 }],
    metadata: { note: "shape the renderer does not model" },
  };
  assert.equal(resolveChartKind(unrecognised), "unsupported");
});

test("empty objects and empty arrays are unsupported, not misclassified", () => {
  assert.equal(resolveChartKind({}), "unsupported");
  assert.equal(resolveChartKind({ clusters: [] }), "unsupported");
  assert.equal(resolveChartKind({ coefficients: [] }), "unsupported");
  assert.equal(resolveChartKind({ matrix: [] }), "unsupported");
});

test("a flat object containing any non-numeric value is not treated as a distribution", () => {
  assert.equal(resolveChartKind({ "Low Risk": 37, note: "text" }), "unsupported");
});

test("non-finite numbers do not fabricate a renderable shape", () => {
  assert.equal(resolveChartKind({ "Low Risk": Number.NaN }), "unsupported");
});

test("confusion matrix requires a numeric matrix, not just a matrix key", () => {
  assert.equal(resolveChartKind({ matrix: [["a", "b"]] }), "unsupported");
  assert.equal(resolveChartKind({ matrix: [[1, 2], [3, 4]] }), "confusion_matrix");
});
