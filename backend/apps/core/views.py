"""Dashboard summary endpoint.

Single endpoint backing both the existing home cards and the new hero
strip (redesign-spec D3). Returns:

  Legacy card fields (kept for backward compat — used by ActiveProjectsCard,
  OpenReviewCard, WikiHealthCard):
    - active_projects: int
    - open_review_items: int
    - wiki_stale: int
    - services: [{ slug, name, current_status }, ...]

  New D3 hero fields (consumed by HeroStrip via useDashboardSummary):
    - hermes:           { state, lastSeenAt }
    - services_summary: { up, total }
    - openReview:       { count }
    - todayCost:        { totalUsd, spark: [{ t, v }, ...] }

All data is fetched in a single response so the home dashboard can fill
every card + the hero strip in one round trip.
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.db.models import Sum
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.hermes.services.hermes_reader import HermesReader
from apps.knowledge.models import KnowledgePage, PageStatus
from apps.models_usage.models import ModelUsage
from apps.projects.models import Project, ProjectStatus
from apps.services.models import ServiceStatus
from apps.tasks.models import ReviewItem, ReviewItemStatus


# ─────────────────────────────────────────────
# Hero sub-builders — each returns a small dict for one tile
# ─────────────────────────────────────────────


def _hermes_tile() -> dict:
    """Read the Hermes status.json off the read-only mount.

    HermesReader returns `{ "online": bool, ... }` or `{ "online": False,
    "reason": "no status file" }` when the mount is empty. We map that to
    the D3 contract {state, lastSeenAt}:
      online == True                          → "running"
      online == False, reason == no file      → "unknown"
      online == False, any other reason       → "down"
    """
    try:
        raw = HermesReader(root=Path(settings.HERMES_DATA_PATH)).status()
    except Exception:  # noqa: BLE001 — endpoint must never 500 on Hermes I/O
        raw = {"online": False, "reason": "reader error"}

    online = bool(raw.get("online"))
    reason = (raw.get("reason") or "").lower()
    if online:
        state = "running"
    elif "no status file" in reason or not reason:
        state = "unknown"
    else:
        state = "down"

    last_seen = raw.get("lastSeenAt") or raw.get("last_seen_at") or raw.get("last_seen")
    return {"state": state, "lastSeenAt": last_seen}


def _services_summary() -> dict:
    """X/Y up — single int comparison, no per-row work."""
    total = ServiceStatus.objects.count()
    up = ServiceStatus.objects.filter(current_status="ok").count()
    return {"up": up, "total": total}


def _today_cost_tile() -> dict:
    """Total cost today + 24-bucket hourly sparkline.

    Buckets are oldest → newest in UTC. Each ModelUsage row contributes
    its cost into the bucket matching its created_at hour. Rows without
    created_at are skipped. An empty result set yields a flat sparkline
    of zeros so the hero still renders.
    """
    today = date.today()
    qs = ModelUsage.objects.filter(period_date=today)

    total = qs.aggregate(t=Sum("cost_usd"))["t"] or Decimal("0")

    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    buckets: list[Decimal] = [Decimal("0") for _ in range(24)]
    for row in qs.only("cost_usd", "created_at"):
        if not row.created_at:
            continue
        delta_hours = int(
            (now - row.created_at.astimezone(timezone.utc)).total_seconds() // 3600
        )
        if 0 <= delta_hours < 24:
            buckets[23 - delta_hours] += row.cost_usd

    spark = [
        {
            "t": (now - timedelta(hours=23 - i)).isoformat(),
            "v": float(buckets[i]),
        }
        for i in range(24)
    ]
    return {"totalUsd": f"{total:.2f}", "spark": spark}


# ─────────────────────────────────────────────
# Dashboard summary endpoint
# ─────────────────────────────────────────────


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    """Return everything the home page needs in one round trip."""
    services_qs = list(ServiceStatus.objects.values("slug", "name", "current_status"))
    open_review_count = ReviewItem.objects.filter(status=ReviewItemStatus.OPEN).count()

    return Response(
        {
            # Legacy card fields — kept for backward compat.
            "active_projects": Project.objects.filter(
                status=ProjectStatus.ACTIVE
            ).count(),
            "open_review_items": open_review_count,
            "wiki_stale": KnowledgePage.objects.filter(status=PageStatus.STALE).count(),
            "services": services_qs,
            # New D3 hero fields.
            "hermes": _hermes_tile(),
            "services_summary": _services_summary(),
            "openReview": {"count": open_review_count},
            "todayCost": _today_cost_tile(),
        }
    )
