# PRD Visit Flow

Dec 14, 2026 · Tio

## Summary

Visit Flow is a web app prototype for field teams to record and monitor visits to various entities. It is built for the Software Developer recruitment test at CV. Mabel Solusi Mandiri, due no later than 2 days after the task is given. All data is fictional, with no code, data, or design from MabelHub's internal systems.

## Goals and scope

Sales can plan visits, filter the list, then record the outcome. The test assesses API design, data processing and filtering, UI states, and basic testing.

**In scope**
- Login and endpoint protection
- Visit plan list, search, and combined filters
- Add a visit plan and record the result
- Entity choices from master data, with a fallback from history
- Sales name on every visit (bonus point)

**Out of scope**
- Public deployment (the task says it is not required)
- Registration, forgot password, and admin or supervisor roles
- Editing or deleting plans
- Map, GPS, photos, and offline mode

## Users and access

There is one role, Sales, with two demo accounts (Budi and Sari) to prove the access restriction.

| Action | Who can do it | If violated |
|---|---|---|
| View the visit list | All signed-in sales | 401 if not signed in |
| Add a plan | Signed-in sales, recorded under their name | 401 if not signed in |
| Change status | Plan owner only | 403 for other sales |

## Main flow

The visit list is the center of the app. Adding a plan and changing a status both end with the list being reloaded. New changes appear only after the backend saves successfully.

```mermaid
flowchart TD
  L[Login] --> V[Visit list: search and filter via API]
  V --> A[Add plan: segment, entity, date]
  V --> S[Mark status: visited or not visited]
  A --> AV{Input valid?}
  AV -- no --> AE[Per-field error messages]
  AE --> A
  AV -- yes --> AS[Plan saved with status NOT_VISITED]
  S --> SV{Success?}
  SV -- no --> SE[Status unchanged, show message]
  SE --> S
  SV -- yes --> SS[Status saved, plan owner only]
  AS --> R[List and summary refreshed]
  SS --> R
```

## Functional requirements

The following eight features must meet their acceptance criteria before the prototype is submitted.

| ID | Feature | Acceptance criteria |
|---|---|---|
| F1 | Login | Email and password. A wrong login shows "Invalid email or password". There is a Sign out button |
| F2 | Visit list | Shows entity name, segment, region, date, status, and Sales. Newest date on top |
| F3 | Search | Searches entity names, case-insensitive |
| F4 | Filters | Segment (B2G/B2B), status, and start and end date (inclusive) can be combined. An empty result shows an empty state |
| F5 | Summary | Total, not visited, and visited counts always equal the list shown |
| F6 | Add plan | Segment, entity, and date are required. Per-field error messages. Initial status NOT_VISITED. Sales comes from the signed-in account |
| F7 | Record result | Mark VISITED or NOT_VISITED, saved in the backend. If it fails, the status stays and a message appears |
| F8 | Entity choices | Master data first, history when master has no relevant option. No duplicates. Entities with the same name are told apart by type |

## Data

Every activity stores a copy of the entity data so the history fallback keeps working.

| Table | Columns | Notes |
|---|---|---|
| users | id, name, email, password_hash | Demo accounts Budi and Sari |
| entities | id, name, type, segment, region | Master data |
| activities | id, entity_id, entity_name, entity_type, segment, region, visit_date, status, sales_id, created_at, updated_at | visit_date is YYYY-MM-DD, no time |

## API contract

These endpoints meet the task's minimum contract, plus the login session.

| Endpoint | Function | Rules and errors |
|---|---|---|
| `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Sign in, sign out, check session | 401 if credentials or session are invalid |
| `GET /api/activities` | List with filters: segment, status, from, to, search | 400 if a value is invalid or from is after to |
| `POST /api/activities` | Add plan: entityId, segment, visitDate | 400 if empty, wrong format, or segment mismatch; 404 if the entity does not exist |
| `PATCH /api/activities/:id` | Change status | 400 invalid status; 403 not the owner; 404 not found |
| `GET /api/entities` | Entity choices by segment and search | 400 if segment is invalid |

The seed data must produce at least one row for the task's example `?segment=B2G&status=VISITED&from=2026-03-01&to=2026-03-31&search=melati`. POST accepts an entityId from master data or from history. Name, type, and region are filled by the server, not sent from the browser.

## Security

The task requires login and endpoints that cannot be manipulated through the URL.

- Every endpoint except login requires a valid session (401).
- The sales identity comes from the session, not from the URL or body.
- Changing another sales' data is rejected (403).
- Parameters and bodies are validated, and unknown values are rejected (400).
- Passwords are stored as hashes, and queries use parameters.

## UI states

Every state below has its own view, on desktop and on mobile. Status always uses text and an icon, not just color.

| State | What is shown |
|---|---|
| Loading | Skeleton and the text "Loading visits…" |
| Empty result | "No matching visits" and a Reset filters button |
| Load failure | A clear message and a Try again button |
| Saving status | Button disabled. The new status appears after the backend succeeds |
| Session expired | Back to the login page |

## Design and technology

Screen designs are provided as static HTML mockups in `mockups/`, with the full specification in `design.md`.

| Part | Proposal | Reason |
|---|---|---|
| Frontend | React and Vite (JavaScript) | All pages are behind login, so no SSR is needed |
| Data fetching | TanStack Query | Makes loading, error, and list refresh easy |
| Backend | Node.js and Express | Separate API; auth needs a single middleware |
| Database | SQLite | No database server; enough for a prototype |
| Validation | Zod | One schema for rules and error messages |
| Authentication | JWT in an httpOnly cookie (SameSite), bcrypt | The token cannot be read by scripts; passwords are hashed |
| Testing | Vitest and Supertest | Tests the API without starting a server by hand |

## Minimum testing

Testing focuses on the rules that are easiest to get wrong.

| Scenario | Expected result |
|---|---|
| Request without login | 401 |
| Sari changes Budi's visit | 403, data unchanged |
| from and to equal the visit date | The visit still appears |
| Segment, status, date, and search combined | Only data that meets all of them |
| Master has no matching choice | Entity from history, no duplicates |
| Add plan without required fields | 400 with a message per field |

## Work plan

- Day 1 morning: repo, database schema, seed data
- Day 1 midday: login, activities and entities API, validation
- Day 1 afternoon: tests for auth, date boundaries, combined filters, fallback
- Day 2 morning: login, list, filters, loading, error, and empty screens
- Day 2 midday: add plan form and status change
- Day 2 afternoon: README, try it from a fresh clone, push the public repo

## Deliverables

- Source code in a public GitHub repo
- README: how to run, why the stack and libraries were chosen, technical decisions, limits, demo accounts
- README: the percentage and functions that used AI, including help with design and the PRD
- Fictional seed data
- Tests for business rules or the API
- Send the repo link to mabelsolusi.recruitment@gmail.com

## Assumptions, limits, and open questions

The task does not specify the following four points, so temporary assumptions are used.

| Question | Temporary assumption |
|---|---|
| Who may see other sales' visits? | All sales may view; only the owner may change |
| Can a plan have a past date? | Yes |
| Can there be two plans for the same entity and date? | Yes |
| Can a visit be marked VISITED before its date? | Yes |

Limits to write in the README:
- Data is stored in a local SQLite file; rerunning the seed erases changes.
- There is no pagination, user management, or refresh token yet.
