"""
Auth gate — every MVP endpoint must require authentication.

Parametrized over a representative subset of endpoints across all apps.
If any view drops the default IsAuthenticated, this test catches it.
"""

import pytest
from rest_framework.test import APIClient


ENDPOINTS = [
    "/api/dashboard/summary/",
    "/api/projects/",
    "/api/knowledge/pages/",
    "/api/knowledge/health/",
    "/api/agents/",
    "/api/agents/sessions/",
    "/api/hermes/status/",
    "/api/hermes/sessions/",
    "/api/hermes/skills/",
    "/api/documents/",
    "/api/review-items/",
    "/api/services/",
    "/api/model-usage/",
    "/api/search/?q=x",
]


@pytest.mark.parametrize("url", ENDPOINTS)
@pytest.mark.django_db
def test_endpoint_requires_auth(url):
    """
    Verify that unauthenticated requests to all MVP endpoints are rejected.
    Returns 401/403 if auth gate works; returns 200 = regression.
    """
    resp = APIClient().get(url)
    assert resp.status_code in (
        401,
        403,
    ), f"{url} unexpectedly returned {resp.status_code} — auth gate broken?"
