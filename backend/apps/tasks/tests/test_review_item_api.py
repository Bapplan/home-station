"""ReviewItem list/retrieve + approve/reject actions."""
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.tasks.models import ReviewItem, ReviewItemStatus, ReviewItemType


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_requires_auth():
    assert APIClient().get("/api/review-items/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_returns_items(client):
    ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE, title="A")
    resp = client.get("/api/review-items/")
    assert resp.status_code == 200


@pytest.mark.django_db
def test_approve_action(client):
    r = ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE, title="x", dedupe_key="dk1")
    resp = client.post(f"/api/review-items/{r.id}/approve/")
    assert resp.status_code == 200
    r.refresh_from_db()
    assert r.status == ReviewItemStatus.APPROVED


@pytest.mark.django_db
def test_reject_action(client):
    r = ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE, title="x", dedupe_key="dk2")
    resp = client.post(f"/api/review-items/{r.id}/reject/")
    assert resp.status_code == 200
    r.refresh_from_db()
    assert r.status == ReviewItemStatus.REJECTED


@pytest.mark.django_db
def test_approve_get_disallowed(client):
    r = ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE, title="x")
    resp = client.get(f"/api/review-items/{r.id}/approve/")
    assert resp.status_code == 405  # method not allowed
