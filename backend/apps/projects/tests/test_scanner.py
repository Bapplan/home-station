"""
scan_project_repos: caches git metadata, computes readiness score.

Uses real git via subprocess so the tests prove the command works end-to-end
against a tmp repo. Skips projects whose local_path doesn't exist.
"""

import subprocess
import pytest
from pathlib import Path
from django.core.management import call_command
from apps.projects.models import Project


def _init_repo(path: Path) -> None:
    subprocess.run(["git", "init", "-q", "-b", "main"], cwd=path, check=True)
    subprocess.run(
        [
            "git",
            "-c",
            "user.email=x@x",
            "-c",
            "user.name=x",
            "commit",
            "--allow-empty",
            "-qm",
            "init",
        ],
        cwd=path,
        check=True,
    )


@pytest.mark.django_db
def test_scan_caches_git_metadata(tmp_path: Path):
    repo = tmp_path / "demo"
    repo.mkdir()
    _init_repo(repo)

    Project.objects.create(name="Demo", slug="demo", local_path=str(repo))
    call_command("scan_project_repos")

    p = Project.objects.get(slug="demo")
    assert p.git_metadata["branch"] == "main"
    assert "init" in p.git_metadata["last_commit"]
    assert p.git_metadata["dirty"] is False
    assert "remote" in p.git_metadata  # may be "" if no remote set


@pytest.mark.django_db
def test_scan_detects_dirty_tree(tmp_path: Path):
    repo = tmp_path / "dirty"
    repo.mkdir()
    _init_repo(repo)
    (repo / "untracked.txt").write_text("x")

    Project.objects.create(name="Dirty", slug="dirty", local_path=str(repo))
    call_command("scan_project_repos")

    p = Project.objects.get(slug="dirty")
    assert p.git_metadata["dirty"] is True


@pytest.mark.django_db
def test_readiness_zero_when_no_docs(tmp_path: Path):
    repo = tmp_path / "bare"
    repo.mkdir()
    _init_repo(repo)

    Project.objects.create(name="Bare", slug="bare", local_path=str(repo))
    call_command("scan_project_repos")

    p = Project.objects.get(slug="bare")
    assert p.readiness_score == 0


@pytest.mark.django_db
def test_readiness_full_when_all_docs_present(tmp_path: Path):
    repo = tmp_path / "full"
    repo.mkdir()
    _init_repo(repo)
    for doc in [
        "AGENTS.md",
        "PROJECT_CONTEXT.md",
        "ARCHITECTURE.md",
        "DECISIONS.md",
        "TODO.md",
        "README.md",
    ]:
        (repo / doc).write_text("x")

    Project.objects.create(name="Full", slug="full", local_path=str(repo))
    call_command("scan_project_repos")

    p = Project.objects.get(slug="full")
    assert p.readiness_score == 100


@pytest.mark.django_db
def test_readiness_partial(tmp_path: Path):
    repo = tmp_path / "half"
    repo.mkdir()
    _init_repo(repo)
    (repo / "README.md").write_text("x")
    (repo / "ARCHITECTURE.md").write_text("x")
    (repo / "TODO.md").write_text("x")

    Project.objects.create(name="Half", slug="half", local_path=str(repo))
    call_command("scan_project_repos")

    p = Project.objects.get(slug="half")
    # 3 of 6 → 50
    assert p.readiness_score == 50


@pytest.mark.django_db
def test_scan_skips_missing_path(tmp_path: Path):
    Project.objects.create(
        name="Gone", slug="gone", local_path=str(tmp_path / "does-not-exist")
    )
    call_command("scan_project_repos")
    p = Project.objects.get(slug="gone")
    assert p.git_metadata == {}
    assert p.readiness_score == 0


@pytest.mark.django_db
def test_scan_skips_empty_local_path():
    Project.objects.create(name="None", slug="none-proj", local_path="")
    call_command("scan_project_repos")  # must not raise
    p = Project.objects.get(slug="none-proj")
    assert p.git_metadata == {}
