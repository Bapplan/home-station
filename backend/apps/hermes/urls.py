"""Hermes routes — status/sessions/skills."""

from django.urls import path
from .views import hermes_status, hermes_sessions, hermes_skills

urlpatterns = [
    path("hermes/status/", hermes_status, name="hermes-status"),
    path("hermes/sessions/", hermes_sessions, name="hermes-sessions"),
    path("hermes/skills/", hermes_skills, name="hermes-skills"),
]
