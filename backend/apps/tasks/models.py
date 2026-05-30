"""Review queue — the only gate for changes into the Knowledge Vault."""
from django.db import models
from apps.core.models import BaseModel, Priority


# ─────────────────────────────────────────────
# Choices — item type and lifecycle status
# ─────────────────────────────────────────────

class ReviewItemType(models.TextChoices):
    """Classifies what kind of knowledge change is being proposed."""
    WIKI_UPDATE = "wiki_update", "Wiki update"
    NEW_DOCUMENT = "new_document", "New document"
    MISSING_DOC = "missing_doc", "Missing project doc"
    DUPLICATE_PAGE = "duplicate_page", "Duplicate page"
    STALE_PAGE = "stale_page", "Stale page"
    NEW_DECISION = "new_decision", "New decision"
    AGENT_MEMORY = "agent_memory", "Agent memory suggestion"


class ReviewItemStatus(models.TextChoices):
    """Lifecycle state of a review item."""
    OPEN = "open", "Open"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"
    MERGED = "merged", "Merged"


# ─────────────────────────────────────────────
# Model — ReviewItem
# ─────────────────────────────────────────────

class ReviewItem(BaseModel):
    """
    A single change proposal waiting for human review before entering
    the Knowledge Vault. The partial UniqueConstraint on dedupe_key
    ensures only one OPEN item exists per logical identity (non-empty
    dedupe_key); resolved items do not participate in the constraint.
    """

    item_type = models.CharField(max_length=40, choices=ReviewItemType.choices)
    title = models.CharField(max_length=300)
    body = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=ReviewItemStatus.choices,
        default=ReviewItemStatus.OPEN,
    )
    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.NORMAL,
    )
    # dedupe_key — logical identity of the change (e.g. "stale:path/to/page.md").
    # Empty string means "no deduplication"; indexed for fast lookups.
    dedupe_key = models.CharField(max_length=200, blank=True, db_index=True)
    # source_agent — optional agent that created this item.
    source_agent = models.ForeignKey(
        "agents.Agent",
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name="review_items",
    )
    source_path = models.CharField(max_length=600, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(BaseModel.Meta):
        constraints = [
            # Only one OPEN item per non-empty dedupe_key. Resolved items
            # (approved/rejected/merged) are excluded so the same key can
            # be re-opened later.
            models.UniqueConstraint(
                fields=["dedupe_key"],
                condition=(
                    models.Q(dedupe_key__gt="")
                    & models.Q(status=ReviewItemStatus.OPEN)
                ),
                name="uniq_open_dedupe_key",
            )
        ]
