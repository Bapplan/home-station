"""
Scan every Project.local_path: cache git metadata + readiness score.

This is the only place that shells out to git — never inside a web request.
Run on a schedule via django-q2 (Task 24) or manually via `just scan-repos`.

Readiness: percentage of canonical docs present (0..100).
"""

import subprocess
from pathlib import Path

from django.core.management.base import BaseCommand

from apps.projects.models import Project


# ─────────────────────────────────────────────
# Canonical docs — presence determines readiness score
# ─────────────────────────────────────────────
README_DOCS = [
    "AGENTS.md",
    "PROJECT_CONTEXT.md",
    "ARCHITECTURE.md",
    "DECISIONS.md",
    "TODO.md",
    "README.md",
]


class Command(BaseCommand):
    """Cache git metadata and recompute readiness_score for each Project."""

    help = "Cache git metadata + recompute readiness_score for each Project."

    def handle(self, *args, **opts):
        """Iterate all Projects with a non-empty local_path, skip missing paths."""
        for p in Project.objects.exclude(local_path=""):
            path = Path(p.local_path)
            if not path.exists():
                continue
            p.git_metadata = self._git(path)
            p.readiness_score = self._readiness(path)
            p.save(
                update_fields=[
                    "git_metadata",
                    "readiness_score",
                    "updated_at",
                ]
            )

    # ─────────────────────────────────────────────
    # git metadata collection
    # ─────────────────────────────────────────────
    def _git(self, path: Path) -> dict:
        """Shell out to git to collect branch, last commit, dirty flag, remote URL.

        Uses check=False so failures on weird repos don't crash the whole scan.
        """

        def run(args: list[str]) -> str:
            return subprocess.run(
                ["git", *args],
                cwd=path,
                capture_output=True,
                text=True,
                check=False,
            ).stdout.strip()

        return {
            "branch": run(["rev-parse", "--abbrev-ref", "HEAD"]),
            "last_commit": run(["log", "-1", "--pretty=%h %s"]),
            "dirty": bool(run(["status", "--porcelain"])),
            "remote": run(["config", "--get", "remote.origin.url"]),
        }

    # ─────────────────────────────────────────────
    # readiness scoring
    # ─────────────────────────────────────────────
    def _readiness(self, path: Path) -> int:
        """Compute readiness score: 100 * (present docs / total canonical docs).

        Returns an integer 0..100 based on how many of the 6 canonical docs exist.
        """
        present = sum(1 for d in README_DOCS if (path / d).exists())
        return int(100 * present / len(README_DOCS))
