# backend/tests/test_research_schema.py

"""
Phase 2 schema tests for the research-results data contract.

These tests exercise backend/schemas/research.py only:
- valid and invalid payloads,
- the required consistency invariants,
- the forbidden-identifying-field guard.

They do NOT connect to Supabase, use real records, retrain models or require
network access. Run with the standard library:

    python -m unittest backend.tests.test_research_schema

or, from the backend directory:

    python -m unittest tests.test_research_schema
"""

import sys
import unittest
from pathlib import Path

# -------------------------------------------------
# Ensure backend root is on PYTHONPATH (matches existing test convention)
# -------------------------------------------------
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.append(str(BACKEND_ROOT))

from pydantic import ValidationError

from schemas.research import (  # noqa: E402
    AcademicModelName,
    ChartEnvelope,
    ConfusionMatrix,
    ConfusionMatrixCell,
    CorrelationCell,
    DatasetSummary,
    FactorScore,
    ModerationCoefficient,
    ModelMetricRow,
    ObjectiveResult,
    OverviewSection,
    RegressionCoefficient,
    ResearchRelease,
    ResearchReleaseMetadata,
    ResearchValidationStatus,
    RiskClass,
    RocCurve,
    RocCurvePoint,
    ShapFeature,
    ShapImportance,
    SupportMapping,
    assert_comparable_model_metrics,
    assert_no_forbidden_fields,
    find_forbidden_fields,
    validate_questionnaire_counts,
)

# -------------------------------------------------
# Validated reference values (Phase 1 / spec section 7)
# -------------------------------------------------
PARTICIPANTS = 611
SESSIONS = 626
QUESTIONS = 39
LIKERT = 36
OPEN_TEXT = 3

AUC_DEFINITION_ID = "area_under_plotted_macro_average_roc_curve"
ACADEMIC_OUTCOME = "academic_performance_risk"
HELD_OUT_SPLIT = "held_out_test"
ACADEMIC_N = 94

CANONICAL_ORDER = ["Low Risk", "Moderate Risk", "High Risk"]

# (model, accuracy, macro_f1, roc_curve_auc) on the 94-observation held-out test set
ANN_METRICS = (0.8085, 0.7781, 0.947087)
XGBOOST_METRICS = (0.8298, 0.8085, 0.921667)
HYBRID_METRICS = (0.8298, 0.7855, 0.923343)

# Hybrid confusion matrix in canonical order (rows = actual, cols = predicted)
HYBRID_MATRIX_CANONICAL = [
    [11, 6, 0],
    [5, 56, 3],
    [0, 2, 11],
]
HYBRID_TOTAL = 94
HYBRID_CORRECT = 78
HYBRID_ACCURACY = 78 / 94  # 0.8297872340425532


def make_metric_row(
    model: AcademicModelName | str,
    accuracy: float,
    macro_f1: float,
    roc_curve_auc: float,
    *,
    n: int = ACADEMIC_N,
    outcome: str = ACADEMIC_OUTCOME,
    split: str = HELD_OUT_SPLIT,
) -> dict:
    return {
        "model": model,
        "outcome": outcome,
        "split": split,
        "accuracy": accuracy,
        "macro_f1": macro_f1,
        "roc_curve_auc": roc_curve_auc,
        "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
        "class_order": list(CANONICAL_ORDER),
        "n": n,
    }


def make_confusion_cells() -> list[dict]:
    return [
        {
            "actual_class": CANONICAL_ORDER[row],
            "predicted_class": CANONICAL_ORDER[column],
            "count": HYBRID_MATRIX_CANONICAL[row][column],
        }
        for row in range(3)
        for column in range(3)
    ]


def make_dataset() -> dict:
    return {
        "unique_participants": PARTICIPANTS,
        "assessment_sessions": SESSIONS,
        "question_count": QUESTIONS,
        "likert_question_count": LIKERT,
        "open_text_question_count": OPEN_TEXT,
    }


def make_release_metadata() -> dict:
    return {
        "release_id": "r2026-01-01-01",
        "display_label": "Final Chapter 5 analysis",
        "published_at": "2026-01-01T00:00:00Z",
        "source_identifier": "chapter5-final",
        "source_analysis_version": "abc123",
        "validation_status": "validated",
    }


def make_minimal_release() -> dict:
    return {
        "schema_version": "1.0",
        "release": make_release_metadata(),
        "dataset": make_dataset(),
        "risk_classes": list(CANONICAL_ORDER),
        "metric_definitions": {"accuracy": "correct predictions / total observations"},
        "caveats": ["Association is not causation."],
        "overview": {"charts": [], "summary_cards": []},
        "objectives": {},
    }


# -------------------------------------------------
# Study overview / questionnaire counts
# -------------------------------------------------
class TestDatasetSummary(unittest.TestCase):
    def test_valid_overview_counts(self):
        summary = DatasetSummary.model_validate(make_dataset())
        self.assertEqual(summary.unique_participants, PARTICIPANTS)
        self.assertEqual(summary.assessment_sessions, SESSIONS)
        self.assertEqual(
            summary.likert_question_count + summary.open_text_question_count,
            summary.question_count,
        )

    def test_assessment_sessions_labelled_as_records_not_unique_participants(self):
        summary = DatasetSummary.model_validate(make_dataset())
        self.assertEqual(summary.assessment_unit, "session/assessment records")

    def test_incorrect_questionnaire_totals(self):
        payload = make_dataset()
        payload["question_count"] = 40  # 36 + 3 != 40
        with self.assertRaises(ValidationError):
            DatasetSummary.model_validate(payload)

    def test_questionnaire_count_helper(self):
        with self.assertRaises(ValueError):
            validate_questionnaire_counts(
                likert_question_count=36, open_text_question_count=3, question_count=40
            )
        validate_questionnaire_counts(
            likert_question_count=36, open_text_question_count=3, question_count=39
        )

    def test_negative_count_rejected(self):
        payload = make_dataset()
        payload["likert_question_count"] = -1
        with self.assertRaises(ValidationError):
            DatasetSummary.model_validate(payload)


# -------------------------------------------------
# Release metadata
# -------------------------------------------------
class TestReleaseMetadata(unittest.TestCase):
    def test_valid(self):
        metadata = ResearchReleaseMetadata.model_validate(make_release_metadata())
        self.assertEqual(metadata.validation_status, ResearchValidationStatus.validated)

    def test_invalid_status_rejected(self):
        payload = make_release_metadata()
        payload["validation_status"] = "approved"  # not a contract value
        with self.assertRaises(ValidationError):
            ResearchReleaseMetadata.model_validate(payload)

    def test_extra_fields_forbidden(self):
        payload = make_release_metadata()
        payload["unexpected"] = "value"
        with self.assertRaises(ValidationError):
            ResearchReleaseMetadata.model_validate(payload)


# -------------------------------------------------
# Risk-class ordering
# -------------------------------------------------
class TestRiskClassOrder(unittest.TestCase):
    def test_canonical_order_accepted(self):
        row = ModelMetricRow.model_validate(
            make_metric_row(AcademicModelName.ann, *ANN_METRICS)
        )
        self.assertEqual([item.value for item in row.class_order], CANONICAL_ORDER)

    def test_incorrect_class_order_rejected(self):
        payload = make_metric_row(AcademicModelName.ann, *ANN_METRICS)
        payload["class_order"] = ["High Risk", "Moderate Risk", "Low Risk"]
        with self.assertRaises(ValidationError):
            ModelMetricRow.model_validate(payload)


# -------------------------------------------------
# Model metric rows + comparability
# -------------------------------------------------
class TestModelMetricRow(unittest.TestCase):
    def test_reference_values_preserved(self):
        row = ModelMetricRow.model_validate(
            make_metric_row(AcademicModelName.hybrid, *HYBRID_METRICS)
        )
        self.assertEqual(row.accuracy, HYBRID_METRICS[0])
        self.assertEqual(row.macro_f1, HYBRID_METRICS[1])
        self.assertEqual(row.roc_curve_auc, HYBRID_METRICS[2])
        self.assertEqual(row.n, ACADEMIC_N)
        self.assertEqual(row.outcome, ACADEMIC_OUTCOME)
        self.assertEqual(row.split, HELD_OUT_SPLIT)

    def test_out_of_bounds_accuracy_rejected(self):
        payload = make_metric_row(AcademicModelName.ann, 1.5, 0.7781, 0.947087)
        with self.assertRaises(ValidationError):
            ModelMetricRow.model_validate(payload)

    def test_out_of_bounds_macro_f1_rejected(self):
        payload = make_metric_row(AcademicModelName.ann, 0.8085, -0.1, 0.947087)
        with self.assertRaises(ValidationError):
            ModelMetricRow.model_validate(payload)

    def test_out_of_bounds_roc_auc_rejected(self):
        payload = make_metric_row(AcademicModelName.ann, 0.8085, 0.7781, 1.2)
        with self.assertRaises(ValidationError):
            ModelMetricRow.model_validate(payload)

    def test_missing_roc_auc_definition_id_rejected(self):
        payload = make_metric_row(AcademicModelName.ann, *ANN_METRICS)
        payload.pop("roc_curve_auc_definition_id")
        with self.assertRaises(ValidationError):
            ModelMetricRow.model_validate(payload)

    def test_non_positive_n_rejected(self):
        payload = make_metric_row(AcademicModelName.ann, *ANN_METRICS, n=0)
        with self.assertRaises(ValidationError):
            ModelMetricRow.model_validate(payload)


class TestModelComparisonComparability(unittest.TestCase):
    def _rows(self):
        return [
            ModelMetricRow.model_validate(make_metric_row(AcademicModelName.ann, *ANN_METRICS)),
            ModelMetricRow.model_validate(
                make_metric_row(AcademicModelName.xgboost, *XGBOOST_METRICS)
            ),
            ModelMetricRow.model_validate(make_metric_row(AcademicModelName.hybrid, *HYBRID_METRICS)),
        ]

    def test_same_outcome_split_size_are_comparable(self):
        assert_comparable_model_metrics(self._rows())  # must not raise

    def test_meta_reference_values_do_not_claim_hybrid_best_everywhere(self):
        ann = ModelMetricRow.model_validate(make_metric_row(AcademicModelName.ann, *ANN_METRICS))
        xgb = ModelMetricRow.model_validate(
            make_metric_row(AcademicModelName.xgboost, *XGBOOST_METRICS)
        )
        hybrid = ModelMetricRow.model_validate(
            make_metric_row(AcademicModelName.hybrid, *HYBRID_METRICS)
        )
        # Hybrid is not best on any of the three metrics vs. XGBoost/ANN.
        self.assertGreater(xgb.macro_f1, hybrid.macro_f1)
        self.assertEqual(xgb.accuracy, hybrid.accuracy)
        self.assertGreater(ann.roc_curve_auc, hybrid.roc_curve_auc)

    def test_different_sample_size_not_comparable(self):
        rows = self._rows()
        rows[1] = rows[1].model_copy(update={"n": 93})
        with self.assertRaises(ValueError):
            assert_comparable_model_metrics(rows)

    def test_different_outcome_not_comparable(self):
        rows = [self._rows()[0]]
        rows.append(
            ModelMetricRow.model_validate(
                make_metric_row(
                    AcademicModelName.xgboost,
                    *XGBOOST_METRICS,
                    outcome="mental_health_risk",
                )
            )
        )
        with self.assertRaises(ValueError):
            assert_comparable_model_metrics(rows)

    def test_academic_and_mental_health_tasks_cannot_be_merged(self):
        # ObjectiveResult-level guard: metric rows with mixed outcomes are rejected.
        payload = {
            "objective_id": "4",
            "title": "Hybrid predictive framework",
            "validation_status": "pending",
            "metric_rows": [
                make_metric_row(AcademicModelName.ann, *ANN_METRICS),
                make_metric_row(
                    AcademicModelName.xgboost,
                    *XGBOOST_METRICS,
                    outcome="mental_health_risk",
                ),
            ],
        }
        with self.assertRaises(ValidationError):
            ObjectiveResult.model_validate(payload)


# -------------------------------------------------
# Confusion matrix
# -------------------------------------------------
class TestConfusionMatrix(unittest.TestCase):
    def _payload(self, **overrides) -> dict:
        payload = {
            "model": AcademicModelName.hybrid,
            "cells": make_confusion_cells(),
            "class_order": list(CANONICAL_ORDER),
            "total_observations": HYBRID_TOTAL,
            "correct_predictions": HYBRID_CORRECT,
            "accuracy": HYBRID_ACCURACY,
            "split": HELD_OUT_SPLIT,
            "n": HYBRID_TOTAL,
        }
        payload.update(overrides)
        return payload

    def test_valid_hybrid_matrix(self):
        matrix = ConfusionMatrix.model_validate(self._payload())
        self.assertEqual(sum(cell.count for cell in matrix.cells), 94)
        diagonal = sum(
            cell.count for cell in matrix.cells if cell.actual_class == cell.predicted_class
        )
        self.assertEqual(diagonal, 78)
        self.assertAlmostEqual(matrix.accuracy, 78 / 94, places=9)

    def test_cell_sum_mismatch_rejected(self):
        cells = make_confusion_cells()
        cells[0]["count"] = 12  # total becomes 95
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(self._payload(cells=cells))

    def test_diagonal_mismatch_rejected(self):
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(self._payload(correct_predictions=77))

    def test_inconsistent_accuracy_rejected(self):
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(self._payload(accuracy=0.9))

    def test_incorrect_class_order_rejected(self):
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(
                self._payload(class_order=["Moderate Risk", "Low Risk", "High Risk"])
            )

    def test_missing_class_pair_rejected(self):
        cells = make_confusion_cells()[:-1]  # drop the actual=High, predicted=High cell
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(self._payload(cells=cells))

    def test_duplicate_cell_rejected(self):
        cells = make_confusion_cells()
        cells[1] = dict(cells[0])
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(self._payload(cells=cells))

    def test_total_must_equal_n(self):
        with self.assertRaises(ValidationError):
            ConfusionMatrix.model_validate(self._payload(n=93))

    def test_single_cell_validates(self):
        cell = ConfusionMatrixCell.model_validate(
            {"actual_class": "Low Risk", "predicted_class": "High Risk", "count": 0}
        )
        self.assertEqual(cell.count, 0)


# -------------------------------------------------
# Correlations + regression coefficients
# -------------------------------------------------
class TestCorrelationAndRegression(unittest.TestCase):
    def test_valid_correlation_cell(self):
        cell = CorrelationCell.model_validate(
            {
                "row_feature": "mental_health_mean",
                "column_feature": "academic_performance_mean",
                "r": 0.351940,
                "p_value": 1.085278e-19,
                "n": SESSIONS,
                "method": "pearson",
            }
        )
        self.assertAlmostEqual(cell.r, 0.351940, places=6)

    def test_correlation_out_of_bounds_rejected(self):
        with self.assertRaises(ValidationError):
            CorrelationCell.model_validate(
                {
                    "row_feature": "a",
                    "column_feature": "b",
                    "r": 1.4,
                    "n": 626,
                    "method": "pearson",
                }
            )

    def test_valid_regression_coefficient(self):
        coefficient = RegressionCoefficient.model_validate(
            {
                "term": "Q1",
                "coefficient": 0.31921,
                "ci_low": 0.25247,
                "ci_high": 0.38595,
                "p_value": 1e-19,
                "se_type": "classical",
                "model_id": "o1_ols",
                "n": SESSIONS,
            }
        )
        self.assertAlmostEqual(coefficient.coefficient, 0.31921, places=5)

    def test_ci_must_contain_coefficient(self):
        with self.assertRaises(ValidationError):
            RegressionCoefficient.model_validate(
                {
                    "term": "Q1",
                    "coefficient": 0.9,
                    "ci_low": 0.1,
                    "ci_high": 0.2,
                    "p_value": 0.01,
                    "model_id": "o1_ols",
                    "n": SESSIONS,
                }
            )

    def test_p_value_out_of_bounds_rejected(self):
        with self.assertRaises(ValidationError):
            RegressionCoefficient.model_validate(
                {
                    "term": "Q1",
                    "coefficient": 0.15,
                    "ci_low": 0.1,
                    "ci_high": 0.2,
                    "p_value": 1.4,
                    "model_id": "o1_ols",
                    "n": SESSIONS,
                }
            )


# -------------------------------------------------
# Objective 3 moderation
# -------------------------------------------------
class TestModerationCoefficient(unittest.TestCase):
    def _behavioural(self) -> dict:
        # Structural fixture only: p_value_raw / p_value_holm are the given reference
        # values; interaction_beta / robust_se / ci_* are placeholder magnitudes used
        # to exercise the schema shape and must not be treated as approved results.
        return {
            "moderator": "behavioral",
            "interaction_beta": -0.031,
            "robust_se": 0.0127,
            "ci_low": -0.0559,
            "ci_high": -0.0061,
            "p_value_raw": 0.014343,
            "p_value_holm": 0.05737,
            "significant_after_adjustment": False,
            "model_spec_id": "o3_corrected_hc3_meancentred",
            "n": SESSIONS,
        }

    def test_valid_behavioural_interaction(self):
        entry = ModerationCoefficient.model_validate(self._behavioural())
        self.assertAlmostEqual(entry.p_value_raw, 0.014343, places=6)
        self.assertAlmostEqual(entry.p_value_holm, 0.05737, places=5)
        self.assertFalse(entry.significant_after_adjustment)

    def test_missing_holm_adjustment_rejected(self):
        payload = self._behavioural()
        payload.pop("p_value_holm")
        with self.assertRaises(ValidationError):
            ModerationCoefficient.model_validate(payload)

    def test_missing_robust_se_rejected(self):
        payload = self._behavioural()
        payload.pop("robust_se")
        with self.assertRaises(ValidationError):
            ModerationCoefficient.model_validate(payload)

    def test_holm_lower_than_raw_rejected(self):
        payload = self._behavioural()
        payload["p_value_holm"] = 0.001
        with self.assertRaises(ValidationError):
            ModerationCoefficient.model_validate(payload)

    def test_significance_flag_must_match_holm_p(self):
        payload = self._behavioural()
        payload["significant_after_adjustment"] = True  # holm p is 0.05737 > 0.05
        with self.assertRaises(ValidationError):
            ModerationCoefficient.model_validate(payload)

    def test_non_significant_after_holm_with_holm_p_one(self):
        payload = self._behavioural()
        payload.update(
            {
                "moderator": "social_support",
                "interaction_beta": 0.004,
                "robust_se": 0.01,
                "ci_low": -0.015,
                "ci_high": 0.023,
                "p_value_raw": 0.7,
                "p_value_holm": 1.0,
                "significant_after_adjustment": False,
            }
        )
        entry = ModerationCoefficient.model_validate(payload)
        self.assertFalse(entry.significant_after_adjustment)


# -------------------------------------------------
# ROC curves
# -------------------------------------------------
class TestRocCurve(unittest.TestCase):
    def _payload(self, **overrides) -> dict:
        payload = {
            "model": AcademicModelName.ann,
            "points": [{"fpr": 0.0, "tpr": 0.0}, {"fpr": 0.1, "tpr": 0.8}, {"fpr": 1.0, "tpr": 1.0}],
            "area_under_macro_curve": 0.947087,
            "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
            "class_order": list(CANONICAL_ORDER),
            "split": HELD_OUT_SPLIT,
            "n": ACADEMIC_N,
        }
        payload.update(overrides)
        return payload

    def test_valid_curve(self):
        curve = RocCurve.model_validate(self._payload())
        self.assertAlmostEqual(curve.area_under_macro_curve, 0.947087, places=6)

    def test_point_out_of_bounds_rejected(self):
        with self.assertRaises(ValidationError):
            RocCurve.model_validate(
                self._payload(
                    points=[{"fpr": -0.1, "tpr": 0.0}, {"fpr": 1.0, "tpr": 1.0}]
                )
            )

    def test_area_out_of_bounds_rejected(self):
        with self.assertRaises(ValidationError):
            RocCurve.model_validate(self._payload(area_under_macro_curve=-0.5))

    def test_missing_auc_definition_rejected(self):
        payload = self._payload()
        payload.pop("roc_curve_auc_definition_id")
        with self.assertRaises(ValidationError):
            RocCurve.model_validate(payload)

    def test_too_few_points_rejected(self):
        with self.assertRaises(ValidationError):
            RocCurve.model_validate(self._payload(points=[{"fpr": 0.0, "tpr": 0.0}]))

    def test_point_bounds_enforced(self):
        point = RocCurvePoint.model_validate({"fpr": 0.5, "tpr": 1.0})
        self.assertEqual(point.fpr, 0.5)
        with self.assertRaises(ValidationError):
            RocCurvePoint.model_validate({"fpr": 0.5, "tpr": 1.2})


# -------------------------------------------------
# SHAP provenance
# -------------------------------------------------
class TestShapImportance(unittest.TestCase):
    def _feature(self) -> dict:
        return {
            "feature_key": "fear_freq",
            "feature_label": "Fear frequency",
            "feature_group": "original_engineered_features",
            "mean_abs_shap": 0.004293,
            "group_share_percent": 0.671181,
            "model_id": "academic_hybrid",
            "split": HELD_OUT_SPLIT,
            "shap_method": "mean_abs_shap",
            "n": ACADEMIC_N,
        }

    def test_pending_without_provenance_is_allowed(self):
        shap = ShapImportance.model_validate(
            {"items": [self._feature()], "validation_status": "pending"}
        )
        self.assertFalse(shap.provenance_confirmed)
        self.assertEqual(shap.validation_status, ResearchValidationStatus.pending)

    def test_validated_without_provenance_rejected(self):
        with self.assertRaises(ValidationError):
            ShapImportance.model_validate(
                {"items": [self._feature()], "validation_status": "validated"}
            )

    def test_validated_with_provenance_allowed(self):
        shap = ShapImportance.model_validate(
            {
                "items": [self._feature()],
                "validation_status": "validated",
                "provenance_confirmed": True,
                "model_id": "academic_hybrid",
                "split": HELD_OUT_SPLIT,
                "shap_method": "mean_abs_shap",
                "n": ACADEMIC_N,
            }
        )
        self.assertTrue(shap.provenance_confirmed)

    def test_validated_without_items_rejected(self):
        with self.assertRaises(ValidationError):
            ShapImportance.model_validate(
                {
                    "items": [],
                    "validation_status": "validated",
                    "provenance_confirmed": True,
                    "model_id": "academic_hybrid",
                    "split": HELD_OUT_SPLIT,
                    "shap_method": "mean_abs_shap",
                    "n": ACADEMIC_N,
                }
            )

    def test_group_share_percent_bounds(self):
        with self.assertRaises(ValidationError):
            ShapFeature.model_validate({**self._feature(), "group_share_percent": 120.0})


# -------------------------------------------------
# Chart envelope / pending charts
# -------------------------------------------------
class TestChartEnvelope(unittest.TestCase):
    def test_pending_chart_without_payload_is_allowed(self):
        chart = ChartEnvelope.model_validate(
            {
                "chart_id": "O4-04",
                "objective_id": "4",
                "chart_type": "shap_bar",
                "title": "SHAP global importance",
                "validation_status": "pending",
            }
        )
        self.assertIsNone(chart.data)

    def test_pending_chart_with_payload_rejected(self):
        with self.assertRaises(ValidationError):
            ChartEnvelope.model_validate(
                {
                    "chart_id": "O4-04",
                    "objective_id": "4",
                    "chart_type": "shap_bar",
                    "title": "SHAP global importance",
                    "validation_status": "pending",
                    "data": {"features": [{"feature_key": "fear_freq", "mean_abs_shap": 0.004293}]},
                }
            )

    def test_excluded_chart_with_payload_rejected(self):
        with self.assertRaises(ValidationError):
            ChartEnvelope.model_validate(
                {
                    "chart_id": "O4-06",
                    "objective_id": "4",
                    "chart_type": "calibration",
                    "title": "Calibration",
                    "validation_status": "excluded",
                    "data": {"bins": [1, 2, 3]},
                }
            )

    def test_validated_chart_with_payload_allowed(self):
        chart = ChartEnvelope.model_validate(
            {
                "chart_id": "O4-02",
                "objective_id": "4",
                "chart_type": "confusion_matrix",
                "title": "Hybrid confusion matrix",
                "validation_status": "validated",
                "sample_size": ACADEMIC_N,
                "evaluation_split": HELD_OUT_SPLIT,
                "data": {"class_order": list(CANONICAL_ORDER)},
            }
        )
        self.assertEqual(chart.sample_size, ACADEMIC_N)

    def test_invalid_objective_id_rejected(self):
        with self.assertRaises(ValidationError):
            ChartEnvelope.model_validate(
                {
                    "chart_id": "OV-01",
                    "objective_id": "9",
                    "chart_type": "kpi",
                    "title": "KPI",
                    "validation_status": "pending",
                }
            )

    def test_overview_chart_requires_objective_zero(self):
        with self.assertRaises(ValidationError):
            OverviewSection.model_validate(
                {
                    "charts": [
                        {
                            "chart_id": "OV-01",
                            "objective_id": "1",
                            "chart_type": "kpi",
                            "title": "KPI",
                            "validation_status": "validated",
                        }
                    ]
                }
            )


# -------------------------------------------------
# Factor scores + institutional support
# -------------------------------------------------
class TestFactorScoreAndSupport(unittest.TestCase):
    def test_valid_factor_score(self):
        score = FactorScore.model_validate(
            {
                "factor_key": "social_support",
                "label": "Social support",
                "mean": 3.42,
                "sd": 0.81,
                "n": SESSIONS,
                "score_direction": "higher_is_more_support",
                "question_ids": ["Q20", "Q21"],
            }
        )
        self.assertAlmostEqual(score.mean, 3.42, places=2)

    def test_negative_sd_rejected(self):
        with self.assertRaises(ValidationError):
            FactorScore.model_validate(
                {
                    "factor_key": "social_support",
                    "label": "Social support",
                    "mean": 3.42,
                    "sd": -0.81,
                    "n": SESSIONS,
                    "score_direction": "higher_is_more_support",
                }
            )

    def test_valid_support_mapping(self):
        mapping = SupportMapping.model_validate(
            {
                "finding_id": "F-01",
                "objective_id": "1",
                "evidence_summary": "Association between mental-health risk and academic-performance risk.",
                "limitation": "Cross-sectional; association is not causation.",
                "potential_support_action": "Consider routine wellbeing check-ins.",
            }
        )
        self.assertFalse(mapping.is_intervention_effect_evaluated)

    def test_intervention_effect_claim_rejected(self):
        with self.assertRaises(ValidationError):
            SupportMapping.model_validate(
                {
                    "finding_id": "F-01",
                    "objective_id": "1",
                    "evidence_summary": "Evidence.",
                    "limitation": "Limitation.",
                    "potential_support_action": "Action.",
                    "is_intervention_effect_evaluated": True,
                }
            )


# -------------------------------------------------
# Forbidden identifying fields
# -------------------------------------------------
class TestForbiddenFields(unittest.TestCase):
    def test_detects_forbidden_fields_recursively(self):
        payload = {
            "objectives": {
                "1": {"correlations": [{"row_feature": "x", "user_id": "abc", "email": "a@b.c"}]}
            }
        }
        found = find_forbidden_fields(payload)
        self.assertIn("objectives.1.correlations[0].user_id", found)
        self.assertIn("objectives.1.correlations[0].email", found)

    def test_assert_helper_raises(self):
        with self.assertRaises(ValueError):
            assert_no_forbidden_fields({"participant_id": 1})

    def test_clean_payload_passes(self):
        assert_no_forbidden_fields(make_minimal_release())  # must not raise

    def test_release_rejects_nested_forbidden_key(self):
        payload = make_minimal_release()
        payload["metric_definitions"] = {"accuracy": "definition", "student_id": "leak"}
        with self.assertRaises(ValidationError):
            ResearchRelease.model_validate(payload)

    def test_release_rejects_top_level_forbidden_key(self):
        payload = make_minimal_release()
        payload["user_id"] = "some-uuid"
        with self.assertRaises(ValidationError):
            ResearchRelease.model_validate(payload)


# -------------------------------------------------
# Top-level release
# -------------------------------------------------
class TestResearchRelease(unittest.TestCase):
    def test_minimal_valid_release(self):
        release = ResearchRelease.model_validate(make_minimal_release())
        self.assertEqual(release.schema_version, "1.0")
        self.assertEqual(release.dataset.assessment_sessions, SESSIONS)
        self.assertEqual([c.value for c in release.risk_classes], CANONICAL_ORDER)

    def test_objective_key_must_match_objective_id(self):
        payload = make_minimal_release()
        payload["objectives"] = {
            "1": {
                "objective_id": "2",
                "title": "Mismatched",
                "validation_status": "pending",
            }
        }
        with self.assertRaises(ValidationError):
            ResearchRelease.model_validate(payload)

    def test_unknown_objective_key_rejected(self):
        payload = make_minimal_release()
        payload["objectives"] = {
            "6": {"objective_id": "6", "title": "Extra", "validation_status": "pending"}
        }
        with self.assertRaises(ValidationError):
            ResearchRelease.model_validate(payload)

    def test_extra_top_level_field_forbidden(self):
        payload = make_minimal_release()
        payload["raw_notebook"] = "not allowed"
        with self.assertRaises(ValidationError):
            ResearchRelease.model_validate(payload)

    def test_non_canonical_risk_classes_rejected(self):
        payload = make_minimal_release()
        payload["risk_classes"] = ["High Risk", "Moderate Risk", "Low Risk"]
        with self.assertRaises(ValidationError):
            ResearchRelease.model_validate(payload)

    def test_full_academic_objective_release(self):
        payload = make_minimal_release()
        payload["objectives"] = {
            "4": {
                "objective_id": "4",
                "title": "Hybrid predictive framework",
                "validation_status": "validated",
                "metric_rows": [
                    make_metric_row(AcademicModelName.ann, *ANN_METRICS),
                    make_metric_row(AcademicModelName.xgboost, *XGBOOST_METRICS),
                    make_metric_row(AcademicModelName.hybrid, *HYBRID_METRICS),
                ],
                "confusion_matrix": {
                    "model": AcademicModelName.hybrid,
                    "cells": make_confusion_cells(),
                    "class_order": list(CANONICAL_ORDER),
                    "total_observations": HYBRID_TOTAL,
                    "correct_predictions": HYBRID_CORRECT,
                    "accuracy": HYBRID_ACCURACY,
                    "split": HELD_OUT_SPLIT,
                    "n": HYBRID_TOTAL,
                },
                "roc_curves": [
                    {
                        "model": AcademicModelName.ann,
                        "points": [{"fpr": 0.0, "tpr": 0.0}, {"fpr": 1.0, "tpr": 1.0}],
                        "area_under_macro_curve": 0.947087,
                        "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
                        "split": HELD_OUT_SPLIT,
                        "n": ACADEMIC_N,
                    }
                ],
                "shap_importance": {
                    "items": [],
                    "validation_status": "pending",
                    "provenance_notes": "Model/run/split not yet confirmed.",
                },
                "charts": [
                    {
                        "chart_id": "O4-02",
                        "objective_id": "4",
                        "chart_type": "confusion_matrix",
                        "title": "Hybrid confusion matrix",
                        "validation_status": "validated",
                        "sample_size": ACADEMIC_N,
                        "evaluation_split": HELD_OUT_SPLIT,
                    }
                ],
            }
        }
        release = ResearchRelease.model_validate(payload)
        objective = release.objectives["4"]
        self.assertEqual(len(objective.metric_rows), 3)
        self.assertIsNotNone(objective.confusion_matrix)
        self.assertEqual(objective.shap_importance.validation_status, ResearchValidationStatus.pending)

    def test_release_requires_risk_class_value(self):
        with self.assertRaises(ValueError):
            RiskClass("Critical Risk")


if __name__ == "__main__":
    unittest.main()
