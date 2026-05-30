"""Agent + AgentSession: defaults, FK behavior, choices."""
import pytest
from django.db import IntegrityError
from apps.agents.models import Agent, AgentType, AgentSession
from apps.projects.models import Project


@pytest.mark.django_db
def test_agent_defaults():
    a = Agent.objects.create(name="Claude Code", slug="claude-code",
                             agent_type=AgentType.CLAUDE_CODE)
    assert a.metadata == {}
    assert a.description == ""
    assert a.id is not None


@pytest.mark.django_db
def test_agent_slug_unique():
    Agent.objects.create(name="A", slug="dup", agent_type=AgentType.HERMES)
    with pytest.raises(IntegrityError):
        Agent.objects.create(name="B", slug="dup", agent_type=AgentType.HERMES)


@pytest.mark.django_db
def test_session_creates_and_links_agent():
    a = Agent.objects.create(name="Hermes", slug="hermes",
                             agent_type=AgentType.HERMES)
    s = AgentSession.objects.create(agent=a, summary="indexing run")
    assert s.agent == a
    assert s.started_at is not None
    assert s.ended_at is None
    assert s.project is None
    assert s in a.sessions.all()


@pytest.mark.django_db
def test_session_project_set_null():
    a = Agent.objects.create(name="X", slug="x", agent_type=AgentType.CUSTOM)
    proj = Project.objects.create(name="C", slug="c")
    s = AgentSession.objects.create(agent=a, project=proj)
    proj.delete()
    s.refresh_from_db()
    assert s.project is None


@pytest.mark.django_db
def test_session_cascades_on_agent_delete():
    a = Agent.objects.create(name="X", slug="x2", agent_type=AgentType.CUSTOM)
    AgentSession.objects.create(agent=a)
    a.delete()
    assert AgentSession.objects.count() == 0


def test_agent_type_choices():
    assert set(AgentType.values) == {
        "hermes", "claude_code", "windsurf", "codex", "custom"
    }
