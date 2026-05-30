"""Thin task shim — django-q2 references it by dotted path."""

from django.core.management import call_command


def run_check_services() -> None:
    """Run the check_services management command as a scheduled task."""
    call_command("check_services")
