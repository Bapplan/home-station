"""Read-only project endpoints + readiness/git-status custom actions."""

from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Project
from .serializers import ProjectSerializer


# ─────────────────────────────────────────────
# ViewSet — list + retrieve only; no mutations
# ─────────────────────────────────────────────


class ProjectViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only project endpoints.

    Provides list and retrieve via slug, plus two custom GET actions:
    - /readiness/ — returns the numeric readiness_score
    - /git-status/ — returns git_metadata dict
    """

    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    lookup_field = "slug"

    @action(detail=True, methods=["get"])
    def readiness(self, request, slug=None):
        """Return the readiness score for a single project."""
        p = self.get_object()
        return Response({"slug": p.slug, "score": p.readiness_score})

    @action(detail=True, methods=["get"], url_path="git-status")
    def git_status(self, request, slug=None):
        """Return git metadata (branch, dirty flag, etc.) for a project."""
        p = self.get_object()
        return Response(p.git_metadata or {})
