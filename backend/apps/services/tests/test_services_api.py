"""ServiceStatus list/retrieve + /history/ endpoint."""

import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.services.models import ServiceStatus, ServiceCheck, ServiceType


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_requires_auth():
    assert APIClient().get("/api/services/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_services(client):
    ServiceStatus.objects.create(
        name="PG", slug="pg", service_type=ServiceType.DATABASE
    )
    resp = client.get("/api/services/")
    assert resp.status_code == 200


@pytest.mark.django_db
def test_history_returns_recent(client):
    svc = ServiceStatus.objects.create(
        name="PG", slug="pg", service_type=ServiceType.DATABASE
    )
    ServiceCheck.objects.create(service=svc, status="ok", latency_ms=2)
    ServiceCheck.objects.create(service=svc, status="ok", latency_ms=3)
    resp = client.get("/api/services/pg/history/")
    assert resp.status_code == 200
    rows = resp.json()
    assert len(rows) == 2
    # newest first
    assert rows[0]["latency_ms"] == 3
