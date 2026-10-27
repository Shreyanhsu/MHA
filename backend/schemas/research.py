# backend/schemas/research.py

"""
Research-results data contract for the MHA Research Analytics Dashboard.

Phase 2 scope: typed models, enumerations and reusable consistency validators only.
No research data is embedded in these definitions — validated reference values live
in backend/tests/test_research_schema.py.

Rules enforced here (see Doc/MHA_Research_Dashboard_Chart_Inventory_Spec.md):
- aggregate-only payloads; no participant/student identifiers, names, emails, raw
  answers or individual feature vectors;
- canonical risk-class order Low Risk -> Moderate Risk -> High Risk;
- pending/excluded charts carry no numerical payload;
- SHAP importance cannot be marked validated without confirmed provenance;
- academic-performance and mental-health prediction tasks stay separate.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Literal, Optional, Sequence, Tuple

from pydantic import BaseModel, ConfigDict, Field, model_validator


# -------------------------------------------------
# ENUMERATIONS
# -------------------------------------------------
class ResearchValidationStatus(str, Enum):
    """Approval state of a release, chart or result (spec section 2)."""

    validated = "validated"
    pending = "pending"
    conditional = "conditional"
    excluded = "excluded"
    conceptual = "conceptual"


class RiskClass(str, Enum):
    low = "Low Risk"
    moderate = "Moderate Risk"
    high = "High Risk"


class AcademicModelName(str, Enum):
    """Academic-performance prediction models."""

    ann = "ANN"
    xgboost = "XGBoost"
    hybrid = "Hybrid ANN–XGBoost"


# Canonical display order used throughout the UI and API payloads.
CANONICAL_RISK_CLASS_ORDER: Tuple[RiskClass, ...] = (
    RiskClass.low,
    RiskClass.moderate,
    RiskClass.high,
)

# Statuses for which a chart must not carry a numerical payload.
NON_PUBLISHABLE_STATUSES: Tuple[ResearchValidationStatus, ...] = (
    ResearchValidationStatus.pending,
    ResearchValidationStatus.excluded,
)

# Declared alpha used to check the moderation "significant after adjustment" flag.
HOLM_SIGNIFICANCE_ALPHA = 0.05

# Tolerance for confusion-matrix accuracy reconciliation.
CONFUSION_MATRIX_ACCURACY_TOLERANCE = 1e-6

# Field names that must never appear anywhere in a research payload.
FORBIDDEN_FIELD_NAMES = frozenset(
    {
        "user_id",
        "user_ids",
        "auth_id",
        "participant_id",
        "participant_ids",
        "respondent_id",
        "response_id",
        "student_id",
        "student_ids",
        "session_id",
        "emotion_session_id",
        "assessment_id",
        "email",
        "email_address",
        "name",
        "full_name",
        "student_name",
        "phone",
        "date_of_birth",
        "dob",
        "ip_address",
        "answer_text",
        "answer_texts",
        "raw_answers",
        "free_text",
        "feature_vector",
        "feature_vectors",
        "row_level_predictions",
    }
)


# -------------------------------------------------
# REUSABLE VALIDATION HELPERS
# -------------------------------------------------
def canonical_risk_class_order() -> List[RiskClass]:
    """Return a fresh copy of the canonical risk-class order."""
    return list(CANONICAL_RISK_CLASS_ORDER)


def assert_canonical_class_order(class_order: Sequence[RiskClass]) -> None:
    """Raise if ``class_order`` is not exactly the canonical Low/Moderate/High order."""
    actual = [item.value for item in class_order]
    expected = [item.value for item in CANONICAL_RISK_CLASS_ORDER]
    if actual != expected:
        raise ValueError(
            "class_order must follow the canonical order "
            f"{expected}, received {actual}"
        )


def validate_questionnaire_counts(
    *,
    likert_question_count: int,
    open_text_question_count: int,
    question_count: int,
) -> None:
    """Questionnaire composition must reconcile: likert + open-text == total."""
    if likert_question_count + open_text_question_count != question_count:
        raise ValueError(
            "questionnaire counts do not reconcile: "
            f"{likert_question_count} likert + {open_text_question_count} open-text "
            f"!= {question_count} total"
        )


def assert_comparable_model_metrics(rows: Sequence["ModelMetricRow"]) -> None:
    """
    Model-comparison rows may only be shown together when they share outcome,
    evaluation split, sample size, ROC-AUC definition and class order.
    """
    if len(rows) < 2:
        return

    reference = rows[0]
    reference_order = [item.value for item in reference.class_order]

    for row in rows[1:]:
        mismatches: List[str] = []
        if row.outcome != reference.outcome:
            mismatches.append("outcome")
        if row.split != reference.split:
            mismatches.append("evaluation split")
        if row.n != reference.n:
            mismatches.append("sample size (n)")
        if row.roc_curve_auc_definition_id != reference.roc_curve_auc_definition_id:
            mismatches.append("ROC-AUC definition")
        if [item.value for item in row.class_order] != reference_order:
            mismatches.append("class order")
        if mismatches:
            raise ValueError(
                f"model metric rows are not directly comparable: {row.model.value} "
                f"differs from {reference.model.value} on {', '.join(mismatches)}"
            )


def find_forbidden_fields(payload: Any, path: str = "") -> List[str]:
    """
    Recursively collect dotted paths of any identifying/row-level field names.
    Works on plain dict/list structures (i.e. serialised payloads).
    """
    found: List[str] = []

    if isinstance(payload, dict):
        for key, value in payload.items():
            child = f"{path}.{key}" if path else str(key)
            if str(key).strip().lower() in FORBIDDEN_FIELD_NAMES:
                found.append(child)
            found.extend(find_forbidden_fields(value, child))
    elif isinstance(payload, (list, tuple, set)):
        for index, value in enumerate(payload):
            found.extend(find_forbidden_fields(value, f"{path}[{index}]"))

    return found


def assert_no_forbidden_fields(payload: Any) -> None:
    """Raise if the payload contains any forbidden identifying field name."""
    found = sorted(set(find_forbidden_fields(payload)))
    if found:
        raise ValueError(
            "research payload contains forbidden identifying field(s): "
            f"{', '.join(found)}"
        )


# -------------------------------------------------
# RELEASE METADATA
# -------------------------------------------------
class ResearchReleaseMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    release_id: str = Field(..., min_length=1, description="Stable release identifier.")
    display_label: str = Field(..., min_length=1, description="Human-readable label.")
    published_at: datetime = Field(..., description="Publication timestamp (ISO-8601).")
    source_identifier: Optional[str] = Field(
        None, description="Source artifact identifier; never a local/private path."
    )
    source_analysis_version: Optional[str] = Field(
        None, description="Research-project revision or content hash."
    )
    validation_status: ResearchValidationStatus
    notes: List[str] = Field(default_factory=list)


class DatasetSummary(BaseModel):
    model_config = ConfigDict(extra="forbid")

    unique_participants: int = Field(..., ge=0, description="Distinct participants.")
    assessment_sessions: int = Field(
        ...,
        ge=0,
        description="Assessment session records. NOT a count of unique participants.",
    )
    question_count: int = Field(..., ge=0, description="Unique questionnaire questions.")
    likert_question_count: int = Field(..., ge=0)
    open_text_question_count: int = Field(..., ge=0)
    assessment_unit: Literal["session/assessment records"] = Field(
        default="session/assessment records",
        description="Fixed label clarifying the unit of assessment_sessions.",
    )

    @model_validator(mode="after")
    def _check_questionnaire_counts(self) -> "DatasetSummary":
        validate_questionnaire_counts(
            likert_question_count=self.likert_question_count,
            open_text_question_count=self.open_text_question_count,
            question_count=self.question_count,
        )
        return self


# -------------------------------------------------
# CHART ENVELOPE
# -------------------------------------------------
class ChartEnvelope(BaseModel):
    """Common metadata wrapper every chart consumes."""

    model_config = ConfigDict(extra="forbid")

    chart_id: str = Field(..., min_length=1, description="Chart inventory ID, e.g. 'O4-02'.")
    objective_id: str = Field(
        ...,
        pattern=r"^[0-5]$",
        description="'0' = overview; '1'-'5' = research objectives.",
    )
    chart_type: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    validation_status: ResearchValidationStatus
    sample_size: Optional[int] = Field(None, ge=0)
    evaluation_split: Optional[str] = None
    metric_definition_id: Optional[str] = None
    interpretation: Optional[str] = None
    limitations: List[str] = Field(default_factory=list)
    data: Optional[Dict[str, Any]] = Field(
        None, description="Aggregate payload only; must be absent while non-publishable."
    )

    @model_validator(mode="after")
    def _no_payload_when_non_publishable(self) -> "ChartEnvelope":
        if self.validation_status in NON_PUBLISHABLE_STATUSES and self.data:
            raise ValueError(
                f"chart '{self.chart_id}' has validation_status="
                f"'{self.validation_status.value}' and must not carry a numerical payload"
            )
        return self


class ObjectiveSummaryCard(BaseModel):
    model_config = ConfigDict(extra="forbid")

    objective_id: str = Field(..., pattern=r"^[1-5]$")
    headline: str = Field(..., min_length=1)
    statistics: List[str] = Field(default_factory=list)
    validation_status: ResearchValidationStatus
    chart_ids: List[str] = Field(default_factory=list)


class OverviewSection(BaseModel):
    """Overview-page payload: KPI/context charts plus objective summary cards."""

    model_config = ConfigDict(extra="forbid")

    charts: List[ChartEnvelope] = Field(default_factory=list)
    summary_cards: List[ObjectiveSummaryCard] = Field(default_factory=list)

    @model_validator(mode="after")
    def _check_overview_chart_objectives(self) -> "OverviewSection":
        for chart in self.charts:
            if chart.objective_id != "0":
                raise ValueError(
                    f"overview chart '{chart.chart_id}' must use objective_id '0'"
                )
        return self


# -------------------------------------------------
# OBJECTIVE 4 — MODEL PERFORMANCE
# -------------------------------------------------
class ModelMetricRow(BaseModel):
    """One model's held-out performance for one outcome task."""

    model_config = ConfigDict(extra="forbid")

    model: AcademicModelName
    outcome: str = Field(
        ..., min_length=1, description="Task key, e.g. 'academic_performance_risk'."
    )
    split: str = Field(..., min_length=1, description="Evaluation split, e.g. 'held_out_test'.")
    accuracy: float = Field(..., ge=0.0, le=1.0)
    macro_f1: float = Field(..., ge=0.0, le=1.0)
    roc_curve_auc: float = Field(
        ..., ge=0.0, le=1.0, description="Area under the plotted macro-average ROC curve."
    )
    roc_curve_auc_definition_id: str = Field(
        ..., min_length=1, description="Explicit metric-definition identifier."
    )
    class_order: List[RiskClass] = Field(default_factory=canonical_risk_class_order)
    n: int = Field(..., gt=0)
    metric_definition_id: Optional[str] = None

    @model_validator(mode="after")
    def _check_class_order(self) -> "ModelMetricRow":
        assert_canonical_class_order(self.class_order)
        return self


# -------------------------------------------------
# OBJECTIVES 1–3 — CORRELATION + COEFFICIENTS
# -------------------------------------------------
class CorrelationCell(BaseModel):
    model_config = ConfigDict(extra="forbid")

    row_feature: str = Field(..., min_length=1)
    column_feature: str = Field(..., min_length=1)
    r: float = Field(..., ge=-1.0, le=1.0)
    p_value: Optional[float] = Field(None, ge=0.0, le=1.0)
    n: int = Field(..., gt=0)
    method: str = Field(..., min_length=1, description="e.g. 'pearson' or 'spearman'.")


class RegressionCoefficient(BaseModel):
    model_config = ConfigDict(extra="forbid")

    term: str = Field(..., min_length=1)
    coefficient: float
    ci_low: float
    ci_high: float
    p_value: float = Field(..., ge=0.0, le=1.0)
    se_type: Optional[str] = Field(None, description="e.g. 'classical' or 'HC3'.")
    model_id: str = Field(..., min_length=1)
    n: int = Field(..., gt=0)

    @model_validator(mode="after")
    def _check_interval(self) -> "RegressionCoefficient":
        if not self.ci_low <= self.coefficient <= self.ci_high:
            raise ValueError(
                f"coefficient {self.coefficient} must lie within its confidence "
                f"interval [{self.ci_low}, {self.ci_high}]"
            )
        return self


class ModerationCoefficient(BaseModel):
    """Objective 3 interaction term from the corrected final moderation model."""

    model_config = ConfigDict(extra="forbid")

    moderator: str = Field(..., min_length=1)
    interaction_beta: float
    robust_se: float = Field(..., ge=0.0, description="HC3 robust standard error.")
    ci_low: float
    ci_high: float
    p_value_raw: float = Field(..., ge=0.0, le=1.0)
    p_value_holm: float = Field(..., ge=0.0, le=1.0, description="Holm-adjusted p-value.")
    significant_after_adjustment: bool
    model_spec_id: str = Field(..., min_length=1)
    n: int = Field(..., gt=0)

    @model_validator(mode="after")
    def _check_moderation(self) -> "ModerationCoefficient":
        if not self.ci_low <= self.interaction_beta <= self.ci_high:
            raise ValueError(
                f"interaction_beta {self.interaction_beta} must lie within its "
                f"confidence interval [{self.ci_low}, {self.ci_high}]"
            )
        if self.p_value_holm < self.p_value_raw:
            raise ValueError(
                "p_value_holm must be greater than or equal to p_value_raw "
                "(Holm adjustment can only inflate p-values)"
            )
        is_significant = self.p_value_holm <= HOLM_SIGNIFICANCE_ALPHA
        if self.significant_after_adjustment != is_significant:
            raise ValueError(
                "significant_after_adjustment is inconsistent with p_value_holm "
                f"at alpha={HOLM_SIGNIFICANCE_ALPHA}"
            )
        return self


# -------------------------------------------------
# OBJECTIVE 4 — CONFUSION MATRIX + ROC
# -------------------------------------------------
class ConfusionMatrixCell(BaseModel):
    model_config = ConfigDict(extra="forbid")

    actual_class: RiskClass
    predicted_class: RiskClass
    count: int = Field(..., ge=0)


class ConfusionMatrix(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: AcademicModelName
    cells: List[ConfusionMatrixCell] = Field(..., min_length=1)
    class_order: List[RiskClass] = Field(default_factory=canonical_risk_class_order)
    total_observations: int = Field(..., gt=0)
    correct_predictions: int = Field(..., ge=0)
    accuracy: float = Field(..., ge=0.0, le=1.0)
    split: str = Field(..., min_length=1)
    n: int = Field(..., gt=0)
    model_id: Optional[str] = None

    @model_validator(mode="after")
    def _check_confusion_matrix(self) -> "ConfusionMatrix":
        assert_canonical_class_order(self.class_order)

        expected_pairs = {
            (actual.value, predicted.value)
            for actual in CANONICAL_RISK_CLASS_ORDER
            for predicted in CANONICAL_RISK_CLASS_ORDER
        }

        counts: Dict[Tuple[str, str], int] = {}
        total = 0
        diagonal = 0
        for cell in self.cells:
            key = (cell.actual_class.value, cell.predicted_class.value)
            if key in counts:
                raise ValueError(f"duplicate confusion-matrix cell for {key}")
            counts[key] = cell.count
            total += cell.count
            if cell.actual_class == cell.predicted_class:
                diagonal += cell.count

        missing = expected_pairs - set(counts)
        if missing:
            raise ValueError(
                f"confusion matrix must contain every class pair; missing {sorted(missing)}"
            )

        if total != self.total_observations:
            raise ValueError(
                f"confusion-matrix cells sum to {total}, but total_observations is "
                f"{self.total_observations}"
            )

        if self.total_observations != self.n:
            raise ValueError(
                f"total_observations ({self.total_observations}) must equal n ({self.n})"
            )

        if diagonal != self.correct_predictions:
            raise ValueError(
                f"confusion-matrix diagonal sums to {diagonal}, but correct_predictions "
                f"is {self.correct_predictions}"
            )

        expected_accuracy = self.correct_predictions / self.total_observations
        if abs(expected_accuracy - self.accuracy) > CONFUSION_MATRIX_ACCURACY_TOLERANCE:
            raise ValueError(
                f"accuracy {self.accuracy} does not match correct_predictions / "
                f"total_observations ({expected_accuracy})"
            )

        return self


class RocCurvePoint(BaseModel):
    model_config = ConfigDict(extra="forbid")

    fpr: float = Field(..., ge=0.0, le=1.0)
    tpr: float = Field(..., ge=0.0, le=1.0)


class RocCurve(BaseModel):
    model_config = ConfigDict(extra="forbid")

    model: AcademicModelName
    points: List[RocCurvePoint] = Field(..., min_length=2)
    area_under_macro_curve: float = Field(..., ge=0.0, le=1.0)
    roc_curve_auc_definition_id: str = Field(..., min_length=1)
    class_order: List[RiskClass] = Field(default_factory=canonical_risk_class_order)
    split: str = Field(..., min_length=1)
    n: int = Field(..., ge=0)
    model_id: Optional[str] = None

    @model_validator(mode="after")
    def _check_class_order(self) -> "RocCurve":
        assert_canonical_class_order(self.class_order)
        return self


# -------------------------------------------------
# OBJECTIVE 4 — SHAP
# -------------------------------------------------
class ShapFeature(BaseModel):
    model_config = ConfigDict(extra="forbid")

    feature_key: str = Field(..., min_length=1)
    feature_label: str = Field(..., min_length=1)
    feature_group: str = Field(..., min_length=1)
    mean_abs_shap: float = Field(..., ge=0.0)
    group_share_percent: Optional[float] = Field(
        None,
        ge=0.0,
        le=100.0,
        description=(
            "Share of summed absolute SHAP importance. NOT the share of model "
            "accuracy explained."
        ),
    )
    model_id: str = Field(..., min_length=1)
    split: str = Field(..., min_length=1)
    shap_method: str = Field(..., min_length=1)
    n: int = Field(..., gt=0)


class ShapImportance(BaseModel):
    """
    SHAP global importance. Cannot be ``validated`` until the exact model, run,
    evaluation split, class aggregation and feature-name mapping are confirmed.
    """

    model_config = ConfigDict(extra="forbid")

    items: List[ShapFeature] = Field(default_factory=list)
    validation_status: ResearchValidationStatus
    provenance_confirmed: bool = False
    provenance_notes: Optional[str] = None
    model_id: Optional[str] = None
    split: Optional[str] = None
    shap_method: Optional[str] = None
    n: Optional[int] = Field(None, gt=0)

    @model_validator(mode="after")
    def _check_provenance(self) -> "ShapImportance":
        if self.validation_status == ResearchValidationStatus.validated:
            missing = [
                name
                for name, value in (
                    ("provenance_confirmed", self.provenance_confirmed),
                    ("model_id", self.model_id),
                    ("split", self.split),
                    ("shap_method", self.shap_method),
                    ("n", self.n),
                )
                if not value
            ]
            if missing or not self.items:
                details = ", ".join(missing) if missing else "items"
                raise ValueError(
                    "SHAP importance cannot be marked 'validated' without confirmed "
                    f"provenance; missing/incomplete: {details}"
                )
        return self


# -------------------------------------------------
# FACTOR SCORES + INSTITUTIONAL SUPPORT
# -------------------------------------------------
class FactorScore(BaseModel):
    model_config = ConfigDict(extra="forbid")

    factor_key: str = Field(..., min_length=1)
    label: str = Field(..., min_length=1)
    mean: float
    sd: Optional[float] = Field(None, ge=0.0)
    ci_low: Optional[float] = None
    ci_high: Optional[float] = None
    n: int = Field(..., gt=0)
    score_direction: str = Field(
        ...,
        min_length=1,
        description="Coding direction; higher does not always mean 'better'.",
    )
    question_ids: List[str] = Field(default_factory=list)


class SupportMapping(BaseModel):
    """
    Evidence-to-support mapping for Objective 5. This is a proposed implication,
    never a tested intervention effect.
    """

    model_config = ConfigDict(extra="forbid")

    finding_id: str = Field(..., min_length=1)
    objective_id: str = Field(..., pattern=r"^[1-5]$")
    evidence_summary: str = Field(..., min_length=1)
    limitation: str = Field(..., min_length=1)
    potential_support_action: str = Field(..., min_length=1)
    is_intervention_effect_evaluated: Literal[False] = Field(
        default=False,
        description="Always False: this study did not evaluate intervention effects.",
    )


# -------------------------------------------------
# OBJECTIVE GROUPING + TOP-LEVEL RELEASE
# -------------------------------------------------
class ObjectiveResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    objective_id: str = Field(..., pattern=r"^[1-5]$")
    title: str = Field(..., min_length=1)
    summary_finding: Optional[str] = None
    validation_status: ResearchValidationStatus

    metric_rows: List[ModelMetricRow] = Field(default_factory=list)
    correlations: List[CorrelationCell] = Field(default_factory=list)
    regression_coefficients: List[RegressionCoefficient] = Field(default_factory=list)
    moderation_coefficients: List[ModerationCoefficient] = Field(default_factory=list)
    confusion_matrix: Optional[ConfusionMatrix] = None
    roc_curves: List[RocCurve] = Field(default_factory=list)
    shap_importance: Optional[ShapImportance] = None
    factor_scores: List[FactorScore] = Field(default_factory=list)
    support_mappings: List[SupportMapping] = Field(default_factory=list)
    charts: List[ChartEnvelope] = Field(default_factory=list)

    @model_validator(mode="after")
    def _check_comparable_metric_rows(self) -> "ObjectiveResult":
        assert_comparable_model_metrics(self.metric_rows)
        return self

    @model_validator(mode="after")
    def _check_chart_objectives(self) -> "ObjectiveResult":
        for chart in self.charts:
            if chart.objective_id != self.objective_id:
                raise ValueError(
                    f"chart '{chart.chart_id}' has objective_id '{chart.objective_id}' "
                    f"but is grouped under objective '{self.objective_id}'"
                )
        return self


class ResearchRelease(BaseModel):
    """
    Top-level aggregate-only research release payload, grouped by research objective.
    Keys of ``objectives`` are the objective identifiers '1'-'5'.
    """

    model_config = ConfigDict(extra="forbid")

    schema_version: str = Field(..., min_length=1, description="Contract version, e.g. '1.0'.")
    release: ResearchReleaseMetadata
    dataset: DatasetSummary
    risk_classes: List[RiskClass] = Field(default_factory=canonical_risk_class_order)
    metric_definitions: Dict[str, str] = Field(default_factory=dict)
    caveats: List[str] = Field(default_factory=list)
    overview: OverviewSection = Field(default_factory=OverviewSection)
    objectives: Dict[str, ObjectiveResult] = Field(default_factory=dict)

    @model_validator(mode="before")
    @classmethod
    def _reject_forbidden_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            assert_no_forbidden_fields(data)
        return data

    @model_validator(mode="after")
    def _check_risk_class_order(self) -> "ResearchRelease":
        assert_canonical_class_order(self.risk_classes)
        return self

    @model_validator(mode="after")
    def _check_objective_keys(self) -> "ResearchRelease":
        allowed = {"1", "2", "3", "4", "5"}
        unknown = sorted(set(self.objectives) - allowed)
        if unknown:
            raise ValueError(
                f"objectives may only be keyed '1'-'5'; received unexpected key(s) {unknown}"
            )
        for key, objective in self.objectives.items():
            if objective.objective_id != key:
                raise ValueError(
                    f"objective key '{key}' does not match its objective_id "
                    f"'{objective.objective_id}'"
                )
        return self


# -------------------------------------------------
# RELEASE SUMMARY (transport model for version listing)
# -------------------------------------------------
class ResearchReleaseSummary(BaseModel):
    """
    Lightweight metadata for one approved release, returned by the version-list
    endpoint. Carries no chart payload.
    """

    model_config = ConfigDict(extra="forbid")

    release_id: str = Field(..., min_length=1)
    display_label: str = Field(..., min_length=1)
    published_at: datetime
    schema_version: str = Field(..., min_length=1)
    source_identifier: Optional[str] = None
    source_analysis_version: Optional[str] = None
    validation_status: ResearchValidationStatus
    is_active: bool = Field(False, description="True for the release served by /latest.")
