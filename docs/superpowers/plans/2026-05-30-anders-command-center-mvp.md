# Anders Command Center MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the MVP (spec Phase 14) of Anders Command Center — a private Django+React dashboard that reads the Knowledge Vault, Hermes data, and local git projects, exposes a typed API, shows live health/status cards, and gates vault writes through a review queue.

**Architecture:** Django 5 + DRF backend (typed via drf-spectacular), PostgreSQL 17 metadata DB, Redis + django-q2 for scheduled scanners/health checks. Vite + React 19 + Tailwind v4 + shadcn/ui SPA, talking to `/api/*` over typed clients generated from the OpenAPI schema. All external data sources (Knowledge Vault, `~/.hermes`, `~/projects`) mount **read-only** in Docker. The only automated write path into the vault is `knowledge-vault/inbox/`, opened via the review queue.

**Tech Stack:** Python 3.12+, Django 5.x, DRF, drf-spectacular, django-q2, psycopg, python-frontmatter, uv, ruff, pytest-django, factory_boy. Node 22 LTS, Vite, React 19 + TS, Tailwind v4, shadcn/ui, TanStack Query, TanStack Router, Recharts, openapi-typescript. PostgreSQL 17, Redis 7.4, Docker Compose. `just` as command runner.

**Out of scope for this plan (deferred from spec):** pgvector semantic search (Phase 7 optional), Neo4j knowledge graph (Phase 8), AI summarization, automatic document content extraction (PDF/DOCX → markdown), Cloudflare Access / Tailscale edge auth (use DRF session auth as MVP fallback per spec §12.3), TimescaleDB hypertables, watchdog FS event indexing (use scheduled indexer per spec §3.2 macOS caveat), Django Channels websockets, multi-user support, Hermes write paths.

---

## File Structure

Repo root: `/Users/andershedborg/Dev-Projects/home-station` (rename to `anders-command-center` in a separate step if desired — not required by the plan).

```
anders-command-center/
├─ backend/
│  ├─ apps/
│  │  ├─ core/                # BaseModel, TextChoices base, dashboard summary view
│  │  ├─ projects/            # Project model, readiness scorer, git scanner cmd
│  │  ├─ knowledge/           # KnowledgePage model, vault indexer cmd, health view
│  │  ├─ agents/              # Agent + AgentSession models
│  │  ├─ hermes/              # hermes_reader service, read-only status endpoints
│  │  ├─ documents/           # Document model (metadata only for MVP)
│  │  ├─ tasks/               # ReviewItem model + review queue endpoints
│  │  ├─ services/            # ServiceStatus + ServiceCheck, check_services cmd
│  │  ├─ models_usage/        # ModelUsage model
│  │  ├─ search/              # Postgres FTS endpoint
│  │  └─ graph/               # empty scaffold (Phase 8 placeholder, no models)
│  ├─ config/
│  │  ├─ settings/{base.py,local.py,production.py}
│  │  ├─ urls.py
│  │  ├─ asgi.py
│  │  └─ wsgi.py
│  ├─ manage.py
│  ├─ pyproject.toml
│  └─ uv.lock
├─ frontend/
│  ├─ src/
│  │  ├─ components/ui/       # shadcn-generated components
│  │  ├─ components/cards/    # dashboard cards (one per card type)
│  │  ├─ routes/              # TanStack Router file routes
│  │  ├─ lib/
│  │  │  ├─ api.ts            # fetch wrapper using generated types
│  │  │  └─ queryClient.ts    # TanStack Query client
│  │  ├─ types/api.ts         # GENERATED — do not edit by hand
│  │  └─ main.tsx
│  ├─ index.html
│  ├─ vite.config.ts
│  ├─ tsconfig.json
│  └─ package.json
├─ docker/
│  ├─ backend/Dockerfile
│  └─ frontend/Dockerfile
├─ compose.yml                # full prod-like stack
├─ compose.dev.yml            # postgres + redis only (native app dev)
├─ .env.example
├─ .dockerignore
├─ .pre-commit-config.yaml
├─ justfile
└─ README.md
```

Each app owns one bounded responsibility. Models inherit `apps.core.models.BaseModel`. Indexers/scanners live under `apps/<app>/management/commands/`. Service-layer code lives under `apps/<app>/services/`.

---

## Task 0: Prerequisites verified

**Files:** none (host checks only).

- [ ] **Step 1: Verify host tooling**

```bash
node --version       # expect v22.x
uv --version
docker --version
docker compose version
which just || brew install just
```

Expected: Node `v22.x`, `uv` present, Docker Compose v2 present, `just` available after install.

- [ ] **Step 2: Confirm working directory**

```bash
cd /Users/andershedborg/Dev-Projects/home-station
ls _anders-command-center-build-spec.md
```

Expected: spec file lists.

- [ ] **Step 3: Initialize git if not already a repo**

```bash
git init -b main 2>/dev/null || true
git status
```

Expected: clean tree or only the spec file untracked.

- [ ] **Step 4: Commit baseline**

```bash
git add _anders-command-center-build-spec.md docs/
git commit -m "chore: import build spec and plan"
```

---

## Task 1: Repo skeleton + .env.example + .dockerignore + justfile

**Files:**
- Create: `.env.example`
- Create: `.dockerignore`
- Create: `justfile`
- Create: `README.md`
- Create: `backend/` and `frontend/` empty directories (markers)

- [ ] **Step 1: Write `.env.example`**

```
# Postgres
POSTGRES_DB=command_center
POSTGRES_USER=command_center
POSTGRES_PASSWORD=changeme
DATABASE_URL=postgres://command_center:changeme@localhost:5432/command_center

# Redis
REDIS_URL=redis://localhost:6379/0

# Django
DJANGO_SECRET_KEY=changeme-generate-with-secrets-token_urlsafe
DJANGO_DEBUG=1
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DJANGO_CORS_ALLOWED_ORIGINS=http://localhost:5173

# External mounts (host paths, used by compose.yml)
HOST_KNOWLEDGE_VAULT=~/AI-OS/knowledge-vault
HOST_HERMES_DATA=~/.hermes
HOST_PROJECTS=~/projects

# Optional later
NEO4J_PASSWORD=changeme
```

- [ ] **Step 2: Write `.dockerignore`**

```
.git
.venv
__pycache__
*.pyc
node_modules
dist
build
.env
.env.*
*.log
.DS_Store
```

- [ ] **Step 3: Write `justfile` (full version per spec §16)**

```make
set dotenv-load

db:            ; docker compose -f compose.dev.yml up -d
db-down:       ; docker compose -f compose.dev.yml down

back:          ; cd backend && uv run manage.py runserver
worker:        ; cd backend && uv run manage.py qcluster
front:         ; cd frontend && npm run dev

migrate:       ; cd backend && uv run manage.py makemigrations && uv run manage.py migrate
superuser:     ; cd backend && uv run manage.py createsuperuser

index:         ; cd backend && uv run manage.py index_knowledge_vault
scan-repos:    ; cd backend && uv run manage.py scan_project_repos
check-services:; cd backend && uv run manage.py check_services

types:         ; cd frontend && npx openapi-typescript http://localhost:8000/api/schema/ -o src/types/api.ts

up:            ; docker compose up --build
down:          ; docker compose down

lint:          ; cd backend && uv run ruff check . && uv run ruff format --check .
test:          ; cd backend && uv run pytest
```

- [ ] **Step 4: Minimal `README.md`** (one paragraph + `just db && just back && just front`).

- [ ] **Step 5: Commit**

```bash
git add .env.example .dockerignore justfile README.md
git commit -m "chore(repo): scaffold env/justfile/dockerignore"
```

---

## Task 2: Backend uv init + Django project + base settings split

**Files:**
- Create: `backend/pyproject.toml` (via `uv init`)
- Create: `backend/manage.py`, `backend/config/{settings/__init__.py,settings/base.py,settings/local.py,settings/production.py,urls.py,asgi.py,wsgi.py}`

- [ ] **Step 1: Init project and dependencies**

```bash
mkdir -p backend && cd backend
uv init --no-readme
uv add django djangorestframework psycopg[binary] django-cors-headers \
       python-dotenv drf-spectacular pydantic httpx markdown python-frontmatter \
       django-q2
uv add --dev ruff pytest pytest-django factory_boy pre-commit
```

Expected: `pyproject.toml` + `uv.lock` written.

- [ ] **Step 2: Create Django project skeleton**

```bash
uv run django-admin startproject config .
mkdir -p apps
touch apps/__init__.py
```

- [ ] **Step 3: Split settings into `base.py` / `local.py` / `production.py`**

Replace `config/settings.py` with `config/settings/` package.

`config/settings/base.py`:

```python
"""
Base Django settings shared by local and production.
"""
from pathlib import Path
import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent.parent
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",")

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
    "django_redis": "default",
    "redis": {
        "host": os.environ.get("REDIS_HOST", "localhost"),
        "port": int(os.environ.get("REDIS_PORT", "6379")),
        "db": 0,
    },
}

CORS_ALLOWED_ORIGINS = [o for o in
    os.environ.get("DJANGO_CORS_ALLOWED_ORIGINS", "").split(",") if o]

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
TIME_ZONE = "UTC"
USE_TZ = True
LANGUAGE_CODE = "en-us"
STATIC_URL = "static/"

# External read-only paths inside the container (compose.yml mounts these).
KNOWLEDGE_VAULT_PATH = Path(os.environ.get("KNOWLEDGE_VAULT_PATH", "/knowledge-vault"))
HERMES_DATA_PATH = Path(os.environ.get("HERMES_DATA_PATH", "/hermes-data"))
PROJECTS_PATH = Path(os.environ.get("PROJECTS_PATH", "/projects"))
```

`config/settings/local.py`:

```python
from .base import *  # noqa: F401,F403

DEBUG = True
ALLOWED_HOSTS = ["*"]
KNOWLEDGE_VAULT_PATH = Path.home() / "AI-OS" / "knowledge-vault"
HERMES_DATA_PATH = Path.home() / ".hermes"
PROJECTS_PATH = Path.home() / "projects"
```

`config/settings/production.py`:

```python
from .base import *  # noqa: F401,F403

DEBUG = False
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
```

`config/settings/__init__.py`: empty.

Update `manage.py` and `config/wsgi.py` / `config/asgi.py` to default to `config.settings.local`.

- [ ] **Step 4: Smoke run**

```bash
cd backend
DJANGO_SECRET_KEY=dev POSTGRES_DB=x POSTGRES_USER=x POSTGRES_PASSWORD=x \
  uv run python -c "import django; django.setup()" \
  DJANGO_SETTINGS_MODULE=config.settings.local
```

Expected: no exception.

- [ ] **Step 5: Commit**

```bash
git add backend/
git commit -m "feat(backend): django project with split settings and uv deps"
```

---

## Task 3: compose.dev.yml (Postgres + Redis only)

**Files:**
- Create: `compose.dev.yml`

- [ ] **Step 1: Write `compose.dev.yml`**

```yaml
services:
  postgres:
    image: postgres:17.4
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 5s
      timeout: 3s
      retries: 5

  redis:
    image: redis:7.4
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5

volumes:
  postgres_data:
```

- [ ] **Step 2: Bring up the dev DB and verify**

```bash
cp .env.example .env
just db
docker compose -f compose.dev.yml ps
```

Expected: postgres + redis containers report `healthy`.

- [ ] **Step 3: Apply initial Django migrations**

```bash
just migrate
```

Expected: standard Django migrations apply to Postgres.

- [ ] **Step 4: Commit**

```bash
git add compose.dev.yml
git commit -m "feat(infra): compose.dev for postgres+redis"
```

---

## Task 4: `apps/core` — BaseModel + TextChoices conventions + tests

**Files:**
- Create: `backend/apps/core/__init__.py`, `models.py`, `apps.py`, `tests/test_basemodel.py`, `pytest.ini`

- [ ] **Step 1: Create the core app**

```bash
cd backend
uv run manage.py startapp core apps/core
```

Edit `apps/core/apps.py` so `name = "apps.core"`.

- [ ] **Step 2: Write failing test for BaseModel behavior**

`backend/apps/core/tests/test_basemodel.py`:

```python
"""Verifies BaseModel provides UUID PK, timestamps, and default ordering."""
import uuid
import pytest
from django.db import models
from apps.core.models import BaseModel


class _Dummy(BaseModel):
    label = models.CharField(max_length=20)

    class Meta(BaseModel.Meta):
        app_label = "core"


@pytest.mark.django_db
def test_basemodel_uuid_and_timestamps(db, django_db_setup):
    obj = _Dummy.objects.create(label="x")
    assert isinstance(obj.id, uuid.UUID)
    assert obj.created_at is not None
    assert obj.updated_at is not None
```

`backend/pytest.ini`:

```ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings.local
python_files = test_*.py
addopts = -q
```

- [ ] **Step 3: Run the failing test**

```bash
cd backend && uv run pytest apps/core/tests/test_basemodel.py -v
```

Expected: ImportError on `apps.core.models.BaseModel`.

- [ ] **Step 4: Implement `BaseModel` + shared TextChoices base**

`backend/apps/core/models.py`:

```python
"""
Core abstract models and shared enums.

BaseModel — UUID PK, created/updated timestamps, newest-first ordering.
Inherit this on every concrete model so the API has stable, non-enumerable IDs.
"""
import uuid
from django.db import models


class BaseModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ["-created_at"]


class Priority(models.TextChoices):
    LOW = "low", "Low"
    NORMAL = "normal", "Normal"
    HIGH = "high", "High"
    URGENT = "urgent", "Urgent"
```

- [ ] **Step 5: Run tests until green, then commit**

```bash
uv run pytest apps/core/tests -v
git add backend/apps/core backend/pytest.ini
git commit -m "feat(core): BaseModel + Priority TextChoices + tests"
```

---

## Task 5: `apps/projects` — Project model + readiness fields + tests

**Files:**
- Create: `backend/apps/projects/{__init__.py,apps.py,models.py,admin.py,tests/test_project_model.py}`
- Create: migration via `makemigrations`

- [ ] **Step 1: Scaffold app**

```bash
cd backend
uv run manage.py startapp projects apps/projects
```

Set `apps/projects/apps.py` → `name = "apps.projects"`.

- [ ] **Step 2: Write failing test**

`backend/apps/projects/tests/test_project_model.py`:

```python
"""Project model: slug uniqueness, status default, readiness range."""
import pytest
from apps.projects.models import Project, ProjectStatus


@pytest.mark.django_db
def test_project_defaults():
    p = Project.objects.create(name="C-App", slug="c-app")
    assert p.status == ProjectStatus.ACTIVE
    assert p.readiness_score == 0
    assert p.stack == []
    assert p.tags == []
    assert p.git_metadata == {}


@pytest.mark.django_db
def test_project_slug_unique():
    Project.objects.create(name="A", slug="dup")
    with pytest.raises(Exception):
        Project.objects.create(name="B", slug="dup")
```

- [ ] **Step 3: Run, observe failure (model not implemented).**

```bash
uv run pytest apps/projects/tests -v
```

- [ ] **Step 4: Implement `Project` per spec §2.2**

`backend/apps/projects/models.py`:

```python
"""Project registry — one row per dev project the dashboard tracks."""
from django.db import models
from apps.core.models import BaseModel


class ProjectStatus(models.TextChoices):
    IDEA = "idea", "Idea"
    ACTIVE = "active", "Active"
    PAUSED = "paused", "Paused"
    ARCHIVED = "archived", "Archived"


class Project(BaseModel):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=40, choices=ProjectStatus.choices,
                              default=ProjectStatus.ACTIVE)

    local_path = models.CharField(max_length=500, blank=True)
    wiki_path = models.CharField(max_length=500, blank=True)
    repo_url = models.URLField(blank=True)

    stack = models.JSONField(default=list, blank=True)
    tags = models.JSONField(default=list, blank=True)

    git_metadata = models.JSONField(default=dict, blank=True)
    readiness_score = models.PositiveSmallIntegerField(default=0)
    last_activity_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [models.Index(fields=["status", "last_activity_at"])]
```

- [ ] **Step 5: Migrate, run tests, commit**

```bash
just migrate
uv run pytest apps/projects/tests -v
git add backend/apps/projects
git commit -m "feat(projects): Project model + tests"
```

---

## Task 6: `apps/knowledge` — KnowledgePage model + tests

**Files:**
- Create: `backend/apps/knowledge/{__init__.py,apps.py,models.py,tests/test_knowledge_model.py}`

- [ ] **Step 1: Scaffold**

```bash
uv run manage.py startapp knowledge apps/knowledge
```

Set app label.

- [ ] **Step 2: Failing test**

```python
"""KnowledgePage: path uniqueness, status default, content_hash field."""
import pytest
from apps.knowledge.models import KnowledgePage, PageStatus


@pytest.mark.django_db
def test_knowledge_page_defaults():
    page = KnowledgePage.objects.create(
        title="Architecture",
        slug="architecture",
        path="projects/c-app/ARCHITECTURE.md",
    )
    assert page.status == PageStatus.DRAFT
    assert page.frontmatter == {}
    assert page.content_hash == ""
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""Indexed metadata for one markdown page in the Knowledge Vault."""
from django.db import models
from apps.core.models import BaseModel


class PageStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    NEEDS_REVIEW = "needs_review", "Needs review"
    APPROVED = "approved", "Approved"
    STALE = "stale", "Stale"
    ORPHAN = "orphan", "Orphan"


class KnowledgePage(BaseModel):
    title = models.CharField(max_length=200)
    slug = models.SlugField()
    path = models.CharField(max_length=600, unique=True)

    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL)

    frontmatter = models.JSONField(default=dict, blank=True)
    summary = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)

    status = models.CharField(max_length=40, choices=PageStatus.choices,
                              default=PageStatus.DRAFT)

    content_hash = models.CharField(max_length=64, blank=True)
    last_indexed_at = models.DateTimeField(null=True, blank=True)
    file_modified_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["last_indexed_at"]),
        ]
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/knowledge/tests -v
git add backend/apps/knowledge
git commit -m "feat(knowledge): KnowledgePage model + tests"
```

---

## Task 7: `apps/agents` — Agent + AgentSession models + tests

**Files:** `backend/apps/agents/{models.py,tests/test_agents.py}`

- [ ] **Step 1: Scaffold** (`startapp agents`).

- [ ] **Step 2: Failing test**

```python
import pytest
from apps.agents.models import Agent, AgentType, AgentSession


@pytest.mark.django_db
def test_agent_and_session():
    a = Agent.objects.create(name="Claude Code", slug="claude-code",
                             agent_type=AgentType.CLAUDE_CODE)
    s = AgentSession.objects.create(agent=a, summary="indexing run")
    assert s.agent == a
    assert s.started_at is not None
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""Agents (Hermes, Claude Code, etc.) and their session history."""
from django.db import models
from apps.core.models import BaseModel


class AgentType(models.TextChoices):
    HERMES = "hermes", "Hermes"
    CLAUDE_CODE = "claude_code", "Claude Code"
    WINDSURF = "windsurf", "Windsurf"
    CODEX = "codex", "Codex"
    CUSTOM = "custom", "Custom"


class Agent(BaseModel):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    agent_type = models.CharField(max_length=40, choices=AgentType.choices)
    description = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)


class AgentSession(BaseModel):
    agent = models.ForeignKey(Agent, on_delete=models.CASCADE,
                              related_name="sessions")
    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL)
    summary = models.TextField(blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [models.Index(fields=["agent", "started_at"])]
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/agents/tests -v
git add backend/apps/agents
git commit -m "feat(agents): Agent + AgentSession models + tests"
```

---

## Task 8: `apps/tasks` — ReviewItem model with dedupe_key + tests

**Files:** `backend/apps/tasks/{models.py,tests/test_review_item.py}`

- [ ] **Step 1: Scaffold** (`startapp tasks`).

- [ ] **Step 2: Failing test for dedupe behavior**

```python
import pytest
from django.db import IntegrityError
from apps.tasks.models import ReviewItem, ReviewItemStatus, ReviewItemType


@pytest.mark.django_db
def test_dedupe_key_is_indexed_and_status_default():
    r = ReviewItem.objects.create(
        item_type=ReviewItemType.STALE_PAGE,
        title="Stale: foo.md",
        dedupe_key="stale:foo.md",
    )
    assert r.status == ReviewItemStatus.OPEN
    assert r.priority  # default applied
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""Review queue — the only gate for changes into the Knowledge Vault."""
from django.db import models
from apps.core.models import BaseModel, Priority


class ReviewItemType(models.TextChoices):
    WIKI_UPDATE = "wiki_update", "Wiki update"
    NEW_DOCUMENT = "new_document", "New document"
    MISSING_DOC = "missing_doc", "Missing project doc"
    DUPLICATE_PAGE = "duplicate_page", "Duplicate page"
    STALE_PAGE = "stale_page", "Stale page"
    NEW_DECISION = "new_decision", "New decision"
    AGENT_MEMORY = "agent_memory", "Agent memory suggestion"


class ReviewItemStatus(models.TextChoices):
    OPEN = "open", "Open"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"
    MERGED = "merged", "Merged"


class ReviewItem(BaseModel):
    item_type = models.CharField(max_length=40, choices=ReviewItemType.choices)
    title = models.CharField(max_length=300)
    body = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=ReviewItemStatus.choices,
                              default=ReviewItemStatus.OPEN)
    priority = models.CharField(max_length=20, choices=Priority.choices,
                                default=Priority.NORMAL)
    dedupe_key = models.CharField(max_length=200, blank=True, db_index=True)
    source_agent = models.ForeignKey("agents.Agent", null=True, blank=True,
                                     on_delete=models.SET_NULL)
    source_path = models.CharField(max_length=600, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["dedupe_key"],
                condition=models.Q(dedupe_key__gt="",
                                   status=ReviewItemStatus.OPEN),
                name="uniq_open_dedupe_key",
            )
        ]
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/tasks/tests -v
git add backend/apps/tasks
git commit -m "feat(tasks): ReviewItem with dedupe_key constraint + tests"
```

---

## Task 9: `apps/services` — ServiceStatus + ServiceCheck history + tests

**Files:** `backend/apps/services/{models.py,tests/test_services.py}`

- [ ] **Step 1: Scaffold** (`startapp services`).

- [ ] **Step 2: Failing test**

```python
import pytest
from apps.services.models import ServiceStatus, ServiceCheck, ServiceType


@pytest.mark.django_db
def test_service_history_appends():
    svc = ServiceStatus.objects.create(
        name="Postgres", slug="postgres", service_type=ServiceType.DATABASE)
    ServiceCheck.objects.create(service=svc, status="ok", latency_ms=2)
    ServiceCheck.objects.create(service=svc, status="ok", latency_ms=3)
    assert svc.checks.count() == 2
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""Current service status (one row) + append-only check history (time-series)."""
from django.db import models
from apps.core.models import BaseModel


class ServiceType(models.TextChoices):
    HTTP = "http", "HTTP endpoint"
    DOCKER = "docker", "Docker container"
    DATABASE = "database", "Database"
    PROCESS = "process", "Process"
    FILE_PATH = "file_path", "File path"


class ServiceStatus(BaseModel):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    service_type = models.CharField(max_length=60, choices=ServiceType.choices)
    url = models.URLField(blank=True)
    current_status = models.CharField(max_length=50, default="unknown")
    last_checked_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)


class ServiceCheck(models.Model):
    """Append-only time-series row written by check_services."""
    service = models.ForeignKey(ServiceStatus, on_delete=models.CASCADE,
                                related_name="checks")
    status = models.CharField(max_length=50)
    latency_ms = models.PositiveIntegerField(null=True, blank=True)
    error = models.TextField(blank=True)
    checked_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        indexes = [models.Index(fields=["service", "checked_at"])]
        ordering = ["-checked_at"]
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/services/tests -v
git add backend/apps/services
git commit -m "feat(services): ServiceStatus + ServiceCheck history + tests"
```

---

## Task 10: `apps/documents` — Document model (metadata only) + tests

**Files:** `backend/apps/documents/{models.py,tests/test_documents.py}`

- [ ] **Step 1: Scaffold** (`startapp documents`).

- [ ] **Step 2: Failing test**

```python
import pytest
from apps.documents.models import Document, DocumentType


@pytest.mark.django_db
def test_document_dedupe_by_path_hash():
    Document.objects.create(title="A", path="/a", path_hash="hash1",
                            document_type=DocumentType.NOTE)
    import pytest as _p
    with _p.raises(Exception):
        Document.objects.create(title="B", path="/b", path_hash="hash1",
                                document_type=DocumentType.NOTE)
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""Documents (notes, PDFs, etc.) — MVP stores metadata + short summary only."""
from django.db import models
from apps.core.models import BaseModel


class DocumentType(models.TextChoices):
    NOTE = "note", "Note"
    PDF = "pdf", "PDF"
    DOCX = "docx", "DOCX"
    MARKDOWN = "markdown", "Markdown"
    OTHER = "other", "Other"


class Document(BaseModel):
    title = models.CharField(max_length=300)
    path = models.CharField(max_length=600)
    path_hash = models.CharField(max_length=64, unique=True)
    content_hash = models.CharField(max_length=64, blank=True)
    document_type = models.CharField(max_length=40, choices=DocumentType.choices)
    summary = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    project = models.ForeignKey("projects.Project", null=True, blank=True,
                                on_delete=models.SET_NULL)
    metadata = models.JSONField(default=dict, blank=True)
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/documents/tests -v
git add backend/apps/documents
git commit -m "feat(documents): Document metadata model + tests"
```

---

## Task 11: `apps/models_usage` — ModelUsage model with dedupe constraint + tests

**Files:** `backend/apps/models_usage/{models.py,tests/test_model_usage.py}`

- [ ] **Step 1: Scaffold** (`startapp models_usage`).

- [ ] **Step 2: Failing test**

```python
import pytest
from decimal import Decimal
from apps.models_usage.models import ModelUsage


@pytest.mark.django_db
def test_model_usage_unique_import():
    ModelUsage.objects.create(provider="anthropic", model="claude",
                              external_id="evt_1", cost_usd=Decimal("0.01"))
    with pytest.raises(Exception):
        ModelUsage.objects.create(provider="anthropic", model="claude",
                                  external_id="evt_1", cost_usd=Decimal("0.02"))
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""Model/API usage events — supports manual entry and idempotent imports."""
from django.db import models
from apps.core.models import BaseModel


class ModelUsage(BaseModel):
    provider = models.CharField(max_length=60)
    model = models.CharField(max_length=120)
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    cost_usd = models.DecimalField(max_digits=10, decimal_places=4, default=0)
    period_date = models.DateField(null=True, blank=True)
    external_id = models.CharField(max_length=200, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "model", "external_id"],
                name="uniq_usage_import",
                condition=models.Q(external_id__gt=""),
            )
        ]
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/models_usage/tests -v
git add backend/apps/models_usage
git commit -m "feat(models_usage): ModelUsage with dedupe import constraint"
```

---

## Task 12: `apps/hermes` — read-only service layer scaffold + tests

**Files:** `backend/apps/hermes/{services/__init__.py,services/hermes_reader.py,tests/test_hermes_reader.py}`

- [ ] **Step 1: Scaffold** (`startapp hermes`).

- [ ] **Step 2: Failing test (file-based fake)**

```python
"""hermes_reader returns a status dict from a configured directory."""
from pathlib import Path
import json
from apps.hermes.services.hermes_reader import HermesReader


def test_read_status(tmp_path: Path):
    (tmp_path / "status.json").write_text(json.dumps({"online": True}))
    reader = HermesReader(root=tmp_path)
    assert reader.status() == {"online": True}


def test_missing_status_returns_unknown(tmp_path: Path):
    reader = HermesReader(root=tmp_path)
    assert reader.status() == {"online": False, "reason": "no status file"}
```

- [ ] **Step 3: Run, fails.**

- [ ] **Step 4: Implement**

```python
"""
Read-only adapter over the host's ~/.hermes directory.

The reader never writes. It returns plain dicts so DRF can serialize them
without binding the schema to Hermes' on-disk format.
"""
import json
from pathlib import Path
from dataclasses import dataclass


@dataclass
class HermesReader:
    root: Path

    def status(self) -> dict:
        path = self.root / "status.json"
        if not path.exists():
            return {"online": False, "reason": "no status file"}
        return json.loads(path.read_text())

    def sessions(self) -> list[dict]:
        path = self.root / "sessions.json"
        if not path.exists():
            return []
        return json.loads(path.read_text())

    def skills(self) -> list[dict]:
        path = self.root / "skills.json"
        if not path.exists():
            return []
        return json.loads(path.read_text())
```

- [ ] **Step 5: Test + commit**

```bash
uv run pytest apps/hermes/tests -v
git add backend/apps/hermes
git commit -m "feat(hermes): read-only hermes_reader service + tests"
```

---

## Task 13: DRF wiring + drf-spectacular schema endpoint

**Files:**
- Modify: `backend/config/urls.py`
- Create: `backend/apps/<each>/serializers.py`, `views.py`, `urls.py` (added in subsequent tasks; this task wires the routers + schema)

- [ ] **Step 1: Replace `config/urls.py`**

```python
"""Top-level URL config — mounts /api/ + /api/schema/ + /api/docs/."""
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import (
    SpectacularAPIView, SpectacularSwaggerView,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"),
         name="swagger"),
    path("api/", include("apps.core.urls")),
    path("api/", include("apps.projects.urls")),
    path("api/", include("apps.knowledge.urls")),
    path("api/", include("apps.agents.urls")),
    path("api/", include("apps.hermes.urls")),
    path("api/", include("apps.documents.urls")),
    path("api/", include("apps.tasks.urls")),
    path("api/", include("apps.services.urls")),
    path("api/", include("apps.models_usage.urls")),
    path("api/", include("apps.search.urls")),
]
```

- [ ] **Step 2: Smoke**

```bash
just back &
sleep 2
curl -s http://localhost:8000/api/schema/ | head -c 200
```

Expected: OpenAPI YAML/JSON. Will 500 until per-app `urls.py` modules exist — that's Task 14's job; for now stub each app with an empty `urls.py` (`urlpatterns = []`).

- [ ] **Step 3: Commit**

```bash
git add backend/config/urls.py backend/apps/*/urls.py
git commit -m "feat(api): wire DRF + drf-spectacular schema endpoints"
```

---

## Task 14: ViewSets + serializers per app (read-only for MVP) + tests

**Files:** for each app: `serializers.py`, `views.py`, `urls.py`; `backend/apps/core/views.py` for `/api/dashboard/summary/`.

Use the same pattern in every app — example shown for `projects`.

- [ ] **Step 1: Failing API test**

`backend/apps/projects/tests/test_project_api.py`:

```python
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.projects.models import Project


@pytest.mark.django_db
def test_list_projects_requires_auth():
    client = APIClient()
    assert client.get("/api/projects/").status_code == 403


@pytest.mark.django_db
def test_list_projects_authenticated():
    user = get_user_model().objects.create_user("u", password="p")
    client = APIClient()
    client.force_authenticate(user=user)
    Project.objects.create(name="C-App", slug="c-app")
    resp = client.get("/api/projects/")
    assert resp.status_code == 200
    assert resp.json()[0]["slug"] == "c-app"
```

- [ ] **Step 2: Run, fails.**

- [ ] **Step 3: Implement serializer + viewset + urls**

`backend/apps/projects/serializers.py`:

```python
from rest_framework import serializers
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = "__all__"
```

`backend/apps/projects/views.py`:

```python
"""Read-only project endpoints — list/detail/readiness/git-status."""
from rest_framework import viewsets, mixins
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Project
from .serializers import ProjectSerializer


class ProjectViewSet(mixins.ListModelMixin,
                     mixins.RetrieveModelMixin,
                     viewsets.GenericViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    lookup_field = "slug"

    @action(detail=True, methods=["get"])
    def readiness(self, request, slug=None):
        p = self.get_object()
        return Response({"slug": p.slug, "score": p.readiness_score})

    @action(detail=True, methods=["get"], url_path="git-status")
    def git_status(self, request, slug=None):
        p = self.get_object()
        return Response(p.git_metadata or {})
```

`backend/apps/projects/urls.py`:

```python
from rest_framework.routers import DefaultRouter
from .views import ProjectViewSet

router = DefaultRouter()
router.register("projects", ProjectViewSet, basename="project")
urlpatterns = router.urls
```

- [ ] **Step 4: Repeat the same shape for**: `knowledge` (`KnowledgePageViewSet` + `/api/knowledge/health/` action returning counts of missing-frontmatter / stale / orphan / duplicate pages), `agents` (`AgentViewSet`, `AgentSessionViewSet`), `hermes` (function-based views `status`, `skills`, `sessions`, `memory` using `HermesReader(root=settings.HERMES_DATA_PATH)`), `documents`, `tasks` (`ReviewItemViewSet` with `approve`/`reject` `@action` posts), `services` (`ServiceStatusViewSet` + `/api/services/:slug/history/` returning recent `ServiceCheck` rows), `models_usage`, `search` (defined in Task 25).

For each, write a parallel API test (`test_<app>_api.py`) first, see it fail, then implement.

- [ ] **Step 5: Implement `/api/dashboard/summary/`** in `apps/core/views.py`:

```python
"""Summary card endpoint — one round trip for the home page."""
from rest_framework.decorators import api_view
from rest_framework.response import Response
from apps.projects.models import Project, ProjectStatus
from apps.tasks.models import ReviewItem, ReviewItemStatus
from apps.knowledge.models import KnowledgePage, PageStatus
from apps.services.models import ServiceStatus


@api_view(["GET"])
def dashboard_summary(request):
    return Response({
        "active_projects": Project.objects.filter(
            status=ProjectStatus.ACTIVE).count(),
        "open_review_items": ReviewItem.objects.filter(
            status=ReviewItemStatus.OPEN).count(),
        "wiki_stale": KnowledgePage.objects.filter(
            status=PageStatus.STALE).count(),
        "services": list(ServiceStatus.objects.values(
            "slug", "name", "current_status")),
    })
```

`apps/core/urls.py`:

```python
from django.urls import path
from .views import dashboard_summary
urlpatterns = [path("dashboard/summary/", dashboard_summary)]
```

- [ ] **Step 6: Run full backend test suite**

```bash
uv run pytest -v
```

Expected: all green.

- [ ] **Step 7: Commit**

```bash
git add backend/apps/*/serializers.py backend/apps/*/views.py \
        backend/apps/*/urls.py backend/apps/*/tests/test_*_api.py \
        backend/apps/core/views.py backend/apps/core/urls.py
git commit -m "feat(api): read-only ViewSets + dashboard summary + tests"
```

---

## Task 15: Frontend — Vite + React 19 + TS + Tailwind v4 + shadcn init

**Files:** `frontend/` tree.

- [ ] **Step 1: Bootstrap project**

```bash
cd /Users/andershedborg/Dev-Projects/home-station
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install tailwindcss @tailwindcss/vite
npx shadcn@latest init                  # accept defaults; Tailwind v4
npx shadcn@latest add button card table badge dialog input
npm install @tanstack/react-query @tanstack/react-router recharts \
            openapi-typescript -D
```

- [ ] **Step 2: Configure Vite dev proxy**

`frontend/vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwind()],
  server: { proxy: { "/api": "http://localhost:8000" } },
});
```

- [ ] **Step 3: Verify**

```bash
npm run dev
```

Expected: Vite dev server boots, default page renders.

- [ ] **Step 4: Commit**

```bash
git add frontend/
git commit -m "feat(frontend): vite+react+tailwind v4+shadcn scaffold"
```

---

## Task 16: Typed API client + query client + generated types

**Files:**
- Create: `frontend/src/lib/queryClient.ts`, `frontend/src/lib/api.ts`
- Generated: `frontend/src/types/api.ts` (do not hand-edit)

- [ ] **Step 1: Boot backend, generate types**

```bash
just back &      # in another shell
sleep 2
just types
```

Expected: `frontend/src/types/api.ts` created.

- [ ] **Step 2: Write `queryClient.ts`**

```ts
/**
 * Global TanStack Query client. 30s stale time; live cards override with
 * `refetchInterval` in their own hooks (services, hermes, dashboard summary).
 */
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000 } },
});
```

- [ ] **Step 3: Write `api.ts` — typed fetch wrapper**

```ts
/**
 * Thin typed fetch wrapper. Returns parsed JSON typed against generated
 * OpenAPI paths. Throws on non-2xx so TanStack Query surfaces error states.
 */
import type { paths } from "@/types/api";

type Method = "get" | "post";

async function call<P extends keyof paths, M extends keyof paths[P]>(
  path: P, method: M, body?: unknown,
): Promise<unknown> {
  const res = await fetch(path as string, {
    method: (method as string).toUpperCase(),
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export const api = {
  get: <P extends keyof paths>(p: P) => call(p, "get" as never),
  post: <P extends keyof paths>(p: P, body: unknown) =>
    call(p, "post" as never, body),
};
```

- [ ] **Step 4: Wire React Query provider in `main.tsx`**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
```

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib frontend/src/types/api.ts frontend/src/main.tsx
git commit -m "feat(frontend): typed API client + TanStack Query provider"
```

---

## Task 17: TanStack Router + base layout + routes scaffold

**Files:** `frontend/src/router.tsx`, `frontend/src/routes/{__root.tsx,index.tsx,projects.tsx,wiki.tsx,review.tsx,services.tsx,agents.tsx,search.tsx,settings.tsx}`.

- [ ] **Step 1: Create router + root layout**

```tsx
// frontend/src/router.tsx
import {
  createRouter, createRootRoute, createRoute, RouterProvider,
} from "@tanstack/react-router";
import { Outlet, Link } from "@tanstack/react-router";

const rootRoute = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="border-b p-3 flex gap-4">
        <Link to="/">Home</Link>
        <Link to="/projects">Projects</Link>
        <Link to="/wiki">Wiki</Link>
        <Link to="/review">Review</Link>
        <Link to="/services">Services</Link>
        <Link to="/agents">Agents</Link>
      </nav>
      <main className="p-6"><Outlet /></main>
    </div>
  ),
});
```

Define child routes for each path importing components from `routes/<name>.tsx`. Export `router` and use it in `App.tsx` via `<RouterProvider router={router} />`.

- [ ] **Step 2: Stub each route file** with a header `<h1>` and a TODO comment for now.

- [ ] **Step 3: Smoke test in browser**

```bash
just front
# open http://localhost:5173
```

Expected: nav links work, each page shows its header.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/router.tsx frontend/src/routes
git commit -m "feat(frontend): tanstack router + base nav + route stubs"
```

---

## Task 18: Dashboard home cards (live data + Recharts)

**Files:** `frontend/src/routes/index.tsx`, `frontend/src/components/cards/{ActiveProjectsCard.tsx,OpenReviewCard.tsx,WikiHealthCard.tsx,HermesStatusCard.tsx,RecentSessionsCard.tsx,ServiceHealthCard.tsx,ModelCostCard.tsx,RecentDocsCard.tsx}`.

- [ ] **Step 1: Implement `ActiveProjectsCard.tsx`** as the pattern. Show count from `/api/dashboard/summary/` with `useQuery({ queryKey: ['dashboard-summary'], queryFn: () => api.get('/api/dashboard/summary/'), refetchInterval: 30_000 })`. Use shadcn `Card` + `CardHeader` + `CardContent`.

- [ ] **Step 2: Repeat the same shape** for the other seven cards. The `ServiceHealthCard` uses `/api/services/` and renders a Recharts `LineChart` of recent uptime if the card has space. `HermesStatusCard` uses `/api/hermes/status/` with `refetchInterval: 10_000`.

- [ ] **Step 3: Assemble in `routes/index.tsx`** as a CSS grid of cards.

- [ ] **Step 4: Manual smoke** — `just back` + `just front`, open `/`, check each card either renders data or a friendly empty state. Note in a comment any card whose endpoint returns empty (expected in a fresh DB).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/cards frontend/src/routes/index.tsx
git commit -m "feat(frontend): dashboard home cards with live polling"
```

---

## Task 19: Project page + Wiki health page + Review queue page

**Files:** `frontend/src/routes/projects.tsx`, `routes/project-detail.tsx` (slug param), `routes/wiki.tsx`, `routes/review.tsx`.

- [ ] **Step 1: Project list** — table of projects from `/api/projects/`, link each row to `/projects/$slug`.

- [ ] **Step 2: Project detail** — uses `/api/projects/{slug}/`, shows readiness score, git status, related sessions (`/api/agents/sessions/?project=<slug>`), open review items for the project.

- [ ] **Step 3: Wiki health** — `/api/knowledge/health/` returns counts + lists; render four sections (missing frontmatter, stale, duplicates, orphans) each as a shadcn `Table`.

- [ ] **Step 4: Review queue** — list `ReviewItem`s, "approve" / "reject" buttons call `POST /api/review-items/{id}/approve/` etc. Use TanStack Query `useMutation` and invalidate the list on success.

- [ ] **Step 5: Manual smoke + commit**

```bash
git add frontend/src/routes
git commit -m "feat(frontend): projects, wiki health, and review queue pages"
```

---

## Task 20: Services page with history chart

**Files:** `frontend/src/routes/services.tsx`.

- [ ] **Step 1: List services** from `/api/services/` with current status badge (color via shadcn `Badge` variants).

- [ ] **Step 2: Per-service history** — clicking a row opens a Recharts `LineChart` of `latency_ms` from `/api/services/{slug}/history/?limit=200`.

- [ ] **Step 3: Polling** — `refetchInterval: 10_000` for the list, `30_000` for history.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/routes/services.tsx
git commit -m "feat(frontend): services page with history chart"
```

---

## Task 21: `index_knowledge_vault` management command + tests

**Files:**
- Create: `backend/apps/knowledge/management/__init__.py`,
  `backend/apps/knowledge/management/commands/__init__.py`,
  `backend/apps/knowledge/management/commands/index_knowledge_vault.py`
- Create: `backend/apps/knowledge/tests/test_indexer.py`

- [ ] **Step 1: Failing test using a fixture vault**

```python
"""Indexer walks markdown, parses frontmatter, dedupes via content_hash."""
import pytest
from pathlib import Path
from django.core.management import call_command
from apps.knowledge.models import KnowledgePage


@pytest.fixture
def fake_vault(tmp_path: Path):
    (tmp_path / "projects" / "c-app").mkdir(parents=True)
    (tmp_path / "projects" / "c-app" / "ARCHITECTURE.md").write_text(
        "---\ntitle: Arch\nstatus: approved\ntags: [c-app]\n---\nhello"
    )
    (tmp_path / "personal").mkdir()
    (tmp_path / "personal" / "no_fm.md").write_text("just text")
    return tmp_path


@pytest.mark.django_db
def test_indexer_creates_and_flags(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    call_command("index_knowledge_vault")
    pages = {p.path: p for p in KnowledgePage.objects.all()}
    assert "projects/c-app/ARCHITECTURE.md" in pages
    assert pages["personal/no_fm.md"].frontmatter == {}


@pytest.mark.django_db
def test_indexer_is_idempotent_via_content_hash(fake_vault, settings):
    settings.KNOWLEDGE_VAULT_PATH = fake_vault
    call_command("index_knowledge_vault")
    first = KnowledgePage.objects.get(path="projects/c-app/ARCHITECTURE.md")
    call_command("index_knowledge_vault")
    second = KnowledgePage.objects.get(path="projects/c-app/ARCHITECTURE.md")
    assert first.content_hash == second.content_hash
    assert first.updated_at == second.updated_at  # skipped, not re-saved
```

- [ ] **Step 2: Run, fails (command missing).**

- [ ] **Step 3: Implement**

```python
"""
Scans the Knowledge Vault read-only, indexes one row per .md file.

Uses content_hash to skip unchanged files cheaply. Creates ReviewItems
(via dedupe_key) for: missing frontmatter, stale (>180d), orphan pages.
"""
import hashlib
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import frontmatter
from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from apps.knowledge.models import KnowledgePage, PageStatus
from apps.projects.models import Project
from apps.tasks.models import ReviewItem, ReviewItemType


STALE_THRESHOLD = timedelta(days=180)


class Command(BaseCommand):
    help = "Index markdown files from the Knowledge Vault."

    def handle(self, *args, **opts):
        root: Path = settings.KNOWLEDGE_VAULT_PATH
        if not root.exists():
            self.stderr.write(f"Vault not found: {root}")
            return

        for md in root.rglob("*.md"):
            rel = md.relative_to(root).as_posix()
            text = md.read_text(encoding="utf-8", errors="replace")
            h = hashlib.sha256(text.encode()).hexdigest()
            try:
                meta, body = self._parse(text)
            except Exception:
                meta, body = {}, text

            page, _ = KnowledgePage.objects.get_or_create(
                path=rel,
                defaults={
                    "title": meta.get("title", md.stem),
                    "slug": slugify(meta.get("title", md.stem))[:50],
                },
            )
            if page.content_hash == h:
                continue

            page.title = meta.get("title", md.stem)
            page.slug = slugify(page.title)[:50]
            page.frontmatter = meta
            page.tags = meta.get("tags", []) or []
            page.summary = body[:280]
            page.content_hash = h
            page.file_modified_at = datetime.fromtimestamp(
                md.stat().st_mtime, tz=timezone.utc)
            page.last_indexed_at = datetime.now(tz=timezone.utc)
            page.project = self._project_from_path(rel)
            page.status = self._status(meta, page.file_modified_at)
            page.save()

            self._raise_review_items(page)

    def _parse(self, text: str):
        post = frontmatter.loads(text)
        return dict(post.metadata or {}), post.content

    def _project_from_path(self, rel: str):
        m = re.match(r"projects/([^/]+)/", rel)
        if not m:
            return None
        slug = m.group(1)
        return Project.objects.filter(slug=slug).first()

    def _status(self, meta: dict, mtime) -> str:
        if not meta:
            return PageStatus.DRAFT
        st = meta.get("status", "").lower()
        if st in PageStatus.values:
            return st
        if mtime and (datetime.now(tz=timezone.utc) - mtime) > STALE_THRESHOLD:
            return PageStatus.STALE
        return PageStatus.DRAFT

    def _raise_review_items(self, page: KnowledgePage) -> None:
        if not page.frontmatter:
            ReviewItem.objects.get_or_create(
                dedupe_key=f"missing_fm:{page.path}",
                defaults={
                    "item_type": ReviewItemType.WIKI_UPDATE,
                    "title": f"Missing frontmatter: {page.path}",
                    "source_path": page.path,
                },
            )
        if page.status == PageStatus.STALE:
            ReviewItem.objects.get_or_create(
                dedupe_key=f"stale:{page.path}",
                defaults={
                    "item_type": ReviewItemType.STALE_PAGE,
                    "title": f"Stale page: {page.path}",
                    "source_path": page.path,
                },
            )
```

- [ ] **Step 4: Run tests + commit**

```bash
uv run pytest apps/knowledge/tests -v
git add backend/apps/knowledge/management backend/apps/knowledge/tests/test_indexer.py
git commit -m "feat(knowledge): index_knowledge_vault command + tests"
```

---

## Task 22: `scan_project_repos` management command + readiness score + tests

**Files:** `backend/apps/projects/management/commands/scan_project_repos.py`, `backend/apps/projects/tests/test_scanner.py`.

- [ ] **Step 1: Failing test (fixture repo)**

```python
"""Scanner caches git branch/dirty/last commit and computes readiness."""
import subprocess
import pytest
from django.core.management import call_command
from apps.projects.models import Project


@pytest.mark.django_db
def test_scan_caches_git_metadata(tmp_path, settings):
    repo = tmp_path / "demo"
    repo.mkdir()
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
    (repo / "README.md").write_text("hi")
    subprocess.run(["git", "add", "."], cwd=repo, check=True)
    subprocess.run(["git", "-c", "user.email=x@x", "-c", "user.name=x",
                    "commit", "-qm", "init"], cwd=repo, check=True)

    Project.objects.create(name="Demo", slug="demo", local_path=str(repo))
    call_command("scan_project_repos")

    p = Project.objects.get(slug="demo")
    assert p.git_metadata["branch"] in ("main", "master")
    assert p.readiness_score >= 0
```

- [ ] **Step 2: Run, fails.**

- [ ] **Step 3: Implement**

```python
"""
Scans every Project.local_path: caches branch / dirty / last commit and
computes readiness_score from presence of canonical docs.
Never shells out to git from a web request — this is the only place.
"""
import subprocess
from pathlib import Path
from django.core.management.base import BaseCommand
from apps.projects.models import Project

README_DOCS = [
    "AGENTS.md", "PROJECT_CONTEXT.md", "ARCHITECTURE.md",
    "DECISIONS.md", "TODO.md", "README.md",
]


class Command(BaseCommand):
    help = "Cache git metadata + recompute readiness_score for each Project."

    def handle(self, *args, **opts):
        for p in Project.objects.exclude(local_path=""):
            path = Path(p.local_path)
            if not path.exists():
                continue
            p.git_metadata = self._git(path)
            p.readiness_score = self._readiness(path)
            p.save(update_fields=["git_metadata", "readiness_score",
                                  "updated_at"])

    def _git(self, path: Path) -> dict:
        def run(args):
            return subprocess.run(
                ["git", *args], cwd=path,
                capture_output=True, text=True, check=False,
            ).stdout.strip()
        return {
            "branch": run(["rev-parse", "--abbrev-ref", "HEAD"]),
            "last_commit": run(["log", "-1", "--pretty=%h %s"]),
            "dirty": bool(run(["status", "--porcelain"])),
            "remote": run(["config", "--get", "remote.origin.url"]),
        }

    def _readiness(self, path: Path) -> int:
        present = sum(1 for d in README_DOCS if (path / d).exists())
        return int(100 * present / len(README_DOCS))
```

- [ ] **Step 4: Test + commit**

```bash
uv run pytest apps/projects/tests/test_scanner.py -v
git add backend/apps/projects/management backend/apps/projects/tests/test_scanner.py
git commit -m "feat(projects): scan_project_repos + readiness score + tests"
```

---

## Task 23: `check_services` management command + tests

**Files:** `backend/apps/services/management/commands/check_services.py`, `backend/apps/services/tests/test_checker.py`.

- [ ] **Step 1: Failing test for an HTTP check writing a history row**

```python
import pytest
import respx
import httpx
from django.core.management import call_command
from apps.services.models import ServiceStatus, ServiceCheck, ServiceType


@pytest.mark.django_db
@respx.mock
def test_http_check_writes_history():
    respx.get("https://example.test/health").mock(
        return_value=httpx.Response(200))
    ServiceStatus.objects.create(
        slug="example", name="Example",
        service_type=ServiceType.HTTP, url="https://example.test/health")
    call_command("check_services")
    s = ServiceStatus.objects.get(slug="example")
    assert s.current_status == "ok"
    assert ServiceCheck.objects.filter(service=s).count() == 1
```

Add `respx` to dev deps: `uv add --dev respx`.

- [ ] **Step 2: Run, fails.**

- [ ] **Step 3: Implement**

```python
"""
Runs one health-check per ServiceStatus row, writes a ServiceCheck history
row, and updates current_status + last_checked_at. HTTP services use httpx
with a tight timeout. Other types are stubbed for MVP (file path exists,
DB ping) and return 'unknown'.
"""
import time
import httpx
from django.utils import timezone
from django.core.management.base import BaseCommand
from apps.services.models import ServiceStatus, ServiceCheck, ServiceType


class Command(BaseCommand):
    help = "Run all registered service health checks once."

    def handle(self, *args, **opts):
        for svc in ServiceStatus.objects.all():
            status, latency, error = self._check(svc)
            ServiceCheck.objects.create(
                service=svc, status=status,
                latency_ms=latency, error=error)
            svc.current_status = status
            svc.last_checked_at = timezone.now()
            svc.save(update_fields=["current_status", "last_checked_at",
                                    "updated_at"])

    def _check(self, svc: ServiceStatus):
        if svc.service_type == ServiceType.HTTP and svc.url:
            try:
                t0 = time.perf_counter()
                r = httpx.get(svc.url, timeout=5.0)
                latency = int((time.perf_counter() - t0) * 1000)
                return ("ok" if r.is_success else "error",
                        latency, "" if r.is_success else f"HTTP {r.status_code}")
            except Exception as exc:
                return "error", None, str(exc)[:300]
        return "unknown", None, ""
```

- [ ] **Step 4: Test + commit**

```bash
uv run pytest apps/services/tests/test_checker.py -v
git add backend/apps/services/management backend/apps/services/tests/test_checker.py
git commit -m "feat(services): check_services with httpx + history + tests"
```

---

## Task 24: django-q2 worker + scheduled tasks

**Files:**
- Modify: `backend/config/settings/base.py` (already has `Q_CLUSTER`)
- Create: `backend/apps/core/management/commands/setup_schedules.py`

- [ ] **Step 1: Implement `setup_schedules`**

```python
"""Idempotently registers django-q2 Schedules for MVP scanners."""
from django.core.management.base import BaseCommand
from django_q.models import Schedule


SCHEDULES = [
    ("apps.knowledge.tasks.run_index_vault", "knowledge.index_every_15m", 15),
    ("apps.projects.tasks.run_scan_repos",    "projects.scan_every_30m", 30),
    ("apps.services.tasks.run_check_services","services.check_every_5m", 5),
]


class Command(BaseCommand):
    help = "Create or update django-q2 schedules for MVP scanners."

    def handle(self, *args, **opts):
        for func, name, minutes in SCHEDULES:
            Schedule.objects.update_or_create(
                name=name,
                defaults={
                    "func": func,
                    "schedule_type": Schedule.MINUTES,
                    "minutes": minutes,
                    "repeats": -1,
                },
            )
```

Create thin `tasks.py` per app that calls the management command:

```python
# apps/knowledge/tasks.py
from django.core.management import call_command
def run_index_vault(): call_command("index_knowledge_vault")
```

Same shape for `apps/projects/tasks.py` and `apps/services/tasks.py`.

- [ ] **Step 2: Smoke**

```bash
just db
just back &
just worker &
cd backend && uv run manage.py setup_schedules
```

Expected: `Schedule` rows created; `qcluster` log shows scheduled invocations.

- [ ] **Step 3: Commit**

```bash
git add backend/apps/*/tasks.py backend/apps/core/management/commands/setup_schedules.py
git commit -m "feat(worker): django-q2 schedules for scanners"
```

---

## Task 25: Postgres full-text search + GIN index + tests

**Files:** `backend/apps/search/{views.py,urls.py,tests/test_search.py}`, migration adding GIN indexes.

- [ ] **Step 1: Failing test**

```python
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.projects.models import Project
from apps.knowledge.models import KnowledgePage


@pytest.mark.django_db
def test_search_returns_projects_and_pages():
    Project.objects.create(name="C-App", slug="c-app",
                           description="geofence demo")
    KnowledgePage.objects.create(title="QRIS notes", slug="qris",
                                 path="notes/qris.md",
                                 summary="payments and geofence")
    u = get_user_model().objects.create_user("u", password="p")
    c = APIClient(); c.force_authenticate(user=u)
    resp = c.get("/api/search/?q=geofence")
    assert resp.status_code == 200
    data = resp.json()
    assert any(r["type"] == "project" for r in data)
    assert any(r["type"] == "knowledge_page" for r in data)
```

- [ ] **Step 2: Run, fails.**

- [ ] **Step 3: Implement view + register URL**

```python
"""GET /api/search/?q=... — single-shot search across MVP entities."""
from django.contrib.postgres.search import SearchVector, SearchQuery, SearchRank
from rest_framework.decorators import api_view
from rest_framework.response import Response
from apps.projects.models import Project
from apps.knowledge.models import KnowledgePage
from apps.documents.models import Document


@api_view(["GET"])
def search(request):
    q = (request.GET.get("q") or "").strip()
    if not q:
        return Response([])
    query = SearchQuery(q)

    proj = Project.objects.annotate(
        rank=SearchRank(SearchVector("name", "description"), query)
    ).filter(rank__gt=0)[:20]

    pages = KnowledgePage.objects.annotate(
        rank=SearchRank(SearchVector("title", "summary"), query)
    ).filter(rank__gt=0)[:20]

    docs = Document.objects.annotate(
        rank=SearchRank(SearchVector("title", "summary"), query)
    ).filter(rank__gt=0)[:20]

    return Response(
        [{"type": "project", "id": str(p.id), "slug": p.slug,
          "name": p.name, "rank": float(p.rank)} for p in proj] +
        [{"type": "knowledge_page", "id": str(p.id), "title": p.title,
          "path": p.path, "rank": float(p.rank)} for p in pages] +
        [{"type": "document", "id": str(d.id), "title": d.title,
          "rank": float(d.rank)} for d in docs]
    )
```

- [ ] **Step 4: Add GIN indexes via a migration**

```bash
cd backend
uv run manage.py makemigrations search --empty -n add_search_indexes
```

Edit the new migration to add:

```python
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVector
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("projects", "0001_initial"),
        ("knowledge", "0001_initial"),
        ("documents", "0001_initial"),
        ("search", "0001_initial"),
    ]
    operations = [
        migrations.RunSQL(
            "CREATE INDEX IF NOT EXISTS projects_search_gin "
            "ON projects_project USING GIN (to_tsvector('english', "
            "coalesce(name,'') || ' ' || coalesce(description,'')));",
            reverse_sql="DROP INDEX IF EXISTS projects_search_gin;"),
        migrations.RunSQL(
            "CREATE INDEX IF NOT EXISTS knowledge_search_gin "
            "ON knowledge_knowledgepage USING GIN (to_tsvector('english', "
            "coalesce(title,'') || ' ' || coalesce(summary,'')));",
            reverse_sql="DROP INDEX IF EXISTS knowledge_search_gin;"),
        migrations.RunSQL(
            "CREATE INDEX IF NOT EXISTS documents_search_gin "
            "ON documents_document USING GIN (to_tsvector('english', "
            "coalesce(title,'') || ' ' || coalesce(summary,'')));",
            reverse_sql="DROP INDEX IF EXISTS documents_search_gin;"),
    ]
```

- [ ] **Step 5: Migrate + test + commit**

```bash
just migrate && uv run pytest apps/search/tests -v
git add backend/apps/search
git commit -m "feat(search): Postgres FTS endpoint + GIN indexes + tests"
```

---

## Task 26: Auth — DRF session auth as MVP gate

**Files:**
- Modify: `backend/config/urls.py` (already has admin)
- Verify: `IsAuthenticated` default is set (Task 2)
- Create: `backend/apps/core/tests/test_auth.py`

- [ ] **Step 1: Failing test**

```python
"""All API endpoints require auth in MVP — verify a representative subset."""
import pytest
from rest_framework.test import APIClient

ENDPOINTS = [
    "/api/dashboard/summary/",
    "/api/projects/",
    "/api/knowledge/pages/",
    "/api/services/",
    "/api/review-items/",
]


@pytest.mark.parametrize("url", ENDPOINTS)
@pytest.mark.django_db
def test_endpoint_requires_auth(url):
    assert APIClient().get(url).status_code in (401, 403)
```

- [ ] **Step 2: Run** — passes if Task 2 wired `IsAuthenticated`. If anything fails, audit per-view overrides.

- [ ] **Step 3: Create superuser locally**

```bash
just superuser
```

- [ ] **Step 4: Add frontend login bounce**

In `frontend/src/lib/api.ts`, intercept `401/403` and redirect to `/admin/login/?next=/`.

- [ ] **Step 5: Commit**

```bash
git add backend/apps/core/tests/test_auth.py frontend/src/lib/api.ts
git commit -m "feat(auth): MVP gate via DRF session auth + frontend bounce"
```

---

## Task 27: Full Docker stack — `compose.yml` + Dockerfiles

**Files:**
- Create: `docker/backend/Dockerfile`, `docker/frontend/Dockerfile`
- Create: `compose.yml`

- [ ] **Step 1: Backend Dockerfile (multi-stage, non-root, pinned)**

```Dockerfile
# docker/backend/Dockerfile
FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN pip install --no-cache-dir uv==0.5.0

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .
RUN useradd -u 1000 app && chown -R app /app
USER app

CMD ["uv", "run", "manage.py", "runserver", "0.0.0.0:8000"]
```

- [ ] **Step 2: Frontend Dockerfile**

```Dockerfile
# docker/frontend/Dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host"]
```

- [ ] **Step 3: Write full `compose.yml`** per spec §1.4 with `:ro` mounts, healthchecks, `condition: service_healthy`, non-root user, separate `worker` service. Use `${HOST_KNOWLEDGE_VAULT}` etc. so paths come from `.env`.

(Full YAML matches spec §1.4 verbatim, including the optional `neo4j` service behind `profiles: [graph]`.)

- [ ] **Step 4: Smoke**

```bash
just up
docker compose ps
curl -s http://localhost:8000/api/schema/ | head -c 200
curl -s http://localhost:5173 | head -c 200
```

Expected: both services reachable.

- [ ] **Step 5: Commit**

```bash
git add docker/ compose.yml
git commit -m "feat(infra): prod-like docker compose with ro mounts + healthchecks"
```

---

## Task 28: Pre-commit + ruff + CI hook

**Files:**
- Create: `.pre-commit-config.yaml`
- Modify: `pyproject.toml` (ruff config)

- [ ] **Step 1: `.pre-commit-config.yaml`**

```yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.6.0
    hooks: [{id: end-of-file-fixer}, {id: trailing-whitespace}, {id: check-yaml}]
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.6.9
    hooks:
      - id: ruff
        args: ["--fix"]
      - id: ruff-format
```

- [ ] **Step 2: Install + run**

```bash
uv run pre-commit install
uv run pre-commit run --all-files
```

Expected: hooks pass (fix any complaints in-place).

- [ ] **Step 3: Commit**

```bash
git add .pre-commit-config.yaml
git commit -m "chore(quality): pre-commit + ruff lint/format"
```

---

## Task 29: MVP smoke test (end-to-end)

**Files:** `docs/superpowers/notes/mvp-smoke.md` (acceptance log).

- [ ] **Step 1: Bring everything up natively**

```bash
just db
just back &
just worker &
just front &
```

- [ ] **Step 2: Seed minimum data via Django shell**

```bash
cd backend
uv run manage.py shell -c "
from apps.projects.models import Project;
from apps.services.models import ServiceStatus, ServiceType;
Project.objects.get_or_create(slug='c-app', defaults={'name':'C-App','local_path':'/Users/andershedborg/projects/c-app'});
ServiceStatus.objects.get_or_create(slug='self', defaults={'name':'Backend','service_type':ServiceType.HTTP,'url':'http://localhost:8000/api/schema/'});
"
```

- [ ] **Step 3: Run scanners once**

```bash
just index
just scan-repos
just check-services
```

- [ ] **Step 4: Open `http://localhost:5173/`**, log in via `/admin/login/` if redirected, verify each home card renders, click a project, click Review queue, click Services and open a history chart.

- [ ] **Step 5: Write the acceptance log**

In `docs/superpowers/notes/mvp-smoke.md`, capture: services started, scanners run, screenshots / counts seen on each page, any cards that hit empty states (note why).

- [ ] **Step 6: Commit**

```bash
git add docs/superpowers/notes/mvp-smoke.md
git commit -m "docs: MVP smoke acceptance log"
```

---

## Done — MVP exit criteria

The MVP is complete when:

1. `just db && just back && just worker && just front` brings up a working stack.
2. `just up` brings up the prod-like compose stack with all external mounts read-only.
3. `uv run pytest` is green across all apps.
4. `/api/schema/` serves OpenAPI; `just types` regenerates `frontend/src/types/api.ts` without errors.
5. Home dashboard renders eight live cards backed by typed queries.
6. `index_knowledge_vault`, `scan_project_repos`, `check_services` run on django-q2 schedules and surface review items / service history.
7. All API endpoints require auth; `/admin/login/` works.
8. Pre-commit + ruff pass on the full tree.

Anything beyond this (pgvector, Neo4j, Cloudflare Access, automatic document extraction, AI summarization, Hermes write paths) belongs in a follow-up plan.
