"""
check_services: HTTP ping → ok/error, writes history row, updates current_status.

Uses respx to mock httpx so no real network calls.
"""

import httpx
import pytest
import respx
from django.core.management import call_command

from apps.services.models import ServiceStatus, ServiceCheck, ServiceType


@pytest.mark.django_db
@respx.mock
def test_http_check_ok_writes_history_and_updates_status():
    """A 200 response writes an 'ok' ServiceCheck and updates ServiceStatus."""
    respx.get("https://example.test/health").mock(return_value=httpx.Response(200))
    ServiceStatus.objects.create(
        slug="example",
        name="Example",
        service_type=ServiceType.HTTP,
        url="https://example.test/health",
    )

    call_command("check_services")

    svc = ServiceStatus.objects.get(slug="example")
    assert svc.current_status == "ok"
    assert svc.last_checked_at is not None

    checks = ServiceCheck.objects.filter(service=svc)
    assert checks.count() == 1
    c = checks.first()
    assert c.status == "ok"
    assert c.latency_ms is not None
    assert c.error == ""


@pytest.mark.django_db
@respx.mock
def test_http_check_non_2xx_writes_error():
    """A non-2xx response writes an 'error' ServiceCheck with the status code."""
    respx.get("https://example.test/down").mock(return_value=httpx.Response(503))
    ServiceStatus.objects.create(
        slug="down",
        name="Down",
        service_type=ServiceType.HTTP,
        url="https://example.test/down",
    )

    call_command("check_services")

    svc = ServiceStatus.objects.get(slug="down")
    assert svc.current_status == "error"
    c = ServiceCheck.objects.get(service=svc)
    assert c.status == "error"
    assert "503" in c.error


@pytest.mark.django_db
@respx.mock
def test_http_check_network_error_captures_exception():
    """A network-level exception writes an 'error' row with None latency."""
    respx.get("https://broken.test/x").mock(side_effect=httpx.ConnectError("boom"))
    ServiceStatus.objects.create(
        slug="broken",
        name="Broken",
        service_type=ServiceType.HTTP,
        url="https://broken.test/x",
    )

    call_command("check_services")

    svc = ServiceStatus.objects.get(slug="broken")
    assert svc.current_status == "error"
    c = ServiceCheck.objects.get(service=svc)
    assert c.status == "error"
    assert c.latency_ms is None
    assert "boom" in c.error or "boom" == c.error[:4]


@pytest.mark.django_db
def test_non_http_type_writes_unknown_row():
    """Non-HTTP service types are stubbed as 'unknown' but still get a history row."""
    ServiceStatus.objects.create(
        slug="pg",
        name="Postgres",
        service_type=ServiceType.DATABASE,
    )

    call_command("check_services")

    svc = ServiceStatus.objects.get(slug="pg")
    assert svc.current_status == "unknown"
    assert svc.last_checked_at is not None
    assert ServiceCheck.objects.filter(service=svc, status="unknown").exists()


@pytest.mark.django_db
@respx.mock
def test_runs_for_all_services():
    """check_services processes every ServiceStatus row in one invocation."""
    respx.get("https://a.test/").mock(return_value=httpx.Response(200))
    respx.get("https://b.test/").mock(return_value=httpx.Response(200))
    ServiceStatus.objects.create(
        slug="a", name="A", service_type=ServiceType.HTTP, url="https://a.test/"
    )
    ServiceStatus.objects.create(
        slug="b", name="B", service_type=ServiceType.HTTP, url="https://b.test/"
    )

    call_command("check_services")

    assert ServiceCheck.objects.count() == 2
