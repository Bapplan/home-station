"""Read-only Hermes endpoints — thin wrappers over HermesReader."""

from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .services.hermes_reader import HermesReader


def _reader() -> HermesReader:
    """Construct a HermesReader from the current settings each call.

    Called fresh per request so that test overrides of settings.HERMES_DATA_PATH
    take effect without caching a stale path at module load time.
    """
    return HermesReader(root=settings.HERMES_DATA_PATH)


# ─────────────────────────────────────────────
# Hermes status endpoint
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_status(request):
    """Return the current Hermes online/offline status from status.json."""
    return Response(_reader().status())


# ─────────────────────────────────────────────
# Hermes sessions endpoint
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_sessions(request):
    """Return the list of active Hermes sessions from sessions.json."""
    return Response(_reader().sessions())


# ─────────────────────────────────────────────
# Hermes skills endpoint
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def hermes_skills(request):
    """Return the list of installed Hermes skills from skills.json."""
    return Response(_reader().skills())
