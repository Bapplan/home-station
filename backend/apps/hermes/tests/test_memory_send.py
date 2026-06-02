"""Hermes memory + send endpoints."""

import json

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_h", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def hermes_paths(tmp_path, settings):
    """Point HERMES_DATA_PATH + HERMES_INBOX_PATH at isolated tmp dirs."""
    data = tmp_path / "data"
    inbox = tmp_path / "inbox"
    data.mkdir()
    settings.HERMES_DATA_PATH = data
    settings.HERMES_INBOX_PATH = inbox
    return data, inbox


# ─────────────────────────────────────────────
# memory endpoint
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_memory_returns_empty_dict_when_no_file(client, hermes_paths):
    assert client.get("/api/hermes/memory/").json() == {}


@pytest.mark.django_db
def test_memory_returns_file_contents(client, hermes_paths):
    data, _ = hermes_paths
    (data / "memory.json").write_text(
        json.dumps({"summary": "user prefers caveman mode", "facts": ["fact1"]})
    )
    body = client.get("/api/hermes/memory/").json()
    assert body["summary"] == "user prefers caveman mode"
    assert body["facts"] == ["fact1"]


# ─────────────────────────────────────────────
# send endpoint
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_send_requires_auth(hermes_paths):
    resp = APIClient().post("/api/hermes/send/", {"prompt": "x"}, format="json")
    assert resp.status_code in (401, 403)


@pytest.mark.django_db
def test_send_rejects_empty_prompt(client, hermes_paths):
    resp = client.post("/api/hermes/send/", {}, format="json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_send_writes_payload_to_inbox(client, hermes_paths):
    _, inbox = hermes_paths
    resp = client.post(
        "/api/hermes/send/",
        {"prompt": "refresh the wiki health page", "tags": ["wiki"]},
        format="json",
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["queued"] is True
    assert body["payload"]["prompt"] == "refresh the wiki health page"

    files = list(inbox.iterdir())
    assert len(files) == 1
    on_disk = json.loads(files[0].read_text())
    assert on_disk["prompt"] == "refresh the wiki health page"
    assert on_disk["tags"] == ["wiki"]
    assert on_disk["kind"] == "task"
    assert on_disk["source"] == "dashboard"


@pytest.mark.django_db
def test_send_creates_inbox_dir_if_missing(client, hermes_paths):
    _, inbox = hermes_paths
    assert not inbox.exists()
    client.post("/api/hermes/send/", {"prompt": "hi"}, format="json")
    assert inbox.exists()
    assert any(inbox.iterdir())
