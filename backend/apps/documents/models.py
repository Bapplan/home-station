"""Documents (notes, PDFs, etc.) — MVP stores metadata + short summary only."""

from django.db import models
from apps.core.models import BaseModel


# ─────────────────────────────────────────────
# Document Type Choices — supported file/document types
# ─────────────────────────────────────────────
class DocumentType(models.TextChoices):
    NOTE = "note", "Note"
    PDF = "pdf", "PDF"
    DOCX = "docx", "DOCX"
    MARKDOWN = "markdown", "Markdown"
    OTHER = "other", "Other"


# ─────────────────────────────────────────────
# Document Model — metadata record for an indexed document
# ─────────────────────────────────────────────
class Document(BaseModel):
    """
    Represents an indexed document (note, PDF, etc.).
    Stores only metadata and a short AI-generated summary — not full content.
    path_hash uniquely identifies a document by its filesystem path.
    """

    title = models.CharField(max_length=300)
    path = models.CharField(max_length=600)
    path_hash = models.CharField(max_length=64, unique=True)
    content_hash = models.CharField(max_length=64, blank=True)
    document_type = models.CharField(
        max_length=40,
        choices=DocumentType.choices,
    )
    summary = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    project = models.ForeignKey(
        "projects.Project",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="documents",
    )
    metadata = models.JSONField(default=dict, blank=True)
