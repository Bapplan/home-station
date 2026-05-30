"""
setup_schedules: creates one Schedule row per scanner, idempotent on re-run.
"""
import pytest
from django.core.management import call_command
from django_q.models import Schedule


EXPECTED = {
    "knowledge.index_every_15m": ("apps.knowledge.tasks.run_index_vault", 15),
    "projects.scan_every_30m":   ("apps.projects.tasks.run_scan_repos",  30),
    "services.check_every_5m":   ("apps.services.tasks.run_check_services", 5),
}


@pytest.mark.django_db
def test_setup_schedules_creates_three_rows():
    call_command("setup_schedules")
    rows = {s.name: s for s in Schedule.objects.all()}
    for name, (func, minutes) in EXPECTED.items():
        assert name in rows, f"missing schedule {name}"
        s = rows[name]
        assert s.func == func
        assert s.schedule_type == Schedule.MINUTES
        assert s.minutes == minutes
        assert s.repeats == -1


@pytest.mark.django_db
def test_setup_schedules_is_idempotent():
    call_command("setup_schedules")
    call_command("setup_schedules")
    assert Schedule.objects.count() == 3
