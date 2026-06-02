"""Document routes — list/retrieve + /summary/ aggregate."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import DocumentViewSet, documents_summary

router = DefaultRouter()
router.register("documents", DocumentViewSet, basename="document")

urlpatterns = [
    path("documents/summary/", documents_summary, name="documents-summary"),
    *router.urls,
]
