"""Content + backlinks + inbox endpoints, exercised against a tmp vault."""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.knowledge.models import KnowledgePage


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_wiki", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def vault(tmp_path, settings):
    """Point KNOWLEDGE_VAULT_PATH at a clean tmp dir for each test."""
    settings.KNOWLEDGE_VAULT_PATH = tmp_path
    return tmp_path


# ─────────────────────────────────────────────
# Content endpoint
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_content_returns_file_text(client, vault):
    (vault / "hello.md").write_text("# Hello\n\nBody.\n", encoding="utf-8")
    page = KnowledgePage.objects.create(title="Hello", slug="hello", path="hello.md")

    resp = client.get(f"/api/knowledge/pages/{page.pk}/content/")
    assert resp.status_code == 200
    body = resp.json()
    assert body["path"] == "hello.md"
    assert "Body." in body["content"]


@pytest.mark.django_db
def test_content_404_when_file_missing(client, vault):
    page = KnowledgePage.objects.create(title="X", slug="x", path="ghost.md")
    resp = client.get(f"/api/knowledge/pages/{page.pk}/content/")
    assert resp.status_code == 404


@pytest.mark.django_db
def test_content_refuses_path_traversal(client, vault):
    """A page whose path tries to escape the vault must return 404."""
    page = KnowledgePage.objects.create(
        title="Sneaky", slug="sneaky", path="../etc/passwd"
    )
    resp = client.get(f"/api/knowledge/pages/{page.pk}/content/")
    assert resp.status_code == 404


# ─────────────────────────────────────────────
# Backlinks endpoint
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_backlinks_finds_wikilinks(client, vault):
    """A page that contains [[Other]] should appear in /backlinks/ for Other."""
    (vault / "other.md").write_text("# Other", encoding="utf-8")
    (vault / "linker.md").write_text("see also [[Other]] for context", encoding="utf-8")

    other = KnowledgePage.objects.create(title="Other", slug="other", path="other.md")
    linker = KnowledgePage.objects.create(
        title="Linker", slug="linker", path="linker.md"
    )

    resp = client.get(f"/api/knowledge/pages/{other.pk}/backlinks/")
    assert resp.status_code == 200
    results = resp.json()["results"]
    assert len(results) == 1
    assert results[0]["id"] == str(linker.pk)
    assert results[0]["title"] == "Linker"


@pytest.mark.django_db
def test_backlinks_matches_by_slug_or_stem(client, vault):
    (vault / "kebab.md").write_text("# Kebab Page", encoding="utf-8")
    (vault / "by-slug.md").write_text("[[kebab]] linked by slug", encoding="utf-8")
    (vault / "by-stem.md").write_text("[[kebab]] linked by stem", encoding="utf-8")

    target = KnowledgePage.objects.create(
        title="Kebab Page", slug="kebab", path="kebab.md"
    )
    KnowledgePage.objects.create(title="A", slug="a", path="by-slug.md")
    KnowledgePage.objects.create(title="B", slug="b", path="by-stem.md")

    resp = client.get(f"/api/knowledge/pages/{target.pk}/backlinks/")
    assert resp.status_code == 200
    titles = sorted(r["title"] for r in resp.json()["results"])
    assert titles == ["A", "B"]


@pytest.mark.django_db
def test_backlinks_empty_when_no_links(client, vault):
    (vault / "lonely.md").write_text("# Lonely", encoding="utf-8")
    page = KnowledgePage.objects.create(title="Lonely", slug="lonely", path="lonely.md")
    resp = client.get(f"/api/knowledge/pages/{page.pk}/backlinks/")
    assert resp.json()["results"] == []


# ─────────────────────────────────────────────
# Inbox endpoint
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_inbox_lists_files(client, vault):
    inbox = vault / "inbox"
    inbox.mkdir()
    (inbox / "first.md").write_text("first", encoding="utf-8")
    (inbox / "nested").mkdir()
    (inbox / "nested" / "second.md").write_text("second", encoding="utf-8")

    resp = client.get("/api/knowledge/inbox/")
    assert resp.status_code == 200
    results = resp.json()["results"]
    paths = {r["path"] for r in results}
    assert paths == {"inbox/first.md", "inbox/nested/second.md"}


@pytest.mark.django_db
def test_inbox_empty_when_dir_missing(client, vault):
    resp = client.get("/api/knowledge/inbox/")
    assert resp.status_code == 200
    assert resp.json() == {"results": []}


@pytest.mark.django_db
def test_inbox_requires_auth(vault):
    assert APIClient().get("/api/knowledge/inbox/").status_code in (401, 403)
