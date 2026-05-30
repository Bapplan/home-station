"""KnowledgePage read-only endpoints + /health/ aggregation."""

from rest_framework import mixins, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import KnowledgePage, PageStatus
from .serializers import KnowledgePageSerializer


# ─────────────────────────────────────────────
# ViewSet — list + retrieve only; no mutations
# ─────────────────────────────────────────────


class KnowledgePageViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only endpoints for KnowledgePage.

    Provides list (all pages) and retrieve (by pk).
    """

    queryset = KnowledgePage.objects.all()
    serializer_class = KnowledgePageSerializer


# ─────────────────────────────────────────────
# Health aggregate — standalone function view
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def knowledge_health(request):
    """
    Aggregate health stats for the wiki dashboard card.

    Returns counts for: total, missing_frontmatter, stale, orphan, draft.
    """
    qs = KnowledgePage.objects.all()
    return Response(
        {
            "total": qs.count(),
            "missing_frontmatter": qs.filter(frontmatter={}).count(),
            "stale": qs.filter(status=PageStatus.STALE).count(),
            "orphan": qs.filter(status=PageStatus.ORPHAN).count(),
            "draft": qs.filter(status=PageStatus.DRAFT).count(),
        }
    )
