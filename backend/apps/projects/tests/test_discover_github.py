"""
discover_github_repos: GitHub API → Project upsert.

Mocks the GitHub API via respx so the test runs offline. Covers: pagination,
idempotent upsert, error on missing token, partial-field refresh that
respects user-owned fields.
"""

import httpx
import pytest
import respx
from django.core.management import CommandError, call_command

from apps.projects.models import Project, ProjectStatus


# ─────────────────────────────────────────────
# Fixture builder — a single GitHub /user/repos response page
# ─────────────────────────────────────────────


def repo_payload(name, full_name=None, **overrides):
    payload = {
        "name": name,
        "full_name": full_name or f"andershedborg/{name}",
        "description": f"{name} description",
        "html_url": f"https://github.com/andershedborg/{name}",
        "language": "Python",
        "topics": ["dashboard"],
        "pushed_at": "2026-05-30T12:00:00Z",
    }
    payload.update(overrides)
    return payload


@pytest.fixture
def patch_token(monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "test-token")


# ─────────────────────────────────────────────
# Happy path
# ─────────────────────────────────────────────


@pytest.mark.django_db
@respx.mock
def test_discovers_and_creates_projects(patch_token):
    respx.get("https://api.github.com/user/repos").mock(
        return_value=httpx.Response(
            200,
            json=[
                repo_payload("c-app"),
                repo_payload(
                    "ikan-bakar-pos", language="TypeScript", topics=["pos", "indonesia"]
                ),
            ],
        )
    )

    call_command("discover_github_repos")

    assert Project.objects.count() == 2
    c_app = Project.objects.get(slug="andershedborg-c-app")
    assert c_app.repo_url == "https://github.com/andershedborg/c-app"
    assert c_app.stack == ["Python"]
    assert "dashboard" in c_app.tags
    assert c_app.last_activity_at is not None


@pytest.mark.django_db
@respx.mock
def test_paginates(patch_token):
    # First page exactly PER_PAGE rows → triggers a second request
    page1 = [repo_payload(f"repo-{i}") for i in range(100)]
    page2 = [repo_payload("last-repo")]
    respx.get("https://api.github.com/user/repos").mock(
        side_effect=[
            httpx.Response(200, json=page1),
            httpx.Response(200, json=page2),
        ]
    )

    call_command("discover_github_repos")

    assert Project.objects.count() == 101
    assert Project.objects.filter(slug__endswith="last-repo").exists()


# ─────────────────────────────────────────────
# Idempotent upsert
# ─────────────────────────────────────────────


@pytest.mark.django_db
@respx.mock
def test_idempotent_rerun(patch_token):
    payload = [repo_payload("c-app")]
    respx.get("https://api.github.com/user/repos").mock(
        return_value=httpx.Response(200, json=payload)
    )

    call_command("discover_github_repos")
    call_command("discover_github_repos")

    assert Project.objects.filter(slug="andershedborg-c-app").count() == 1


@pytest.mark.django_db
@respx.mock
def test_refresh_does_not_clobber_user_fields(patch_token):
    """User edited local_path + status in admin — discovery must respect that."""
    Project.objects.create(
        slug="andershedborg-c-app",
        name="C-App",
        local_path="/Users/andershedborg/projects/c-app",
        status=ProjectStatus.ARCHIVED,
        readiness_score=66,
    )
    respx.get("https://api.github.com/user/repos").mock(
        return_value=httpx.Response(200, json=[repo_payload("c-app")])
    )

    call_command("discover_github_repos")

    p = Project.objects.get(slug="andershedborg-c-app")
    assert p.local_path == "/Users/andershedborg/projects/c-app"
    assert p.status == ProjectStatus.ARCHIVED
    assert p.readiness_score == 66
    # Remote-derived fields ARE updated
    assert p.repo_url == "https://github.com/andershedborg/c-app"
    assert "Python" in p.stack


@pytest.mark.django_db
@respx.mock
def test_refresh_merges_tags_without_dupes(patch_token):
    Project.objects.create(
        slug="andershedborg-c-app",
        name="C-App",
        tags=["dashboard", "custom-tag"],
    )
    respx.get("https://api.github.com/user/repos").mock(
        return_value=httpx.Response(
            200,
            json=[
                repo_payload("c-app", topics=["dashboard", "python"]),
            ],
        )
    )

    call_command("discover_github_repos")

    p = Project.objects.get(slug="andershedborg-c-app")
    assert p.tags == ["dashboard", "custom-tag", "python"]


# ─────────────────────────────────────────────
# Error paths
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_missing_token_raises(monkeypatch):
    monkeypatch.delenv("GITHUB_TOKEN", raising=False)
    with pytest.raises(CommandError, match="GITHUB_TOKEN"):
        call_command("discover_github_repos")


@pytest.mark.django_db
@respx.mock
def test_401_raises_clear_error(patch_token):
    respx.get("https://api.github.com/user/repos").mock(
        return_value=httpx.Response(401, json={"message": "Bad credentials"})
    )
    with pytest.raises(CommandError, match="401"):
        call_command("discover_github_repos")


@pytest.mark.django_db
@respx.mock
def test_403_raises_clear_error(patch_token):
    respx.get("https://api.github.com/user/repos").mock(
        return_value=httpx.Response(403, json={"message": "rate-limited"})
    )
    with pytest.raises(CommandError, match="403"):
        call_command("discover_github_repos")
