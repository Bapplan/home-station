"""KnowledgePage: defaults, path uniqueness, status choices, FK to Project."""

import pytest
from django.db import IntegrityError
from apps.knowledge.models import KnowledgePage, PageStatus
from apps.projects.models import Project


@pytest.mark.django_db
def test_defaults():
    p = KnowledgePage.objects.create(
        title="Architecture",
        slug="architecture",
        path="projects/c-app/ARCHITECTURE.md",
    )
    assert p.status == PageStatus.DRAFT
    assert p.frontmatter == {}
    assert p.tags == []
    assert p.content_hash == ""
    assert p.summary == ""
    assert p.project is None
    assert p.id is not None


@pytest.mark.django_db
def test_path_is_unique():
    KnowledgePage.objects.create(title="A", slug="a", path="same.md")
    with pytest.raises(IntegrityError):
        KnowledgePage.objects.create(title="B", slug="b", path="same.md")


@pytest.mark.django_db
def test_fk_project_set_null_on_delete():
    proj = Project.objects.create(name="C-App", slug="c-app")
    page = KnowledgePage.objects.create(title="x", slug="x", path="p.md", project=proj)
    proj.delete()
    page.refresh_from_db()
    assert page.project is None


def test_page_status_choices():
    assert set(PageStatus.values) == {
        "draft",
        "needs_review",
        "approved",
        "stale",
        "orphan",
    }
