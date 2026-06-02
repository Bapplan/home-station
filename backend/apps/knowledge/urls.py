"""Knowledge routes — pages list + health aggregate + inbox.

Custom actions on KnowledgePageViewSet ship automatically through the
DefaultRouter (`/content/`, `/backlinks/`). The standalone function
views (`/health/`, `/inbox/`) are spelled out below so spectacular
picks them up cleanly.
"""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import KnowledgePageViewSet, knowledge_health, knowledge_inbox

router = DefaultRouter()
router.register("knowledge/pages", KnowledgePageViewSet, basename="knowledge-page")

urlpatterns = [
    path("knowledge/health/", knowledge_health, name="knowledge-health"),
    path("knowledge/inbox/", knowledge_inbox, name="knowledge-inbox"),
    *router.urls,
]
