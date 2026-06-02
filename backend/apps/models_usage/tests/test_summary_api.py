"""GET /api/model-usage/summary/ — aggregate endpoint."""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.models_usage.models import ModelUsage


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u_mu", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_summary_requires_auth():
    assert APIClient().get("/api/model-usage/summary/").status_code in (401, 403)


@pytest.mark.django_db
def test_summary_aggregates_by_provider_and_model(client):
    today = date.today()
    ModelUsage.objects.create(
        provider="anthropic",
        model="claude-opus-4-7",
        input_tokens=1000,
        output_tokens=500,
        cost_usd=Decimal("1.50"),
        period_date=today,
    )
    ModelUsage.objects.create(
        provider="anthropic",
        model="claude-sonnet-4-6",
        input_tokens=200,
        output_tokens=100,
        cost_usd=Decimal("0.20"),
        period_date=today,
    )
    ModelUsage.objects.create(
        provider="openai",
        model="gpt-5",
        input_tokens=300,
        output_tokens=150,
        cost_usd=Decimal("0.40"),
        period_date=today,
    )

    body = client.get("/api/model-usage/summary/").json()
    assert body["total_usd"] == "2.10"
    assert body["total_input_tokens"] == 1500
    assert body["total_output_tokens"] == 750

    providers = {p["provider"]: p for p in body["by_provider"]}
    assert providers["anthropic"]["cost_usd"] == 1.70
    assert providers["openai"]["cost_usd"] == 0.40
    # Higher-cost provider sorts first
    assert body["by_provider"][0]["provider"] == "anthropic"

    # by_model contains every (provider, model) pair
    models = {(m["provider"], m["model"]) for m in body["by_model"]}
    assert ("anthropic", "claude-opus-4-7") in models
    assert ("openai", "gpt-5") in models


@pytest.mark.django_db
def test_summary_window_excludes_older_rows(client):
    today = date.today()
    ModelUsage.objects.create(
        provider="anthropic",
        model="claude-opus-4-7",
        cost_usd=Decimal("1.00"),
        period_date=today,
    )
    ModelUsage.objects.create(
        provider="anthropic",
        model="claude-opus-4-7",
        cost_usd=Decimal("99.00"),
        period_date=today - timedelta(days=60),
    )
    body = client.get("/api/model-usage/summary/?days=30").json()
    assert body["total_usd"] == "1.00"


@pytest.mark.django_db
def test_summary_daily_series_is_zero_filled(client):
    body = client.get("/api/model-usage/summary/?days=7").json()
    assert body["window_days"] == 7
    assert len(body["daily"]) == 7
    # All zeros when no usage rows exist
    assert all(d["cost_usd"] == 0.0 for d in body["daily"])
