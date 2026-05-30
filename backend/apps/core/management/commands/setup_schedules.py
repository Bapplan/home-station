"""
Idempotently register django-q2 Schedules for the MVP scanners.

Each entry runs forever (repeats=-1) on a fixed-minute interval. Re-running
`uv run manage.py setup_schedules` is safe — Schedule rows are upserted by
name. Add new entries by appending to SCHEDULES.
"""
from django.core.management.base import BaseCommand
from django_q.models import Schedule

# ─────────────────────────────────────────────
# Schedule registry — (func_dotted_path, name, interval_minutes)
# ─────────────────────────────────────────────
SCHEDULES = [
    ("apps.knowledge.tasks.run_index_vault",     "knowledge.index_every_15m", 15),
    ("apps.projects.tasks.run_scan_repos",       "projects.scan_every_30m",   30),
    ("apps.services.tasks.run_check_services",   "services.check_every_5m",    5),
]


class Command(BaseCommand):
    """Create or update django-q2 schedules for MVP scanners."""

    help = "Create or update django-q2 schedules for MVP scanners."

    def handle(self, *args, **opts):
        """Upsert each schedule row by name — safe to run multiple times."""
        for func, name, minutes in SCHEDULES:
            Schedule.objects.update_or_create(
                name=name,
                defaults={
                    "func": func,
                    "schedule_type": Schedule.MINUTES,
                    "minutes": minutes,
                    "repeats": -1,
                },
            )
