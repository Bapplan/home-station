"""Settings endpoints — schedules, mounts, about."""

import pytest
from django.contrib.auth import get_user_model
from django_q.models import Schedule
from rest_framework.test import APIClient


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_set", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


def _make_schedule(name: str, minutes: int) -> Schedule:
    return Schedule.objects.create(
        name=name,
        func="apps.knowledge.tasks.run_index_vault",
        schedule_type=Schedule.MINUTES,
        minutes=minutes,
        repeats=-1,
    )


# ─────────────────────────────────────────────
# auth
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_schedules_require_auth():
    assert APIClient().get("/api/settings/schedules/").status_code in (401, 403)
    assert APIClient().get("/api/settings/mounts/").status_code in (401, 403)
    assert APIClient().get("/api/settings/about/").status_code in (401, 403)


# ─────────────────────────────────────────────
# schedules
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_list_schedules_returns_all_rows(client):
    _make_schedule("knowledge.index_every_15m", 15)
    _make_schedule("services.check_every_5m", 5)
    body = client.get("/api/settings/schedules/").json()
    names = {r["name"] for r in body["results"]}
    assert names == {"knowledge.index_every_15m", "services.check_every_5m"}


@pytest.mark.django_db
def test_update_schedule_sets_minutes(client):
    _make_schedule("knowledge.index_every_15m", 15)
    resp = client.patch(
        "/api/settings/schedules/knowledge.index_every_15m/",
        {"minutes": 30},
        format="json",
    )
    assert resp.status_code == 200
    assert resp.json()["minutes"] == 30
    assert Schedule.objects.get(name="knowledge.index_every_15m").minutes == 30


@pytest.mark.django_db
def test_update_schedule_validates_bounds(client):
    _make_schedule("knowledge.index_every_15m", 15)
    for bad in [0, -1, 24 * 60 + 1, "x"]:
        resp = client.patch(
            "/api/settings/schedules/knowledge.index_every_15m/",
            {"minutes": bad},
            format="json",
        )
        assert resp.status_code == 400, bad


@pytest.mark.django_db
def test_update_schedule_404_when_missing(client):
    resp = client.patch(
        "/api/settings/schedules/does-not-exist/",
        {"minutes": 5},
        format="json",
    )
    assert resp.status_code == 404


# ─────────────────────────────────────────────
# mounts + about
# ─────────────────────────────────────────────


@pytest.mark.django_db
def test_mounts_lists_four_paths_with_modes(client):
    body = client.get("/api/settings/mounts/").json()
    labels = {r["label"] for r in body["results"]}
    assert labels == {"Knowledge Vault", "Hermes data", "Hermes inbox", "Projects"}
    modes = {r["label"]: r["mode"] for r in body["results"]}
    assert modes["Hermes inbox"] == "rw"
    assert modes["Knowledge Vault"] == "ro"
    assert modes["Hermes data"] == "ro"
    assert modes["Projects"] == "ro"


@pytest.mark.django_db
def test_about_returns_version_and_links(client):
    body = client.get("/api/settings/about/").json()
    assert "version" in body
    assert body["links"]["openapi"] == "/api/schema/"
