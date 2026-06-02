"""
Discover repos from GitHub and upsert them as Project rows.

Hits GET /user/repos (paginated) with the authenticated user's PAT — returns
every repo the user owns + is collaborator on + belongs to via org. No
filtering: per the user's choice we track everything and archive in admin later.

Idempotent by slug. Re-running updates `repo_url`, `description`, `stack`,
`tags`, `last_activity_at` without clobbering `local_path`, `status`, or
`readiness_score` (those belong to the local scanner / admin).

Env var required:
    GITHUB_TOKEN — classic PAT with `repo, read:org` or fine-grained with
    `Contents: read` + `Metadata: read` on every repo you want surfaced.

Usage:
    just discover-github
    cd backend && uv run manage.py discover_github_repos
"""

import os

import httpx
from django.core.management.base import BaseCommand, CommandError
from django.utils.dateparse import parse_datetime
from django.utils.text import slugify

from apps.projects.models import Project


GITHUB_API = "https://api.github.com"
PER_PAGE = 100
TIMEOUT = 20.0


class Command(BaseCommand):
    help = "Discover GitHub repos via the API and upsert them as Project rows."

    def add_arguments(self, parser):
        parser.add_argument(
            "--affiliation",
            default="owner,collaborator,organization_member",
            help="GitHub API affiliation filter. Default lists everything.",
        )
        parser.add_argument(
            "--visibility",
            default="all",
            choices=["all", "public", "private"],
            help="Limit by visibility. Default: all.",
        )

    def handle(self, *args, **opts):
        token = os.environ.get("GITHUB_TOKEN")
        if not token:
            raise CommandError(
                "GITHUB_TOKEN env var not set. Add it to .env "
                "(see https://github.com/settings/tokens)."
            )

        affiliation = opts["affiliation"]
        visibility = opts["visibility"]

        created = 0
        updated = 0
        for repo in self._iter_repos(token, affiliation, visibility):
            did_create = self._upsert(repo)
            if did_create:
                created += 1
            else:
                updated += 1

        self.stdout.write(
            self.style.SUCCESS(f"Discovered: {created} new, {updated} updated.")
        )

    # ─────────────────────────────────────────────
    # GitHub API pagination
    # ─────────────────────────────────────────────

    def _iter_repos(self, token: str, affiliation: str, visibility: str):
        """Yield each repo dict from /user/repos until the API runs out of pages."""
        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        page = 1
        with httpx.Client(timeout=TIMEOUT, headers=headers) as client:
            while True:
                resp = client.get(
                    f"{GITHUB_API}/user/repos",
                    params={
                        "per_page": PER_PAGE,
                        "page": page,
                        "affiliation": affiliation,
                        "visibility": visibility,
                        "sort": "pushed",
                    },
                )
                if resp.status_code == 401:
                    raise CommandError("GitHub returned 401. Token invalid or expired.")
                if resp.status_code == 403:
                    raise CommandError(
                        f"GitHub returned 403 (rate-limited or insufficient "
                        f"scope): {resp.text[:200]}"
                    )
                resp.raise_for_status()
                batch = resp.json()
                if not batch:
                    return
                yield from batch
                if len(batch) < PER_PAGE:
                    return
                page += 1

    # ─────────────────────────────────────────────
    # Upsert one repo into Project
    # ─────────────────────────────────────────────

    def _upsert(self, repo: dict) -> bool:
        """
        Create or refresh one Project row. Returns True if newly created.

        We DO NOT overwrite fields the local user might have set manually:
        `local_path`, `status`, `readiness_score`, `git_metadata`, `wiki_path`.
        """
        # Replace `/` with `-` first so org/repo → org-repo, then slugify.
        slug = slugify(repo["full_name"].replace("/", "-"))[:50] or repo["name"]
        language = repo.get("language")
        topics = list(repo.get("topics") or [])
        pushed = parse_datetime(repo["pushed_at"]) if repo.get("pushed_at") else None

        project, created = Project.objects.get_or_create(
            slug=slug,
            defaults={
                "name": repo["name"],
                "description": (repo.get("description") or "")[:1000],
                "repo_url": repo.get("html_url") or "",
                "stack": [language] if language else [],
                "tags": topics,
                "last_activity_at": pushed,
            },
        )
        if created:
            return True

        # Refresh remote-derived fields only; leave user-owned fields alone.
        project.name = repo["name"]
        project.description = (repo.get("description") or "")[:1000]
        project.repo_url = repo.get("html_url") or project.repo_url
        if language:
            project.stack = self._merge_stack(project.stack, language)
        if topics:
            project.tags = self._merge_tags(project.tags, topics)
        if pushed:
            project.last_activity_at = pushed
        project.save(
            update_fields=[
                "name",
                "description",
                "repo_url",
                "stack",
                "tags",
                "last_activity_at",
                "updated_at",
            ]
        )
        return False

    def _merge_stack(self, current: list, language: str) -> list:
        if language in current:
            return current
        return [language, *current]

    def _merge_tags(self, current: list, incoming: list) -> list:
        merged = list(current)
        for t in incoming:
            if t not in merged:
                merged.append(t)
        return merged
