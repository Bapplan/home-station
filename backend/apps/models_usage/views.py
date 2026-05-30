"""ModelUsage read endpoints."""

from rest_framework import mixins, viewsets
from .models import ModelUsage
from .serializers import ModelUsageSerializer


class ModelUsageViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only ViewSet for LLM API usage events.

    GET /api/model-usage/      — list all usage records
    GET /api/model-usage/{id}/ — retrieve single record
    """

    queryset = ModelUsage.objects.all()
    serializer_class = ModelUsageSerializer
