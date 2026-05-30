"""Thin task shim — django-q2 references it by dotted path."""

from django.core.management import call_command


def run_index_vault() -> None:
    """Run the index_knowledge_vault management command as a scheduled task."""
    call_command("index_knowledge_vault")
