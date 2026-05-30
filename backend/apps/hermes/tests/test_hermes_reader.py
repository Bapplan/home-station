"""HermesReader: read-only adapter over ~/.hermes — returns dicts."""

import json
from pathlib import Path
from apps.hermes.services.hermes_reader import HermesReader


def test_status_returns_json(tmp_path: Path):
    (tmp_path / "status.json").write_text(json.dumps({"online": True}))
    reader = HermesReader(root=tmp_path)
    assert reader.status() == {"online": True}


def test_status_missing_returns_offline_default(tmp_path: Path):
    reader = HermesReader(root=tmp_path)
    assert reader.status() == {"online": False, "reason": "no status file"}


def test_sessions_missing_returns_empty_list(tmp_path: Path):
    reader = HermesReader(root=tmp_path)
    assert reader.sessions() == []


def test_sessions_returns_parsed_list(tmp_path: Path):
    data = [{"id": "s1"}, {"id": "s2"}]
    (tmp_path / "sessions.json").write_text(json.dumps(data))
    reader = HermesReader(root=tmp_path)
    assert reader.sessions() == data


def test_skills_missing_returns_empty_list(tmp_path: Path):
    reader = HermesReader(root=tmp_path)
    assert reader.skills() == []


def test_skills_returns_parsed_list(tmp_path: Path):
    data = [{"name": "investigate"}]
    (tmp_path / "skills.json").write_text(json.dumps(data))
    reader = HermesReader(root=tmp_path)
    assert reader.skills() == data
