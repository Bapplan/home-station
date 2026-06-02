"""Hermes endpoints — read-only state + one narrow write path.

`hermes_send` is the single sanctioned write surface for the dashboard,
writing into settings.HERMES_INBOX_PATH (the :rw mount per D2). Hermes
watches that directory and processes payloads on its own loop. The
dashboard never reads back internal Hermes state via the inbox — Hermes
responds through the vault inbox or the review queue.
"""

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings
from rest_framework import status as drf_status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .services.hermes_reader import HermesReader


def _reader() -> HermesReader:
    """Construct a HermesReader from current settings each call.

    Called fresh per request so test overrides of settings.HERMES_DATA_PATH
    take effect without caching a stale path at module load.
    """
    return HermesReader(root=Path(settings.HERMES_DATA_PATH))


# ─────────────────────────────────────────────
# Read endpoints — thin wrappers over HermesReader
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_status(request):
    """Return Hermes online/offline status from status.json."""
    return Response(_reader().status())


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_sessions(request):
    """Return active Hermes sessions from sessions.json."""
    return Response(_reader().sessions())


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_skills(request):
    """Return installed Hermes skills from skills.json."""
    return Response(_reader().skills())


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_memory(request):
    """Return Hermes long-term memory summary from memory.json."""
    return Response(_reader().memory())


# ─────────────────────────────────────────────
# Send endpoint — writes one JSON payload to the inbox mount
# ─────────────────────────────────────────────


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def hermes_send(request):
    """Queue a task for Hermes by writing a payload file to the inbox.

    Body shape (all fields optional except `prompt`):
        {
          "prompt": "…",         # human instruction
          "kind": "task" | "ask" # default "task"
          "tags": ["…"]
        }

    Writes <ISO timestamp>-<uuid>.json into HERMES_INBOX_PATH. The
    response echoes the path so the UI can show what was queued.
    """
    body = request.data if isinstance(request.data, dict) else {}
    prompt = (body.get("prompt") or "").strip()
    if not prompt:
        return Response(
            {"error": "prompt is required"},
            status=drf_status.HTTP_400_BAD_REQUEST,
        )

    inbox = Path(settings.HERMES_INBOX_PATH)
    try:
        inbox.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        return Response(
            {"error": f"inbox unavailable: {exc}"},
            status=drf_status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    now = datetime.now(timezone.utc)
    payload = {
        "id": str(uuid.uuid4()),
        "created_at": now.isoformat(),
        "kind": body.get("kind") or "task",
        "prompt": prompt,
        "tags": body.get("tags") or [],
        "source": "dashboard",
        "user": getattr(request.user, "username", "") or "",
    }
    filename = f"{now.strftime('%Y%m%dT%H%M%SZ')}-{payload['id']}.json"
    file_path = inbox / filename
    file_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    return Response(
        {"queued": True, "path": str(file_path), "payload": payload},
        status=drf_status.HTTP_201_CREATED,
    )
