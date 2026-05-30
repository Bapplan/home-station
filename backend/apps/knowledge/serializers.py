"""Serializers for KnowledgePage."""

from rest_framework import serializers
from .models import KnowledgePage


class KnowledgePageSerializer(serializers.ModelSerializer):
    """Full serializer for the KnowledgePage model."""

    class Meta:
        model = KnowledgePage
        fields = "__all__"
