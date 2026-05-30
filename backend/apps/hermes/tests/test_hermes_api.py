"""Hermes read-only endpoints — must work whether or not hermes files exist."""

import json
import pytest
from pathlib import Path
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_hermes", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_status_missing_files(client, settings, tmp_path: Path):
    settings.HERMES_DATA_PATH = tmp_path
    resp = client.get("/api/hermes/status/")
    assert resp.status_code == 200
    assert resp.json() == {"online": False, "reason": "no status file"}


@pytest.mark.django_db
def test_status_present(client, settings, tmp_path: Path):
    settings.HERMES_DATA_PATH = tmp_path
    (tmp_path / "status.json").write_text(json.dumps({"online": True}))
    resp = client.get("/api/hermes/status/")
    assert resp.status_code == 200
    assert resp.json() == {"online": True}


@pytest.mark.django_db
def test_sessions_empty(client, settings, tmp_path: Path):
    settings.HERMES_DATA_PATH = tmp_path
    resp = client.get("/api/hermes/sessions/")
    assert resp.status_code == 200
    assert resp.json() == []


@pytest.mark.django_db
def test_skills_empty(client, settings, tmp_path: Path):
    settings.HERMES_DATA_PATH = tmp_path
    resp = client.get("/api/hermes/skills/")
    assert resp.status_code == 200
    assert resp.json() == []


@pytest.mark.django_db
def test_requires_auth():
    from rest_framework.test import APIClient

    assert APIClient().get("/api/hermes/status/").status_code in (401, 403)
