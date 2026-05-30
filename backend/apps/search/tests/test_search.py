"""
/api/search/?q= — Postgres full-text across Project, KnowledgePage, Document.
"""
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model

from apps.projects.models import Project
from apps.knowledge.models import KnowledgePage
from apps.documents.models import Document, DocumentType


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_search", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_requires_auth():
    assert APIClient().get("/api/search/?q=x").status_code in (401, 403)


@pytest.mark.django_db
def test_empty_query_returns_empty_list(client):
    resp = client.get("/api/search/?q=")
    assert resp.status_code == 200
    assert resp.json() == []


@pytest.mark.django_db
def test_finds_project_by_description(client):
    Project.objects.create(name="C-App", slug="c-app",
                           description="mobile geofence demo")
    resp = client.get("/api/search/?q=geofence")
    data = resp.json()
    assert any(r["type"] == "project" and r["slug"] == "c-app" for r in data)


@pytest.mark.django_db
def test_finds_knowledge_page_by_summary(client):
    KnowledgePage.objects.create(
        title="QRIS notes", slug="qris", path="notes/qris.md",
        summary="payments and geofence handling")
    resp = client.get("/api/search/?q=geofence")
    data = resp.json()
    assert any(r["type"] == "knowledge_page" and r["title"] == "QRIS notes"
               for r in data)


@pytest.mark.django_db
def test_finds_document_by_title(client):
    Document.objects.create(
        title="Geofence spec", path="/x", path_hash="hX",
        document_type=DocumentType.MARKDOWN,
        summary="boundary logic")
    resp = client.get("/api/search/?q=geofence")
    data = resp.json()
    assert any(r["type"] == "document" and r["title"] == "Geofence spec"
               for r in data)


@pytest.mark.django_db
def test_returns_all_three_types_in_one_response(client):
    Project.objects.create(name="C-App", slug="c-app",
                           description="geofence demo")
    KnowledgePage.objects.create(title="QRIS notes", slug="qris",
                                 path="notes/qris.md",
                                 summary="payments and geofence")
    Document.objects.create(title="Geofence spec", path="/x", path_hash="hY",
                            document_type=DocumentType.MARKDOWN,
                            summary="boundary logic")
    resp = client.get("/api/search/?q=geofence")
    types = {r["type"] for r in resp.json()}
    assert types == {"project", "knowledge_page", "document"}
