# MVP Smoke — Acceptance Log

Date: 2026-05-30
Final commit: 0e8e1bc
Test suite: 116 passing

## Stack brought up

- Postgres 17.4 + Redis 7.4 via `just db` (compose.dev.yml) — both healthy
- Django backend via `uv run manage.py runserver 127.0.0.1:8000`
- Scanners run once: `just index` / `just scan-repos` / `just check-services`

## Seeded data

- Project: c-app (active) — `local_path` set to the repo itself (`/Users/andershedborg/Dev-Projects/home-station`)
- ServiceStatus: self (HTTP → http://localhost:8000/api/schema/)
- Agent: claude-code (CLAUDE_CODE type)

Note: `createsuperuser --noinput` failed silently (Django validation rejected
`anders@local` as an invalid email). Superuser was created via the Django shell
with `create_superuser('anders', 'anders@local.dev', 'changeme')` instead.
The auth gate itself (session cookie flow) worked correctly once the user existed.

## Scanner outputs

| Scanner | Command | Result |
|---|---|---|
| index | `just index` | `Vault not found: /Users/andershedborg/AI-OS/knowledge-vault` — expected |
| scan-repos | `just scan-repos` | Completed silently; git metadata written to c-app (branch=main, last_commit=0e8e1bc) |
| check-services | `just check-services` | HTTP 200 from `/api/schema/` in 93 ms; one history row written |

## Endpoint smoke (authenticated)

Login: session cookie obtained via Django admin login form (CSRF-aware curl flow).

| Endpoint | HTTP | Notes |
|---|---|---|
| /api/dashboard/summary/ | 200 | `active_projects:1, open_review_items:0, wiki_stale:0`; services array present |
| /api/projects/ | 200 | 1 project — c-app (active) |
| /api/projects/c-app/ | 200 | Full detail; `readiness_score:16`, `git_metadata` populated |
| /api/projects/c-app/readiness/ | 200 | `{"slug":"c-app","score":16}` — local_path is a real repo, checker found files |
| /api/projects/c-app/git-status/ | 200 | `branch:main`, `last_commit:"0e8e1bc chore(quality): pre-commit + ruff (lint + format) hooks"`, `dirty:true` |
| /api/knowledge/health/ | 200 | `{"total":0,"missing_frontmatter":0,"stale":0,"orphan":0,"draft":0}` — no vault on this host |
| /api/hermes/status/ | 200 | `{"online":false,"reason":"no status file"}` — Hermes not installed |
| /api/agents/ | 200 | 1 agent — claude-code |
| /api/agents/sessions/ | 200 | `[]` — empty until an agent records a session |
| /api/documents/ | 200 | `[]` — no documents ingested for MVP |
| /api/review-items/ | 200 | `[]` — no stale/missing-fm pages (vault empty) |
| /api/services/ | 200 | 1 service — self (HTTP) |
| /api/services/self/ | 200 | Full detail; status field present |
| /api/services/self/history/?limit=10 | 200 | `[{"status":"ok","latency_ms":93,"checked_at":"2026-05-30T14:32:39.505609Z"}]` — real row from just-run check-services |
| /api/model-usage/ | 200 | `[]` — no LLM calls recorded for MVP |
| /api/search/?q=geofence | 200 | `[{"type":"project","id":"...","slug":"c-app","name":"C-App","rank":0.0608}]` — FTS hit on description |

## What worked

- All 16 home-page card endpoints responded HTTP 200 with auth gate intact.
- `check_services` wrote a real history row for the self-check (latency 93 ms).
- `scan_project_repos` populated git metadata (branch, dirty flag, last commit SHA).
- Full-text search returned the c-app project for `?q=geofence` (matched description "mobile geofence demo").
- Dashboard summary correctly aggregated counts across all apps.
- Session authentication flow (CSRF + sessionid cookie) works end-to-end.

## Empty-state cards (expected, not bugs)

- **HermesStatusCard**: shows `online:false, reason:"no status file"` — Hermes not installed on this host.
- **Wiki Health**: 0 pages — `~/AI-OS/knowledge-vault` does not exist on this host.
- **Documents**: `[]` — no documents ingested for MVP.
- **Model Usage**: `[]` — no LLM calls recorded.
- **Agent Sessions**: `[]` — no sessions recorded yet.
- **Review Items**: `[]` — nothing to review (wiki empty).

## What still needs manual eyeballing

- Open `http://localhost:5173/` in a browser, log in via `/admin/login/`, click through all routes:
  - Home dashboard (cards render and live-poll)
  - /projects + /projects/c-app
  - /wiki
  - /review
  - /services (row selection opens chart once history has ≥2 points)

## Note on superuser creation

The `createsuperuser --noinput` with `DJANGO_SUPERUSER_EMAIL=anders@local` fails
because Django rejects `anders@local` as not a valid email address (no TLD).
Use `anders@local.dev` or any properly formed address. The smoke script should be
updated to use `anders@local.dev`.

## Out of MVP (deferred per spec)

- pgvector semantic search
- Neo4j knowledge graph
- AI summarization
- Automatic PDF/DOCX extraction
- Cloudflare Access / Tailscale edge auth
- watchdog FS-event indexing
- Django Channels websockets
- Hermes write paths
