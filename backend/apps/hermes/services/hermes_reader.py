"""
Read-only adapter over the host's ~/.hermes directory.

The reader never writes. It returns plain dicts/lists so DRF can serialize
them without binding the schema to Hermes' on-disk format. If a file is
missing, the reader returns a safe default — Hermes might not be installed
or running on this host, and the dashboard must still render.
"""

import json
from dataclasses import dataclass
from pathlib import Path


# ─────────────────────────────────────────────
# HermesReader — reads JSON files from a root directory
# ─────────────────────────────────────────────


@dataclass(frozen=True)
class HermesReader:
    """Read-only adapter over a Hermes data directory.

    Accepts a `root` Path so callers can point at ~/.hermes in production
    or a tmp_path in tests — no actual ~/.hermes access required.
    """

    root: Path

    def status(self) -> dict:
        """Return the contents of status.json, or a safe offline default."""
        path = self.root / "status.json"
        if not path.exists():
            return {"online": False, "reason": "no status file"}
        return json.loads(path.read_text())

    def sessions(self) -> list[dict]:
        """Return the list of sessions from sessions.json, or [] if missing."""
        return self._read_list("sessions.json")

    def skills(self) -> list[dict]:
        """Return the list of skills from skills.json, or [] if missing."""
        return self._read_list("skills.json")

    def memory(self) -> dict:
        """Return the contents of memory.json, or a safe default.

        Hermes stores its long-term memory summaries as a JSON object —
        keys vary by Hermes version (e.g. "summary", "facts", "recent").
        We return the raw dict so the frontend can render whichever
        shape is present.
        """
        path = self.root / "memory.json"
        if not path.exists():
            return {}
        return json.loads(path.read_text())

    # ─────────────────────────────────────────────
    # Private helpers
    # ─────────────────────────────────────────────

    def _read_list(self, filename: str) -> list[dict]:
        """Parse a JSON array from a file, returning [] if the file is absent."""
        path = self.root / filename
        if not path.exists():
            return []
        return json.loads(path.read_text())
