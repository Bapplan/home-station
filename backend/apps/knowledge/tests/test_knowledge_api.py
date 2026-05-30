"""KnowledgePage list/retrieve + /health/ aggregation endpoint."""

import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.knowledge.models import KnowledgePage, PageStatus


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u2", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_requires_auth():
    assert APIClient().get("/api/knowledge/pages/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_pages(client):
    KnowledgePage.objects.create(title="A", slug="a", path="a.md")
    resp = client.get("/api/knowledge/pages/")
    assert resp.status_code == 200


@pytest.mark.django_db
def test_health_aggregates(client):
    KnowledgePage.objects.create(
        title="ok",
        slug="ok",
        path="ok.md",
        frontmatter={"title": "ok"},
        status=PageStatus.APPROVED,
    )
    KnowledgePage.objects.create(
        title="no_fm",
        slug="no-fm",
        path="no-fm.md",
        frontmatter={},
        status=PageStatus.DRAFT,
    )
    KnowledgePage.objects.create(
        title="stale",
        slug="stale",
        path="stale.md",
        frontmatter={"title": "s"},
        status=PageStatus.STALE,
    )
    resp = client.get("/api/knowledge/health/")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 3
    assert data["missing_frontmatter"] == 1
    assert data["stale"] == 1
    assert data["orphan"] == 0
    assert data["draft"] == 1
