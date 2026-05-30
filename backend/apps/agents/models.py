"""Agents (Hermes, Claude Code, etc.) and their session history."""

from django.db import models
from apps.core.models import BaseModel


# ─────────────────────────────────────────────
# Choices — enumeration of known agent types
# ─────────────────────────────────────────────


class AgentType(models.TextChoices):
    """Known agent types that can be registered in the system."""

    HERMES = "hermes", "Hermes"
    CLAUDE_CODE = "claude_code", "Claude Code"
    WINDSURF = "windsurf", "Windsurf"
    CODEX = "codex", "Codex"
    CUSTOM = "custom", "Custom"


# ─────────────────────────────────────────────
# Models — Agent + AgentSession
# ─────────────────────────────────────────────


class Agent(BaseModel):
    """
    Represents an AI agent registered in the system (e.g. Hermes, Claude Code).

    Each agent has a unique slug, a type classification, and optional metadata
    for storing arbitrary configuration or state.
    """

    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    agent_type = models.CharField(max_length=40, choices=AgentType.choices)
    description = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return f"{self.name} ({self.agent_type})"


class AgentSession(BaseModel):
    """
    Records a single execution session for an agent, optionally linked to a Project.

    Cascades delete when the parent agent is removed. Sets project FK to NULL
    if the linked project is deleted, preserving session history.
    """

    agent = models.ForeignKey(
        Agent,
        on_delete=models.CASCADE,
        related_name="sessions",
    )
    project = models.ForeignKey(
        "projects.Project",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="agent_sessions",
    )
    summary = models.TextField(blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [models.Index(fields=["agent", "started_at"])]

    def __str__(self) -> str:
        return f"Session({self.agent_id}) @ {self.started_at}"
