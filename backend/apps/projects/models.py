"""Project registry — one row per dev project the dashboard tracks."""

from django.db import models
from apps.core.models import BaseModel


# ─────────────────────────────────────────────
# Status Enum — lifecycle states for a project
# ─────────────────────────────────────────────


class ProjectStatus(models.TextChoices):
    """Lifecycle state of a tracked project."""

    IDEA = "idea", "Idea"
    ACTIVE = "active", "Active"
    PAUSED = "paused", "Paused"
    ARCHIVED = "archived", "Archived"


# ─────────────────────────────────────────────
# Project — core registry model
# ─────────────────────────────────────────────


class Project(BaseModel):
    """
    Represents a single dev project tracked by the home-station dashboard.

    Stores metadata (name, slug, status, stack) plus optional pointers to
    local paths, wiki, and git repo. JSON fields keep schema flexible while
    relational queries stay fast via the composite index on status + activity.
    """

    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    status = models.CharField(
        max_length=40,
        choices=ProjectStatus.choices,
        default=ProjectStatus.ACTIVE,
    )

    # ── Path / URL pointers ──────────────────────────────────────────────────
    local_path = models.CharField(max_length=500, blank=True)
    wiki_path = models.CharField(max_length=500, blank=True)
    repo_url = models.URLField(blank=True)

    # ── Flexible JSON metadata ───────────────────────────────────────────────
    stack = models.JSONField(default=list, blank=True)
    tags = models.JSONField(default=list, blank=True)
    git_metadata = models.JSONField(default=dict, blank=True)

    # ── Scoring / activity ───────────────────────────────────────────────────
    readiness_score = models.PositiveSmallIntegerField(default=0)
    last_activity_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [models.Index(fields=["status", "last_activity_at"])]
