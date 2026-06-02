"""GET /api/services/flaky/ — flaky-leaderboard endpoint."""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.services.models import ServiceCheck, ServiceStatus, ServiceType


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_flaky", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


def _check(svc: ServiceStatus, status: str) -> ServiceCheck:
    return ServiceCheck.objects.create(service=svc, status=status, latency_ms=10)


@pytest.mark.django_db
def test_flaky_endpoint_requires_auth():
    assert APIClient().get("/api/services/flaky/").status_code in (401, 403)


@pytest.mark.django_db
def test_flaky_orders_by_transitions_desc(client):
    """The service that flapped the most appears first."""
    pg = ServiceStatus.objects.create(
        name="PG", slug="pg", service_type=ServiceType.DATABASE
    )
    redis = ServiceStatus.objects.create(
        name="Redis", slug="redis", service_type=ServiceType.DATABASE
    )

    # PG: 3 transitions ok → down → ok → down (4 rows)
    _check(pg, "ok")
    _check(pg, "down")
    _check(pg, "ok")
    _check(pg, "down")
    # Redis: 1 transition ok → down (2 rows)
    _check(redis, "ok")
    _check(redis, "down")

    resp = client.get("/api/services/flaky/")
    assert resp.status_code == 200
    body = resp.json()
    slugs = [r["slug"] for r in body["results"]]
    assert slugs == ["pg", "redis"]
    pg_row = body["results"][0]
    assert pg_row["transitions"] == 3
    assert pg_row["checks"] == 4


@pytest.mark.django_db
def test_flaky_uptime_percentage(client):
    svc = ServiceStatus.objects.create(
        name="X", slug="x", service_type=ServiceType.DATABASE
    )
    _check(svc, "ok")
    _check(svc, "ok")
    _check(svc, "down")
    _check(svc, "ok")
    resp = client.get("/api/services/flaky/")
    row = resp.json()["results"][0]
    assert row["uptime_pct"] == 75.0


@pytest.mark.django_db
def test_flaky_omits_quiet_services_by_default(client):
    """A service with no checks in the window does not appear unless ?include_quiet=1."""
    quiet = ServiceStatus.objects.create(
        name="Quiet", slug="quiet", service_type=ServiceType.DATABASE
    )
    body = client.get("/api/services/flaky/").json()
    assert all(r["slug"] != quiet.slug for r in body["results"])

    body_with = client.get("/api/services/flaky/?include_quiet=1").json()
    assert any(r["slug"] == quiet.slug for r in body_with["results"])
