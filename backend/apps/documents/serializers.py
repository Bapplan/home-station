"""Serializer for Document metadata records."""

from rest_framework import serializers
from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    """Full serializer for indexed Document metadata."""

    class Meta:
        model = Document
        fields = "__all__"
