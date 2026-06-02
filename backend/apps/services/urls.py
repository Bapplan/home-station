"""Service routes."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ServiceStatusViewSet, flaky_services

router = DefaultRouter()
router.register("services", ServiceStatusViewSet, basename="service")

urlpatterns = [
    # Standalone leaderboard endpoint — registered before the router so
    # its slug-less path doesn't collide with /api/services/{slug}/.
    path("services/flaky/", flaky_services, name="services-flaky"),
    *router.urls,
]
