"""
Base Django settings shared by local and production.

Environment-driven via python-dotenv; never hardcode secrets. The
KNOWLEDGE_VAULT_PATH / HERMES_DATA_PATH / PROJECTS_PATH variables point at
read-only mounts (`:ro`) when running under docker compose.
"""

from pathlib import Path
import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent.parent
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = [h for h in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if h]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "corsheaders",
    "django_q",
    "apps.core",
    "apps.projects",
    "apps.knowledge",
    "apps.agents",
    "apps.hermes",
    "apps.documents",
    "apps.tasks",
    "apps.services",
    "apps.models_usage",
    "apps.search",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "HOST": os.environ.get("POSTGRES_HOST", "localhost"),
        "PORT": os.environ.get("POSTGRES_PORT", "5432"),
        "NAME": os.environ["POSTGRES_DB"],
        "USER": os.environ["POSTGRES_USER"],
        "PASSWORD": os.environ["POSTGRES_PASSWORD"],
    }
}

REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Anders Command Center API",
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
}

Q_CLUSTER = {
    "name": "command_center",
    "workers": 2,
    "timeout": 60,
    "retry": 120,
    "redis": {
        "host": os.environ.get("REDIS_HOST", "localhost"),
        "port": int(os.environ.get("REDIS_PORT", "6379")),
        "db": 0,
    },
}

CORS_ALLOWED_ORIGINS = [
    o for o in os.environ.get("DJANGO_CORS_ALLOWED_ORIGINS", "").split(",") if o
]

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
TIME_ZONE = "UTC"
USE_TZ = True
LANGUAGE_CODE = "en-us"
STATIC_URL = "static/"

KNOWLEDGE_VAULT_PATH = Path(os.environ.get("KNOWLEDGE_VAULT_PATH", "/knowledge-vault"))
HERMES_DATA_PATH = Path(os.environ.get("HERMES_DATA_PATH", "/hermes-data"))
# Narrow writable inbox mount — redesign-spec D2. Everything under
# HERMES_DATA_PATH stays :ro; HERMES_INBOX_PATH is the single :rw path
# the dashboard may write to (Q5 "Send to Hermes").
HERMES_INBOX_PATH = Path(os.environ.get("HERMES_INBOX_PATH", "/hermes-inbox"))
PROJECTS_PATH = Path(os.environ.get("PROJECTS_PATH", "/projects"))
