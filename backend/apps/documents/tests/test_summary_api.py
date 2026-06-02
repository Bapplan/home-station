"""GET /api/documents/summary/ — aggregate endpoint."""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.documents.models import Document, DocumentType
from apps.projects.models import Project


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_docs", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_summary_requires_auth():
    assert APIClient().get("/api/documents/summary/").status_code in (401, 403)


@pytest.mark.django_db
def test_summary_counts_by_type_sorted_desc(client):
    Document.objects.create(
        title="A", path="/a", path_hash="h1", document_type=DocumentType.NOTE
    )
    Document.objects.create(
        title="B", path="/b", path_hash="h2", document_type=DocumentType.NOTE
    )
    Document.objects.create(
        title="C", path="/c", path_hash="h3", document_type=DocumentType.PDF
    )

    body = client.get("/api/documents/summary/").json()
    assert body["total"] == 3
    # NOTE (2) sorts before PDF (1)
    assert body["by_type"][0] == {"type": "note", "count": 2}
    assert body["by_type"][1] == {"type": "pdf", "count": 1}


@pytest.mark.django_db
def test_summary_by_project_groups_by_fk(client):
    project = Project.objects.create(name="C-App", slug="c-app")
    Document.objects.create(
        title="A",
        path="/a",
        path_hash="h1",
        document_type=DocumentType.NOTE,
        project=project,
    )
    Document.objects.create(
        title="B",
        path="/b",
        path_hash="h2",
        document_type=DocumentType.NOTE,
        # no project → omitted from by_project
    )
    body = client.get("/api/documents/summary/").json()
    assert body["total"] == 2
    assert len(body["by_project"]) == 1
    assert body["by_project"][0]["count"] == 1


@pytest.mark.django_db
def test_summary_empty(client):
    body = client.get("/api/documents/summary/").json()
    assert body == {"total": 0, "by_type": [], "by_project": []}
