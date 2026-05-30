"""Serializers for ServiceStatus + ServiceCheck."""

from rest_framework import serializers
from .models import ServiceStatus, ServiceCheck


class ServiceCheckSerializer(serializers.ModelSerializer):
    """Serializer for individual health-check history rows."""

    class Meta:
        model = ServiceCheck
        fields = ["id", "status", "latency_ms", "error", "checked_at"]


class ServiceStatusSerializer(serializers.ModelSerializer):
    """Serializer for the current state of a monitored service."""

    class Meta:
        model = ServiceStatus
        fields = "__all__"
