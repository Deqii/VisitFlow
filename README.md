# Visit Flow

A small web app for field sales teams to plan visits, filter the visit list, and record whether a visit happened. Built as the Software Developer recruitment prototype for CV. Mabel Solusi Mandiri.

The product requirements live in [`prd.md`](./prd.md) and the UI specification in [`design.md`](./design.md).

## Features

| ID | Feature | What it does |
|---|---|---|
| F1 | Login and logout | Email + password sign-in with an httpOnly session cookie and a Sign out button. |
| F2 | Visit list | Entity, segment, region, date, status, and Sales name, newest date first. |
| F3 | Search | Case-insensitive search on entity name. |
| F4 | Combined filters | Segment (B2G/B2B), status, inclusive start/end dates, and search can be combined. |
| F5 | Summary | Total, not visited, and visited counts always match the list currently shown. |
| F6 | Add plan | Segment, entity, and date required, with a per-field error message. New plans start as `NOT_VISITED` and belong to the signed-in Sales. |
| F7 | Record result | Mark a visit visited or not visited. If saving fails, the previous status stays and a message appears. |
| F8 | Entity choices | Master data first, visit history as a fallback, duplicates removed, and same-name entities told apart by type and region. |

Every list and save state has its own view: loading, empty result, load failure, saving status, save failure, session expired, and not-the-owner. Status always uses text plus an icon, never color alone.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite (JavaScript) | Every page is behind login, so no server-side rendering is needed. Vite gives a fast dev loop and a simple production build. |
| Data fetching | TanStack Query v5 | Built-in loading/error states, cache invalidation, and list refresh after a mutation. |
| Icons | lucide-react | The icon set defined in `design.md`, styled with the design tokens. |
| Backend | Node.js + Express | A separate JSON API with one auth middleware guarding every resource route. |
| Database | SQLite via better-sqlite3 | No database server to run; synchronous queries keep the prototype small. |
| Validation | Zod | One schema per endpoint, producing a message per field. |
| Auth | JWT in an httpOnly `SameSite=Lax` cookie + bcryptjs | The token is not readable by scripts and passwords are stored as hashes. |
| Tests | Vitest + Supertest | Tests the Express app directly, without starting a server by hand. |

## Getting started

### Prerequisites

- Node.js 20+ (tested with Node 22.13)
- npm 10+

### Install, seed, and run

From the repository root:

```bash
npm run install:all
npm run seed
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001

`npm run dev` starts both servers with `concurrently`. Vite proxies `/api` to the backend, so the browser only talks to one origin and the session cookie works without CORS setup.

PowerShell users may need `npm.cmd` instead of `npm` if script execution is restricted (for example `npm.cmd run dev`).

### Demo accounts

| Name | Email | Password |
|---|---|---|
| Budi | `budi@visitflow.test` | `sales1234` |
| Sari | `sari@visitflow.test` | `sales1234` |

Both accounts can see every visit. Only the owner can change a visit's status.

### Scripts

| Command | What it does |
|---|---|
| `npm run install:all` | Installs backend and frontend dependencies. |
| `npm run seed` | Recreates the SQLite database and loads the fictional seed data. This erases local changes. |
| `npm run dev` | Runs the Express API and the Vite dev server together. |
| `npm test` | Runs the backend Vitest suite against an in-memory database. |
| `npm run build` | Produces the production build in `frontend/dist/`. |

To check the production build locally, run `npm run build` and then `npm --prefix frontend run preview`. The preview server inherits the same `/api` proxy from `vite.config.js`, so it talks to the backend as long as the API is running.

### Environment variables

All are optional for local development.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | API port. |
| `JWT_SECRET` | `dev-secret-change-in-production` | JWT signing secret. Set a real secret outside local development. |
| `DB_PATH` | `backend/data/visitflow.db` | SQLite file path. Directories are created automatically. |

Create `backend/.env` to override them. The server loads it with `dotenv`.

## API

All routes except login and logout require the session cookie.

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Returns the user and sets the httpOnly session cookie. |
| POST | `/api/auth/logout` | Public | Clears the cookie. |
| GET | `/api/auth/me` | Session | Returns the signed-in user. |
| GET | `/api/activities` | Session | Filters: `segment`, `status`, `from`, `to`, `search`. Also returns `summary` and `nextVisit`. |
| POST | `/api/activities` | Session | Body: `segment`, `entityId`, `visitDate`. Sales comes from the session. |
| PATCH | `/api/activities/:id` | Session | Body: `status`. `403` if the signed-in Sales does not own the visit. |
| GET | `/api/entities` | Session | Filters: `segment` (required), `search`. Returns `source: "master"` or `"history"`. |

The seed data supports the example query from the brief:

```
GET /api/activities?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati
```

## Key technical decisions

**Authentication and ownership.** Login signs a JWT containing the user id, name, and email and stores it in an httpOnly, `SameSite=Lax` cookie for 8 hours. `requireAuth` verifies the cookie and puts the user on the request. The Sales identity always comes from the session, never from the URL or request body. `PATCH /api/activities/:id` compares the row's `sales_id` with the session user and returns `403` for another Sales. The UI also prevents that action by showing "Only {name} can edit" with a lock icon, but the server enforces it regardless.

**History fallback without duplicates.** Every activity stores a snapshot of the entity (`entity_id`, `entity_name`, `entity_type`, `segment`, `region`). When master data has no match for a segment and search, `/api/entities` falls back to previous activities and removes duplicates by entity id and by name/type/region. `POST /api/activities` accepts an `entityId` from master data or from history and fills the name, type, and region on the server, so the browser cannot spoof entity data.

**Same-name entities.** The entity picker shows the type pill and region for every option. When more than one option shares a name, the form shows "Multiple entities share this name. Choose by region and type."

**Filtering and summary.** Filtering happens in SQL. Both the list and the summary are built from the same filtered query result, so the numbers cannot drift from the visible rows. `nextVisit` is intentionally computed separately from the filters: it is the signed-in Sales' own nearest `NOT_VISITED` visit whose date is today or later.

**Status changes are not optimistic.** A status button disables and shows "Saving..." while the `PATCH` is in flight. The list is invalidated and refetched only after the server succeeds, so the row keeps its old status until the new one is confirmed. If the request fails, a red notice with "Try again" appears on the affected item and the status stays unchanged.

**Responsive layout.** The desktop view (`>= 768px`) uses a seven-column table inside a horizontally scrollable card (`min-width: 1000px`). Below 768px the table is replaced by vertical cards with full-width 48px action buttons and a sticky bottom "Add plan" bar. The Add plan modal is centered on desktop and becomes a bottom sheet below 640px. Both 1280px and 390px were checked without unintended horizontal overflow.

**Validation.** Zod schemas validate query strings and request bodies and return a `fields` object with one message per field. The browser also validates empty submits before calling the API. Server `400` field messages and `404` entity errors are mapped back onto the matching form fields or a form banner.

## Project structure

```
backend/
  src/
    db/            schema.sql, connection, seed data
    middleware/    auth and error handling
    routes/        auth, activities, entities
    utils/         validation error helpers
  tests/           Vitest + Supertest suites
frontend/
  src/
    api/           fetch wrapper and session-expiry store
    components/    header, summary, filters, table/cards, states, add-plan modal
    hooks/         auth, activities, entities, debounce
    pages/         login and dashboard
    utils/         date and filter formatting
  public/images/   decorative photos stored locally
prd.md             product requirements
design.md          UI/UX specification
```

## Accessibility

- Native `button`, `input`, and `label` elements with linked labels.
- Visible 2px brand focus outline on every control.
- Errors always include an icon and text, never color alone.
- Status pills combine an icon with text.
- Icon-only buttons have `aria-label`s.
- Tab order follows the visual order; segmented controls and filter chips are keyboard reachable.
- Decorative images use `alt=""`.

## Limits and non-goals

- Data is stored in a local SQLite file. Re-running `npm run seed` erases local changes.
- There is no pagination, user management, or refresh token.
- No public deployment configuration is included; the app runs locally.
- Visits use calendar dates (`YYYY-MM-DD`) with no time or time zone.
- Past dates are allowed, duplicate plans for the same entity/date are allowed, and a visit may be marked visited before its date. These are documented assumptions from the PRD.
- The session cookie is not marked `Secure` because the prototype runs over HTTP locally. Set it to `Secure` when serving over HTTPS.
- The default `JWT_SECRET` is for local development only.
- Out of scope: registration, forgot password, admin/supervisor roles, editing or deleting plans, maps, GPS, visit photo attachments, and offline mode.

## AI assistance

The prototype was built roughly half-and-half by the author and an AI coding assistant. The author set the direction from the start, defined the brief and scope, made product and UX decisions, reviewed every pull request, and drove the iterations. The AI produced a share of the drafts, code, and tests, which the author reviewed and adjusted. The figures below are a self-reported estimate of how each area was produced.

| Area | AI-assisted | Notes |
|---|---|---|
| PRD (`prd.md`) | ~40% | Author defined the brief, scope, and acceptance criteria; AI helped draft and structure the document. |
| Design spec and mockups (`design.md`) | ~55% | Author set the direction and reviewed; AI helped produce the component spec, tokens, responsive rules, and mockups. |
| Backend (schema, seed, API, validation) | ~50% | Author defined the access rules and API behavior; AI helped with the implementation, and the author reviewed the changes. |
| Backend tests | ~60% | AI drafted the suites; author reviewed the scenarios and results for auth, filters, date boundaries, ownership, and history fallback. |
| Frontend (components, hooks, responsive states) | ~50% | Author directed the UX and reviewed every PR; AI helped implement the components, hooks, and states. |
| README and final verification | ~55% | AI drafted and ran the checks; author reviewed and approved the deliverable. |

Overall, roughly **50%** of the prototype's code and documents were produced with AI assistance. The rest is the author's direction, product and scope decisions, PR reviews, and acceptance.
