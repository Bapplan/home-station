"""Project model: defaults, slug uniqueness, index, status enum."""

import pytest
from django.db import IntegrityError
from apps.projects.models import Project, ProjectStatus


@pytest.mark.django_db
def test_project_defaults():
    p = Project.objects.create(name="C-App", slug="c-app")
    assert p.status == ProjectStatus.ACTIVE
    assert p.readiness_score == 0
    assert p.stack == []
    assert p.tags == []
    assert p.git_metadata == {}
    assert p.description == ""
    assert p.local_path == ""
    assert p.id is not None  # UUID from BaseModel
    assert p.created_at is not None


@pytest.mark.django_db
def test_project_slug_is_unique():
    Project.objects.create(name="A", slug="dup")
    with pytest.raises(IntegrityError):
        Project.objects.create(name="B", slug="dup")


def test_project_status_choices():
    assert ProjectStatus.IDEA == "idea"
    assert ProjectStatus.ACTIVE == "active"
    assert ProjectStatus.PAUSED == "paused"
    assert ProjectStatus.ARCHIVED == "archived"
