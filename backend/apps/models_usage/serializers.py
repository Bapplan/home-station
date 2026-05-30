"""Serializer for ModelUsage records."""

from rest_framework import serializers
from .models import ModelUsage


class ModelUsageSerializer(serializers.ModelSerializer):
    """Full serializer for LLM API usage events."""

    class Meta:
        model = ModelUsage
        fields = "__all__"
