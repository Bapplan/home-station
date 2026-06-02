"""Settings endpoints — scanner schedules + mount paths + about.

Per redesign-spec Q19 (operator-level Settings):
  GET    /api/settings/schedules/        — list scheduled scanners
  PATCH  /api/settings/schedules/<name>/ — update one scanner's interval
  GET    /api/settings/mounts/           — read-only display of compose mounts
  GET    /api/settings/about/            — version + git SHA + spec links

API tokens are deliberately NOT here — Phase 12.3 ships a DRF token
auth class, and Q19 marks the tokens section as a stub variant in the
UI until that lands.
"""

import subprocess
from pathlib import Path

from django.conf import settings
from django_q.models import Schedule
from rest_framework import status as drf_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response


# ─────────────────────────────────────────────
# Scanner schedules — list + update interval
# ─────────────────────────────────────────────


def _serialize_schedule(s: Schedule) -> dict:
    return {
        "name": s.name,
        "func": s.func,
        "schedule_type": s.schedule_type,
        "minutes": s.minutes,
        "repeats": s.repeats,
        "next_run": s.next_run.isoformat() if s.next_run else None,
    }


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_schedules(request):
    """Return every django-q2 Schedule row, newest first."""
    rows = list(Schedule.objects.all().order_by("name"))
    return Response({"results": [_serialize_schedule(s) for s in rows]})


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_schedule(request, name: str):
    """Update one Schedule's `minutes` interval.

    Restricted to the `minutes` field on purpose — changing `func` or
    `schedule_type` would let a UI mutation re-target a worker task,
    which we don't want available without a server-side review.
    """
    try:
        schedule = Schedule.objects.get(name=name)
    except Schedule.DoesNotExist:
        return Response(
            {"error": "schedule not found"},
            status=drf_status.HTTP_404_NOT_FOUND,
        )

    body = request.data if isinstance(request.data, dict) else {}
    minutes = body.get("minutes")
    if minutes is None:
        return Response(
            {"error": "minutes is required"},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )
    try:
        minutes = int(minutes)
    except (TypeError, ValueError):
        return Response(
            {"error": "minutes must be an integer"},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )
    if minutes < 1 or minutes > 24 * 60:
        return Response(
            {"error": "minutes must be between 1 and 1440"},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    schedule.minutes = minutes
    schedule.save(update_fields=["minutes"])
    return Response(_serialize_schedule(schedule))


# ─────────────────────────────────────────────
# Mounts — read-only display
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_mounts(request):
    """Return the configured external paths and whether they're readable.

    These match the docker compose mounts but resolve on the host (when
    running native dev) or on the container path (when running under
    compose). `mode` reflects the spec contract — only HERMES_INBOX is
    expected to be writable.
    """
    entries = [
        (
            "Knowledge Vault",
            "KNOWLEDGE_VAULT_PATH",
            Path(settings.KNOWLEDGE_VAULT_PATH),
            "ro",
        ),
        ("Hermes data", "HERMES_DATA_PATH", Path(settings.HERMES_DATA_PATH), "ro"),
        (
            "Hermes inbox",
            "HERMES_INBOX_PATH",
            Path(settings.HERMES_INBOX_PATH),
            "rw",
        ),
        ("Projects", "PROJECTS_PATH", Path(settings.PROJECTS_PATH), "ro"),
    ]
    return Response(
        {
            "results": [
                {
                    "label": label,
                    "env": env,
                    "path": str(path),
                    "mode": mode,
                    "exists": path.exists(),
                }
                for label, env, path, mode in entries
            ]
        }
    )


# ─────────────────────────────────────────────
# About — version + git SHA + spec links
# ─────────────────────────────────────────────


def _git_short_sha() -> str | None:
    """Return the current git short SHA, or None if git is unavailable."""
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=settings.BASE_DIR,
            stderr=subprocess.DEVNULL,
            timeout=2,
        )
        return out.decode().strip() or None
    except (subprocess.SubprocessError, FileNotFoundError, OSError):
        return None


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def about(request):
    """Return version + commit + helpful links."""
    spectacular = getattr(settings, "SPECTACULAR_SETTINGS", {}) or {}
    return Response(
        {
            "version": spectacular.get("VERSION", "0.0.0"),
            "title": spectacular.get("TITLE", "Anders Command Center"),
            "commit": _git_short_sha(),
            "debug": bool(settings.DEBUG),
            "links": {
                "spec": "/spec",
                "openapi": "/api/schema/",
                "docs": "/api/docs/",
            },
        }
    )
