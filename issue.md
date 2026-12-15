# Visit Flow - Implementation Issues and Engineering Spec

This document breaks down the implementation of the **Visit Flow** prototype (based on `prd.md` and `design.md`) into sequential issues designed to be executed step by step by a junior programmer or a smaller AI model.

> **Important notes before starting**:
> - Read `prd.md` and `design.md` for full business rules and UI/UX details.
> - The `mockups/` folder is available locally as a visual reference and image source, and it is already listed in `.gitignore` so it will not be pushed to GitHub.
> - On Windows PowerShell, if `npm` is blocked by execution policy, use `npm.cmd` instead (for example: `npm.cmd install`, `npm.cmd test`).
> - All UI text (labels, buttons, placeholders, error messages) must be in English, matching `design.md` Section 10.

---

## Confirmed Decisions

1. **Keep the "Next visit" card (Option A)**:
   - Displays 1 upcoming visit owned by the signed-in sales user (`sales_id === currentUser.id`), with status `NOT_VISITED` and `visit_date >= today`, ordered by `visit_date ASC, id ASC`.
   - If there is no upcoming visit, display a compact empty state inside the card (`"No upcoming visits scheduled"` with an `"Add plan"` button).
2. **Demo account credentials**:
   - `budi@visitflow.test` / `sales1234` (Name: `Budi`)
   - `sari@visitflow.test` / `sales1234` (Name: `Sari`)
3. **Tech stack and Windows compatibility**:
   - **Frontend**: React + Vite (JavaScript, not TypeScript), `@tanstack/react-query`, `lucide-react`.
   - **Backend**: Node.js (`v22+`) + Express, `zod`, `jsonwebtoken`, `cookie-parser`, `bcryptjs` (pure JS to avoid native C++ build errors on Windows), `better-sqlite3` (or `node:sqlite` as fallback if native prebuilds fail).
   - **Testing**: `vitest` + `supertest`.

---

## Target Folder Structure

```text
visitin/
  .gitignore
  package.json
  README.md
  prd.md
  design.md
  mockups/                        # Gitignored (local only)
  backend/
    package.json
    .env.example
    data/                         # Stores visitflow.db (gitignored)
    src/
      app.js
      server.js
      config.js
      db/
        connection.js
        schema.sql
        seed.js
      middleware/
        auth.js
        errorHandler.js
      schemas/
        auth.schema.js
        activity.schema.js
        entity.schema.js
      routes/
        auth.routes.js
        activities.routes.js
        entities.routes.js
    tests/
      helpers.js
      auth.test.js
      activities.test.js
      entities.test.js
  frontend/
    package.json
    index.html
    vite.config.js
    public/
      images/
        login-hero.jpg
        login-thumb-1.jpg
        login-thumb-2.jpg
        login-thumb-3.jpg
        visit-jakarta.jpg
    src/
      main.jsx
      index.css
      api/
        client.js
      hooks/
        useAuth.js
        useActivities.js
        useEntities.js
      components/
        Logo.jsx
        StatusPill.jsx
        Header.jsx
        SummaryCards.jsx
        FilterBar.jsx
        ActivityTable.jsx
        ActivityCards.jsx
        AddPlanModal.jsx
      pages/
        LoginPage.jsx
        DashboardPage.jsx
```

---

## Issue 1: Project Setup, Tooling, and Local Asset Extraction

**Goal**: Set up the `backend/` and `frontend/` workspaces, install all dependencies, configure the Vite `/api` proxy, and extract the 5 local JPEG images from `mockups/` into `frontend/public/images/`.

### Tasks
- [ ] Create root `package.json` with helper scripts:
  - `"install:all"`: install dependencies in both `backend` and `frontend`
  - `"seed"`: `npm --prefix backend run seed`
  - `"dev"`: run `backend` (port `3001`) and `frontend` (port `5173`) together using `concurrently`
  - `"test"`: `npm --prefix backend test`
  - `"build"`: `npm --prefix frontend run build`
- [ ] Create `backend/package.json` (`"type": "module"`) with dependencies: `express`, `better-sqlite3`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `zod`, `dotenv`; and devDependencies: `vitest`, `supertest`.
  - Scripts: `"start": "node src/server.js"`, `"dev": "node --watch src/server.js"`, `"seed": "node src/db/seed.js"`, `"test": "vitest run"`.
- [ ] Create `backend/.env.example`:
  ```env
  PORT=3001
  JWT_SECRET=dev-secret-change-in-production
  DB_PATH=./data/visitflow.db
  ```
- [ ] Create `frontend/package.json` (`"type": "module"`) with dependencies: `react`, `react-dom`, `@tanstack/react-query`, `lucide-react`; and devDependencies: `vite`, `@vitejs/plugin-react`.
- [ ] Create `frontend/vite.config.js` with `/api` proxy to `http://localhost:3001`:
  ```js
  import { defineConfig } from 'vite';
  import react from '@vitejs/plugin-react';

  export default defineConfig({
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
  });
  ```
- [ ] Extract the 5 base64-encoded JPEG images embedded in `mockups/login.html` (4 images: `login-hero.jpg`, `login-thumb-1.jpg`, `login-thumb-2.jpg`, `login-thumb-3.jpg`) and `mockups/dashboard.html` (1 image: `visit-jakarta.jpg`) into `frontend/public/images/` using a temporary Node script, then remove the temporary script.

### Acceptance Criteria
- `npm.cmd --prefix backend --version` and `npm.cmd --prefix frontend --version` run without errors.
- All 5 `.jpg` files exist in `frontend/public/images/`, are non-empty, and open as valid JPEG images.
- `git status` confirms `mockups/` and `node_modules/` are ignored and not listed as untracked files.

---

## Issue 2: Database Schema and Seed Data

**Goal**: Create the SQLite schema and seed script that satisfies the `prd.md` filter query requirement, history fallback requirement, and `mockups/dashboard.html` sample data.

### Tasks
- [ ] Create `backend/src/db/schema.sql`:
  ```sql
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS entities (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    segment TEXT NOT NULL CHECK (segment IN ('B2G', 'B2B')),
    region TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_id TEXT NOT NULL,
    entity_name TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    segment TEXT NOT NULL CHECK (segment IN ('B2G', 'B2B')),
    region TEXT NOT NULL,
    visit_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('NOT_VISITED', 'VISITED')) DEFAULT 'NOT_VISITED',
    sales_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (sales_id) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_activities_visit_date ON activities(visit_date DESC, id DESC);
  CREATE INDEX IF NOT EXISTS idx_activities_segment ON activities(segment);
  CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
  CREATE INDEX IF NOT EXISTS idx_entities_segment ON entities(segment);
  ```
  > Note: `activities.entity_id` intentionally does not have a `FOREIGN KEY` to `entities(id)` so that entities coming from **history fallback** can still be selected when creating a new visit plan.

- [ ] Create `backend/src/db/connection.js`:
  - Export `createDatabase(dbPath)` that ensures the parent directory exists (unless `dbPath === ':memory:'`), opens SQLite, enables `PRAGMA foreign_keys = ON`, and executes `schema.sql`.
- [ ] Create `backend/src/db/seed.js`:
  - Export `seedDatabase(db)` (reused by automated tests and CLI) and run it automatically when executed directly (`node src/db/seed.js`).
  - Clear existing rows (`DELETE FROM activities; DELETE FROM entities; DELETE FROM users; DELETE FROM sqlite_sequence;`) and insert inside a transaction:
    - **Users** (password `sales1234` hashed with `bcryptjs.hashSync`):
      1. `id: 1` | `Budi` | `budi@visitflow.test`
      2. `id: 2` | `Sari` | `sari@visitflow.test`
    - **Entities** (Master data: do **not** include `Toko Harapan` here so searching `"harapan"` triggers the history fallback):
      1. `ent_sinar_jaya` | `Toko Sinar Jaya` | `Company` | `B2B` | `Jakarta`
      2. `ent_arsip_cendana` | `Dinas Arsip Cendana` | `Agency` | `B2G` | `Surabaya`
      3. `ent_melati_coop` | `Melati Jaya` | `Cooperative` | `B2B` | `Cimahi`
      4. `ent_melati_comp` | `Melati Jaya` | `Company` | `B2B` | `Bandung`
      5. `ent_balai_kenanga` | `Balai Pelatihan Kenanga` | `Agency` | `B2G` | `Yogyakarta`
      6. `ent_kantor_melati` | `Kantor Layanan Melati` | `Agency` | `B2G` | `Bandung`
      7. `ent_nusantara_medika` | `RSUD Nusantara Medika` | `Agency` | `B2G` | `Semarang`
      8. `ent_sumber_makmur` | `CV Sumber Makmur` | `Company` | `B2B` | `Bekasi`
    - **Activities** (8 initial rows: 4 `NOT_VISITED`, 4 `VISITED`):
      1. `ent_sinar_jaya` | `Toko Sinar Jaya` | `Company` | `B2B` | `Jakarta` | `2026-12-16` | `NOT_VISITED` | `sales_id: 1` (Budi)
      2. `ent_arsip_cendana` | `Dinas Arsip Cendana` | `Agency` | `B2G` | `Surabaya` | `2026-12-15` | `NOT_VISITED` | `sales_id: 2` (Sari)
      3. `ent_melati_coop` | `Melati Jaya` | `Cooperative` | `B2B` | `Cimahi` | `2026-12-14` | `NOT_VISITED` | `sales_id: 1` (Budi)
      4. `ent_melati_comp` | `Melati Jaya` | `Company` | `B2B` | `Bandung` | `2026-12-11` | `VISITED` | `sales_id: 1` (Budi)
      5. `ent_balai_kenanga` | `Balai Pelatihan Kenanga` | `Agency` | `B2G` | `Yogyakarta` | `2026-12-10` | `VISITED` | `sales_id: 2` (Sari)
      6. `ent_kantor_melati` | `Kantor Layanan Melati` | `Agency` | `B2G` | `Bandung` | `2026-03-31` | `VISITED` | `sales_id: 2` (Sari)
      7. `ent_kantor_melati` | `Kantor Layanan Melati` | `Agency` | `B2G` | `Bandung` | `2026-03-15` | `VISITED` | `sales_id: 1` (Budi)
      8. `hist_toko_harapan` | `Toko Harapan` | `Company` | `B2B` | `Bogor` | `2026-03-02` | `NOT_VISITED` | `sales_id: 1` (Budi)

### Acceptance Criteria
- `npm.cmd --prefix backend run seed` succeeds and creates `backend/data/visitflow.db`.
- Running the seed script twice in a row still results in exactly 2 users, 8 entities, and 8 activities.

---

## Issue 3: Backend API, Auth Middleware, and Zod Validation

**Goal**: Build the Express application with JWT `httpOnly` cookie authentication, Zod validation, consistent error responses, and all endpoints defined in `prd.md`.

### Standard Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input",
    "fields": {
      "segment": "Select a segment first."
    }
  }
}
```

### Tasks
- [ ] **`backend/src/config.js`**: Export `PORT` (default `3001`), `JWT_SECRET`, `DB_PATH`, and `COOKIE_NAME = 'visitflow_token'`.
- [ ] **`backend/src/middleware/auth.js`**:
  - Read token from `req.cookies[COOKIE_NAME]`.
  - Verify via `jwt.verify`. If missing, invalid, or expired -> return `401` `{ error: { code: 'UNAUTHORIZED', message: 'Your session has ended. Please sign in again.' } }`.
  - Set `req.user = { id: Number(payload.sub), name: payload.name, email: payload.email }`.
- [ ] **`backend/src/middleware/errorHandler.js`**: Catch unexpected errors and return `500` `{ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' } }`.
- [ ] **Auth Routes (`backend/src/routes/auth.routes.js`)**:
  - `POST /api/auth/login`: Validate that `email` and `password` are non-empty (`400` if invalid). Match `LOWER(email)` and verify password with `bcryptjs.compareSync`. On failure -> `401` `{ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password. Try again.' } }`. On success -> set `httpOnly`, `sameSite: 'lax'`, `path: '/'` cookie with signed JWT (`8h` expiry), return `200` `{ user: { id, name, email } }`.
  - `POST /api/auth/logout`: `res.clearCookie(COOKIE_NAME, { path: '/' })`, return `200` `{ ok: true }`.
  - `GET /api/auth/me`: Protected by `requireAuth` -> return `200` `{ user: req.user }`.
- [ ] **Activities Routes (`backend/src/routes/activities.routes.js`)** *(all protected by `requireAuth`)*:
  - `GET /api/activities`:
    - Validate optional query params with Zod:
      - `segment`: `'B2G' | 'B2B'` (any other value -> `400`)
      - `status`: `'NOT_VISITED' | 'VISITED'` (any other value -> `400`)
      - `from` and `to`: valid `YYYY-MM-DD` calendar dates (reject impossible dates such as `2026-02-30` -> `400`). If `from && to && from > to` -> `400` (`"Start date cannot be after end date."`).
      - `search`: optional trimmed string.
    - Inclusive date filters: `a.visit_date >= ?` and `a.visit_date <= ?`.
    - Case-insensitive search: `LOWER(a.entity_name) LIKE LOWER('%' || ? || '%')` using parameterized SQL queries.
    - Ordering: `ORDER BY a.visit_date DESC, a.id DESC`.
    - Compute `summary` directly from the returned `items`: `{ total, notVisited, visited }`.
    - Compute `nextVisit` (Option A, independent of active table filters):
      ```sql
      SELECT a.*, u.name AS sales_name
      FROM activities a
      JOIN users u ON u.id = a.sales_id
      WHERE a.sales_id = ?
        AND a.status = 'NOT_VISITED'
        AND a.visit_date >= date('now', 'localtime')
      ORDER BY a.visit_date ASC, a.id ASC
      LIMIT 1
      ```
    - Return `200` `{ items, summary, nextVisit }`.
  - `POST /api/activities`:
    - Validate body with Zod using per-field messages matching `design.md` Section 5.4:
      - `segment`: `'B2G' | 'B2B'` -> error `"Select a segment first."`
      - `entityId`: non-empty string -> error `"Select an entity from the list."`
      - `visitDate`: valid `YYYY-MM-DD` -> error `"Enter the visit date."`
    - Look up entity in `entities WHERE id = ?`; if not found, look up in `activities WHERE entity_id = ? ORDER BY id DESC LIMIT 1`.
    - If not found in either -> `404` `{ error: { code: 'NOT_FOUND', message: 'Selected entity was not found.' } }`.
    - If `entity.segment !== segment` -> `400` with `fields: { segment: 'Selected entity does not belong to this segment.' }`.
    - Insert into `activities` with `entity_name`, `entity_type`, `region` populated by the server, `status = 'NOT_VISITED'`, and `sales_id = req.user.id`. Return `201` `{ item }`.
  - `PATCH /api/activities/:id`:
    - Validate `:id` as a positive integer (`400` if invalid) and body `{ status: 'NOT_VISITED' | 'VISITED' }` (`400` if invalid).
    - Fetch row joined with `users` to get `sales_name`. If not found -> `404`.
    - If `row.sales_id !== req.user.id` -> `403` `{ error: { code: 'FORBIDDEN', message: `Only ${row.sales_name} can edit.` } }`.
    - Update `status` and `updated_at = datetime('now')`. Return `200` `{ item }`.
- [ ] **Entities Routes (`backend/src/routes/entities.routes.js`)** *(protected by `requireAuth`)*:
  - `GET /api/entities`:
    - `segment`: **required** `'B2G' | 'B2B'` (`400` if missing or invalid).
    - `search`: optional trimmed string.
    - Query 1 (Master): `SELECT id, name, type, segment, region FROM entities WHERE segment = ?` (+ `AND LOWER(name) LIKE ?` when `search` is provided) `ORDER BY name ASC, type ASC`.
    - If Master results `> 0` -> return `200` `{ source: 'master', items: masterRows.map(r => ({ ...r, source: 'master' })) }`.
    - If Master results `=== 0` -> Query 2 (History): `SELECT entity_id AS id, entity_name AS name, entity_type AS type, segment, region FROM activities WHERE segment = ?` (+ `AND LOWER(entity_name) LIKE ?` when `search` is provided) `ORDER BY id DESC`. Deduplicate by `id` and by `${name.toLowerCase()}|${type.toLowerCase()}|${region.toLowerCase()}` so there are **never duplicates**. Return `200` `{ source: 'history', items }`.
- [ ] **`backend/src/app.js` and `backend/src/server.js`**:
  - Export `createApp(db)` without calling `app.listen` so `server.js` and `tests/` can share the exact Express configuration.

### Acceptance Criteria
- Every endpoint except `POST /api/auth/login` and `POST /api/auth/logout` returns `401` without a valid session cookie.
- `sales_id` is always read from `req.user.id`, never from request body or URL.

---

## Issue 4: Backend Automated Tests (Vitest + Supertest)

**Goal**: Verify all business rules, filtering behavior, fallback rules, and access restrictions automatically in isolation.

### Tasks
- [ ] Create `backend/tests/helpers.js`:
  - `createTestContext()` creates an in-memory SQLite database (`:memory:`), runs `seedDatabase(db)`, initializes `createApp(db)`, and provides `loginAs(app, email, password)` using `supertest.agent(app)` so cookies persist across requests.
- [ ] Create `backend/tests/auth.test.js`:
  - Unauthenticated requests to `/api/auth/me`, `/api/activities`, and `/api/entities` return `401`.
  - Wrong email or password returns `401` with `"Invalid email or password. Try again."`.
  - Valid login as Budi returns `200`, sets an `HttpOnly` cookie, `/api/auth/me` returns Budi, and `/api/auth/logout` clears the session so `/api/auth/me` returns `401`.
- [ ] Create `backend/tests/activities.test.js`:
  - Sari attempting `PATCH /api/activities/:id` on Budi's visit returns `403` and leaves the DB unchanged.
  - Budi updating his own visit status returns `200` and persists in the DB.
  - Inclusive date boundary: `from=2026-03-31&to=2026-03-31` includes the `2026-03-31` visit.
  - `from > to` (`from=2026-04-01&to=2026-03-01`) returns `400`.
  - Combined filters `?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati` return only rows matching all criteria, and `summary.total === items.length`.
  - `POST /api/activities` with missing required fields returns `400` with `error.fields` for `segment`, `entityId`, and `visitDate`.
  - `POST /api/activities` with mismatched `segment` returns `400`; nonexistent `entityId` returns `404`.
  - `POST /api/activities` with a history fallback `entityId` (`hist_toko_harapan`) returns `201` with `status: 'NOT_VISITED'` and `salesName` set to the signed-in user.
  - `nextVisit` returns only the nearest `NOT_VISITED` visit owned by the signed-in user with `visit_date >= today` (or `null` when none exists).
- [ ] Create `backend/tests/entities.test.js`:
  - `GET /api/entities?segment=INVALID` returns `400`.
  - `segment=B2B&search=melati` returns `source: 'master'` with both `Melati Jaya` entries distinguished by `type` and `region` (`Company` Bandung and `Cooperative` Cimahi).
  - `segment=B2B&search=harapan` returns `source: 'history'` with `Toko Harapan` (Bogor). Even when multiple history activities exist for `Toko Harapan`, only 1 deduplicated item is returned.

### Acceptance Criteria
- `npm.cmd --prefix backend test` passes 100% with zero skipped tests.

---

## Issue 5: Frontend Design System, API Client, and Auth Flow

**Goal**: Set up the CSS design tokens from `design.md`, build the API client with `401` session-expiration handling, and implement the responsive Login page.

### Tasks
- [ ] **`frontend/index.html`**: Load `Plus Jakarta Sans` (weights 400, 500, 600, 700, 800) from Google Fonts and set `<title>Visit Flow</title>`.
- [ ] **`frontend/src/index.css`**:
  - Define CSS tokens matching `design.md` Section 2 (`--ink`, `--muted`, `--brand`, `--brand-dark`, `--brand-tint`, `--accent`, `--bg`, `--surface`, `--line`, `--line-strong`, `--warn-bg`, `--warn-fg`, `--done-bg`, `--done-fg`, `--danger-bg`, `--danger-fg`).
  - Base component styles: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.pill`, `.pill-warn`, `.pill-done`, `.card`, `.fld`, `.fld-error`, `.sg` (segmented control), `.tile`, `.chip`, `:focus-visible`, and `@keyframes spin`.
  - All buttons must have `min-height: 44px`.
- [ ] **`frontend/src/api/client.js`**:
  - `apiFetch(url, options)` using `credentials: 'include'`.
  - Parse JSON responses; on `!res.ok`, if `res.status === 401` and the request is not `/api/auth/login` or `/api/auth/me`, trigger `notifySessionExpired()` so the app returns to Login and shows `"Your session has ended. Please sign in again."`.
  - Throw a structured error object `{ status, code, message, fields }`.
- [ ] **`frontend/src/hooks/useAuth.js`**:
  - `useQuery(['auth', 'me'])` with `retry: false`.
  - `useLogin()` and `useLogout()` mutations, plus `sessionExpired` state.
- [ ] **`frontend/src/components/Logo.jsx`**: Visit Flow SVG logo matching `mockups/login.html` and `mockups/dashboard.html` (brand background variant for header, white background variant for login hero).
- [ ] **`frontend/src/pages/LoginPage.jsx`**:
  - Desktop (`>= 800px`): 2-column layout (`1.1fr 1fr`). Left hero panel uses `/images/login-hero.jpg` with `rgba(8,63,74,.8)` overlay, white logo, 3 small thumbnails (`/images/login-thumb-1.jpg`, `login-thumb-2.jpg`, `login-thumb-3.jpg`, `alt=""`), headline `"Record and track field team visits."`, subtitle `"Plan, visit, then record the result."`, and 3 steps (`Plan`, `Visit`, `Record result` with `Calendar`, `MapPin`, `CircleCheck` icons from `lucide-react`).
  - Mobile (`< 800px`): Hide hero panel and show the login form full-width.
  - Form inputs with linked `<label htmlFor>` / `id` for `Email` and `Password`, `Sign in` button (disabled with `"Signing in..."` while submitting), and note `"Demo accounts are listed in the README."`.
  - Red alert banner (`role="alert"`) with `TriangleAlert` icon for invalid login (`"Invalid email or password. Try again."`) or expired session (`"Your session has ended. Please sign in again."`).

### Acceptance Criteria
- Invalid login displays the red alert; valid login opens the dashboard; page reload keeps the session active.

---

## Issue 6: Frontend Dashboard, Filters, Mobile View, and Add Plan Modal

**Goal**: Implement the Visit plans screen with all 7 UI states (`design.md` Section 6) across desktop and mobile (`390px`), plus the responsive Add Plan modal with entity search and history fallback.

### Tasks
- [ ] **`frontend/src/hooks/useActivities.js` and `useEntities.js`**:
  - `useActivities(filters)`: calls `GET /api/activities` with active filter query params.
  - `useCreateActivity()`: calls `POST /api/activities`, invalidates `['activities']` on success.
  - `useUpdateActivityStatus()`: calls `PATCH /api/activities/:id` (no optimistic status swap; the new status only appears after the backend succeeds and `['activities']` refetches). Track `savingId` and per-row `saveError` so the UI displays `"Saving..."` and `"Status could not be saved."` + `"Try again"` on the affected item.
  - `useEntities(segment, search)`: enabled only when `segment` is selected, calls `GET /api/entities?segment=...&search=...` (with ~200ms debounce).
- [ ] **`frontend/src/components/Header.jsx`**:
  - Desktop: Logo, circular initial avatar, user name + `"Sales"`, `Sign out` button (`LogOut` icon).
  - Mobile (`< 768px`): Logo, avatar + compact `Sign out` button so users can always sign out on mobile.
- [ ] **`frontend/src/components/SummaryCards.jsx`**:
  - Left card: **"Next visit"** (Option A):
    - Desktop: `nextVisit` details + `Mark visited` button (supporting `"Saving..."` and save error state) + `/images/visit-jakarta.jpg`.
    - Mobile: banner card with `/images/visit-jakarta.jpg` background + dark overlay + `"Next visit"` pill + entity name and date.
    - When `nextVisit === null`: show `"No upcoming visits scheduled"` with an `"Add plan"` button.
  - Right card: **"Visit progress"** (Desktop) and 3 summary tiles (Mobile):
    - Progress percentage (`total === 0 ? 0 : Math.round((visited / total) * 100)%`), progress bar, and `Total`, `Not visited`, `Visited` counts derived directly from `data.summary`.
- [ ] **`frontend/src/components/FilterBar.jsx`**:
  - Desktop: Search (`placeholder="Example: melati"`), `Segment` segmented control (`All`, `B2G`, `B2B`), `Status` segmented control (`All`, `Not visited`, `Visited`), `Start date`, `End date`, and `Reset` button. Display a clear validation message if `from > to`.
  - Mobile (`< 768px`): Search input + chip bar (`Filter (n)` button to open mobile filter sheet/panel + removable active filter chips with `X` icon).
- [ ] **`frontend/src/components/StatusPill.jsx`**:
  - `NOT_VISITED`: warning palette (`--warn-bg` / `--warn-fg`), empty circle ring + `"Not visited"`.
  - `VISITED`: done palette (`--done-bg` / `--done-fg`), `Check` icon + `"Visited"`.
- [ ] **`frontend/src/components/ActivityTable.jsx` and `ActivityCards.jsx`**:
  - Desktop (`>= 768px`): 7-column grid table (`Entity`, `Segment`, `Region`, `Date`, `Sales`, `Status`, `Action`) inside `overflow-x: auto` (`min-width: 1000px`).
  - Mobile (`< 768px`): Vertical cards with full-width action buttons (`min-height: 48px`) and a sticky bottom `"Add plan"` bar.
  - All required UI states on both desktop and mobile:
    - **Loading**: Skeleton blocks + spinning `Loader2` + `"Loading visits..."` (match `design.md` Section 10).
    - **Empty result**: `Search` icon + `"No matching visits"` + active filter chips + `"Reset filters"` button.
    - **Load failure**: `TriangleAlert` icon + `"Visits could not be loaded"` + `"The server is not responding. Check your connection, then try again."` + `"Try again"` button.
    - **Not owner**: `Lock` icon + `"Only {name} can edit"`.
    - **Saving status**: Disabled button + spinning `Loader2` + `"Saving..."`.
    - **Save failure**: Red notice `"Status could not be saved."` + `"Try again"` button while keeping the previous status intact.
- [ ] **`frontend/src/components/AddPlanModal.jsx`**:
  - Centered modal on desktop, bottom-sheet/full-card sheet on mobile (`< 640px`), closable via `X` button or `Escape` key.
  - Field order per `design.md` Section 5.4:
    1. `Segment` (`B2G` / `B2B` segmented buttons)
    2. `Entity` (search input disabled until `Segment` is selected; option list shows initial tile, name, `MapPin` + region, and type pill `Company`/`Cooperative`/`Agency` or `History`; selected option has `2px solid var(--brand)` border).
       - When multiple entities share a name, show helper text `"Multiple entities share this name. Choose by region and type."`
       - When `source === 'history'`, show yellow notice (`Clock` icon + `"Not found in master data. Showing results from visit history."`).
    3. `Visit date` (`<input type="date">`)
    4. `Sales` (read-only display of signed-in user's name)
    5. `Save plan` button (disabled + spinning `Loader2` + `"Saving..."` while submitting).
  - Client-side empty submit validation shows per-field errors (`"Select a segment first."`, `"Select an entity from the list."`, `"Enter the visit date."`), and server `400`/`404` errors map cleanly to the corresponding field or form banner.

### Acceptance Criteria
- All 8 features (`F1` to `F8`) and all 7 UI states work on desktop (`1280px`) and mobile (`390px`) without unintended horizontal overflow.

---

## Issue 7: README, Deliverables, and Final Verification

**Goal**: Complete `README.md` per recruitment deliverables in `prd.md` and verify the full application from a fresh state.

### Tasks
- [ ] Create `README.md` in the repository root covering:
  1. Project overview and core features.
  2. Setup and run instructions from a fresh clone (install dependencies, seed database, run dev servers, run automated tests).
  3. Demo accounts (`budi@visitflow.test` and `sari@visitflow.test`, password `sales1234`).
  4. Rationale for tech stack and library choices (React + Vite, TanStack Query, Express, SQLite, Zod, JWT httpOnly cookie + bcryptjs, Vitest + Supertest).
  5. Key technical decisions (history fallback via entity snapshot in `activities`, server-side ownership checks, Vite proxy for same-origin cookies, `Next visit` card selection rule).
  6. Prototype limits (local SQLite file, re-seeding resets changes, no pagination/user management/refresh tokens).
  7. Percentage and breakdown of functions built with AI assistance (including PRD, design, and implementation).
- [ ] Run final automated checks:
  ```powershell
  npm.cmd --prefix backend run seed
  npm.cmd --prefix backend test
  npm.cmd --prefix frontend run build
  git status
  ```
- [ ] Run manual end-to-end verification in a browser on desktop and mobile (`390px`) covering Login, Search & combined filters (`?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati`), Add Plan (similar names and history fallback), Record Result (`403` ownership lock vs own visit toggle), and Loading/Empty/Error states.
