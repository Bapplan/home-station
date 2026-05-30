"""Local-dev overrides — looser hosts and host-native external paths."""

from pathlib import Path
from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = ["*"]
KNOWLEDGE_VAULT_PATH = Path.home() / "AI-OS" / "knowledge-vault"
HERMES_DATA_PATH = Path.home() / ".hermes"
PROJECTS_PATH = Path.home() / "projects"
