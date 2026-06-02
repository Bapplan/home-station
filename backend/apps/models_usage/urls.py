"""ModelUsage routes — list/retrieve + /summary/ aggregate."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ModelUsageViewSet, models_summary

router = DefaultRouter()
router.register("model-usage", ModelUsageViewSet, basename="model-usage")

urlpatterns = [
    path("model-usage/summary/", models_summary, name="model-usage-summary"),
    *router.urls,
]
