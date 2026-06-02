"""KnowledgePage read-only endpoints + /health/ aggregation + content/backlinks/inbox.

All file I/O is gated through `_safe_vault_join` so a crafted path cannot
escape the configured KNOWLEDGE_VAULT_PATH (defense-in-depth even though
the mount itself is read-only).
"""

from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings
from rest_framework import mixins, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import KnowledgePage, PageStatus
from .serializers import KnowledgePageSerializer
from .services.wikilinks import find_backlinks


# ─────────────────────────────────────────────
# Path-traversal guard
# ─────────────────────────────────────────────


def _safe_vault_join(relative_path: str) -> Path:
    """Resolve `relative_path` underneath the vault, refusing any escape.

    The vault is mounted :ro in Docker — but the dashboard still must not
    leak files outside it. We resolve both sides and verify the candidate
    sits inside the vault root after symlink resolution.
    """
    root = Path(settings.KNOWLEDGE_VAULT_PATH).resolve()
    candidate = (root / str(relative_path)).resolve()
    try:
        candidate.relative_to(root)
    except ValueError as exc:
        raise NotFound("Path is outside the vault") from exc
    return candidate


# ─────────────────────────────────────────────
# ViewSet — list + retrieve, plus content/backlinks custom actions
# ─────────────────────────────────────────────


class KnowledgePageViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Read-only endpoints for KnowledgePage.

    Provides:
      GET /api/knowledge/pages/                    — list
      GET /api/knowledge/pages/{id}/               — retrieve
      GET /api/knowledge/pages/{id}/content/       — raw markdown body
      GET /api/knowledge/pages/{id}/backlinks/     — pages linking to this one
    """

    queryset = KnowledgePage.objects.all()
    serializer_class = KnowledgePageSerializer

    @action(detail=True, methods=["get"])
    def content(self, request, pk=None):
        """Return the raw markdown text of the page's underlying file."""
        page = self.get_object()
        file_path = _safe_vault_join(str(page.path))
        if not file_path.exists():
            raise NotFound("File no longer exists on disk")
        text = file_path.read_text(encoding="utf-8", errors="replace")
        return Response(
            {
                "path": str(page.path),
                "content": text,
                "frontmatter": page.frontmatter,
                "file_modified_at": page.file_modified_at,
            }
        )

    @action(detail=True, methods=["get"])
    def backlinks(self, request, pk=None):
        """Return pages whose body contains a wikilink to this page.

        Cheap implementation: read each candidate page's content and
        match `[[title]]` or `[[slug]]` once. For a single-user vault
        with ~hundreds of pages this is well under a second; we'll
        cache or invert the index when volume warrants.
        """
        page = self.get_object()
        results = find_backlinks(
            target_page=page,
            vault_root=Path(settings.KNOWLEDGE_VAULT_PATH),
            pages=KnowledgePage.objects.exclude(pk=page.pk),
        )
        return Response({"results": results})


# ─────────────────────────────────────────────
# Health aggregate — standalone function view
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def knowledge_health(request):
    """Aggregate health stats for the wiki dashboard card.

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


# ─────────────────────────────────────────────
# Inbox — list files in <vault>/inbox/ awaiting approval
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def knowledge_inbox(request):
    """Return inbox file metadata (name, relative path, size, mtime).

    The inbox is the single sanctioned write target for automated agents.
    Returning [] when the directory is absent keeps the endpoint stable
    on hosts where the vault is not mounted yet.
    """
    root = Path(settings.KNOWLEDGE_VAULT_PATH).resolve()
    inbox_dir = root / "inbox"
    if not inbox_dir.exists() or not inbox_dir.is_dir():
        return Response({"results": []})

    items = []
    for entry in sorted(inbox_dir.rglob("*")):
        if not entry.is_file():
            continue
        try:
            rel = entry.relative_to(root).as_posix()
        except ValueError:
            continue
        stat = entry.stat()
        items.append(
            {
                "name": entry.name,
                "path": rel,
                "size": stat.st_size,
                "modified_at": datetime.fromtimestamp(
                    stat.st_mtime, tz=timezone.utc
                ).isoformat(),
            }
        )
    # Most recent first — matches the review queue ergonomics
    items.sort(key=lambda i: i["modified_at"], reverse=True)
    return Response({"results": items})
