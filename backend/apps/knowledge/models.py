"""Indexed metadata for one markdown page in the Knowledge Vault."""

from django.db import models
from apps.core.models import BaseModel


# ─────────────────────────────────────────────
# Status Choices — lifecycle states for a knowledge page
# ─────────────────────────────────────────────


class PageStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    NEEDS_REVIEW = "needs_review", "Needs review"
    APPROVED = "approved", "Approved"
    STALE = "stale", "Stale"
    ORPHAN = "orphan", "Orphan"


# ─────────────────────────────────────────────
# KnowledgePage — represents one indexed markdown file
# ─────────────────────────────────────────────


class KnowledgePage(BaseModel):
    """
    Stores metadata and content summary for a single markdown page
    in the Knowledge Vault. The `path` field is unique and serves as
    the canonical identifier for a file on disk.
    """

    title = models.CharField(max_length=200)
    slug = models.SlugField()
    path = models.CharField(max_length=600, unique=True)

    # Optional link to a project; nulled out if project is deleted
    project = models.ForeignKey(
        "projects.Project",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="pages",
    )

    # Parsed frontmatter key/value pairs from the markdown file
    frontmatter = models.JSONField(default=dict, blank=True)

    # Human-readable summary extracted or generated from content
    summary = models.TextField(blank=True)

    # List of tag strings parsed from frontmatter or content
    tags = models.JSONField(default=list, blank=True)

    # Lifecycle status of this page
    status = models.CharField(
        max_length=40,
        choices=PageStatus.choices,
        default=PageStatus.DRAFT,
    )

    # SHA-256 (or similar) hash of raw file content for change detection
    content_hash = models.CharField(max_length=64, blank=True)

    # Timestamps tracking indexing and source file modification
    last_indexed_at = models.DateTimeField(null=True, blank=True)
    file_modified_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["last_indexed_at"]),
        ]
