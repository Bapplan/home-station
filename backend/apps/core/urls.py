"""Core routes — dashboard summary + settings (Q19)."""

from django.urls import path

from .settings_views import (
    about,
    list_mounts,
    list_schedules,
    update_schedule,
)
from .views import dashboard_summary

urlpatterns = [
    path("dashboard/summary/", dashboard_summary, name="dashboard-summary"),
    path("settings/schedules/", list_schedules, name="settings-schedules"),
    path(
        "settings/schedules/<str:name>/",
        update_schedule,
        name="settings-schedules-update",
    ),
    path("settings/mounts/", list_mounts, name="settings-mounts"),
    path("settings/about/", about, name="settings-about"),
]
