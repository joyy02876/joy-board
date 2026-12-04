# Storyflow — production workspace (MVP slice)

Storyflow is the creative production workspace from the JOY + STORYFLOW + FRAMEWORK brief.

This repository is the first independently usable slice, not the whole platform: real accounts,
projects, shoot planning, a shot list you can run from your phone on set, and freeform moodboards
with drag-and-drop images, notes and colour palettes. Equipment, calendar, portfolio builder,
marketplace, AI Studio and billing from the master brief are deliberately not here yet — see
[Scope](#scope) below.

## Live demo

**https://joy-board.fly.dev** — sign in with the seeded demo workspace:

```
demo@storyflow.local
storyflow-demo
```

Hosted on Fly.io (region `cdg`) with SQLite on a persistent volume, auto-stop enabled. The login
screen offers a one-click fill for the demo account. The seeded workspace includes a
**DEMO — Coastal Editorial moodboard** ready to pan, drag and edit.

## Run it locally

```bash
npm install
npm run seed   # optional: creates a demo workspace (labeled DEMO)
npm run dev
```

Open http://localhost:3000.

Demo credentials (only exist after `npm run seed`):

```
demo@storyflow.local
storyflow-demo
```

The login screen offers a one-click fill for the demo account when it exists. All demo content is
explicitly labeled DEMO.

## What works

- **Real auth.** Register / sign in / sign out. Passwords hashed with scrypt (per-user salt),
  sessions stored server-side as SHA-256 token hashes, delivered as an httpOnly cookie with a
  30-day expiry. In-memory rate limiting on auth attempts.
- **Projects.** Create a project with type, client and description. List view shows shoot count,
  shot progress and next shoot.
- **Shoot planner.** Per project: date, call times, location, participants, description, creative
  direction, deliverables, budget and production notes. Shoot status (planned / confirmed /
  completed / cancelled) is editable from the shoot page.
- **Shot list.** Per shoot: name, frame notes, priority, location, assignee, equipment. One-tap
  check-off designed for on-set use, add form, delete. Progress bars on shoot, project and
  dashboard views.
- **Moodboards (Milanote-style).** Freeform canvas per board (not a static gallery): drag image
  files from your desktop straight onto the surface, add notes, image URLs and colour palettes,
  drag anything anywhere, pan the canvas, edit note text inline, recolour notes, retune palette
  swatches, rename the board inline. Positions, stacking, sizes and content persist per item.
  Boards can be standalone or attached to a project; the gallery shows image mosaics. Uploads are
  served through an authenticated route (per-user ownership, `nosniff`, no SVG).
- **Personal dashboard.** Greeting, counts, next shoots, active projects with progress.
- **Tenant isolation.** Every query and mutation is scoped by `user_id` server-side, including
  ownership checks on parent projects/shoots before inserts. Client-provided IDs are never
  trusted for authorization.

## Scope

Built for this milestone: accounts, projects, shoot planning, shot lists, moodboards.

Deliberately deferred (per the workspace brief): storyboards, equipment, locations,
clients/inquiries, budgets beyond a shoot estimate, production calendar, post-production
workflow, collaboration roles, portfolio builder, marketplace, creator network, AI Studio,
subscriptions/admin. The schema and module boundaries are arranged so these can be added without
reworking auth or tenancy.

## Stack

- Next.js 16 (App Router, Server Components + Server Actions)
- React 19, TypeScript
- Tailwind CSS 4
- SQLite through Node's built-in `node:sqlite` (no native modules, no external services)
- `zod` for server-side validation, `lucide-react` for icons

## Structure

```
app/
  (auth)/              login + register (split-screen, outside the workspace shell)
  (app)/               authenticated workspace shell (sidebar + mobile bar)
    dashboard/
    boards/            gallery + [id] freeform canvas
    projects/          list, new, [id] detail (with its moodboards)
    shoots/[id]/       shoot brief + shot list
  api/                 route handlers: board item CRUD, file upload, auth-scoped file serving
  actions.ts           server actions: auth, projects, shoots, shots, boards
  layout.tsx           fonts + global metadata
lib/
  db.ts                SQLite connection + pragmas + migration
  schema.ts            schema DDL (single source of truth)
  auth.ts              sessions, requireUser(), cookie handling
  password.ts          scrypt hash/verify (shared with the seed script)
  data.ts              scoped read queries
  boards.ts            board + item queries
  uploads.ts           upload dir, size/mime limits
  format.ts            date/time/money helpers
components/            nav, sidebar, forms, chips, progress, board-canvas
scripts/seed.ts        demo workspace + demo moodboard (clearly labeled DEMO)
```

The database lives at `data/storyflow.db` and uploads at `data/uploads` (both gitignored).
Override the database path with `STORYFLOW_DB`; uploads sit next to it. Schema is created
idempotently on first connection.

## Deployment

SQLite needs a persistent filesystem. That works on a VPS or a platform with an attached volume
(Fly.io, Railway, etc.) and does **not** work on ephemeral/serverless hosting. For anything
beyond a single instance, migrate `lib/db.ts` to Postgres before scaling horizontally.

Serve behind HTTPS and run with `NODE_ENV=production` so the session cookie is marked `Secure`.
Back up `data/storyflow.db` (plus the `-wal`/`-shm` files) on a schedule.

### Fly.io (this deployment)

`fly.toml` is committed: app `joy-board`, region `cdg`, volume `storyflow_data` mounted at
`/data`, `STORYFLOW_DB=/data/storyflow.db`, 512 MB shared CPU, auto-stop when idle.

```bash
flyctl launch --no-deploy                  # first time only, matches fly.toml
flyctl volumes create storyflow_data --region cdg --size 1
flyctl deploy
flyctl ssh console -C "npm run seed"       # one-time demo workspace
```

### Docker

```bash
docker build -t storyflow .
docker run -p 3000:3000 -v storyflow-data:/data storyflow
docker exec <container-id> npm run seed   # optional demo workspace
```

The container stores the database on the `/data` volume (`STORYFLOW_DB=/data/storyflow.db`).

## Verification

The full demo flow was exercised end to end in Chrome (Playwright driving the installed browser)
against both the local production build and the live Fly deployment: sign in (wrong password +
correct password), demo-fill, project creation, shoot planning with all fields, adding/checking/
deleting shots, status updates, dashboard counts, sign-out and session restore, the mobile
checklist at 390 px, plus cross-account isolation (a second account receives 404 for another
account's project). All 17 steps passed in both environments with zero console errors. After the
run, the live demo workspace was reset to the seeded state.

The moodboard flows have their own 14-step suite (same Chrome harness): gallery thumbnails,
seeded board composition, full-bleed canvas beside the sidebar, drag-to-move persistence, note
creation + text persistence across reload, dropping an image file (synthetic `DataTransfer`)
through upload and reload, image deletion, palette swatch persistence, board create/rename/delete,
project moodboard listing, and the mobile canvas with toolbar at 390 px — zero console errors.
The demo board is reset to its seeded composition after each run.

## Known gaps

- No email verification, password reset, or OAuth yet.
- Boards are single-user: no live collaboration, cursors or comments; canvas has no zoom control
  (pan + scroll only) and images are uploaded one file at a time.
- Projects and shoots cannot be edited or deleted yet (creation and shoot status only).
- No audit log, data export, or account deletion flow yet.
- No automated test suite; flows were verified manually against the running app.
- Rate limiting is per-process and resets on restart — fine for a single instance, not a
  distributed deployment.
