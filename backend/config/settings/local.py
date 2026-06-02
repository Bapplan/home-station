"""Local-dev overrides — looser hosts and host-native external paths."""

from pathlib import Path
from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = ["*"]

# Vite dev server proxies /admin and /api to Django on :8000 — browser
# sees :5173 as the origin, so Django must trust it for CSRF.
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

KNOWLEDGE_VAULT_PATH = Path.home() / "AI-OS" / "knowledge-vault"
HERMES_DATA_PATH = Path.home() / ".hermes"
HERMES_INBOX_PATH = Path.home() / ".hermes" / "inbox"
PROJECTS_PATH = Path.home() / "projects"
