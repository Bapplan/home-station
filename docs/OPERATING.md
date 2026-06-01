# Anders Command Center — Operating Guide

How to run, use, and troubleshoot the dashboard. Pair with `_anders-command-center-build-spec.md` (the design contract) and `docs/superpowers/plans/2026-05-30-anders-command-center-mvp.md` (the build plan).

---

## 1. What it is

Private central dashboard for AI agents, the Knowledge Vault, dev projects, and service health. Reads external sources read-only; the only automated write path into the vault is the review queue.

- Backend: Django 5 + DRF + drf-spectacular + django-q2 (Python 3.13, uv-managed)
- Frontend: Vite + React 19 + TypeScript + Tailwind v4 + shadcn/ui + TanStack Query/Router + Recharts
- Data: PostgreSQL 17 (metadata) + Redis 7 (queue)

---

## 2. Quick start (native dev — recommended on macOS)

Three panes, one DB container.

```bash
cp .env.example .env   # first time only — edit secrets later
just db                # Postgres + Redis containers (compose.dev.yml)
just migrate           # apply Django migrations
just back              # Django on http://localhost:8000
just worker            # django-q2 scheduler (separate pane)
just front             # Vite dev server on http://localhost:5173
```

Open `http://localhost:5173/`. Browser bounces to `http://localhost:5173/admin/login/` because cards need auth.

**Default superuser** (seeded in MVP smoke):

- Username: `anders`
- Password: `changeme`

Create your own:

```bash
just superuser
```

Stop everything:

```bash
just db-down
# Ctrl+C the three `just back / worker / front` panes
```

---

## 3. Full prod-like stack (Docker)

For an integration test of the whole image set:

```bash
just up    # docker compose up --build
just down  # docker compose down
```

Brings up Postgres, Redis, backend, worker, frontend, with the read-only `:ro` mounts for `~/AI-OS/knowledge-vault`, `~/.hermes`, `~/projects`. Optional Neo4j is gated behind `--profile graph`.

---

## 4. Pages

| Path | What it shows |
|---|---|
| `/` | Home dashboard — 8 live cards: active projects, open review items, stale wiki pages, Hermes status (10s), recent agent sessions, service health (10s, with latency sparkline), model spend, recent documents |
| `/projects` | Sortable list of all projects (slug-linked) |
| `/projects/<slug>` | Project detail — readiness score, paths, git metadata, recent sessions, open review items |
| `/wiki` | Wiki health buckets — missing frontmatter / stale / draft / orphan counts |
| `/review` | Review queue — approve / reject open items (mutations invalidate the list) |
| `/services` | Services table — click a row to see latency history (Recharts line chart) |
| `/agents` | Stub (lists Agent rows; populated as agents register) |
| `/search` | Stub (FTS endpoint live at `/api/search/?q=...`; UI added later) |
| `/settings` | Stub |
| `/admin/` | Django admin — full CRUD over every model. Use for seeding and ad-hoc edits |
| `/api/docs/` | Swagger UI for the typed API |
| `/api/schema/` | OpenAPI 3.0 schema (used by `just types` to regenerate frontend types) |

---

## 5. Scanners (the read paths)

Three management commands feed the dashboard. Each runs once per `just <name>` and on a schedule via the worker.

| Command | What it does | Schedule |
|---|---|---|
| `just index` | Walk `~/AI-OS/knowledge-vault` (or `KNOWLEDGE_VAULT_PATH`), index every `*.md`. Skips unchanged files via `content_hash`. Raises review items for missing frontmatter and stale (>180d) pages. | every 15 min |
| `just scan-repos` | For each `Project.local_path` that exists, cache git branch / last commit / dirty / remote into `git_metadata`. Recompute `readiness_score` (% of canonical docs present: AGENTS / PROJECT_CONTEXT / ARCHITECTURE / DECISIONS / TODO / README). | every 30 min |
| `just check-services` | Hit every `ServiceStatus` row's URL with httpx (5s timeout). Write a `ServiceCheck` history row, update `current_status` + `last_checked_at`. Non-HTTP types stub as `unknown`. | every 5 min |

Wire the schedules once:

```bash
cd backend && uv run manage.py setup_schedules
```

The worker (`just worker`) executes them. Re-running `setup_schedules` is idempotent.

---

## 6. Adding things

### Add a project to track

```bash
cd backend && uv run manage.py shell -c "
from apps.projects.models import Project, ProjectStatus
Project.objects.create(
    name='Ikan Bakar POS',
    slug='ikan-bakar-pos',
    status=ProjectStatus.ACTIVE,
    local_path='/Users/andershedborg/projects/ikan-bakar-pos',
)
"
just scan-repos    # cache git + readiness immediately
```

Or use Django admin at `/admin/projects/project/add/`.

### Add a service to monitor

```bash
cd backend && uv run manage.py shell -c "
from apps.services.models import ServiceStatus, ServiceType
ServiceStatus.objects.create(
    slug='cloudflare-tunnel',
    name='Cloudflare tunnel',
    service_type=ServiceType.HTTP,
    url='https://your-tunnel.example/health',
)
"
just check-services    # first health check writes one history row
```

### Trigger a manual review

Open `/admin/tasks/reviewitem/add/` and create a row with a non-empty `dedupe_key` to lock that slot until you act on it.

---

## 7. The review queue

Hard rules:
- No agent writes into approved docs.
- Allowed write target: `knowledge-vault/inbox/` only (not wired in MVP — implement when an agent first needs it).
- Approving from `/review` flips `status = APPROVED`. Rejecting flips to `REJECTED`. The dedupe constraint (`uniq_open_dedupe_key`) only applies to OPEN items — closed ones free up the slot.

---

## 8. Regenerating the typed API client

Any time you change a model, serializer, view, or route:

```bash
just back     # in one pane
just types    # generates frontend/src/types/api.ts from /api/schema/
```

The frontend's `api.ts` enforces typed `paths`. Skipping this step means TypeScript breaks until the types catch up.

---

## 9. Auth model (MVP)

- DRF default: `IsAuthenticated` on every endpoint.
- Session auth via `/admin/login/`. Cookie is shared across `/admin/` and `/api/`.
- Frontend `api.ts` intercepts 401/403 → redirects to `/admin/login/?next=<current>`.
- Vite proxies `/api`, `/admin`, `/static` to Django on :8000 so the dev origin (:5173) works end-to-end.
- `CSRF_TRUSTED_ORIGINS` in `config/settings/local.py` includes :5173 for that reason.

For prod: put the whole thing behind Cloudflare Access or Tailscale and skip the in-app login flow.

---

## 10. Tests

```bash
just test           # full backend suite (116+ tests)
cd backend && uv run pytest apps/services/tests -v   # focused
```

Frontend has no unit tests yet — manual smoke against the dev server is the gate.

---

## 11. Lint / format / hooks

`pre-commit` is installed at `.git/hooks/pre-commit`. It runs end-of-file fixer, trailing whitespace, yaml check, ruff lint+format.

```bash
just lint                        # ruff check + format check (no changes)
backend/.venv/bin/pre-commit run --all-files
```

---

## 12. File layout

```
home-station/
├─ backend/
│  ├─ apps/
│  │  ├─ core/         BaseModel, Priority, dashboard summary, setup_schedules
│  │  ├─ projects/     Project model + readiness scorer + scan_project_repos
│  │  ├─ knowledge/    KnowledgePage + index_knowledge_vault + health endpoint
│  │  ├─ agents/       Agent + AgentSession
│  │  ├─ hermes/       HermesReader (read-only ~/.hermes adapter)
│  │  ├─ documents/    Document metadata (full content deferred)
│  │  ├─ tasks/        ReviewItem (dedupe_key + approve/reject actions)
│  │  ├─ services/     ServiceStatus + ServiceCheck history + check_services
│  │  ├─ models_usage/ ModelUsage with import dedupe constraint
│  │  └─ search/       Postgres FTS endpoint + GIN indexes
│  ├─ config/settings/ base.py / local.py / production.py
│  └─ pyproject.toml
├─ frontend/
│  ├─ src/
│  │  ├─ components/ui/    shadcn-generated (button, card, table, badge, dialog, input)
│  │  ├─ components/cards/ 8 home-page cards
│  │  ├─ routes/           one file per top-level path
│  │  ├─ lib/              api.ts (typed fetch), queryClient.ts, toRows.ts
│  │  ├─ types/api.ts      GENERATED — do not hand-edit
│  │  ├─ router.tsx        code-based TanStack Router
│  │  └─ main.tsx          QueryClientProvider mount
│  └─ vite.config.ts       /api + /admin + /static proxy
├─ docker/                 backend + frontend Dockerfiles
├─ compose.yml             prod-like stack (Postgres + Redis + backend + worker + frontend + neo4j profile)
├─ compose.dev.yml         dev DB only (just db)
├─ justfile                command runner — see `just --list`
└─ docs/superpowers/       plan + smoke acceptance log
```

---

## 13. Troubleshooting

### White screen at `/`

- Backend not running. Start `just back`. Cards fetch `/api/...` and crash quietly otherwise.
- Browser stuck on old Vite dep bundle after a dep change. Kill Vite, `rm -rf frontend/node_modules/.vite`, restart `just front`. Hard-refresh browser (Cmd+Shift+R).

### `Forbidden (403) — CSRF verification failed`

- Browser origin (:5173) not in Django's `CSRF_TRUSTED_ORIGINS`. Already configured in `config/settings/local.py`; if you changed it, restart `just back`.

### `/admin/login/` returns Vite SPA, not Django

- Vite's `proxy` block in `vite.config.ts` must list `/admin` (and `/static` for admin CSS). Already configured; if Vite was patched, restart `just front`.

### `index_knowledge_vault` prints `Vault not found`

- The host path `KNOWLEDGE_VAULT_PATH` doesn't exist. Either:
  - `mkdir -p ~/AI-OS/knowledge-vault` to silence it, or
  - Edit `backend/config/settings/local.py` to point at your actual vault root.

### Services chart says "Not enough data yet"

- Chart needs ≥2 `ServiceCheck` rows. Run `just check-services` a couple of times, or wait for the 5-minute schedule.

### Tests pass but page is empty

- Empty-state cards are expected on a fresh DB: Hermes offline (no `~/.hermes`), no documents, no sessions. Not a bug — seed via admin or shell to populate.

### Pyright / VS Code shows "Import could not be resolved"

- Pyright LSP isn't picking up the uv venv. Root `pyrightconfig.json` already points at `backend/.venv`. Reload the editor.

---

## 14. What's not in MVP (intentionally deferred)

- pgvector semantic search
- Neo4j knowledge graph sync (`sync_knowledge_graph`)
- AI summarization of indexed content
- Automatic PDF/DOCX extraction → markdown
- Cloudflare Access / Tailscale edge auth
- watchdog FS-event indexing (use the scheduled indexer per spec §3.2)
- Django Channels websockets (TanStack Query polling is enough)
- Hermes write paths
- Multi-user / per-user permissions

Each is a follow-up plan when the need is real.

---

## 15. Daily routine (suggested)

```
morning:
  just db && just back && just worker && just front
  → check /review for open items
  → check /services for any "error" badges
  → review /wiki health buckets if stale count climbed

after a project change:
  just scan-repos
  → /projects/<slug> shows fresh git + readiness

end of day:
  Ctrl+C the three panes (db can stay running)
```
