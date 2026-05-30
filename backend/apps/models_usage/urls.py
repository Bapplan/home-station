"""ModelUsage routes."""

from rest_framework.routers import DefaultRouter
from .views import ModelUsageViewSet

router = DefaultRouter()
router.register("model-usage", ModelUsageViewSet, basename="model-usage")
urlpatterns = router.urls
