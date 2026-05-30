# Build Spec — Anders Command Center

> Implementation spec for a coding agent. All tech choices below are **decided** — do not substitute frameworks or libraries. The dashboard **reads** external data sources; the only write path into the Knowledge Vault is the review queue (Phase 9). Honor the read-only (`:ro`) mounts.

---

## 1. Vision

A private central dashboard to monitor and manage:

- AI agents
- Hermes Agent status
- LLM Wiki / Knowledge Vault
- Project documentation
- Private notes and documents
- Dev projects
- Server/service health
- Model/API usage
- Tasks and review queues

It does **not** replace Hermes, the LLM Wiki, Obsidian, or project repos. It's the control center that connects them.

---

## 2. Core Principle

```text
Knowledge Vault = long-term truth
Hermes Agent    = main personal assistant / operator
Central Dashboard = overview, control, health, search, review
Vector DB       = search inside large/raw documents
Neo4j           = optional relationship graph
```

The dashboard reads from many systems but never becomes the source of truth for everything. **It reads; it does not write into protected content directly** (the review queue is the only write path into the vault).

---

## 3. Tech Stack

### Frontend

```text
Node 22 LTS        (runtime/tooling)
Vite               (build + dev server, fast HMR)
React 19 + TypeScript
Tailwind CSS v4    (CSS-first config)
shadcn/ui          (Radix + Tailwind components)
TanStack Query     (data fetching, caching, polling)
TanStack Router    (typed routing)
Recharts           (cost/usage + health charts)
lucide-react       (icons, ships with shadcn)
```

Rationale (decided, not optional): shadcn/ui is React-native and does not belong in Preact/Fresh; an SPA hitting DRF is sufficient for a single-user internal tool; TanStack Query's `refetchInterval` provides live status cards without websockets.


> **Tailwind v4 note:** shadcn supports Tailwind v4 with CSS-first config (`@theme` in CSS, no `tailwind.config.js` required). Initialize with the current `shadcn` CLI.

### Backend

```text
Python 3.12+
Django 5.x
Django REST Framework
PostgreSQL 17
uv
Docker Compose
```

Added:

```text
drf-spectacular   (OpenAPI schema → generates frontend TS types)
django-q2             (scheduled/background jobs on existing Redis)
```

Why:

- Django gives you admin, auth, models, permissions for free — instant internal admin tool.
- PostgreSQL is the central metadata DB (and later the vector store via pgvector — no separate service).
- DRF + drf-spectacular gives the React frontend a typed, documented API.
- uv fits your existing Python workflow.

### Optional (add only once the base works)

```text
pgvector        (semantic search — lives inside the same Postgres)
Neo4j           (relationship graph)
Django Channels (websockets, if polling stops being enough)
TimescaleDB     (time-series for ServiceCheck + ModelUsage history)
```

---

## 4. High-Level Architecture

```text
                         ┌────────────────────────┐
                         │  React SPA (Vite)       │
                         │  Tailwind + shadcn/ui   │
                         └───────────┬────────────┘
                                     │ REST / JSON (typed via OpenAPI)
                                     ▼
                         ┌────────────────────────┐
                         │  Django Backend         │
                         │  DRF + Services + Jobs  │
                         └───────────┬────────────┘
                                     │
        ┌────────────────────────────┼────────────────────────────┐
        ▼                            ▼                            ▼
┌────────────────┐          ┌────────────────┐          ┌────────────────┐
│ PostgreSQL      │          │ Knowledge Vault │  (:ro)   │ ~/.hermes (:ro) │
│ Metadata DB     │          │ Markdown Wiki   │          │ Hermes Data     │
│ (+pgvector)     │          └────────────────┘          └────────────────┘
└────────────────┘                  │                            │
        │                            ▼                            ▼
        │                   ┌────────────────┐          ┌────────────────┐
        │                   │ Git Projects    │  (:ro)   │ Docker/VPS      │
        │                   │ Local Repos     │          │ Services        │
        │                   └────────────────┘          └────────────────┘
        ▼
┌────────────────┐     ┌────────────────┐
│ Redis           │     │ Optional Neo4j  │
│ jobs + cache    │     │ Knowledge Graph │
└────────────────┘     └────────────────┘
```

Note the `(:ro)` markers — every external data source the dashboard touches is mounted read-only.

---

## 5. Main Modules

Each becomes its own Django app:

```text
apps/
  core/          # BaseModel, shared utils, dashboard summary
  projects/
  knowledge/
  agents/
  hermes/
  documents/
  tasks/
  services/
  models_usage/
  search/
  graph/         # optional, Neo4j sync
```

---

# Phase 0 — Prerequisites

Before anything else, confirm versions (on your M1 Mac):

```bash
node --version     # 22.x LTS
uv --version
docker --version
docker compose version
```

Install `just` (command runner) and `openapi-typescript` later as needed.

```bash
brew install just
```

---

# Phase 1 — Project Foundation

## Goal

Basic full-stack structure: Docker (Postgres/Redis), Django backend, React frontend, PostgreSQL.

## 1.1 Folder Structure

```text
anders-command-center/
  backend/
    apps/
      core/  projects/  knowledge/  agents/  hermes/
      documents/  tasks/  services/  models_usage/  search/  graph/
    config/
      settings/
        base.py
        local.py
        production.py
      urls.py
      asgi.py
      wsgi.py
    manage.py
    pyproject.toml
    uv.lock

  frontend/
    src/
      components/      # shadcn components live in components/ui
      routes/          # or pages/
      lib/             # api client, query hooks
      types/           # generated from OpenAPI
    index.html
    vite.config.ts
    package.json
    tsconfig.json

  docker/
    backend/Dockerfile
    frontend/Dockerfile

  compose.yml
  compose.dev.yml        # postgres + redis only, for native dev
  .env.example
  .dockerignore
  justfile
  README.md
```

## 1.2 Backend Setup With uv

```bash
mkdir anders-command-center && cd anders-command-center
mkdir backend && cd backend

uv init
uv add django djangorestframework psycopg[binary] django-cors-headers \
       python-dotenv drf-spectacular pydantic httpx markdown python-frontmatter
uv add django-q2
uv add --dev ruff pytest pytest-django factory_boy pre-commit

uv run django-admin startproject config .
mkdir apps
uv run manage.py startapp core apps/core
```

> Note: the package is `python-frontmatter` (imports as `frontmatter`), not `frontmatter`.

Optional later:

```bash
uv add pgvector neo4j sentence-transformers openai
```

## 1.3 Frontend Setup (Vite + React + shadcn/ui)

```bash
cd ..
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install

# Tailwind v4 + shadcn
npm install tailwindcss @tailwindcss/vite
npx shadcn@latest init
npx shadcn@latest add button card table badge dialog input

# Data + routing + charts
npm install @tanstack/react-query @tanstack/react-router recharts
```

Vite dev proxy (so `/api` hits Django without CORS fuss in dev) — `vite.config.ts`:

```ts
server: {
  proxy: { "/api": "http://localhost:8000" }
}
```

Frontend responsibilities: render dashboard pages, fetch typed API data, show health/status cards, project pages, wiki pages, agent status, review queue.

## 1.4 Docker Compose

Two files: `compose.yml` (full stack, prod-like) and `compose.dev.yml` (just Postgres + Redis, so you run Django/Vite natively for speed on macOS).

`compose.yml`:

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

  backend:
    build:
      context: ./backend
      dockerfile: ../docker/backend/Dockerfile
    command: uv run manage.py runserver 0.0.0.0:8000
    user: "1000:1000"
    volumes:
      - ./backend:/app
      - ~/AI-OS/knowledge-vault:/knowledge-vault:ro   # read-only
      - ~/.hermes:/hermes-data:ro                       # read-only
      - ~/projects:/projects:ro                         # read-only
    ports:
      - "8000:8000"
    env_file: [.env]
    depends_on:
      postgres: { condition: service_healthy }
      redis:    { condition: service_healthy }

  worker:
    build:
      context: ./backend
      dockerfile: ../docker/backend/Dockerfile
    command: uv run manage.py qcluster      # django-q2 worker
    user: "1000:1000"
    volumes:
      - ./backend:/app
      - ~/AI-OS/knowledge-vault:/knowledge-vault:ro
      - ~/.hermes:/hermes-data:ro
      - ~/projects:/projects:ro
    env_file: [.env]
    depends_on:
      postgres: { condition: service_healthy }
      redis:    { condition: service_healthy }

  frontend:
    build:
      context: ./frontend
      dockerfile: ../docker/frontend/Dockerfile
    command: npm run dev -- --host
    volumes:
      - ./frontend:/app
      - /app/node_modules
    ports:
      - "5173:5173"
    depends_on:
      - backend

  # Optional later
  neo4j:
    image: neo4j:5
    profiles: [graph]
    environment:
      NEO4J_AUTH: neo4j/${NEO4J_PASSWORD}
    ports: ["7474:7474", "7687:7687"]
    volumes: [neo4j_data:/data]

volumes:
  postgres_data:
  neo4j_data:
```

Key fixes vs v1:

- `:ro` on all external mounts (defense in depth).
- Healthchecks + `condition: service_healthy` so backend waits for Postgres/Redis to be *ready*, not just *started*.
- Separate `worker` service for scheduled jobs.
- Non-root `user`. Pinned image tags. Secrets from `.env`, not hardcoded.

> **Read-only mounts vs Git scanner caveat:** `git status` only reads, so `:ro` is fine. If you ever want the dashboard to *write* (e.g. merge an approved review item into the vault), do it through a dedicated, narrowly-scoped writable path (e.g. only `knowledge-vault/inbox/`), never the whole vault.

---

# Phase 2 — Core Data Model

## Goal

A clean metadata database. Store metadata, paths, statuses, summaries, links — **not** full document bodies (until you deliberately add chunking + embeddings).

## 2.1 Shared base + conventions (new)

Put this in `apps/core/models.py` and inherit everywhere. UUID PKs (non-enumerable, safe to expose), shared timestamps, and `TextChoices` for type-safe statuses.

```python
import uuid
from django.db import models

class BaseModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
        ordering = ["-created_at"]
```

Use `TextChoices` instead of inline tuples, e.g.:

```python
class ProjectStatus(models.TextChoices):
    IDEA = "idea", "Idea"
    ACTIVE = "active", "Active"
    PAUSED = "paused", "Paused"
    ARCHIVED = "archived", "Archived"
```

## 2.2 Models

### Project

```python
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

    # cached git/readiness data so the dashboard doesn't shell out on every request
    git_metadata = models.JSONField(default=dict, blank=True)
    readiness_score = models.PositiveSmallIntegerField(default=0)

    last_activity_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [models.Index(fields=["status", "last_activity_at"])]
```

### KnowledgePage

```python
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

    # cheap change detection: skip re-summarizing if hash is unchanged
    content_hash = models.CharField(max_length=64, blank=True)

    last_indexed_at = models.DateTimeField(null=True, blank=True)
    file_modified_at = models.DateTimeField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["last_indexed_at"]),
        ]
```

(`content_hash` added — same trick `Document` already used. Lets the indexer skip unchanged files and avoid re-running expensive summarization.)

### Agent / AgentSession

As in v1, but inherit `BaseModel`, use `TextChoices` for `agent_type`, and index `AgentSession` on `(agent, started_at)`. Add `windsurf`, `claude_code`, `codex`, `hermes`, `custom` to the agent-type choices.

### ReviewItem

As in v1 (inherit `BaseModel`, `TextChoices` for `item_type`/`status`). Add:

```python
    priority = models.CharField(max_length=20, choices=Priority.choices,
                                default=Priority.NORMAL)
    dedupe_key = models.CharField(max_length=200, blank=True, db_index=True)
```

`dedupe_key` stops the scanner from creating the same "stale page" or "missing doc" review item over and over on every run.

### ServiceStatus + ServiceCheck (new: keep history)

v1 only stored *current* status, so "which service has been flaky?" / trend questions were impossible. Split into a current row + a timestamped history row.

```python
class ServiceStatus(BaseModel):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    service_type = models.CharField(max_length=60, choices=ServiceType.choices)
    url = models.URLField(blank=True)
    current_status = models.CharField(max_length=50, default="unknown")
    last_checked_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

class ServiceCheck(models.Model):   # time-series, append-only
    service = models.ForeignKey(ServiceStatus, on_delete=models.CASCADE,
                                related_name="checks")
    status = models.CharField(max_length=50)
    latency_ms = models.PositiveIntegerField(null=True, blank=True)
    checked_at = models.DateTimeField(auto_now_add=True, db_index=True)
```

> **Time-series option:** `ServiceCheck` (and `ModelUsage`) are pure append-only time-series. If volume grows, make them TimescaleDB hypertables — the same one-day integration you already scoped for Kalianak price tracking. Not needed on day one.

---

# Phase 3 — Knowledge Vault Integration

## Goal

Scan the local Knowledge Vault and index markdown files (read-only).

## 3.1 Expected Structure

```text
~/AI-OS/knowledge-vault/
  index.md
  log.md
  projects/
    c-app/        { AGENTS.md PROJECT_CONTEXT.md ARCHITECTURE.md DECISIONS.md TODO.md }
    ikan-bakar-pos/ { ... }
    hemattech/    { ... }
  business/  technical/  personal/  inbox/  sources/  schemas/
```

## 3.2 Knowledge Indexer

```bash
uv run manage.py index_knowledge_vault
```

Responsibilities: walk markdown, parse YAML frontmatter, extract title/tags, derive project slug from `projects/<slug>/` paths, compute `content_hash`, store metadata, flag stale/missing-frontmatter/orphan/duplicate pages.

Path: `backend/apps/knowledge/management/commands/index_knowledge_vault.py`

> **macOS Docker file-watching gotcha (important):** `watchdog`'s inotify events generally do **not** propagate across a macOS→Linux container bind mount. Don't rely on live FS events for re-indexing. Instead either (a) run the indexer on a schedule (django-q2 every N minutes), or (b) run the indexer natively on the host where FS events work, or (c) trigger it manually / via a `just` task. I dropped `watchdog` from the default deps for this reason — add it back only if you run the indexer natively.

## 3.3 Frontmatter Standard

```yaml
---
title: C-App Architecture
type: project-doc
project: c-app
status: approved
tags: [c-app, architecture, django, react, capacitor]
updated: 2026-05-29
---
```

## 3.4 Wiki Health Checks

Surface: pages missing frontmatter, pages not linked from `index.md`, duplicate titles, drafts, needs-review, stale pages, inbox files awaiting approval.

---

# Phase 4 — Hermes Integration

## Goal

Read useful state from Hermes without replacing its HUDUI. **Read-only** (`/hermes-data:ro`).

## 4.1 Mount

`~/.hermes` → `/hermes-data` (read-only).

## 4.2 Data to display

Status, memory summaries, skills, sessions, cron jobs, recent activity, project references, errors/warnings. Adapt to the real file layout after Hermes is installed.

Service layer: `backend/apps/hermes/services/hermes_reader.py`

Endpoints: `/api/hermes/status|skills|sessions|memory|cron/`

## 4.3 Integration Rule

The dashboard reads Hermes state, shows it, links to HUDUI, surfaces Hermes-suggested review items, and stores session metadata. It never *becomes* Hermes memory. Hermes writes proposals into `knowledge-vault/inbox/` via its own skills; the review queue is the gate.

---

# Phase 5 — Project Dashboard

## 5.1 Project Page

```text
Project: C-App
Status: Active
Stack: Django + React + Capacitor + PostgreSQL
Local repo: ~/projects/c-app
Wiki path: ~/AI-OS/knowledge-vault/projects/c-app
Last activity: 2026-05-29

Cards: Documentation readiness · Open review items · Recent agent sessions ·
       Git status · Important files · TODO count · Architecture status
```

## 5.2 Readiness Score

Score by presence of: `AGENTS.md PROJECT_CONTEXT.md ARCHITECTURE.md DECISIONS.md TODO.md README.md`. Store on `Project.readiness_score` (computed during the repo scan, not per-request).

## 5.3 Git Repo Scanner

```bash
uv run manage.py scan_project_repos
```

Collect branch, dirty flag, last commit hash/message/date, remote URL → cache into `Project.git_metadata`. Run on a schedule; never shell out to git inside a web request.

---

# Phase 6 — Documents and Notes

## 6.1 Document Model

As in v1 (inherit `BaseModel`, `TextChoices` for `document_type`). Keep `path_hash` + `content_hash`. Store metadata + short summary only; defer full content.

## 6.2 Pipeline

First version: scan folder → detect type → store metadata → manual/AI summary later → raise a review item if important.
Later: PDF/DOCX extraction → markdown conversion → chunking → embeddings → pgvector search.

---

# Phase 7 — Search

## 7.1 Postgres full-text first

Search project names/descriptions, knowledge page titles/summaries, document titles/summaries, agent session summaries. Use Django's `SearchVector`/`SearchQuery` + a GIN index. Endpoint: `GET /api/search/?q=c-app geofence`.

## 7.2 pgvector (optional, later)

Semantic search lives in the **same Postgres** — no extra service. Add when basic search works, document indexing exists, and you have enough content to justify embeddings. Embedding source: OpenAI `text-embedding-3-small` or a local `sentence-transformers` model.

```python
class DocumentChunk(BaseModel):
    document = models.ForeignKey("documents.Document", on_delete=models.CASCADE)
    chunk_index = models.IntegerField()
    content = models.TextField()
    metadata = models.JSONField(default=dict, blank=True)
    # embedding = VectorField(dimensions=1536)   # enable with pgvector
```

---

# Phase 8 — Optional Neo4j Knowledge Graph

Add only when relationship queries become valuable ("which agents worked on C-App?", "which docs mention QRIS?", "which decisions affect the POS DB?").

Nodes: Project, Document, KnowledgePage, Agent, Skill, Session, Service, Decision, Technology, Person, Business, Task.

Relationships:

```text
(:Project)-[:USES_TECH]->(:Technology)
(:Project)-[:HAS_DOC]->(:Document)
(:Project)-[:HAS_WIKI_PAGE]->(:KnowledgePage)
(:Agent)-[:WORKED_ON]->(:Project)
(:Agent)-[:CREATED_SESSION]->(:Session)
(:Session)-[:MENTIONS]->(:Technology)
(:Decision)-[:AFFECTS]->(:Project)
(:Skill)-[:USED_BY]->(:Agent)
(:Service)-[:BELONGS_TO]->(:Project)
(:Document)-[:MENTIONS]->(:Business)
```

Sync command `uv run manage.py sync_knowledge_graph` reads Postgres and upserts nodes/relationships. **Postgres stays the source of truth; Neo4j is derived and disposable.**

---

# Phase 9 — Review Queue

## Types

Hermes-proposed wiki updates, new documents, missing project docs, duplicate pages, stale pages, new project decisions, new agent-memory suggestions.

## Flow

```text
1. Agent or scanner creates a ReviewItem (dedupe_key prevents repeats)
2. Dashboard shows it
3. You review → approve / reject
4. Approved item is merged into the Knowledge Vault (via the narrow writable inbox path)
5. Status updates
```

## Hard rule

No agent writes directly into approved docs. Allowed write target: `knowledge-vault/inbox/`. Protected (read-only to everything automated): `projects/*/ARCHITECTURE.md`, `projects/*/DECISIONS.md`, `personal/preferences.md`, `business/*`.

---

# Phase 10 — Services and Health

Track: Hermes Agent + HUDUI, Django backend, React frontend, Postgres, Redis, Neo4j, n8n, Cloudflare tunnels, Docker containers, VPS apps, Ikan Bakar POS, C-App backend, HematTech dashboard.

Check types: HTTP ping, Docker status, process status, DB connection, file path exists, git repo reachable, last backup time. Each run writes a `ServiceCheck` row (history) and updates `ServiceStatus.current_status`.

```bash
uv run manage.py check_services     # run on a schedule via the worker
```

---

# Phase 11 — Model and API Usage

## ModelUsage

As in v1 (inherit `BaseModel`, `DecimalField` for cost). Add a dedupe guard so re-running an import doesn't double-count:

```python
    external_id = models.CharField(max_length=200, blank=True)
    period_date = models.DateField(null=True, blank=True)

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "model", "external_id"],
                name="uniq_usage_import",
                condition=models.Q(external_id__gt=""),
            )
        ]
```

First version: manual/semi-manual entry. Later: import from OpenAI / Anthropic / OpenRouter usage APIs, local model metrics, Hermes usage.

---

# Phase 12 — API + Auth

## 12.1 Endpoints

```text
/api/dashboard/summary/

/api/projects/  /api/projects/:slug/
/api/projects/:slug/readiness/  /api/projects/:slug/git-status/

/api/knowledge/pages/  /api/knowledge/health/  /api/knowledge/inbox/

/api/documents/  /api/documents/:id/

/api/agents/  /api/agents/:slug/  /api/agents/sessions/

/api/hermes/status|skills|sessions|memory/

/api/tasks/  /api/review-items/

/api/services/  /api/services/status/   /api/services/:slug/history/

/api/search/

/api/model-usage/

/api/schema/   /api/docs/      # drf-spectacular
```

## 12.2 Typed client (new)

`drf-spectacular` serves an OpenAPI schema at `/api/schema/`. Generate TS types for the frontend:

```bash
npx openapi-typescript http://localhost:8000/api/schema/ -o src/types/api.ts
```

Wire it into a `just` task so types regenerate whenever the API changes. Now the React app can't drift out of sync with the backend contract.

## 12.3 Auth (new)

It's single-user and private, so don't overbuild — but don't run it open either.

- **Recommended:** put the whole thing behind **Cloudflare Access** (Zero Trust) since you already use Cloudflare tunnels, or **Tailscale**. Auth is handled at the network edge; the app stays simple.
- **In-app fallback:** DRF session auth (`SessionAuthentication`) + Django's login, with `IsAuthenticated` as the default permission. Django admin already requires login.
- Either way: real `SECRET_KEY`, `DEBUG=False` in prod, locked `ALLOWED_HOSTS`/`CORS_ALLOWED_ORIGINS`, and `.env` never committed.

---

# Phase 13 — Frontend Pages

Routes: `/` (home), `/projects`, `/projects/:slug`, `/wiki`, `/wiki/health`, `/documents`, `/agents`, `/agents/hermes`, `/review`, `/services`, `/search`, `/settings`.

Home cards: Active Projects · Open Review Items · Wiki Health · Hermes Status · Recent Agent Sessions · Service Health · Model/API Cost · Recent Documents.

Implement cards as shadcn `Card`s fed by TanStack Query hooks with `refetchInterval` for the live ones (services, Hermes). Charts (cost trend, service uptime) via Recharts.

---

# Phase 14 — First Useful MVP

A dashboard that's useful even without advanced AI.

```text
1. Django + Postgres running (Docker for db, native for app)
2. React + Vite + shadcn frontend running
3. Project model + project list (typed API end-to-end)
4. Knowledge Vault scanner (scheduled)
5. Wiki health overview
6. Hermes data path configured + basic status page
7. Review queue (with dedupe)
8. Service health page (with history)
9. Basic Postgres full-text search
10. Auth: Cloudflare Access / Tailscale OR DRF session login
```

**Exclude from MVP:** Neo4j, pgvector, AI summarization, automatic document ingestion, full Hermes control, complex permissions, mobile app, multi-user.

---

# Phase 15 — Development Order

```text
1.  Repo + base structure
2.  Django backend with uv
3.  Core Django apps (BaseModel first)
4.  Vite + React + Tailwind + shadcn frontend
5.  compose.dev.yml (postgres + redis) for fast native dev
6.  Postgres connection via .env  (depends_on: service_healthy)
7.  First models: Project, KnowledgePage, Agent, AgentSession,
    ReviewItem, ServiceStatus, ServiceCheck, Document
8.  DRF ViewSets + drf-spectacular schema
9.  Generate frontend TS types from the schema
10. index_knowledge_vault command
11. Dashboard home cards (typed query hooks)
12. scan_project_repos + check_services on the worker schedule
13. Auth (Cloudflare Access / Tailscale)
14. Optional: pgvector, then Neo4j
```

Create the apps:

```bash
cd backend && mkdir -p apps
for app in core projects knowledge agents hermes documents tasks services models_usage search graph; do
  uv run manage.py startapp $app apps/$app
done
```

---

# Phase 16 — justfile (replaces the loose command lists)

A single `justfile` at the repo root — shell-agnostic, so it works the same in Nushell, bash, or zsh:

```make
# justfile
set dotenv-load

# --- dev (native app + dockerized db) ---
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

# --- typed API client ---
types:         ; cd frontend && npx openapi-typescript http://localhost:8000/api/schema/ -o src/types/api.ts

# --- full prod-like stack ---
up:            ; docker compose up --build
down:          ; docker compose down

# --- quality ---
lint:          ; cd backend && uv run ruff check . && uv run ruff format --check .
test:          ; cd backend && uv run pytest
```

Typical day: `just db` once, then `just back`, `just worker`, `just front` in three panes. `just types` after any API change.

---

# Phase 17 — Quality & Tooling

- **pre-commit** hooks: ruff (lint + format), end-of-file-fixer, trailing-whitespace, check-yaml. You already follow Conventional Commits — keep that.
- **Typing:** `pyright` (or mypy) on the backend; the frontend is already TS + generated API types.
- **Tests:** `pytest-django` + `factory_boy` for models/indexers/API. Frontend: Vitest for hooks, optional Playwright for a couple of smoke flows.
- **Dockerfiles:** multi-stage, pinned Python, `uv sync --frozen` for reproducible installs, non-root user, plus a `.dockerignore` (exclude `.venv`, `node_modules`, `__pycache__`, `.git`).

---

# Phase 18 — Security Rules

**Never store in the Knowledge Vault:** API keys, DB passwords, private tokens, Cloudflare tokens, SSH private keys, ID documents, raw customer data, payment data. Use `.env`, a password manager, or a secret manager.

**Hardening checklist:**

- External mounts are read-only (`:ro`) — vault, `~/.hermes`, `~/projects`.
- The only automated write path into the vault is `knowledge-vault/inbox/`; protected docs stay untouched.
- Auth in front of everything (Cloudflare Access / Tailscale).
- `DEBUG=False`, real `SECRET_KEY`, locked `ALLOWED_HOSTS` + CORS in prod.
- Don't expose Postgres `5432` to the public network in prod (fine for localhost).
- Containers run non-root.
- `.env` and secrets are git-ignored.

**Sensitive documents:** index metadata first (path, type, short summary, tags). Avoid storing full content in the DB until you actually need search over it.

---

# Phase 19 — Naming

Options: Anders Command Center · AI Command Center · Anders AI OS · ControlDeck · OpsDeck · AgentDeck.
Repo: `anders-command-center`. Clean product name: **Command Center**.

---

# Phase 20 — Final Target

The system should answer:

```text
What projects am I actively working on?
Which project docs are outdated?
Which agents worked on C-App recently?
What does Hermes know about Ikan Bakar POS?
Which notes mention QRIS?
Which project uses Django + Capacitor?
Which pages are missing frontmatter?
Which documents are waiting for review?
Which Docker services are down (and which have been flaky)?
Which model/API costs are increasing?
Which project is most ready for agent-based development?
```

---

# Final Recommendation

Build in this order:

```text
1.  Django + PostgreSQL backend with uv (BaseModel + TextChoices)
2.  Vite + React + Tailwind + shadcn/ui frontend
3.  Typed API contract (drf-spectacular → openapi-typescript)
4.  Project registry + Knowledge Vault indexer (scheduled)
5.  Wiki health page
6.  Hermes status reader (read-only)
7.  Review queue (with dedupe)
8.  Service health checks (with history)
9.  Basic Postgres full-text search
10. Auth at the edge (Cloudflare Access / Tailscale)
11. Optional pgvector (same Postgres)
12. Optional Neo4j (derived graph)
```

Clean foundation, no duplication of Hermes / Obsidian / the LLM Wiki / your repos.

- **Central Dashboard** = where you see everything.
- **Knowledge Vault** = where the truth lives.
- **Hermes** = the assistant that operates and improves the whole system.
