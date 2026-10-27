# backend/tests/test_admin_research.py

"""
Phase 3A tests for the administrator-only research-results endpoints.

All tests are fully offline:
- the repository dependency is replaced via ``app.dependency_overrides``,
- ``require_admin`` is never overridden (it must keep enforcing admin access),
- no Supabase client, network, model training or database access is used.

Approved reference values below come from the specification / Phase 1 report;
they are NOT invented research results.

Run with the standard library:

    python -m unittest tests.test_admin_research
"""

import json
import os
import sys
import unittest
from pathlib import Path

# -------------------------------------------------
# Ensure backend root is on PYTHONPATH (matches existing test convention)
# -------------------------------------------------
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.append(str(BACKEND_ROOT))

from fastapi.testclient import TestClient  # noqa: E402

from core.auth_dependencies import require_auth  # noqa: E402
from main import app  # noqa: E402
from routers.research import (  # noqa: E402
    INVALID_PAYLOAD_DETAIL,
    NO_RELEASE_DETAIL,
    RELEASE_NOT_FOUND_DETAIL,
    STORAGE_DETAIL,
    get_research_repository,
)
from schemas.research import find_forbidden_fields  # noqa: E402
from services.research_service import (  # noqa: E402
    ResearchReleaseNotFound,
    ResearchStorageUnavailable,
    SupabaseResearchReleaseRepository,
    canonical_payload_bytes,
    compute_payload_sha256,
)

ADMIN_EMAIL = "admin@mha.test"
NON_ADMIN_EMAIL = "student@example.com"
LATEST_URL = "/admin/research/latest"
VERSIONS_URL = "/admin/research/versions"

# Approved reference values (spec section 7 / Phase 1 report)
CANONICAL_ORDER = ["Low Risk", "Moderate Risk", "High Risk"]
HYBRID_MATRIX = [[11, 6, 0], [5, 56, 3], [0, 2, 11]]
AUC_DEFINITION_ID = "area_under_plotted_macro_average_roc_curve"


def approved_metric_rows():
    return [
        {
            "model": "ANN",
            "outcome": "academic_performance_risk",
            "split": "held_out_test",
            "accuracy": 0.8085,
            "macro_f1": 0.7781,
            "roc_curve_auc": 0.947087,
            "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
            "class_order": list(CANONICAL_ORDER),
            "n": 94,
        },
        {
            "model": "XGBoost",
            "outcome": "academic_performance_risk",
            "split": "held_out_test",
            "accuracy": 0.8298,
            "macro_f1": 0.8085,
            "roc_curve_auc": 0.921667,
            "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
            "class_order": list(CANONICAL_ORDER),
            "n": 94,
        },
        {
            "model": "Hybrid ANN–XGBoost",
            "outcome": "academic_performance_risk",
            "split": "held_out_test",
            "accuracy": 0.8298,
            "macro_f1": 0.7855,
            "roc_curve_auc": 0.923343,
            "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
            "class_order": list(CANONICAL_ORDER),
            "n": 94,
        },
    ]


def approved_confusion_matrix():
    return {
        "model": "Hybrid ANN–XGBoost",
        "cells": [
            {
                "actual_class": CANONICAL_ORDER[row],
                "predicted_class": CANONICAL_ORDER[column],
                "count": HYBRID_MATRIX[row][column],
            }
            for row in range(3)
            for column in range(3)
        ],
        "class_order": list(CANONICAL_ORDER),
        "total_observations": 94,
        "correct_predictions": 78,
        "accuracy": 78 / 94,
        "split": "held_out_test",
        "n": 94,
    }


def approved_release_payload(release_id: str = "r2026-01-01-01") -> dict:
    """Aggregate-only payload built from approved reference values."""
    return {
        "schema_version": "1.0",
        "release": {
            "release_id": release_id,
            "display_label": "Final Chapter 5 analysis",
            "published_at": "2026-01-01T00:00:00Z",
            "source_identifier": "chapter5-final",
            "source_analysis_version": "abc123",
            "validation_status": "validated",
            "notes": [],
        },
        "dataset": {
            "unique_participants": 611,
            "assessment_sessions": 626,
            "question_count": 39,
            "likert_question_count": 36,
            "open_text_question_count": 3,
            "assessment_unit": "session/assessment records",
        },
        "risk_classes": list(CANONICAL_ORDER),
        "metric_definitions": {
            "roc_curve_auc": "area under the plotted macro-average ROC curve"
        },
        "caveats": ["Association is not causation."],
        "overview": {"charts": [], "summary_cards": []},
        "objectives": {
            "4": {
                "objective_id": "4",
                "title": "Hybrid predictive framework",
                "validation_status": "validated",
                "metric_rows": approved_metric_rows(),
                "confusion_matrix": approved_confusion_matrix(),
                "roc_curves": [
                    {
                        "model": "ANN",
                        "points": [{"fpr": 0.0, "tpr": 0.0}, {"fpr": 1.0, "tpr": 1.0}],
                        "area_under_macro_curve": 0.947087,
                        "roc_curve_auc_definition_id": AUC_DEFINITION_ID,
                        "class_order": list(CANONICAL_ORDER),
                        "split": "held_out_test",
                        "n": 94,
                    }
                ],
                "shap_importance": {
                    "items": [],
                    "validation_status": "pending",
                    "provenance_notes": "Model/run/split not yet confirmed.",
                },
                "factor_scores": [],
                "support_mappings": [],
                "charts": [],
            }
        },
    }


def release_row(
    payload=None,
    *,
    release_id="r2026-01-01-01",
    status="published",
    is_active=True,
    db_validation_status=None,
    payload_sha256=None,
):
    """
    Build a repository row shaped like a ``research_releases`` record.

    By default the database ``validation_status`` column mirrors the payload's
    ``release.validation_status`` and ``payload_sha256`` is the real canonical
    hash of the payload, so the row is internally consistent. Pass
    ``db_validation_status`` / ``payload_sha256`` to deliberately break that
    consistency in tests.
    """
    if payload is None:
        payload = approved_release_payload(release_id)

    if db_validation_status is None:
        try:
            db_validation_status = payload["release"]["validation_status"]
        except (TypeError, KeyError):
            db_validation_status = "validated"

    if payload_sha256 is None:
        payload_sha256 = (
            compute_payload_sha256(payload) if isinstance(payload, dict) else "0" * 64
        )

    return {
        "release_id": release_id,
        "publication_status": status,
        "validation_status": db_validation_status,
        "is_active": is_active,
        "published_at": "2026-01-01T00:00:00Z",
        "payload_sha256": payload_sha256,
        "payload": payload,
    }


class StubResearchRepository:
    """In-memory stand-in for the Supabase repository (no I/O)."""

    def __init__(self, *, active=None, by_id=None, all_rows=None):
        self._active = active
        self._by_id = by_id or {}
        self._all = all_rows or []

    def get_active_release(self):
        return self._active

    def get_release(self, release_id):
        return self._by_id.get(release_id)

    def list_releases(self):
        return list(self._all)


class BrokenResearchRepository:
    def get_active_release(self):
        raise ResearchStorageUnavailable("service_role_key=DO_NOT_LEAK")

    def get_release(self, release_id):
        raise ResearchStorageUnavailable("service_role_key=DO_NOT_LEAK")

    def list_releases(self):
        raise ResearchStorageUnavailable("service_role_key=DO_NOT_LEAK")


class ExplodingResearchRepository:
    def get_active_release(self):
        raise RuntimeError("internal stack trace DO_NOT_LEAK")

    def get_release(self, release_id):
        raise RuntimeError("internal stack trace DO_NOT_LEAK")

    def list_releases(self):
        raise RuntimeError("internal stack trace DO_NOT_LEAK")


class ResearchEndpointTestCase(unittest.TestCase):
    """Shared setup: admin env + dependency-override hygiene."""

    def setUp(self):
        self._original_admin_emails = os.environ.get("ADMIN_EMAILS")
        os.environ["ADMIN_EMAILS"] = ADMIN_EMAIL
        self.client = TestClient(app)
        self.addCleanup(app.dependency_overrides.clear)
        self.addCleanup(self._restore_env)

    def _restore_env(self):
        if self._original_admin_emails is None:
            os.environ.pop("ADMIN_EMAILS", None)
        else:
            os.environ["ADMIN_EMAILS"] = self._original_admin_emails

    def authenticate_as(self, email: str) -> None:
        """Override only require_auth; require_admin still runs for real."""
        app.dependency_overrides[require_auth] = lambda: {"id": "test-user", "email": email}

    def use_repository(self, repository) -> None:
        app.dependency_overrides[get_research_repository] = lambda: repository

    def authenticate_admin(self) -> None:
        self.authenticate_as(ADMIN_EMAIL)


# -------------------------------------------------
# Authorization
# -------------------------------------------------
class TestResearchAuthorization(ResearchEndpointTestCase):
    def test_latest_without_token_returns_401(self):
        response = self.client.get(LATEST_URL)
        self.assertEqual(response.status_code, 401)
        self.assertIn("Bearer", response.json()["detail"])

    def test_versions_without_token_returns_401(self):
        response = self.client.get(VERSIONS_URL)
        self.assertEqual(response.status_code, 401)

    def test_version_by_id_without_token_returns_401(self):
        response = self.client.get(f"{VERSIONS_URL}/r2026-01-01-01")
        self.assertEqual(response.status_code, 401)

    def test_authenticated_non_admin_returns_403(self):
        self.authenticate_as(NON_ADMIN_EMAIL)
        self.use_repository(StubResearchRepository(active=release_row()))
        response = self.client.get(LATEST_URL)
        self.assertEqual(response.status_code, 403)
        self.assertNotIn(ADMIN_EMAIL, response.text)

    def test_no_admin_accounts_configured_returns_403(self):
        os.environ.pop("ADMIN_EMAILS", None)
        self.authenticate_as(ADMIN_EMAIL)
        self.use_repository(StubResearchRepository(active=release_row()))
        response = self.client.get(LATEST_URL)
        self.assertEqual(response.status_code, 403)

    def test_admin_can_retrieve_latest_release(self):
        self.authenticate_admin()
        self.use_repository(StubResearchRepository(active=release_row()))
        response = self.client.get(LATEST_URL)
        self.assertEqual(response.status_code, 200)


# -------------------------------------------------
# Latest release
# -------------------------------------------------
class TestResearchLatest(ResearchEndpointTestCase):
    def _get(self):
        self.authenticate_admin()
        return self.client.get(LATEST_URL)

    def test_no_published_release_returns_404(self):
        self.use_repository(StubResearchRepository(active=None))
        response = self._get()
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], NO_RELEASE_DETAIL)

    def test_unpublished_release_is_not_returned(self):
        self.use_repository(
            StubResearchRepository(active=release_row(status="draft", is_active=False))
        )
        response = self._get()
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], NO_RELEASE_DETAIL)

    def test_approved_metrics_and_sample_sizes_preserved(self):
        self.use_repository(StubResearchRepository(active=release_row()))
        response = self._get()
        self.assertEqual(response.status_code, 200)
        body = response.json()

        dataset = body["dataset"]
        self.assertEqual(dataset["unique_participants"], 611)
        self.assertEqual(dataset["assessment_sessions"], 626)
        self.assertEqual(dataset["assessment_unit"], "session/assessment records")
        self.assertEqual(
            dataset["likert_question_count"] + dataset["open_text_question_count"],
            dataset["question_count"],
        )

        objective = body["objectives"]["4"]
        rows = {row["model"]: row for row in objective["metric_rows"]}
        self.assertAlmostEqual(rows["ANN"]["accuracy"], 0.8085, places=6)
        self.assertAlmostEqual(rows["ANN"]["roc_curve_auc"], 0.947087, places=6)
        self.assertAlmostEqual(rows["XGBoost"]["macro_f1"], 0.8085, places=6)
        self.assertAlmostEqual(rows["XGBoost"]["roc_curve_auc"], 0.921667, places=6)
        self.assertAlmostEqual(rows["Hybrid ANN–XGBoost"]["accuracy"], 0.8298, places=6)
        self.assertAlmostEqual(rows["Hybrid ANN–XGBoost"]["macro_f1"], 0.7855, places=6)
        self.assertAlmostEqual(
            rows["Hybrid ANN–XGBoost"]["roc_curve_auc"], 0.923343, places=6
        )
        for row in rows.values():
            self.assertEqual(row["n"], 94)
            self.assertEqual(row["split"], "held_out_test")
            self.assertEqual(row["outcome"], "academic_performance_risk")
            self.assertEqual(
                row["roc_curve_auc_definition_id"], AUC_DEFINITION_ID
            )

        matrix = objective["confusion_matrix"]
        counts = matrix["cells"]
        self.assertEqual(sum(cell["count"] for cell in counts), 94)
        self.assertEqual(
            sum(cell["count"] for cell in counts if cell["actual_class"] == cell["predicted_class"]),
            78,
        )
        self.assertAlmostEqual(matrix["accuracy"], 78 / 94, places=9)
        self.assertEqual(matrix["class_order"], CANONICAL_ORDER)

        # SHAP must still be reported as pending, never as a validated payload.
        self.assertEqual(objective["shap_importance"]["validation_status"], "pending")

    def test_response_contains_no_forbidden_identifying_fields(self):
        self.use_repository(StubResearchRepository(active=release_row()))
        response = self._get()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(find_forbidden_fields(response.json()), [])

    def test_invalid_stored_payload_returns_502(self):
        payload = approved_release_payload()
        payload["dataset"]["question_count"] = 40  # 36 + 3 != 40
        self.use_repository(StubResearchRepository(active=release_row(payload)))
        response = self._get()
        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json()["detail"], INVALID_PAYLOAD_DETAIL)

    def test_payload_with_forbidden_field_returns_502(self):
        payload = approved_release_payload()
        payload["metric_definitions"]["student_id"] = "leak"
        self.use_repository(StubResearchRepository(active=release_row(payload)))
        response = self._get()
        self.assertEqual(response.status_code, 502)

    def test_non_object_payload_returns_502(self):
        self.use_repository(
            StubResearchRepository(
                active={
                    "release_id": "r2026-01-01-01",
                    "publication_status": "published",
                    "is_active": True,
                    "published_at": "2026-01-01T00:00:00Z",
                    "payload_sha256": "0" * 64,
                    "payload": "not-an-object",
                }
            )
        )
        response = self._get()
        self.assertEqual(response.status_code, 502)


# -------------------------------------------------
# Publication / validation gate (Phase 3B.1)
# -------------------------------------------------
class TestPublicationValidationGate(ResearchEndpointTestCase):
    """A release is served only when published AND overall-validated."""

    def _latest(self, repository):
        self.authenticate_admin()
        self.use_repository(repository)
        return self.client.get(LATEST_URL)

    def test_published_release_with_pending_status_is_rejected(self):
        payload = approved_release_payload()
        payload["release"]["validation_status"] = "pending"
        response = self._latest(StubResearchRepository(active=release_row(payload)))
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], NO_RELEASE_DETAIL)

    def test_published_release_with_conditional_status_is_rejected(self):
        payload = approved_release_payload()
        payload["release"]["validation_status"] = "conditional"
        response = self._latest(StubResearchRepository(active=release_row(payload)))
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], NO_RELEASE_DETAIL)

    def test_database_and_payload_status_disagreement_is_rejected(self):
        # Payload says 'validated' but the database column says 'pending'.
        row = release_row(approved_release_payload(), db_validation_status="pending")
        response = self._latest(StubResearchRepository(active=row))
        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json()["detail"], INVALID_PAYLOAD_DETAIL)

    def test_validated_release_accepted_when_statuses_agree(self):
        response = self._latest(StubResearchRepository(active=release_row()))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["release"]["validation_status"], "validated")

    def test_incorrect_payload_hash_is_rejected(self):
        row = release_row(payload_sha256="f" * 64)
        response = self._latest(StubResearchRepository(active=row))
        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json()["detail"], INVALID_PAYLOAD_DETAIL)

    def test_matching_payload_hash_is_accepted(self):
        payload = approved_release_payload()
        row = release_row(payload, payload_sha256=compute_payload_sha256(payload))
        response = self._latest(StubResearchRepository(active=row))
        self.assertEqual(response.status_code, 200)

    def test_pending_version_lookup_is_reported_as_not_found(self):
        payload = approved_release_payload(release_id="r-pending")
        payload["release"]["validation_status"] = "pending"
        self.authenticate_admin()
        self.use_repository(
            StubResearchRepository(
                by_id={"r-pending": release_row(payload, release_id="r-pending")}
            )
        )
        response = self.client.get(f"{VERSIONS_URL}/r-pending")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], RELEASE_NOT_FOUND_DETAIL)

    def test_pending_individual_charts_stay_distinguishable(self):
        # Release-level status is 'validated'; one overview chart is 'pending'.
        payload = approved_release_payload()
        payload["overview"]["charts"] = [
            {
                "chart_id": "O0-01",
                "objective_id": "0",
                "chart_type": "bar",
                "title": "Risk-class distribution",
                "validation_status": "pending",
                "sample_size": 611,
                "metric_definition_id": "risk_class_distribution",
                "data": None,  # non-publishable charts must carry no payload
            }
        ]
        response = self._latest(StubResearchRepository(active=release_row(payload)))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        # Release-level remains validated...
        self.assertEqual(body["release"]["validation_status"], "validated")
        # ...while the individual chart keeps its own pending status.
        charts = {chart["chart_id"]: chart for chart in body["overview"]["charts"]}
        self.assertEqual(charts["O0-01"]["validation_status"], "pending")

    def test_listing_excludes_unvalidated_published_release(self):
        payload = approved_release_payload(release_id="r-pending")
        payload["release"]["validation_status"] = "pending"
        self.authenticate_admin()
        self.use_repository(
            StubResearchRepository(
                all_rows=[
                    release_row(release_id="r2026-01-01-01", is_active=True),
                    release_row(
                        payload, release_id="r-pending", is_active=False
                    ),
                ]
            )
        )
        response = self.client.get(VERSIONS_URL)
        self.assertEqual(response.status_code, 200)
        ids = [item["release_id"] for item in response.json()]
        self.assertEqual(ids, ["r2026-01-01-01"])


# -------------------------------------------------
# Payload-hash canonicalization (OFFLINE ONLY)
# -------------------------------------------------
class TestPayloadHashCanonicalization(unittest.TestCase):
    """
    OFFLINE tests for the canonical payload hashing helper.

    IMPORTANT: these tests do NOT exercise PostgreSQL. They model Python's own
    JSON encode/decode boundary (the same JSON-text boundary PostgREST exposes)
    and the fact that a float's re-serialization depends only on its decoded
    value. PostgreSQL's binary ``jsonb`` normalization is NOT verified here, so
    these results must not be presented as proof of live jsonb behaviour.
    """

    def _representative_payload(self):
        """Approved reference values plus representative JSON value types."""
        payload = approved_release_payload()
        payload["metric_definitions"].update(
            {
                # high-precision float, small p-value in scientific notation,
                # negative value, unicode text, bool/null/int, nested structures
                "high_precision": 0.8297872340425532,
                "p_value": 1e-05,
                "tiny_p": 3.4e-17,
                "negative": -0.7123456789012345,
                "unicode_label": "Hybrid ANN–XGBoost (µ, ≤, ≥)",
                "flag": True,
                "missing": None,
                "count": 611,
                "nested": {"a": [1, 2.5, None, False], "b": {"c": "x"}},
            }
        )
        return payload

    def test_hash_matches_stored_format_constraint(self):
        # The migration requires ^[0-9a-f]{64}$ — the helper must produce that.
        digest = compute_payload_sha256(approved_release_payload())
        self.assertRegex(digest, r"^[0-9a-f]{64}$")

    def test_hash_is_independent_of_key_order(self):
        first = {"b": 1, "a": {"y": 2, "x": 3}}
        second = {"a": {"x": 3, "y": 2}, "b": 1}
        self.assertEqual(
            compute_payload_sha256(first), compute_payload_sha256(second)
        )

    def test_hash_survives_json_text_round_trip(self):
        payload = self._representative_payload()
        # Python -> JSON text (as stored/transported) -> Python.
        restored = json.loads(json.dumps(payload))
        self.assertEqual(
            compute_payload_sha256(payload), compute_payload_sha256(restored)
        )

    def test_numeric_text_reformatting_does_not_change_hash(self):
        # A number stored as jsonb may be re-emitted either as an exponent form
        # or a plain decimal; both decode to the same float, and re-serialization
        # depends only on that decoded value.
        exponent_form = {"auc": 0.947087, "p": 1e-05}
        decimal_form = json.loads('{"auc":0.947087,"p":0.00001}')
        self.assertEqual(exponent_form["p"], decimal_form["p"])
        self.assertEqual(
            canonical_payload_bytes(exponent_form),
            canonical_payload_bytes(decimal_form),
        )
        self.assertEqual(
            compute_payload_sha256(exponent_form),
            compute_payload_sha256(decimal_form),
        )

    def test_non_finite_floats_are_rejected(self):
        with self.assertRaises(ValueError):
            compute_payload_sha256({"bad": float("nan")})
        with self.assertRaises(ValueError):
            compute_payload_sha256({"bad": float("inf")})


# -------------------------------------------------
# Version listing / retrieval
# -------------------------------------------------
class TestResearchVersions(ResearchEndpointTestCase):
    def test_versions_returns_approved_only(self):
        self.authenticate_admin()
        self.use_repository(
            StubResearchRepository(
                all_rows=[
                    release_row(release_id="r2026-01-01-01", status="published", is_active=True),
                    release_row(release_id="r2025-06-01-01", status="draft", is_active=False),
                ]
            )
        )
        response = self.client.get(VERSIONS_URL)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(len(body), 1)
        self.assertEqual(body[0]["release_id"], "r2026-01-01-01")
        self.assertTrue(body[0]["is_active"])
        self.assertNotIn("payload", body[0])

    def test_versions_skips_invalid_payload(self):
        self.authenticate_admin()
        invalid = approved_release_payload(release_id="r-bad")
        invalid["dataset"]["question_count"] = 99
        self.use_repository(
            StubResearchRepository(
                all_rows=[
                    release_row(release_id="r2026-01-01-01", is_active=True),
                    release_row(payload=invalid, release_id="r-bad", is_active=False),
                ]
            )
        )
        response = self.client.get(VERSIONS_URL)
        self.assertEqual(response.status_code, 200)
        ids = [item["release_id"] for item in response.json()]
        self.assertEqual(ids, ["r2026-01-01-01"])

    def test_versions_without_releases_returns_empty_list(self):
        self.authenticate_admin()
        self.use_repository(StubResearchRepository(all_rows=[]))
        response = self.client.get(VERSIONS_URL)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])

    def test_versions_returns_503_on_storage_failure(self):
        self.authenticate_admin()
        self.use_repository(BrokenResearchRepository())
        response = self.client.get(VERSIONS_URL)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"], STORAGE_DETAIL)

    def test_get_version_returns_release(self):
        self.authenticate_admin()
        self.use_repository(
            StubResearchRepository(by_id={"r2026-01-01-01": release_row()})
        )
        response = self.client.get(f"{VERSIONS_URL}/r2026-01-01-01")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["release"]["release_id"], "r2026-01-01-01")

    def test_nonexistent_version_returns_404(self):
        self.authenticate_admin()
        self.use_repository(StubResearchRepository(by_id={}))
        response = self.client.get(f"{VERSIONS_URL}/does-not-exist")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], RELEASE_NOT_FOUND_DETAIL)

    def test_unpublished_version_returns_404(self):
        self.authenticate_admin()
        self.use_repository(
            StubResearchRepository(
                by_id={"r-draft": release_row(release_id="r-draft", status="draft", is_active=False)}
            )
        )
        response = self.client.get(f"{VERSIONS_URL}/r-draft")
        self.assertEqual(response.status_code, 404)
        # Draft existence must not be distinguishable from "missing".
        self.assertEqual(response.json()["detail"], RELEASE_NOT_FOUND_DETAIL)

    def test_mismatched_payload_release_id_returns_502(self):
        self.authenticate_admin()
        self.use_repository(
            StubResearchRepository(
                by_id={
                    "r-requested": release_row(
                        payload=approved_release_payload(release_id="r-other"),
                        release_id="r-requested",
                    )
                }
            )
        )
        response = self.client.get(f"{VERSIONS_URL}/r-requested")
        self.assertEqual(response.status_code, 502)
        self.assertEqual(response.json()["detail"], INVALID_PAYLOAD_DETAIL)


# -------------------------------------------------
# Safe error handling
# -------------------------------------------------
class TestResearchErrorSafety(ResearchEndpointTestCase):
    def test_storage_failure_returns_503_without_internals(self):
        self.authenticate_admin()
        self.use_repository(BrokenResearchRepository())
        response = self.client.get(LATEST_URL)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"], STORAGE_DETAIL)
        self.assertNotIn("DO_NOT_LEAK", response.text)
        self.assertNotIn("service_role", response.text.lower())

    def test_unexpected_error_returns_500_without_internals(self):
        self.authenticate_admin()
        self.use_repository(ExplodingResearchRepository())
        safe_client = TestClient(app, raise_server_exceptions=False)
        response = safe_client.get(LATEST_URL)
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("DO_NOT_LEAK", response.text)
        self.assertNotIn("Traceback", response.text)

    def test_blank_release_id_returns_404(self):
        self.authenticate_admin()
        self.use_repository(StubResearchRepository(by_id={}))
        response = self.client.get(f"{VERSIONS_URL}/%20")
        self.assertEqual(response.status_code, 404)


# -------------------------------------------------
# Repository behaviour (no network)
# -------------------------------------------------
class _FakeResponse:
    def __init__(self, data):
        self.data = data


class _FakeQuery:
    def __init__(self, data):
        self._data = data
        self.filters = []

    def select(self, columns):
        self.filters.append(("select", columns))
        return self

    def eq(self, column, value):
        self.filters.append(("eq", column, value))
        return self

    def order(self, column, desc=False):
        self.filters.append(("order", column, desc))
        return self

    def limit(self, count):
        self.filters.append(("limit", count))
        return self

    def execute(self):
        return _FakeResponse(self._data)


class _FakeClient:
    def __init__(self, rows):
        self.rows = rows
        self.tables = []

    def table(self, name):
        self.tables.append(name)
        return _FakeQuery(self.rows)


class _ExplodingClient:
    def table(self, name):
        raise RuntimeError("password=DO_NOT_LEAK")


class TestSupabaseResearchRepository(unittest.TestCase):
    def test_construction_performs_no_io(self):
        calls = []
        SupabaseResearchReleaseRepository(client_factory=lambda: calls.append(1))
        self.assertEqual(calls, [])

    def test_queries_only_on_first_use(self):
        calls = []
        client = _FakeClient(rows=[])

        def factory():
            calls.append(1)
            return client

        repository = SupabaseResearchReleaseRepository(client_factory=factory)
        self.assertEqual(calls, [])
        self.assertIsNone(repository.get_active_release())
        self.assertEqual(calls, [1])
        self.assertEqual(client.tables, ["research_releases"])

    def test_storage_failure_is_wrapped_without_leaking_details(self):
        repository = SupabaseResearchReleaseRepository(client_factory=_ExplodingClient)
        with self.assertRaises(ResearchStorageUnavailable) as ctx:
            repository.get_active_release()
        self.assertNotIn("DO_NOT_LEAK", str(ctx.exception))


# -------------------------------------------------
# Route hygiene
# -------------------------------------------------
class TestRouteRegistration(unittest.TestCase):
    def test_research_routes_registered_without_shadowing_analytics(self):
        paths = {route.path for route in app.routes}
        self.assertIn("/admin/research/latest", paths)
        self.assertIn("/admin/research/versions", paths)
        self.assertIn("/admin/research/versions/{release_id}", paths)
        # Existing operational analytics route must remain present and separate.
        self.assertIn("/admin/analytics", paths)

    def test_research_router_does_not_own_operational_analytics(self):
        from routers.research import router as research_router

        research_paths = {route.path for route in research_router.routes}
        self.assertNotIn("/admin/analytics", research_paths)


class TestServiceErrors(unittest.TestCase):
    def test_not_found_error_type_exists(self):
        self.assertTrue(issubclass(ResearchReleaseNotFound, Exception))


if __name__ == "__main__":
    unittest.main()
