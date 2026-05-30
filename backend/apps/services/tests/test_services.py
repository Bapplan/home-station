"""ServiceStatus + ServiceCheck: defaults, history append-only, ordering."""

import pytest
from django.db import IntegrityError
from apps.services.models import ServiceStatus, ServiceCheck, ServiceType


@pytest.mark.django_db
def test_service_status_defaults():
    s = ServiceStatus.objects.create(
        name="Postgres",
        slug="postgres",
        service_type=ServiceType.DATABASE,
    )
    assert s.current_status == "unknown"
    assert s.url == ""
    assert s.metadata == {}
    assert s.last_checked_at is None


@pytest.mark.django_db
def test_service_slug_unique():
    ServiceStatus.objects.create(name="A", slug="dup", service_type=ServiceType.HTTP)
    with pytest.raises(IntegrityError):
        ServiceStatus.objects.create(
            name="B", slug="dup", service_type=ServiceType.HTTP
        )


@pytest.mark.django_db
def test_history_appends_and_orders_newest_first():
    svc = ServiceStatus.objects.create(
        name="Postgres", slug="pg", service_type=ServiceType.DATABASE
    )
    c1 = ServiceCheck.objects.create(service=svc, status="ok", latency_ms=2)
    c2 = ServiceCheck.objects.create(service=svc, status="ok", latency_ms=3)
    assert svc.checks.count() == 2
    # default ordering -checked_at puts c2 first
    rows = list(svc.checks.all())
    assert rows[0] == c2
    assert rows[1] == c1


@pytest.mark.django_db
def test_check_cascades_on_service_delete():
    svc = ServiceStatus.objects.create(
        name="x", slug="x", service_type=ServiceType.HTTP
    )
    ServiceCheck.objects.create(service=svc, status="ok")
    svc.delete()
    assert ServiceCheck.objects.count() == 0


def test_service_type_choices():
    assert set(ServiceType.values) == {
        "http",
        "docker",
        "database",
        "process",
        "file_path",
    }
