# Redesign Spec — Anders Command Center (Dashboard Shell v2)

> Output of grill-me session, 2026-06-02. 20 locked decisions. Companion to `_anders-command-center-build-spec.md` (canonical product spec) and `llm-wiki.md` (memory pattern). This document is the **visual + IA contract** for the dashboard redesign. Implementation must honor it. Where a Q-lock conflicts with the original spec, the Q-lock wins for UI; backend behavior continues to follow the original spec.

---

## 1. Vision (one paragraph)

A dark, dense, OS-feeling dashboard that exposes the Agentic OS — Knowledge Vault as main memory, Hermes as orchestrator, every other agent (Claude Code, Codex, Windsurf, Cursor) as readers/contributors via a single dashboard API. The dashboard never edits the vault directly; the review queue is the only write path. The shell feels alive (live polling, pulse dots, mid-session toasts, command palette), honest about hollow surfaces (stub empty states for unbuilt phases), and works on phone screens.

---

## 2. The 20 Locks

### Q1 — Scope
**Visual + IA together.** Single pass that restructures information architecture and visual layer simultaneously, so the shell is not torn apart twice.

### Q2 — Nav shell shape
**Sidebar + per-page tabs.** Sidebar = top-level routes. Each page owns its own `Tabs` for sub-views.

### Q3 — Dark mode policy
**Dark default + light toggle.** `next-themes` provider, persisted to localStorage, respects `prefers-color-scheme` on first load. Palette: **zinc**.

### Q4 — Wiki surface in dashboard
**Browser + health.** Read-only markdown viewer with backlinks panel and frontmatter sidebar, plus the health tab. Edits still go through Obsidian via `obsidian://` URI button. Vault mount stays `:ro`.

### Q5 — Hermes surface
**Status + one-way command bus.** Read-only status from `~/.hermes:ro`, plus a "Send to Hermes" inbox writer (`~/.hermes/inbox/`). Dashboard never reads back Hermes' internal state; Hermes responds by writing into the vault inbox / review queue.

### Q6a — Agent registry scope
**Split.** `/agents` = local agents (Hermes, Claude Code, Codex, Windsurf, Cursor). `/models` = LLM endpoints + usage + cost.

### Q6b — How "all models know same thing" works
**Dashboard API as canonical read surface.** Agents call `GET /api/knowledge/pages/`, `GET /api/search/?q=…`, etc., instead of reading vault files directly. The dashboard is the memory broker. Requires API-token auth (see Q11) for non-browser callers.

### Q7 — Top-level sidebar sections
**Full shell + empty-state stubs.** Groups (names confirmed):

```
WORKSPACE
  Home
  Projects
  Wiki
  Documents

ORCHESTRATION
  Hermes
  Agents
  Review

OBSERVE
  Services
  Models
  Search

  Settings    (bottom, ungrouped)
```

3 new routes vs current 9: `/hermes`, `/models`, `/documents`.

### Q8 — Home composition
**Mission-control hero + cards.** Top: hero strip (4 stats). Below: 8 spec cards (Phase 13). Polls: hero 5s for Hermes+Services, 30s for Reviews+Cost.

### Q9 — Mobile behavior
**Auto-stack tables to cards below `md`. Sidebar collapses to Sheet drawer below `lg` (1024px).** Hero strip vertical on `sm`, 2x2 on `md`, 4-up on `lg`+. Wiki tree hidden behind a second sheet on mobile.

### Q10 — Command palette
**Nav + content palette now (`C`), "Send to Hermes" action as follow-on (`D`).** `cmd+k` opens shadcn `Command` overlay → fuzzy nav + `/api/search/` results. Hermes action slot reserved, lit up once inbox API ships.

### Q11 — Auth
**Edge in prod (Cloudflare Access / Tailscale), DRF session in dev.** Sidebar footer always renders user menu so the same shell works both ways. Agent API tokens are a separate DRF auth class (Phase 12.3) used by non-browser callers. Footer order top→bottom: **theme toggle · user menu (avatar + name)**.

### Q12 — Per-page tab structure
**Project Detail (`/projects/:slug`): Grouped tabs.**

```
Overview  ·  Knowledge  ·  Activity  ·  Issues
          (docs+wiki)  (git+sessions) (review+services)
```

Other surfaces (all approved as listed):

| Route | Tabs |
| --- | --- |
| `/wiki` | Browser · Health · Inbox |
| `/hermes` | Status · Sessions · Skills · Memory · Send |
| `/services` | Current · History |
| `/review` | Open · Approved · Rejected |
| `/agents` | Roster · Sessions |
| `/models` | Usage · Cost · Providers |
| `/documents` | All · By Type · Inbox |
| `/search` | (no tabs; palette covers nav) |

### Q13 — Density & typography
**Compact dashboard.** Base 14px. Sans = **Geist**. Mono = **Geist Mono**. Card padding `p-4`. Table row `h-9`. Border radius `0.5rem` (shadcn default).

### Q14 — Liveness UX
**Status indicators + mid-session toasts.** Pulse dots only on green/healthy state (alerts stay static-urgent). Relative timestamps via `date-fns formatDistanceToNow`, refresh every 30s. shadcn `Sonner` toasts at bottom-right for: service down/up · new review item · Hermes status change · job failure. Detection = TanStack Query `onSuccess` diffing prev/next.

### Q15 — Empty state shape
**`<EmptyState variant="empty" | "stub">`.**
- `empty`: icon `Inbox`, headline, 1-line description, primary CTA (Scan now / Create / docs link).
- `stub`: icon `Construction`, "Not yet wired" headline, muted-foreground bullet list of what will live here, footer link `Spec → Phase N`. No CTA.
- Both centered in card, `min-h-[280px]`.

### Q16 — Review queue interaction
**List + side sheet, keyboard triage.** Row click → shadcn `Sheet` from the right with source, target path, diff preview, dedupe_key, frontmatter check. Keyboard: `j/k` row nav, `enter` open, `a` approve (→ `AlertDialog` confirm), `r` reject, `esc` close. No bulk approve. Reject = soft delete (status → rejected, audit-kept). Inbox-zero state = subtle celebration, not garish. Filter chips above table: type · source · priority · status.

### Q17 — Status color semantics
**shadcn-native semantic, tinted-chip variants.** Mapping:

| State | Color | Use |
| --- | --- | --- |
| ok / healthy / active / approved | emerald | live/working |
| warn / stale / draft / needs-review | amber | attention soon |
| down / error / rejected / critical | rose | broken/urgent |
| live / syncing / info | sky | informational |
| unknown / idle / archived | zinc-500 | neutral |

Chip = faint bg tint (`bg-emerald-500/10`) + bright text (`text-emerald-400`). Solid color only on pulse dots. Review priority: low=zinc · normal=sky · high=amber · urgent=rose.

### Q18 — Home hero strip exact content
**Mixed OS-feel, 4 stats:**

1. **Hermes** — pulse dot + state text (running / idle / down)
2. **Services** — `X / Y up`, rose chip if any down
3. **Open review** — count, amber chip if > 0
4. **Today's cost** — total + 24h Recharts sparkline (no axes)

Each tile is clickable → routes to relevant page. shadcn `Card`, no header, icon top-left, label muted-sm, value `text-2xl-bold`, signal-row bottom.

### Q19 — Settings page scope
**Operator-level.**

```
Theme            (same control as sidebar footer; redundant intentional)
Scanner schedules (knowledge indexer / repo scan / service check)
Mount paths      (read-only display of compose volumes)
API tokens       (list · create · revoke; token shown once on create, hashed in DB)
About            (version, backend SHA, links to spec + llm-wiki)
```

Hermes config + LLM provider keys are stubbed with Q15 `variant="stub"` ("Coming soon, Phase 4 / 11") to keep shape visible without scope creep.

### Q20 — Build order
**Shell + Home + Projects first, rest stubs.** Single PR lands:
1. Sidebar + per-page tabs scaffold
2. Theme provider + zinc palette + Geist fonts
3. Command palette (Q10 C scope)
4. EmptyState component (both variants)
5. Sonner toasts + liveness primitives
6. Status color tokens + Badge variants
7. Auth provider hooks (Q11 — supports both edge and DRF session)
8. Home hero + 8 cards
9. Projects list + detail (with full tab set from Q12)
10. Every other route = `<EmptyState variant="stub">` with phase reference

Follow-on order: Wiki (Phase 3) → Services (10) → Review (9) → Hermes (4) → Agents/Models (11) → Documents (6) → Search (7).

---

## 3. Dependency map (what blocks what)

```
Theme provider           → blocks every page (must land first in PR)
Sidebar shell + routes   → blocks all per-page work
EmptyState component     → blocks every stubbed route
Status color tokens      → blocks Badge usage, status chips, pulse dots
Command palette          → independent; can land last in shell PR
Hero strip               → needs Home cards data hooks + Recharts
Projects detail tabs     → needs scan_project_repos backend (Phase 5 already in spec)
Agent API tokens         → blocks Q6b promise (agents reading via API)
                           Phase 12 work; not in this redesign PR
Hermes inbox API         → blocks Q10 D (palette → Hermes action)
                           Phase 4 work; not in this redesign PR
```

---

## 4. Component inventory to add (shadcn + custom)

shadcn (via `npx shadcn@latest add ...`):
```
sidebar  sheet  tabs  command  sonner  alert-dialog  tooltip
skeleton  separator  scroll-area  popover  switch  avatar
dropdown-menu  badge (already added)
```

Custom (in `frontend/src/components/`):
```
app-shell/AppShell.tsx          # sidebar + main + header glue
app-shell/SidebarNav.tsx        # grouped nav from Q7
app-shell/SidebarFooter.tsx     # theme toggle + user menu (Q11)
app-shell/CommandPalette.tsx    # cmd+k overlay (Q10)
app-shell/Topbar.tsx            # mobile hamburger + breadcrumbs

primitives/EmptyState.tsx       # variant="empty" | "stub"
primitives/StatusBadge.tsx      # tinted-chip per Q17
primitives/PulseDot.tsx         # solid color, optional pulse
primitives/RelativeTime.tsx     # date-fns + auto-refresh (Q14)
primitives/DataList.tsx         # table on lg+, cards below md (Q9)

home/HeroStrip.tsx              # 4 stats (Q18)
home/HomeCards.tsx              # 8 cards from spec Phase 13

review/ReviewSheet.tsx          # side sheet + keyboard triage (Q16)

theme/ThemeProvider.tsx         # next-themes wrapper
```

---

## 5. Out of scope for this redesign PR

Per Q20 lock — these are explicitly *later*:

- Wiki markdown rendering + backlinks panel (Q4) — beyond stub
- Hermes status reading + inbox writer (Q5) — beyond stub
- Services check history + leaderboard (Q12) — beyond stub
- Review queue backend dedupe + approve→inbox merge (Q16) — beyond stub
- pgvector, Neo4j, AI summarization (spec Phase 7/8)
- Activity feed / Event model (Q8 upgrade path)
- Hermes-dispatch palette action (Q10 D)
- Agent API token auth class (Q6b promise) — `IsAuthenticated` only in this PR

Each stub route must visibly reference its phase number so future-Anders knows what's coming.

---

## 6. Acceptance checks for the shell PR

```
[ ] Dark mode default; light toggle works and persists
[ ] Sidebar visible on lg+, collapses to Sheet on md and below
[ ] cmd+k opens palette; fuzzy-nav routes works
[ ] /search results show in palette (if backend search endpoint exists)
[ ] Home hero polls at 5s/30s; pulse dot animates on green only
[ ] At least one Sonner toast fires on a state change during dev
[ ] All 11 sidebar routes render — real or stub — no 404s, no console errors
[ ] Mobile: tables on /projects collapse to card list below md
[ ] Status colors render correctly in dark and light themes
[ ] Settings page exposes scanner schedule + API token UI (token UI may stub if backend not ready)
[ ] /review uses side sheet; j/k/enter/a/r keyboard shortcuts work
[ ] EmptyState stub variants on /hermes, /models, /documents reference their spec phase
```

---

## 7. Open questions deferred (not blockers for this PR)

- Markdown renderer choice for Wiki browser (likely `react-markdown` + `remark-gfm` + custom backlink resolver) — decide in Wiki PR
- Whether to expose Django admin link in user menu — small, decide on impl
- Iconography overrides beyond lucide — assume lucide only until a real gap appears

---

## 8. Eng review decisions (`/plan-eng-review`, 2026-06-02)

Seven decisions taken after the 20-question grill, refining the spec to be implementable:

### D1 — PR scope is split, not monolithic
Q20 "C" (monolithic) was reduced. Ship in two PRs to shrink blast radius and ease review:

- **PR1 — shell-only (~12 files).** Theme provider, AppShell, SidebarNav, SidebarFooter, CommandPalette, Topbar, EmptyState (both variants), StatusBadge, PulseDot, RelativeTime, DataList. Plus three new stub routes (`/hermes`, `/models`, `/documents`) using `EmptyState variant="stub"`. All existing routes get wrapped in the shell but their contents do not change.
- **PR2 — Home hero + Project Detail tab grouping (~10 files).** HeroStrip (4 tiles), updated `index.tsx` to render hero above existing cards, Project Detail refactored to Q12 grouped tabs.
- Follow-on order per Q20 stays unchanged: Wiki → Services → Review → Hermes → Agents/Models → Documents → Search.

### D2 — Hermes inbox needs a narrow writable mount
Q5 lock contradicts the original `compose.yml` (whole `~/.hermes` was `:ro`). Resolution:

```yaml
volumes:
  - ~/.hermes:/hermes-data:ro        # read-only state, sessions, memory, skills
  - ~/.hermes/inbox:/hermes-inbox:rw # narrow writable inbox (Q5 "Send to Hermes")
```

Backend writes the dispatched task payload to `/hermes-inbox/<timestamp>-<uuid>.json`. Everything else stays read-only. This mirrors the vault-inbox pattern from Phase 9.

### D3 — Hero polls one summary endpoint, not four
Q8 "5s/30s polling" stays, but is fan-in not fan-out. Single endpoint `/api/dashboard/summary/` returns:

```json
{
  "hermes": { "state": "running" | "idle" | "down", "lastSeenAt": "..." },
  "services": { "up": 7, "total": 8 },
  "openReview": { "count": 3 },
  "todayCost": { "totalUsd": "2.41", "spark": [/* 24h points */] }
}
```

One TanStack Query, one diff for toast detection (Q14), `select` per tile to avoid unnecessary re-renders. The 30s stats (review, cost) can either share this endpoint (sent every poll but cheap) or split into a second summary endpoint later — start with one.

### D4 — Data layer is typed client + per-resource hooks
Spec was silent on the boundary between components and the API. Lock:

```
frontend/src/lib/api/
  client.ts          // fetch wrapper: base URL, auth header, JSON parsing, error mapping
  query-keys.ts      // exported queryKey factories (stable, type-safe)
  dashboard.ts       // useDashboardSummary
  projects.ts        // useProjects, useProject(slug), useProjectGit(slug), useUpdateProject
  knowledge.ts       // useKnowledgePages, useWikiHealth
  documents.ts       // useDocuments
  agents.ts          // useAgents, useAgentSessions
  models-usage.ts    // useModelUsage
  hermes.ts          // useHermesStatus, useSendToHermes (mutation, PR2+)
  review.ts          // useReviewItems, useApproveReviewItem, useRejectReviewItem
  services.ts        // useServices, useServiceHistory
  search.ts          // useSearch
```

Conventions: hook names are `useFoo` for queries, `useFooMutation` style for writes. Query keys come from `query-keys.ts` factories so invalidation works across components. Response types come from `src/types/api.ts` (generated by `openapi-typescript`).

### D5 — Knowledge tab merges client-side
Project Detail "Knowledge" tab fetches both `useProjectDocuments(slug)` and `useProjectWikiPages(slug)` in parallel and merges into a unified list with `kind: 'document' | 'wiki'` flag. No backend aggregator endpoint. If volume ever grows past the merge being trivial, swap to a server-side `/api/projects/:slug/knowledge/` endpoint in Phase 5 follow-on.

### D6 — Tri-level error boundaries
TanStack Router error boundaries at three levels:

- **Root `errorComponent`** — full-page fallback for catastrophic shell errors. Linker to `/`.
- **Per-route `errorComponent`** — page-level fallback that keeps the shell (sidebar, header, palette) visible. Shows "This page failed to load" with retry button.
- **Card-level `<CardErrorBoundary>`** — lightweight wrapper around each home card so one bad card does not blank the others. Renders a muted "Card failed" tile in place of the broken card.

This is added in PR1 even though Home + Projects ship in PR2 — the wrappers are shell concerns.

### D7 — Vitest + Testing Library, smoke + critical paths in PR1
No test framework was installed. PR1 lands one. Stack:

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react
```

Per-component:

| Component | Tier | What |
| --- | --- | --- |
| ThemeProvider | ★ | applies + persists theme |
| AppShell | ★★ | renders, sidebar collapses at lg |
| SidebarNav | ★★ | groups render, active highlight |
| SidebarFooter | ★★ | theme toggle, user menu opens |
| CommandPalette | ★★★ | cmd+k opens, fuzzy filter, enter navigates |
| Topbar | ★★ | mobile hamburger opens sheet |
| EmptyState | ★★ | both variants render, CTA fires on `empty` |
| StatusBadge | ★ | each color variant renders |
| PulseDot | ★ | pulse only on green |
| RelativeTime | ★★ | relative output + 30s refresh |
| DataList | ★★★ | table on lg, card list below md (uses `matchMedia` mock) |

E2E is deferred to PR3+; cmd+k + theme persistence are unit-test-covered in PR1.

### D-perf — Performance review notes (no decisions, no blockers)
- `recharts` already a peer dep, hero sparkline is cheap reuse.
- Shell-only bundle adds ~50–80 KB gzipped — fine for single-user internal app.
- `date-fns`: always import via subpaths (`date-fns/formatDistanceToNow`) for tree-shaking.
- Hero tiles `select` per-stat from summary query to avoid re-rendering all four when one stat changes.

---

## 9. NOT in scope (for PR1 + PR2 combined)

Beyond what section 5 already said:

- E2E tests (deferred to PR3+)
- Settings → API tokens UI as a functioning panel (stubs as `variant="stub"` until Phase 12.3 lands the DRF token auth class)
- Server-side knowledge aggregator endpoint (Phase 5 follow-on if client merge becomes costly)
- Activity / Event feed (Q8 upgrade path)
- Hermes-dispatch palette action (Q10 D — requires `POST /api/hermes/inbox/`, deferred to Phase 4 Hermes integration)
- Lazy route loading (defer until bundle size is actually a problem)

---

## 10. What already exists (do not rebuild)

Verified in the working tree on `main`:

- `frontend/src/routes/` — 9 route files already scaffolded. PR1 modifies (not creates) these to slot into AppShell; routes for `/hermes`, `/models`, `/documents` are new.
- `frontend/src/components/cards/` — 8 home cards already implemented. PR2 hero strip is *added above* these; cards themselves are reused as-is.
- `frontend/src/components/ui/` — shadcn primitives already added: badge, button, card, dialog, input, table. PR1 adds: sidebar, sheet, tabs, command, sonner, alert-dialog, tooltip, skeleton, separator, scroll-area, popover, switch, avatar, dropdown-menu.
- `backend/apps/` — 10 apps already scaffolded with URL routers wired. No new apps needed for the redesign.
- `frontend/package.json` — Geist font, TanStack Query/Router, recharts, openapi-typescript already installed. PR1 adds: `next-themes`, `sonner` (or via shadcn), `cmdk` (via shadcn `command`), `date-fns`.

---

## 11. Implementation tasks

Synthesized from review findings. Each task derives from a specific decision. P1 blocks PR1 landing; P2 should land in the same PR; P3 is follow-on.

**PR1 — Shell foundation**

- [ ] **T1 (P1, human: ~30min / CC: ~5min)** — frontend deps — install `next-themes`, `date-fns`, and run `npx shadcn@latest add sidebar sheet tabs command sonner alert-dialog tooltip skeleton separator scroll-area popover switch avatar dropdown-menu`. Verify: `npm run dev` boots, no missing-module errors.
  - Surfaced by: spec section 4 component inventory
- [ ] **T2 (P1, human: ~1h / CC: ~15min)** — `frontend/src/theme/ThemeProvider.tsx` — wrap `next-themes` with dark default + localStorage key `home-station-theme`. Mount at root. Verify: D7 smoke test passes; toggling theme persists across reload.
  - Surfaced by: Q3, D7
- [ ] **T3 (P1, human: ~3h / CC: ~30min)** — `frontend/src/components/app-shell/` — AppShell, SidebarNav, SidebarFooter, Topbar. Sidebar groups per Q7 (WORKSPACE / ORCHESTRATION / OBSERVE). Footer = theme toggle + user menu. Sidebar collapses to Sheet at `< lg` (Q9). Verify: D7 ★★ tests pass; sidebar visible at lg+, drawer below.
  - Surfaced by: Q2, Q7, Q9, Q11
- [ ] **T4 (P1, human: ~2h / CC: ~20min)** — `frontend/src/components/app-shell/CommandPalette.tsx` — cmd+k overlay, fuzzy-search routes + `/api/search/` results (Q10 C scope). Hermes-action slot reserved but disabled until Q10 D lands. Verify: D7 ★★★ test (cmd+k opens, fuzzy filter, enter navigates).
  - Surfaced by: Q10
- [ ] **T5 (P1, human: ~1h / CC: ~10min)** — `frontend/src/components/primitives/` — EmptyState (variant `empty` | `stub`), StatusBadge (5 colors per Q17), PulseDot (pulse on green only), RelativeTime (date-fns + 30s refresh). Verify: D7 unit tests pass; stub variant shows `Spec → Phase N` footer link.
  - Surfaced by: Q14, Q15, Q17
- [ ] **T6 (P1, human: ~2h / CC: ~20min)** — `frontend/src/components/primitives/DataList.tsx` — dual-render table (lg+) / card list (< md) using `matchMedia`. Verify: D7 ★★★ test with `matchMedia` mock; visually inspect at 1024px and 768px breakpoints.
  - Surfaced by: Q9
- [ ] **T7 (P1, human: ~1h / CC: ~10min)** — `frontend/src/lib/api/client.ts` + `query-keys.ts` + per-resource hook files — typed fetch wrapper, stable queryKey factories, one hook file per resource (initially empty stubs for resources not used in PR1). Verify: type-checks pass against `src/types/api.ts`.
  - Surfaced by: D4
- [ ] **T8 (P1, human: ~1h / CC: ~10min)** — Route-level error boundaries — root `errorComponent`, per-route `errorComponent` on every route, `<CardErrorBoundary>` wrapper for use in PR2. Verify: throw inside a card -> only that card replaces, shell + other cards intact.
  - Surfaced by: D6
- [ ] **T9 (P1, human: ~30min / CC: ~5min)** — Three new stub routes (`/hermes`, `/models`, `/documents`) — each renders `<EmptyState variant="stub">` with phase reference. Verify: all 11 sidebar routes render, no 404, no console errors.
  - Surfaced by: Q7, Q15
- [ ] **T10 (P1, human: ~2h / CC: ~20min)** — Vitest + Testing Library setup + 15 smoke / critical-path tests per D7 matrix. Verify: `npm test` passes locally; CI runs tests on PR.
  - Surfaced by: D7
- [ ] **T11 (P1, human: ~15min / CC: ~2min)** — `compose.yml` — add `~/.hermes/inbox:/hermes-inbox:rw` mount alongside existing `:ro` mount. Verify: `docker compose config` parses; container can read `/hermes-data/` and write `/hermes-inbox/`.
  - Surfaced by: D2

**PR2 — Home + Projects**

- [ ] **T12 (P1, human: ~2h / CC: ~20min)** — backend — implement `/api/dashboard/summary/` returning the D3 shape (hermes / services / openReview / todayCost). Verify: drf-spectacular schema includes it; `openapi-typescript` regen picks it up.
  - Surfaced by: D3
- [ ] **T13 (P1, human: ~2h / CC: ~20min)** — `frontend/src/components/home/HeroStrip.tsx` — 4 tiles per Q18, single useDashboardSummary query, `select` per tile, Recharts sparkline for cost. Verify: 5s polling visible in network tab; click navigates to relevant page.
  - Surfaced by: Q8, Q18, D3
- [ ] **T14 (P1, human: ~30min / CC: ~5min)** — `frontend/src/routes/index.tsx` — render `<HeroStrip />` above the existing 8 cards. Verify: layout matches the mission-control spec on lg / md / sm.
  - Surfaced by: Q8
- [ ] **T15 (P1, human: ~3h / CC: ~30min)** — `frontend/src/routes/project-detail.tsx` — refactor to Q12 grouped tabs (Overview · Knowledge · Activity · Issues). Knowledge tab calls `useProjectDocuments(slug)` + `useProjectWikiPages(slug)` in parallel and merges client-side per D5. Verify: navigating between tabs preserves project context; tab content renders for a project with no docs / no sessions.
  - Surfaced by: Q12, D5
- [ ] **T16 (P2, human: ~1h / CC: ~10min)** — toast-diff plumbing — TanStack Query `onSuccess` hook diffing prev/next of `useDashboardSummary`, emit Sonner toast on service down/up, new review item, Hermes state change. Verify: manually trigger a state change in dev; toast appears.
  - Surfaced by: Q14

**PR3+ — Follow-ons (each its own task list, not exploded here)**

- [ ] **T-Wiki** — wiki browser + health (Phase 3)
- [ ] **T-Services** — service current + history (Phase 10)
- [ ] **T-Review** — review queue side sheet + approve/reject (Phase 9)
- [ ] **T-Hermes** — Hermes status + Send tab + Q10 D palette action (Phase 4)
- [ ] **T-Agents-Models** — agent roster + sessions + model usage (Phase 11)
- [ ] **T-Documents** — documents list + by type + inbox (Phase 6)
- [ ] **T-Search** — search results page (Phase 7)

---

## 12. Acceptance checks (updated)

PR1 acceptance:

```
[ ] Dark mode default; light toggle works and persists across reload
[ ] Sidebar visible on lg+, collapses to Sheet on md and below
[ ] cmd+k opens palette; fuzzy-nav routes works
[ ] All 11 sidebar routes render — real or stub — no 404s, no console errors
[ ] Status colors render correctly in dark and light themes
[ ] EmptyState stub variants on /hermes, /models, /documents reference their spec phase
[ ] Root + per-route error boundaries catch render errors without blanking the shell
[ ] Vitest suite: 15+ tests pass; CI runs them on PR
[ ] compose.yml has /hermes-inbox:rw mount; /hermes-data stays :ro
```

PR2 acceptance:

```
[ ] /api/dashboard/summary/ endpoint returns the D3 shape; schema generated
[ ] Home hero polls at 5s; sparkline renders 24h cost; pulse dot on green only
[ ] At least one Sonner toast fires on a state change during dev
[ ] /projects/:slug uses Q12 grouped tabs (Overview / Knowledge / Activity / Issues)
[ ] Knowledge tab merges documents + wiki pages client-side, sorted by date
[ ] Mobile: hero stacks vertical on sm, 2x2 on md, 4-up on lg+
```

---

End of redesign spec.

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 0 | — | — |
| Codex Review | `/codex review` | Independent 2nd opinion | 0 | — | — |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | CLEAR (PLAN) | 7 issues found, all resolved into spec; 0 critical gaps; 0 unresolved |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | — | — |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

**UNRESOLVED:** 0
**VERDICT:** ENG CLEARED — ready to implement PR1 (shell foundation), PR2 follows once PR1 lands.
