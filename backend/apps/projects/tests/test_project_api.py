"""Project read-only API + readiness/git-status actions."""

import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.projects.models import Project


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_requires_auth():
    assert APIClient().get("/api/projects/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_projects(client):
    Project.objects.create(name="C-App", slug="c-app")
    resp = client.get("/api/projects/")
    assert resp.status_code == 200
    body = resp.json()
    rows = body["results"] if isinstance(body, dict) and "results" in body else body
    assert any(r["slug"] == "c-app" for r in rows)


@pytest.mark.django_db
def test_retrieve_by_slug(client):
    Project.objects.create(name="C-App", slug="c-app")
    resp = client.get("/api/projects/c-app/")
    assert resp.status_code == 200
    assert resp.json()["slug"] == "c-app"


@pytest.mark.django_db
def test_readiness_action(client):
    Project.objects.create(name="C-App", slug="c-app", readiness_score=42)
    resp = client.get("/api/projects/c-app/readiness/")
    assert resp.status_code == 200
    assert resp.json() == {"slug": "c-app", "score": 42}


@pytest.mark.django_db
def test_git_status_action(client):
    Project.objects.create(
        name="C-App",
        slug="c-app",
        git_metadata={"branch": "main", "dirty": False},
    )
    resp = client.get("/api/projects/c-app/git-status/")
    assert resp.status_code == 200
    assert resp.json() == {"branch": "main", "dirty": False}
