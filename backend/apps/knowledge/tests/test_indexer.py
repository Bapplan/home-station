"""
index_knowledge_vault: walks vault, parses frontmatter, idempotent via
content_hash, raises ReviewItems for missing-frontmatter / stale.
"""
import os
import pytest
from datetime import datetime, timedelta
from pathlib import Path
from django.core.management import call_command

from apps.knowledge.models import KnowledgePage, PageStatus
from apps.projects.models import Project
from apps.tasks.models import ReviewItem, ReviewItemType, ReviewItemStatus


@pytest.fixture
def fake_vault(tmp_path: Path) -> Path:
    (tmp_path / "projects" / "c-app").mkdir(parents=True)
    (tmp_path / "projects" / "c-app" / "ARCHITECTURE.md").write_text(
        "---\ntitle: Arch\nstatus: approved\ntags: [c-app, architecture]\n---\nhello"
    )
    (tmp_path / "personal").mkdir()
    (tmp_path / "personal" / "no_fm.md").write_text("just text without frontmatter")
    return tmp_path


@pytest.mark.django_db
def test_indexer_creates_pages(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    call_command("index_knowledge_vault")
    paths = set(KnowledgePage.objects.values_list("path", flat=True))
    assert "projects/c-app/ARCHITECTURE.md" in paths
    assert "personal/no_fm.md" in paths


@pytest.mark.django_db
def test_indexer_parses_frontmatter(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    call_command("index_knowledge_vault")
    page = KnowledgePage.objects.get(path="projects/c-app/ARCHITECTURE.md")
    assert page.title == "Arch"
    assert page.status == PageStatus.APPROVED
    assert "c-app" in page.tags


@pytest.mark.django_db
def test_indexer_links_project_when_slug_exists(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    Project.objects.create(name="C-App", slug="c-app")
    call_command("index_knowledge_vault")
    page = KnowledgePage.objects.get(path="projects/c-app/ARCHITECTURE.md")
    assert page.project is not None
    assert page.project.slug == "c-app"


@pytest.mark.django_db
def test_indexer_is_idempotent_via_content_hash(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    call_command("index_knowledge_vault")
    first = KnowledgePage.objects.get(path="projects/c-app/ARCHITECTURE.md")
    first_updated = first.updated_at
    call_command("index_knowledge_vault")
    second = KnowledgePage.objects.get(path="projects/c-app/ARCHITECTURE.md")
    # Same content hash → row should NOT have been re-saved
    assert second.content_hash == first.content_hash
    assert second.updated_at == first_updated


@pytest.mark.django_db
def test_indexer_raises_missing_frontmatter_review(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    call_command("index_knowledge_vault")
    item = ReviewItem.objects.filter(
        dedupe_key="missing_fm:personal/no_fm.md").first()
    assert item is not None
    assert item.item_type == ReviewItemType.WIKI_UPDATE
    assert item.status == ReviewItemStatus.OPEN


@pytest.mark.django_db
def test_indexer_raises_stale_review(tmp_path: Path, settings):
    settings.KNOWLEDGE_VAULT_PATH = tmp_path
    old_file = tmp_path / "old.md"
    old_file.write_text("---\ntitle: old\n---\nx")
    # Backdate mtime by 200 days
    old = (datetime.now() - timedelta(days=200)).timestamp()
    os.utime(old_file, (old, old))

    call_command("index_knowledge_vault")
    page = KnowledgePage.objects.get(path="old.md")
    assert page.status == PageStatus.STALE
    assert ReviewItem.objects.filter(dedupe_key="stale:old.md").exists()


@pytest.mark.django_db
def test_indexer_missing_vault_does_not_crash(tmp_path: Path, settings):
    settings.KNOWLEDGE_VAULT_PATH = tmp_path / "nonexistent"
    call_command("index_knowledge_vault")  # should not raise
    assert KnowledgePage.objects.count() == 0
