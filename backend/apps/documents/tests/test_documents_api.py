"""Document list/retrieve endpoints."""
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.documents.models import Document, DocumentType


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_requires_auth():
    assert APIClient().get("/api/documents/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_documents(client):
    Document.objects.create(
        title="x", path="/x", path_hash="h",
        document_type=DocumentType.NOTE)
    resp = client.get("/api/documents/")
    assert resp.status_code == 200
