"""Hermes routes — status/sessions/skills/memory + send (inbox writer)."""

from django.urls import path

from .views import (
    hermes_memory,
    hermes_send,
    hermes_sessions,
    hermes_skills,
    hermes_status,
)

urlpatterns = [
    path("hermes/status/", hermes_status, name="hermes-status"),
    path("hermes/sessions/", hermes_sessions, name="hermes-sessions"),
    path("hermes/skills/", hermes_skills, name="hermes-skills"),
    path("hermes/memory/", hermes_memory, name="hermes-memory"),
    path("hermes/send/", hermes_send, name="hermes-send"),
]
