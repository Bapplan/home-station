"""Model/API usage events — supports manual entry and idempotent imports."""

from django.db import models
from apps.core.models import BaseModel


class ModelUsage(BaseModel):
    """
    Records a single LLM API usage event.

    Supports both manual entries (external_id="") and idempotent imports
    from provider billing APIs. The conditional unique constraint on
    (provider, model, external_id) prevents duplicate imports while
    allowing multiple manual entries with no external_id.
    """

    provider = models.CharField(max_length=60)
    model = models.CharField(max_length=120)
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    cost_usd = models.DecimalField(max_digits=10, decimal_places=4, default=0)
    period_date = models.DateField(null=True, blank=True)
    external_id = models.CharField(max_length=200, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "model", "external_id"],
                name="uniq_usage_import",
                # Only enforce uniqueness when external_id is non-empty;
                # manual entries (external_id="") may freely coexist.
                condition=models.Q(external_id__gt=""),
            )
        ]

    def __str__(self) -> str:
        return f"{self.provider}/{self.model} – {self.cost_usd} USD"
