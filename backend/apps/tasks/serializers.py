"""Serializers for ReviewItem."""

from rest_framework import serializers
from .models import ReviewItem


class ReviewItemSerializer(serializers.ModelSerializer):
    """Full serializer for the ReviewItem model."""

    class Meta:
        model = ReviewItem
        fields = "__all__"
