"""
Core abstract models and shared enums.

BaseModel — UUID PK, created/updated timestamps, newest-first ordering.
Inherit on every concrete model so the API has stable, non-enumerable IDs.
"""

import uuid
from django.db import models


class BaseModel(models.Model):
    """Abstract base for all project models. Provides UUID PK and audit timestamps."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ["-created_at"]


class Priority(models.TextChoices):
    """Shared priority levels used across tasks, review items, and agents."""

    LOW = "low", "Low"
    NORMAL = "normal", "Normal"
    HIGH = "high", "High"
    URGENT = "urgent", "Urgent"
