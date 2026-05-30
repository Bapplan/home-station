"""
Run a single health check per registered ServiceStatus.

HTTP services hit the configured URL with a short timeout via httpx. Other
types (database/docker/process/file_path) are stubbed as "unknown" for the
MVP — they still record a history row so the dashboard can show "last
checked" instead of stale data.
"""

import time
from typing import Tuple

import httpx
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.services.models import ServiceCheck, ServiceStatus, ServiceType


HTTP_TIMEOUT = 5.0


class Command(BaseCommand):
    """Management command that runs all registered service health checks once."""

    help = "Run all registered service health checks once."

    def handle(self, *args, **opts):
        """Iterate every ServiceStatus row, probe it, and write a history row."""
        for svc in ServiceStatus.objects.all():
            status, latency, error = self._check(svc)
            ServiceCheck.objects.create(
                service=svc,
                status=status,
                latency_ms=latency,
                error=error,
            )
            svc.current_status = status
            svc.last_checked_at = timezone.now()
            svc.save(
                update_fields=[
                    "current_status",
                    "last_checked_at",
                    "updated_at",
                ]
            )

    # ─────────────────────────────────────────────
    # Per-service probe — dispatches by service_type
    # ─────────────────────────────────────────────

    def _check(self, svc: ServiceStatus) -> Tuple[str, "int | None", str]:
        """Return (status, latency_ms, error) for a single service.

        HTTP services are actively probed; everything else is "unknown" stub.
        """
        if svc.service_type == ServiceType.HTTP and svc.url:
            return self._http(svc.url)
        return "unknown", None, ""

    def _http(self, url: str) -> Tuple[str, "int | None", str]:
        """Probe an HTTP endpoint and return (status, latency_ms, error).

        Catches all exceptions so DNS/SSL/timeout failures all produce an
        "error" row with the message truncated to 300 chars.
        """
        try:
            t0 = time.perf_counter()
            r = httpx.get(url, timeout=HTTP_TIMEOUT)
            latency_ms = int((time.perf_counter() - t0) * 1000)
        except Exception as exc:
            return "error", None, str(exc)[:300]
        if r.is_success:
            return "ok", latency_ms, ""
        return "error", latency_ms, f"HTTP {r.status_code}"
