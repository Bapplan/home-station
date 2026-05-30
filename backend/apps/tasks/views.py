"""ReviewItem read endpoints + approve/reject POST actions."""

from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import ReviewItem, ReviewItemStatus
from .serializers import ReviewItemSerializer


class ReviewItemViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Read-only ViewSet for ReviewItems with custom approve/reject actions.

    GET  /api/review-items/           — list all items
    GET  /api/review-items/{id}/      — retrieve single item
    POST /api/review-items/{id}/approve/ — mark approved
    POST /api/review-items/{id}/reject/  — mark rejected
    """

    queryset = ReviewItem.objects.all()
    serializer_class = ReviewItemSerializer

    # ─────────────────────────────────────────────
    # Custom actions — lifecycle transitions
    # ─────────────────────────────────────────────

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        """Mark a ReviewItem as APPROVED."""
        r = self.get_object()
        r.status = ReviewItemStatus.APPROVED
        r.save(update_fields=["status", "updated_at"])
        return Response(ReviewItemSerializer(r).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        """Mark a ReviewItem as REJECTED."""
        r = self.get_object()
        r.status = ReviewItemStatus.REJECTED
        r.save(update_fields=["status", "updated_at"])
        return Response(ReviewItemSerializer(r).data, status=status.HTTP_200_OK)
