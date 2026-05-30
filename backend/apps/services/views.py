"""ServiceStatus read endpoints + /history/ action."""

from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import ServiceStatus
from .serializers import (
    ServiceCheckSerializer,
    ServiceStatusSerializer,
)


class ServiceStatusViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only ViewSet for monitored services, looked up by slug.

    GET /api/services/               — list all services
    GET /api/services/{slug}/        — retrieve single service
    GET /api/services/{slug}/history/ — recent health-check rows (newest first)
    """

    queryset = ServiceStatus.objects.all()
    serializer_class = ServiceStatusSerializer
    lookup_field = "slug"

    # ─────────────────────────────────────────────
    # Custom actions — time-series history
    # ─────────────────────────────────────────────

    @action(detail=True, methods=["get"])
    def history(self, request, slug=None):
        """Return up to `limit` (default 200) check rows, newest first."""
        svc = self.get_object()
        limit = int(request.query_params.get("limit", "200"))
        rows = svc.checks.all()[:limit]
        return Response(ServiceCheckSerializer(rows, many=True).data)
