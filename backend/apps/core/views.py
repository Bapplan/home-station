"""Dashboard summary — one endpoint, eight card counts."""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.knowledge.models import KnowledgePage, PageStatus
from apps.projects.models import Project, ProjectStatus
from apps.services.models import ServiceStatus
from apps.tasks.models import ReviewItem, ReviewItemStatus


# ─────────────────────────────────────────────
# Dashboard summary endpoint
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    """Return aggregated counts and service list for the home dashboard.

    All data is fetched from the DB in a single response — no file I/O — so
    the frontend can populate all home page cards in one round trip.
    """
    return Response(
        {
            "active_projects": Project.objects.filter(
                status=ProjectStatus.ACTIVE
            ).count(),
            "open_review_items": ReviewItem.objects.filter(
                status=ReviewItemStatus.OPEN
            ).count(),
            "wiki_stale": KnowledgePage.objects.filter(status=PageStatus.STALE).count(),
            "services": list(
                ServiceStatus.objects.values("slug", "name", "current_status")
            ),
        }
    )
