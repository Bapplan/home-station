"""ModelUsage: defaults, idempotent re-import via (provider,model,external_id)."""

import pytest
from decimal import Decimal
from django.db import IntegrityError, transaction
from apps.models_usage.models import ModelUsage


@pytest.mark.django_db
def test_defaults():
    m = ModelUsage.objects.create(
        provider="anthropic",
        model="claude",
    )
    assert m.input_tokens == 0
    assert m.output_tokens == 0
    assert m.cost_usd == Decimal("0.0000")
    assert m.external_id == ""
    assert m.period_date is None
    assert m.metadata == {}


@pytest.mark.django_db
def test_duplicate_external_id_blocked_per_provider_model():
    ModelUsage.objects.create(
        provider="anthropic",
        model="claude",
        external_id="evt_1",
        cost_usd=Decimal("0.01"),
    )
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            ModelUsage.objects.create(
                provider="anthropic",
                model="claude",
                external_id="evt_1",
                cost_usd=Decimal("0.02"),
            )


@pytest.mark.django_db
def test_empty_external_id_allows_duplicates():
    """Manual entries (no external_id) must not collide."""
    for _ in range(3):
        ModelUsage.objects.create(
            provider="openai",
            model="gpt-4o",
            external_id="",
        )
    assert ModelUsage.objects.filter(external_id="").count() == 3


@pytest.mark.django_db
def test_same_external_id_different_provider_or_model_allowed():
    ModelUsage.objects.create(
        provider="anthropic",
        model="claude",
        external_id="evt_2",
    )
    # different provider
    ModelUsage.objects.create(
        provider="openai",
        model="claude",
        external_id="evt_2",
    )
    # different model
    ModelUsage.objects.create(
        provider="anthropic",
        model="haiku",
        external_id="evt_2",
    )
    assert ModelUsage.objects.filter(external_id="evt_2").count() == 3
