"""
Current service status (one row per service) + append-only check history.

ServiceCheck is a thin time-series row written by check_services. Splitting
status from history lets the dashboard show 'now' cheaply while keeping
trend data for flakiness analysis.
"""

from django.db import models
from apps.core.models import BaseModel


# ─────────────────────────────────────────────
# Service type choices — enumerates all monitored service categories
# ─────────────────────────────────────────────


class ServiceType(models.TextChoices):
    HTTP = "http", "HTTP endpoint"
    DOCKER = "docker", "Docker container"
    DATABASE = "database", "Database"
    PROCESS = "process", "Process"
    FILE_PATH = "file_path", "File path"


# ─────────────────────────────────────────────
# ServiceStatus — one row per service, updated in place on each check
# ─────────────────────────────────────────────


class ServiceStatus(BaseModel):
    """Tracks the current known status of a single monitored service."""

    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    service_type = models.CharField(max_length=60, choices=ServiceType.choices)
    url = models.URLField(blank=True)
    current_status = models.CharField(max_length=50, default="unknown")
    last_checked_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return f"{self.name} ({self.current_status})"


# ─────────────────────────────────────────────
# ServiceCheck — append-only time-series rows, never updated in place
# ─────────────────────────────────────────────


class ServiceCheck(models.Model):
    """Append-only time-series row written by check_services.

    Intentionally does NOT inherit BaseModel — no UUID PK or updated_at
    needed for an immutable history log.
    """

    service = models.ForeignKey(
        ServiceStatus,
        on_delete=models.CASCADE,
        related_name="checks",
    )
    status = models.CharField(max_length=50)
    latency_ms = models.PositiveIntegerField(null=True, blank=True)
    error = models.TextField(blank=True)
    checked_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        indexes = [models.Index(fields=["service", "checked_at"])]
        ordering = ["-checked_at"]

    def __str__(self) -> str:
        return f"{self.service.slug} @ {self.checked_at}: {self.status}"
