"""Document read endpoints + /summary/ aggregate."""

from collections import Counter

from rest_framework import mixins, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Document
from .serializers import DocumentSerializer


class DocumentViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Read-only ViewSet for indexed document metadata.

    GET /api/documents/      — list all documents (newest first)
    GET /api/documents/{id}/ — retrieve single document
    """

    queryset = Document.objects.all().order_by("-updated_at")
    serializer_class = DocumentSerializer


# ─────────────────────────────────────────────
# Summary endpoint — counts by document_type + by project
#
# Response shape:
#   {
#     "total": int,
#     "by_type": [{ "type": str, "count": int }],   # sorted by count desc
#     "by_project": [{ "project": str, "count": int }],
#   }
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def documents_summary(request):
    """Aggregate Document counts by type and by project."""
    rows = Document.objects.values_list("document_type", "project_id")

    type_counter: Counter[str] = Counter()
    project_counter: Counter[str] = Counter()
    total = 0
    for doc_type, project_id in rows:
        total += 1
        type_counter[doc_type or "other"] += 1
        if project_id:
            project_counter[str(project_id)] += 1

    return Response(
        {
            "total": total,
            "by_type": [
                {"type": t, "count": c}
                for t, c in sorted(type_counter.items(), key=lambda i: -i[1])
            ],
            "by_project": [
                {"project": p, "count": c}
                for p, c in sorted(project_counter.items(), key=lambda i: -i[1])
            ],
        }
    )
