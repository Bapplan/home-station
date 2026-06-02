"""GET /api/dashboard/summary/ — single round-trip for home page cards."""

import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.projects.models import Project, ProjectStatus
from apps.tasks.models import ReviewItem, ReviewItemType, ReviewItemStatus
from apps.knowledge.models import KnowledgePage, PageStatus
from apps.services.models import ServiceStatus, ServiceType


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_dash", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_summary_requires_auth():
    assert APIClient().get("/api/dashboard/summary/").status_code in (401, 403)


@pytest.mark.django_db
def test_summary_counts_active_projects(client):
    Project.objects.create(name="A", slug="a", status=ProjectStatus.ACTIVE)
    Project.objects.create(name="B", slug="b", status=ProjectStatus.ARCHIVED)
    resp = client.get("/api/dashboard/summary/")
    assert resp.status_code == 200
    data = resp.json()
    assert data["active_projects"] == 1


@pytest.mark.django_db
def test_summary_counts_open_review_items(client):
    ReviewItem.objects.create(item_type=ReviewItemType.STALE_PAGE, title="o")
    closed = ReviewItem.objects.create(item_type=ReviewItemType.STALE_PAGE, title="c")
    closed.status = ReviewItemStatus.MERGED
    closed.save()
    resp = client.get("/api/dashboard/summary/")
    assert resp.json()["open_review_items"] == 1


@pytest.mark.django_db
def test_summary_counts_stale_pages(client):
    KnowledgePage.objects.create(
        title="s", slug="s", path="s.md", status=PageStatus.STALE
    )
    resp = client.get("/api/dashboard/summary/")
    assert resp.json()["wiki_stale"] == 1


@pytest.mark.django_db
def test_summary_lists_services(client):
    ServiceStatus.objects.create(
        name="PG", slug="pg", service_type=ServiceType.DATABASE
    )
    resp = client.get("/api/dashboard/summary/")
    services = resp.json()["services"]
    assert any(s["slug"] == "pg" for s in services)


# ─────────────────────────────────────────────
# D3 hero fields — added in redesign-spec PR2 (T12).
# These coexist with the legacy fields above so existing card consumers
# continue to work.
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_summary_includes_hero_keys(client):
    """The hero tile shape is stable even with no rows in any table."""
    data = client.get("/api/dashboard/summary/").json()
    assert set(data["hermes"].keys()) == {"state", "lastSeenAt"}
    assert set(data["services_summary"].keys()) == {"up", "total"}
    assert set(data["openReview"].keys()) == {"count"}
    assert set(data["todayCost"].keys()) == {"totalUsd", "spark"}
    assert len(data["todayCost"]["spark"]) == 24


@pytest.mark.django_db
def test_summary_services_summary_counts_up_vs_total(client):
    ServiceStatus.objects.create(
        name="A", slug="a", service_type=ServiceType.DATABASE, current_status="ok"
    )
    ServiceStatus.objects.create(
        name="B", slug="b", service_type=ServiceType.DATABASE, current_status="down"
    )
    summary = client.get("/api/dashboard/summary/").json()["services_summary"]
    assert summary == {"up": 1, "total": 2}


@pytest.mark.django_db
def test_summary_hermes_state_is_unknown_when_no_data(client, settings, tmp_path):
    """No ~/.hermes mount → state="unknown", not "down"."""
    settings.HERMES_DATA_PATH = str(tmp_path)
    hermes = client.get("/api/dashboard/summary/").json()["hermes"]
    assert hermes["state"] == "unknown"
    assert hermes["lastSeenAt"] is None


@pytest.mark.django_db
def test_summary_open_review_matches_legacy_field(client):
    ReviewItem.objects.create(item_type=ReviewItemType.STALE_PAGE, title="x")
    data = client.get("/api/dashboard/summary/").json()
    assert data["openReview"]["count"] == data["open_review_items"] == 1
