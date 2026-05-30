"""Document: defaults, path_hash uniqueness, FK to Project."""

import pytest
from django.db import IntegrityError
from apps.documents.models import Document, DocumentType
from apps.projects.models import Project


@pytest.mark.django_db
def test_defaults():
    d = Document.objects.create(
        title="Note",
        path="/a",
        path_hash="hash1",
        document_type=DocumentType.NOTE,
    )
    assert d.summary == ""
    assert d.content_hash == ""
    assert d.tags == []
    assert d.metadata == {}
    assert d.project is None
    assert d.id is not None


@pytest.mark.django_db
def test_path_hash_is_unique():
    Document.objects.create(
        title="A",
        path="/a",
        path_hash="hashX",
        document_type=DocumentType.NOTE,
    )
    with pytest.raises(IntegrityError):
        Document.objects.create(
            title="B",
            path="/b",
            path_hash="hashX",
            document_type=DocumentType.NOTE,
        )


@pytest.mark.django_db
def test_fk_project_set_null():
    proj = Project.objects.create(name="C", slug="c-doc")
    d = Document.objects.create(
        title="x",
        path="/x",
        path_hash="hY",
        document_type=DocumentType.PDF,
        project=proj,
    )
    proj.delete()
    d.refresh_from_db()
    assert d.project is None


def test_document_type_choices():
    assert set(DocumentType.values) == {"note", "pdf", "docx", "markdown", "other"}
