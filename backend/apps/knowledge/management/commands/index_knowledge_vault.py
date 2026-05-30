"""
Walk the Knowledge Vault (read-only) and index every .md file.

Behavior:
- One KnowledgePage per file, keyed by relative path.
- sha256 content_hash lets us skip unchanged files cheaply (idempotent).
- Project linkage: files under `projects/<slug>/` link to Project(slug=<slug>)
  if one exists; otherwise project stays NULL.
- Status from frontmatter `status:` if present and valid; else stale if the
  file is older than STALE_THRESHOLD; else draft.
- ReviewItems raised (via dedupe_key) for missing frontmatter + stale pages
  so the review queue doesn't re-create them on every run.
"""

import hashlib
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import frontmatter
from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from apps.knowledge.models import KnowledgePage, PageStatus
from apps.projects.models import Project
from apps.tasks.models import ReviewItem, ReviewItemType


# Files older than this threshold are considered stale
STALE_THRESHOLD = timedelta(days=180)

# Matches paths of the form `projects/<slug>/...` to extract project slug
_PROJECT_PREFIX = re.compile(r"^projects/([^/]+)/")


class Command(BaseCommand):
    """Django management command to index markdown files from the Knowledge Vault."""

    help = "Index markdown files from the Knowledge Vault."

    def handle(self, *args, **opts):
        """Entry point: locate the vault root and walk all .md files."""
        root: Path = Path(settings.KNOWLEDGE_VAULT_PATH)
        if not root.exists():
            self.stderr.write(f"Vault not found: {root}")
            return

        for md in root.rglob("*.md"):
            self._index_file(md, root)

    # ─────────────────────────────────────────────
    # Per-file pipeline — parse, hash-check, save
    # ─────────────────────────────────────────────

    def _index_file(self, md: Path, root: Path) -> None:
        """Index a single markdown file into a KnowledgePage row."""
        rel = md.relative_to(root).as_posix()
        text = md.read_text(encoding="utf-8", errors="replace")
        content_hash = hashlib.sha256(text.encode()).hexdigest()
        meta, body = self._parse(text)

        page, _created = KnowledgePage.objects.get_or_create(
            path=rel,
            defaults={
                "title": str(meta.get("title") or md.stem),
                "slug": slugify(str(meta.get("title") or md.stem))[:50],
            },
        )

        # Skip unchanged files — no save means updated_at stays untouched (idempotent)
        if page.content_hash == content_hash:
            return

        mtime = datetime.fromtimestamp(md.stat().st_mtime, tz=timezone.utc)

        # ─────────────────────────────────────────────
        # Update all fields from the parsed file
        # ─────────────────────────────────────────────
        page.title = str(meta.get("title") or md.stem)
        page.slug = slugify(page.title)[:50]
        page.frontmatter = meta
        page.tags = list(meta.get("tags") or [])
        page.summary = body[:280]
        page.content_hash = content_hash
        page.file_modified_at = mtime
        page.last_indexed_at = datetime.now(tz=timezone.utc)
        page.project = self._project_from_path(rel)
        page.status = self._status(meta, mtime)
        page.save()

        self._raise_review_items(page)

    # ─────────────────────────────────────────────
    # Helpers — parsing, project resolution, status
    # ─────────────────────────────────────────────

    def _parse(self, text: str) -> tuple[dict, str]:
        """Parse frontmatter from markdown text, returning (meta dict, body string)."""
        try:
            post = frontmatter.loads(text)
            return dict(post.metadata or {}), post.content
        except Exception:
            return {}, text

    def _project_from_path(self, rel: str) -> "Project | None":
        """Return the Project whose slug matches the path segment under `projects/`."""
        m = _PROJECT_PREFIX.match(rel)
        if not m:
            return None
        return Project.objects.filter(slug=m.group(1)).first()

    def _status(self, meta: dict, mtime: datetime | None) -> str:
        """
        Derive page status:
        1. Use `status` field from frontmatter if it's a valid PageStatus value.
        2. Mark STALE if file mtime exceeds STALE_THRESHOLD.
        3. Default to DRAFT.
        """
        if not meta:
            return str(PageStatus.DRAFT)
        raw_status = str(meta.get("status", "")).lower()
        if raw_status in PageStatus.values:
            return raw_status
        if mtime and (datetime.now(tz=timezone.utc) - mtime) > STALE_THRESHOLD:
            return str(PageStatus.STALE)
        return str(PageStatus.DRAFT)

    def _raise_review_items(self, page: KnowledgePage) -> None:
        """
        Create ReviewItems for pages that need human attention:
        - Missing frontmatter (no metadata parsed from the file).
        - Stale pages (mtime > 180 days).
        Uses dedupe_key via get_or_create to avoid duplicates.
        """
        if not page.frontmatter:
            ReviewItem.objects.get_or_create(
                dedupe_key=f"missing_fm:{page.path}",
                defaults={
                    "item_type": ReviewItemType.WIKI_UPDATE,
                    "title": f"Missing frontmatter: {page.path}",
                    "source_path": page.path,
                },
            )
        if page.status == PageStatus.STALE:
            ReviewItem.objects.get_or_create(
                dedupe_key=f"stale:{page.path}",
                defaults={
                    "item_type": ReviewItemType.STALE_PAGE,
                    "title": f"Stale page: {page.path}",
                    "source_path": page.path,
                },
            )
