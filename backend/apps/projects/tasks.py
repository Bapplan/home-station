"""Thin task shim — django-q2 references it by dotted path."""

from django.core.management import call_command


def run_scan_repos() -> None:
    """Run the scan_project_repos management command as a scheduled task."""
    call_command("scan_project_repos")
