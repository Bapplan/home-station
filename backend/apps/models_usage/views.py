"""ModelUsage read endpoints + /summary/ aggregate."""

from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Sum
from rest_framework import mixins, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import ModelUsage
from .serializers import ModelUsageSerializer


class ModelUsageViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Read-only ViewSet for LLM API usage events.

    GET /api/model-usage/      — list all usage records
    GET /api/model-usage/{id}/ — retrieve single record
    """

    queryset = ModelUsage.objects.all().order_by("-period_date", "-created_at")
    serializer_class = ModelUsageSerializer


# ─────────────────────────────────────────────
# Summary endpoint — feeds /models Cost + Providers tabs
#
# Response shape:
#   {
#     "window_days": int,
#     "total_usd": str,
#     "total_input_tokens": int,
#     "total_output_tokens": int,
#     "by_provider": [{ provider, cost_usd, input_tokens, output_tokens }],
#     "by_model":    [{ provider, model, cost_usd, input_tokens, output_tokens }],
#     "daily":       [{ date: "YYYY-MM-DD", cost_usd: float }]   # oldest → newest
#   }
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def models_summary(request):
    """Aggregate cost + tokens across a recent window (default 30 days)."""
    window_days = int(request.query_params.get("days", "30"))
    since = date.today() - timedelta(days=window_days - 1)

    qs = ModelUsage.objects.filter(period_date__gte=since)

    totals = qs.aggregate(
        cost=Sum("cost_usd"),
        ins=Sum("input_tokens"),
        outs=Sum("output_tokens"),
    )

    # ─────────────────────────────────────────────
    # Provider / model breakdowns — defaultdict + single qs scan
    # ─────────────────────────────────────────────
    by_provider: dict[str, dict] = defaultdict(
        lambda: {"cost_usd": Decimal("0"), "input_tokens": 0, "output_tokens": 0}
    )
    by_model: dict[tuple[str, str], dict] = defaultdict(
        lambda: {"cost_usd": Decimal("0"), "input_tokens": 0, "output_tokens": 0}
    )

    for row in qs.values(
        "provider", "model", "cost_usd", "input_tokens", "output_tokens"
    ):
        prov = row["provider"]
        model = row["model"]
        by_provider[prov]["cost_usd"] += row["cost_usd"]
        by_provider[prov]["input_tokens"] += row["input_tokens"]
        by_provider[prov]["output_tokens"] += row["output_tokens"]
        by_model[(prov, model)]["cost_usd"] += row["cost_usd"]
        by_model[(prov, model)]["input_tokens"] += row["input_tokens"]
        by_model[(prov, model)]["output_tokens"] += row["output_tokens"]

    # ─────────────────────────────────────────────
    # Daily series — bucketed by period_date, oldest first, zero-filled
    # ─────────────────────────────────────────────
    daily_map: dict[date, Decimal] = defaultdict(lambda: Decimal("0"))
    for row in qs.values("period_date", "cost_usd"):
        if row["period_date"]:
            daily_map[row["period_date"]] += row["cost_usd"]

    daily = []
    for offset in range(window_days):
        day = since + timedelta(days=offset)
        daily.append({"date": day.isoformat(), "cost_usd": float(daily_map[day])})

    return Response(
        {
            "window_days": window_days,
            "total_usd": f"{totals['cost'] or Decimal('0'):.2f}",
            "total_input_tokens": totals["ins"] or 0,
            "total_output_tokens": totals["outs"] or 0,
            "by_provider": sorted(
                (
                    {
                        "provider": provider,
                        "cost_usd": float(data["cost_usd"]),
                        "input_tokens": data["input_tokens"],
                        "output_tokens": data["output_tokens"],
                    }
                    for provider, data in by_provider.items()
                ),
                key=lambda r: -r["cost_usd"],
            ),
            "by_model": sorted(
                (
                    {
                        "provider": prov,
                        "model": model,
                        "cost_usd": float(data["cost_usd"]),
                        "input_tokens": data["input_tokens"],
                        "output_tokens": data["output_tokens"],
                    }
                    for (prov, model), data in by_model.items()
                ),
                key=lambda r: -r["cost_usd"],
            ),
            "daily": daily,
        }
    )
