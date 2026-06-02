"""GET /api/search/?q=<term> — Postgres full-text across MVP entities.

Returns a merged, type-tagged list. Each row carries a `rank` (float),
a normalized `title`, and a frontend `url` so the dashboard's search
page and command palette can render results without per-type branching.
Empty query returns [] so search-as-you-type stays cheap.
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
    """Full-text search across Project, KnowledgePage, and Document."""
    q = (request.GET.get("q") or "").strip()
    if not q:
        return Response([])

    query = SearchQuery(q)

    projects = Project.objects.annotate(
        rank=SearchRank(SearchVector("name", "description"), query),
    ).filter(rank__gt=0)[:20]

    pages = KnowledgePage.objects.annotate(
        rank=SearchRank(SearchVector("title", "summary"), query),
    ).filter(rank__gt=0)[:20]

    docs = Document.objects.annotate(
        rank=SearchRank(SearchVector("title", "summary"), query),
    ).filter(rank__gt=0)[:20]

    results = (
        [
            {
                "type": "project",
                "id": str(p.id),
                "slug": p.slug,
                "name": p.name,
                "title": p.name,
                "url": f"/projects/{p.slug}",
                "rank": float(p.rank),
            }
            for p in projects
        ]
        + [
            {
                "type": "knowledge_page",
                "id": str(page.id),
                "title": page.title,
                "path": page.path,
                "url": "/wiki",
                "rank": float(page.rank),
            }
            for page in pages
        ]
        + [
            {
                "type": "document",
                "id": str(d.id),
                "title": d.title,
                "url": "/documents",
                "rank": float(d.rank),
            }
            for d in docs
        ]
    )
    # Highest rank first; frontend can also group by type
    results.sort(key=lambda r: -r["rank"])
    return Response(results)
