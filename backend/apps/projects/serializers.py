"""Serializers for Project."""

from rest_framework import serializers
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    """Full serializer for the Project model."""

    class Meta:
        model = Project
        fields = "__all__"
