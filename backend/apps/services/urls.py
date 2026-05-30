"""Service routes."""

from rest_framework.routers import DefaultRouter
from .views import ServiceStatusViewSet

router = DefaultRouter()
router.register("services", ServiceStatusViewSet, basename="service")
urlpatterns = router.urls
