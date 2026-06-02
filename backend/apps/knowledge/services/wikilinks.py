"""Wikilink scanning helpers.

The Knowledge Vault uses Obsidian-style wikilinks (`[[Page Title]]` or
`[[slug]]`). Finding backlinks means: for a target page T, return every
other page whose body contains a wikilink pointing at T.

This module is deliberately read-only — it never writes back, and skips
unreadable files instead of raising, so the dashboard endpoint always
returns *something* even if a single file is corrupted.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable

from apps.knowledge.models import KnowledgePage

_WIKILINK_RE = re.compile(r"\[\[([^\]\|#]+?)(?:[#\|][^\]]*)?\]\]")


def find_backlinks(
    *,
    target_page: KnowledgePage,
    vault_root: Path,
    pages: Iterable[KnowledgePage],
) -> list[dict]:
    """Return a list of pages linking to `target_page` via wikilinks.

    A page is considered a backlink if its body contains a wikilink whose
    target matches either the target's slug, the target's exact title, or
    the target's filename stem (path basename without `.md`).

    Returns dicts shaped for the API response — id, title, path — so
    callers don't have to serialize KnowledgePage in two places.
    """
    needles = _candidate_needles(target_page)
    if not needles:
        return []

    root = vault_root.resolve()
    backlinks: list[dict] = []

    for page in pages:
        file_path = (root / page.path).resolve()
        try:
            file_path.relative_to(root)
        except ValueError:
            continue
        if not file_path.exists():
            continue

        try:
            text = file_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue

        matches = {m.group(1).strip() for m in _WIKILINK_RE.finditer(text)}
        if matches & needles:
            backlinks.append(
                {
                    "id": str(page.pk),
                    "title": page.title,
                    "path": page.path,
                }
            )

    backlinks.sort(key=lambda r: r["title"].lower())
    return backlinks


def _candidate_needles(page: KnowledgePage) -> set[str]:
    """Build the set of strings that count as a wikilink to this page."""
    needles: set[str] = set()
    if page.title:
        needles.add(page.title.strip())
    if page.slug:
        needles.add(page.slug.strip())
    stem = Path(page.path).stem
    if stem:
        needles.add(stem.strip())
    needles.discard("")
    return needles
