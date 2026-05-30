"""ModelUsage list/retrieve endpoints."""

import pytest
from decimal import Decimal
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.models_usage.models import ModelUsage


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_requires_auth():
    assert APIClient().get("/api/model-usage/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_usage(client):
    ModelUsage.objects.create(
        provider="anthropic", model="claude", cost_usd=Decimal("0.01")
    )
    resp = client.get("/api/model-usage/")
    assert resp.status_code == 200
