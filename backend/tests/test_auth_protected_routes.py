# backend/tests/test_auth_protected_routes.py

import sys
from pathlib import Path

# -------------------------------------------------
# Ensure backend root is on PYTHONPATH
# -------------------------------------------------
BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.append(str(BACKEND_ROOT))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# 🔴 Replace with a REAL access token before running
VALID_TOKEN = "PASTE_REAL_ACCESS_TOKEN_HERE"


def test_me_without_token():
    response = client.get("/auth/me")
    assert response.status_code == 401
    assert "Bearer" in response.json()["detail"]


def test_me_with_invalid_token():
    response = client.get(
        "/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert response.status_code == 401


def test_me_with_valid_token():
    response = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {VALID_TOKEN}"},
    )
    assert response.status_code == 200
    body = response.json()
    assert "id" in body
    assert "email" in body
