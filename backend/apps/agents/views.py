"""Read-only agent + session endpoints."""

from rest_framework import mixins, viewsets

from .models import Agent, AgentSession
from .serializers import AgentSerializer, AgentSessionSerializer


# ─────────────────────────────────────────────
# ViewSets — list + retrieve only; no mutations
# ─────────────────────────────────────────────


class AgentViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only endpoints for Agent.

    Provides list and retrieve (by slug).
    """

    queryset = Agent.objects.all()
    serializer_class = AgentSerializer
    lookup_field = "slug"


class AgentSessionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only endpoints for AgentSession.

    Provides list and retrieve (by pk).
    """

    queryset = AgentSession.objects.all()
    serializer_class = AgentSessionSerializer
