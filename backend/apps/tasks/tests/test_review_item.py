"""ReviewItem: defaults, dedupe constraint (only OPEN items dedupe)."""

import pytest
from django.db import IntegrityError, transaction
from apps.tasks.models import ReviewItem, ReviewItemStatus, ReviewItemType
from apps.core.models import Priority


@pytest.mark.django_db
def test_defaults():
    r = ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE,
        title="Stale: foo.md",
        dedupe_key="stale:foo.md",
    )
    assert r.status == ReviewItemStatus.OPEN
    assert r.priority == Priority.NORMAL
    assert r.body == ""
    assert r.source_path == ""
    assert r.metadata == {}
    assert r.source_agent is None


@pytest.mark.django_db
def test_open_dedupe_blocks_duplicate():
    ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE,
        title="A",
        dedupe_key="dup-key-1",
    )
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            ReviewItem.objects.create(
                item_type=ReviewItemType.STALE_PAGE,
                title="B",
                dedupe_key="dup-key-1",
            )


@pytest.mark.django_db
def test_resolved_item_allows_new_open_with_same_key():
    """Closing one OPEN item must let a new OPEN one re-raise."""
    r = ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE,
        title="A",
        dedupe_key="dup-key-2",
    )
    r.status = ReviewItemStatus.MERGED
    r.save()
    # Now a new OPEN with the same dedupe_key is allowed
    ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE,
        title="A again",
        dedupe_key="dup-key-2",
    )
    assert ReviewItem.objects.filter(dedupe_key="dup-key-2").count() == 2


@pytest.mark.django_db
def test_empty_dedupe_key_is_not_constrained():
    """Items with no dedupe_key must coexist freely."""
    for _ in range(3):
        ReviewItem.objects.create(
            item_type=ReviewItemType.WIKI_UPDATE,
            title="any",
            dedupe_key="",
        )
    assert ReviewItem.objects.filter(dedupe_key="").count() == 3


def test_review_item_type_and_status_choices():
    assert set(ReviewItemType.values) == {
        "wiki_update",
        "new_document",
        "missing_doc",
        "duplicate_page",
        "stale_page",
        "new_decision",
        "agent_memory",
    }
    assert set(ReviewItemStatus.values) == {"open", "approved", "rejected", "merged"}
