"""
GET /api/search/?q=<term> — Postgres full-text across MVP entities.

Returns a merged, type-tagged list. Each row carries a rank (float).
Frontend can sort/group as needed; we don't pre-sort here so type-grouping
on the client is cheap.
"""

from django.contrib.postgres.search import (
    SearchQuery,
    SearchRank,
    SearchVector,
)
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.documents.models import Document
from apps.knowledge.models import KnowledgePage
from apps.projects.models import Project


# ─────────────────────────────────────────────
# Search endpoint — merges results from all three entity types
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def search(request):
    """
    Full-text search across Project, KnowledgePage, and Document.
    Returns empty list for blank query (friendly for search-as-you-type).
    """
    q = (request.GET.get("q") or "").strip()
    if not q:
        return Response([])

    query = SearchQuery(q)

    # ── Projects: search name + description ──
    projects = Project.objects.annotate(
        rank=SearchRank(SearchVector("name", "description"), query),
    ).filter(rank__gt=0)[:20]

    # ── Knowledge pages: search title + summary ──
    pages = KnowledgePage.objects.annotate(
        rank=SearchRank(SearchVector("title", "summary"), query),
    ).filter(rank__gt=0)[:20]

    # ── Documents: search title + summary ──
    docs = Document.objects.annotate(
        rank=SearchRank(SearchVector("title", "summary"), query),
    ).filter(rank__gt=0)[:20]

    return Response(
        [
            {
                "type": "project",
                "id": str(p.id),
                "slug": p.slug,
                "name": p.name,
                "rank": float(p.rank),
            }
            for p in projects
        ]
        + [
            {
                "type": "knowledge_page",
                "id": str(p.id),
                "title": p.title,
                "path": p.path,
                "rank": float(p.rank),
            }
            for p in pages
        ]
        + [
            {
                "type": "document",
                "id": str(d.id),
                "title": d.title,
                "rank": float(d.rank),
            }
            for d in docs
        ]
    )
