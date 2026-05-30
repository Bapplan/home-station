# Anders Command Center

Private central dashboard for AI agents, Hermes, the Knowledge Vault, dev projects, and service health. Django + React + PostgreSQL. Reads external sources read-only; only writes into the vault via the review queue.

## Quickstart

```bash
cp .env.example .env
just db          # postgres + redis
just back        # django dev server
just worker      # django-q2 scheduler
just front       # vite dev server
```

Open http://localhost:5173 — log in at /admin/login/ if redirected.

See `_anders-command-center-build-spec.md` and `docs/superpowers/plans/` for full design.
