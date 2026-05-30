"""Agent routes — agents + sessions."""

from rest_framework.routers import DefaultRouter
from .views import AgentViewSet, AgentSessionViewSet

router = DefaultRouter()
# Register sessions BEFORE agents so the more-specific path wins
router.register("agents/sessions", AgentSessionViewSet, basename="agent-session")
router.register("agents", AgentViewSet, basename="agent")
urlpatterns = router.urls
