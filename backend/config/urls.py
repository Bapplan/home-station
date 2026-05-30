"""
Top-level URL config.

Includes admin, the OpenAPI schema + Swagger UI, and each app's router
under /api/. App routers themselves are filled in by Task 14.
"""

from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger"
    ),
    path("api/", include("apps.core.urls")),
    path("api/", include("apps.projects.urls")),
    path("api/", include("apps.knowledge.urls")),
    path("api/", include("apps.agents.urls")),
    path("api/", include("apps.hermes.urls")),
    path("api/", include("apps.documents.urls")),
    path("api/", include("apps.tasks.urls")),
    path("api/", include("apps.services.urls")),
    path("api/", include("apps.models_usage.urls")),
    path("api/", include("apps.search.urls")),
]
