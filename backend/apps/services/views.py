"""ServiceStatus read endpoints + /history/ + /flaky/ leaderboard."""

from collections import defaultdict
from datetime import timedelta

from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import ServiceCheck, ServiceStatus
from .serializers import (
    ServiceCheckSerializer,
    ServiceStatusSerializer,
)


class ServiceStatusViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Read-only ViewSet for monitored services, looked up by slug.

    GET /api/services/                — list all services
    GET /api/services/{slug}/         — retrieve single service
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


# ─────────────────────────────────────────────
# Flaky-services leaderboard (last 24h)
#
# A service is "flaky" if its status flipped a lot in the recent past.
# We count status transitions in chronological order across the last
# 24h of ServiceCheck rows. Services with no checks are omitted unless
# ?include_quiet=1 is set.
#
# Response shape:
#   { "window_hours": int, "results": [
#       { "slug", "name", "current_status",
#         "transitions": int, "checks": int,
#         "uptime_pct": float (0..100) },
#       ...
#   ] }
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def flaky_services(request):
    """Return services sorted by 24h status-transition count (descending)."""
    window_hours = int(request.query_params.get("hours", "24"))
    include_quiet = request.query_params.get("include_quiet") == "1"

    since = timezone.now() - timedelta(hours=window_hours)

    # Group checks by service in a single scan
    checks_by_service: dict[str, list[ServiceCheck]] = defaultdict(list)
    qs = ServiceCheck.objects.filter(checked_at__gte=since).order_by("checked_at")
    for check in qs.select_related("service"):
        checks_by_service[str(check.service_id)].append(check)

    results: list[dict] = []
    for svc in ServiceStatus.objects.all():
        rows = checks_by_service.get(str(svc.pk), [])
        if not rows and not include_quiet:
            continue
        transitions = _count_transitions([r.status for r in rows])
        ok_count = sum(1 for r in rows if r.status == "ok")
        uptime_pct = (ok_count / len(rows) * 100.0) if rows else 0.0
        results.append(
            {
                "slug": svc.slug,
                "name": svc.name,
                "current_status": svc.current_status,
                "transitions": transitions,
                "checks": len(rows),
                "uptime_pct": round(uptime_pct, 2),
            }
        )

    results.sort(key=lambda r: (-r["transitions"], -r["uptime_pct"]))
    return Response({"window_hours": window_hours, "results": results})


def _count_transitions(statuses: list[str]) -> int:
    """Number of times the status string changed in this sequence."""
    if len(statuses) < 2:
        return 0
    return sum(1 for a, b in zip(statuses, statuses[1:]) if a != b)
