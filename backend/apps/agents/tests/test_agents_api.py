"""Agent + AgentSession list/retrieve."""

import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.agents.models import Agent, AgentType, AgentSession


@pytest.fixture
def client():
    user = get_user_model().objects.create_user(username="u3", password="p")
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.mark.django_db
def test_list_agents_requires_auth():
    assert APIClient().get("/api/agents/").status_code in (401, 403)


@pytest.mark.django_db
def test_list_agents(client):
    Agent.objects.create(name="Hermes", slug="hermes", agent_type=AgentType.HERMES)
    resp = client.get("/api/agents/")
    assert resp.status_code == 200


@pytest.mark.django_db
def test_list_sessions(client):
    a = Agent.objects.create(name="X", slug="x", agent_type=AgentType.CUSTOM)
    AgentSession.objects.create(agent=a, summary="run")
    resp = client.get("/api/agents/sessions/")
    assert resp.status_code == 200
