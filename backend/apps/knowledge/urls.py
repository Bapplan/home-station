"""Knowledge routes — pages list + health aggregate."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import KnowledgePageViewSet, knowledge_health

router = DefaultRouter()
router.register("knowledge/pages", KnowledgePageViewSet, basename="knowledge-page")

urlpatterns = [
    path("knowledge/health/", knowledge_health, name="knowledge-health"),
    *router.urls,
]
