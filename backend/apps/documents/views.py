"""Document read endpoints."""

from rest_framework import mixins, viewsets
from .models import Document
from .serializers import DocumentSerializer


class DocumentViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only ViewSet for indexed document metadata.

    GET /api/documents/      — list all documents
    GET /api/documents/{id}/ — retrieve single document
    """

    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
