"""
BaseModel class-structure tests.

Asserts the abstract base contract without needing a concrete DB table —
concrete-model behavior is exercised in each downstream app's tests.
"""

import uuid
from django.db import models
from apps.core.models import BaseModel, Priority


def test_basemodel_is_abstract():
    assert BaseModel._meta.abstract is True


def test_basemodel_pk_is_uuid():
    pk = BaseModel._meta.get_field("id")
    assert isinstance(pk, models.UUIDField)
    assert pk.primary_key is True
    assert pk.default is uuid.uuid4
    assert pk.editable is False


def test_basemodel_has_timestamps():
    created = BaseModel._meta.get_field("created_at")
    updated = BaseModel._meta.get_field("updated_at")
    assert isinstance(created, models.DateTimeField)
    assert created.auto_now_add is True
    assert isinstance(updated, models.DateTimeField)
    assert updated.auto_now is True


def test_basemodel_default_ordering_newest_first():
    assert BaseModel._meta.ordering == ["-created_at"]


def test_priority_textchoices_values():
    assert Priority.LOW == "low"
    assert Priority.NORMAL == "normal"
    assert Priority.HIGH == "high"
    assert Priority.URGENT == "urgent"
    assert set(Priority.values) == {"low", "normal", "high", "urgent"}
