# ─────────────────────────────────────────────
# Backend image — pinned Python 3.13-slim, uv-managed deps, non-root user 1000.
# Multi-stage: deps layer is separate so code changes don't bust the dep cache.
# ─────────────────────────────────────────────
FROM python:3.13-slim AS base

# Prevent .pyc files and enable unbuffered stdout/stderr for Docker logs.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/usr/local/bin:$PATH"

# ─────────────────────────────────────────────
# System deps — install uv from the official installer, then purge curl.
# ─────────────────────────────────────────────
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl ca-certificates \
 && curl -LsSf https://astral.sh/uv/install.sh | sh \
 && mv /root/.local/bin/uv /usr/local/bin/uv \
 && apt-get purge -y --auto-remove curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ─────────────────────────────────────────────
# Dependency layer — copy lock files only so this layer is cached unless
# deps actually change (not triggered by source-code edits).
# ─────────────────────────────────────────────
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

# ─────────────────────────────────────────────
# Application source — copied after deps for optimal layer caching.
# ─────────────────────────────────────────────
COPY . .

# ─────────────────────────────────────────────
# Non-root user — uid 1000 matches typical host uid for bind-mount compat.
# ─────────────────────────────────────────────
RUN useradd -u 1000 -m app && chown -R app /app
USER app

EXPOSE 8000

# Default command — override in compose.yml for the worker service.
CMD ["uv", "run", "manage.py", "runserver", "0.0.0.0:8000"]
