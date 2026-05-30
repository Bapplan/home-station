"""Serializers for Agent + AgentSession."""

from rest_framework import serializers
from .models import Agent, AgentSession


class AgentSerializer(serializers.ModelSerializer):
    """Full serializer for the Agent model."""

    class Meta:
        model = Agent
        fields = "__all__"


class AgentSessionSerializer(serializers.ModelSerializer):
    """Full serializer for the AgentSession model."""

    class Meta:
        model = AgentSession
        fields = "__all__"
