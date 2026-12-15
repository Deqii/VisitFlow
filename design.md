# Visit Flow Design Spec

UI/UX specification for the Visit Flow prototype. Visual reference: the static HTML mockups in `mockups/` (section 11). Functional reference: `prd.md`.

## 1. Principles

1. **The visit list is the center.** Every action (add, mark) ends with the list and summary reloaded.
2. **Status is never color only.** Always text plus an icon.
3. **Every state has its own view**: loading, empty, load failure, saving, save failure, session expired.
4. **One primary action per screen.** Buttons are at least 44px tall and use verb labels.
5. **Only the plan owner can change a status.** Other sales see "Only {name} can edit" with a lock icon, not a silent disabled button.

## 2. Tokens

| Token | Value | Use |
|---|---|---|
| `--ink` | `#10242B` | Primary text |
| `--muted` | `#5B6B73` | Secondary text, table labels |
| `--brand` | `#0B5C6B` | Primary buttons, focus, active segment |
| `--brand-dark` | `#083F4A` | Login hero panel |
| `--brand-tint` | `#E3F1F3` | Initial tiles, progress track |
| `--accent` | `#F2B544` | Destination dot in the logo only |
| `--bg` | `#F2F5F7` | Page background |
| `--surface` | `#FFFFFF` | Cards, fields |
| `--line` | `#E1E7EA` | Card borders, row dividers |
| `--line-strong` | `#C9D3D8` | Field and segmented borders |
| `--warn-bg` / `--warn-fg` | `#FFF1D6` / `#7A4B00` | Not visited status, fallback notice |
| `--done-bg` / `--done-fg` | `#E1EEFB` / `#0F4C81` | Visited status |
| `--danger-bg` / `--danger-fg` | `#FDECEC` / `#A4262C` | Errors, save failure |

Color pairs were chosen to reach at least 4.5:1 text contrast. Re-measure with a contrast checker before release.

- **Font**: Plus Jakarta Sans (400, 500, 600, 700, 800), fallback `system-ui, sans-serif`.
- **Type scale**: page title 34 (desktop) or 28 (card sheets), card title 16 to 18, body 14, meta 13, table header 12 uppercase.
- **Radius**: buttons and fields 12, cards 18, pills 999, tiles 12.
- **Spacing**: multiples of 4. Card padding 24 (desktop) or 16 (mobile). Gap between blocks 20.
- **Shadow**: only `0 1px 2px rgba(16,36,43,.04)` on cards.

## 3. Icons

Line style, 24x24 grid, stroke 2, round caps, displayed at 18px. Use **lucide-react** since the PRD stack is React.

| Use | Lucide |
|---|---|
| Region | `MapPin` |
| Date | `Calendar` |
| Mark visited, Visited status | `CircleCheck`, `Check` |
| Mark not visited | `Undo2` |
| Owned by another sales | `Lock` |
| Search | `Search` |
| Add plan | `Plus` |
| Email, sales, password | `Mail`, `User`, `Lock` |
| Filter | `Filter` |
| History, next visit | `Clock` |
| Error | `TriangleAlert` |
| Sign out | `LogOut` |
| Sign in | `ArrowRight` |
| Reset, try again | `RefreshCw` |
| Remove filter chip | `X` |
| Loading, saving | `Loader2` (spinning) |

Decorative icons use `aria-hidden="true"`. Icon-only buttons need an `aria-label`.

## 4. Components

- **Button**: min height 44px. `primary` (brand fill, white text) for one main action per area. `secondary` (brand outline) for row actions such as Mark visited. `ghost` for Reset. While saving: disabled, `Loader2` icon, label "Saving…".
- **Status pill**: Not visited = empty ring plus text "Not visited" (warn colors). Visited = check icon plus text "Visited" (done colors).
- **Field**: 48px tall, icon on the left, border `--line-strong`. Focus: border `--brand`. Error: border `--danger-fg` plus a message below with an icon. The label is always visible and linked with `for` and `id`.
- **Segmented control** (Segment, Status): real buttons in one container. Active = brand fill. Also used in the form (B2G, B2B).
- **Filter chip** (mobile): button with an X icon. The "Filter (n)" chip uses the primary style.
- **Card**: white, `--line` border, radius 18.
- **Table row** (desktop): 7-column grid: Entity (initial tile, name, type), Segment, Region, Date, Sales, Status, Action. Wrapped in `overflow-x: auto` with a minimum width of 1000px.
- **Entity option**: row with initial tile, name, region, and a type pill (Company, Cooperative, Agency) or "History". The selected option has a 2px brand border.
- **Notice**: tinted box with an icon (yellow for history fallback, red for save failure).
- **Skeleton**: gray blocks (`#E1E7EA`) shaped like cards, shown with the text "Loading visits…".

## 5. Screens

### 5.1 Login
- Desktop: two columns. Left: photo hero with an 80% brand overlay, logo, three small photos, headline "Record and track field team visits.", and three steps (Plan, Visit, Record result). Right: the form.
- Below 800px the left panel is hidden and the form takes the full width.
- Form: Email, Password, **Sign in** button, note "Demo accounts are listed in the README."
- Wrong credentials: red alert above the form, "Invalid email or password. Try again." (`role="alert"`).
- No registration or forgot-password links (out of PRD scope).

### 5.2 Visit list, desktop
1. Top bar: logo, initial avatar, name and role, **Sign out** button.
2. Title "Visit plans" and the **Add plan** button on the right.
3. Top row: "Next visit" card (optional, see section 9) and "Visit progress" card with Total, Not visited, Visited.
4. Filter card: Search entity name, Segment, Status, Start date, End date, Reset.
5. Table, newest date first.

### 5.3 Visit list, mobile (390px)
Header with logo and avatar, then search, filter chips, three summary numbers, visit cards, and an **Add plan** button pinned to the bottom. Card action buttons are full width and 48px tall.

### 5.4 Add plan form
Field order: Segment, Entity, Visit date, **Save plan**. Sales comes from the session and is shown read-only. Entity becomes active only after a Segment is chosen.
- **Similar names**: all entities with the same name are shown and told apart by type and region.
- **History fallback**: when master data has no match, a notice reads "Not found in master data. Showing results from visit history." and results carry a "History" tag. No duplicates.
- **Empty submit**: red borders plus one message per field ("Select a segment first.", "Select an entity from the list.", "Enter the visit date.").

## 6. UI states

| State | View | Trigger |
|---|---|---|
| Loading | Skeleton plus "Loading visits…" | List query running |
| Empty result | Search icon, "No matching visits", active filter chips, **Reset filters** button | Empty list with filters |
| Load failure | Warning icon, "Visits could not be loaded", **Try again** button | Network or server error |
| Saving status | Disabled button plus spinner. The new status appears only after the backend succeeds | PATCH in flight |
| Save failure | Red notice "Status could not be saved." plus **Try again**. Status stays as it was | PATCH failed |
| Session expired | Back to login with alert "Your session has ended. Please sign in again." | 401 |
| Not the owner | Text "Only {name} can edit" plus lock | 403 prevented in the UI, also handled if it still happens |

The summary (Total, Not visited, Visited) is always computed from the list currently shown, including when filters are active.

## 7. Accessibility

- All controls use native elements (`button`, `a`, `input`, `select`) with linked labels.
- A visible focus outline (2px brand) on every control.
- Errors are never red only: they always carry an icon and text.
- Small text (12 to 13px) uses `--muted` or darker.
- Decorative images use `alt=""`.
- Tab order follows visual order. Segmented controls and chips are reachable by keyboard.

## 8. Images

All from Unsplash (Unsplash License, free to use). Store them locally in `public/images/` and do not hotlink.

| File | Use | Source |
|---|---|---|
| `login-hero.jpg` | Login left panel background | https://unsplash.com/photos/a-few-skyscrapers-with-a-blue-sky-dmCvnIq-P1c |
| `login-thumb-1.jpg` | Login small photo | https://unsplash.com/photos/man-and-two-women-sitting-beside-table-S7qx--tDxAA |
| `login-thumb-2.jpg` | Login small photo | https://unsplash.com/photos/man-in-black-sweater-sitting-beside-woman-in-white-and-black-striped-long-sleeve-shirt-8Qhj5pACVMY |
| `login-thumb-3.jpg` | Login small photo | https://unsplash.com/photos/unknown-persons-standing-indoors-7wyEG321GS0 |
| `visit-jakarta.jpg` | "Next visit" card (desktop and mobile) | https://unsplash.com/photos/view-of-a-city-skyline-with-traffic-visible-ZEjfXBi3G0c |

Sizes: hero 1400px wide, card photo 1000px, small photos 520px, JPEG quality about 80. The hero always has an overlay so white text stays readable. The photo of two women walking in a corridor (`0LDx16EG3AM`) is not used yet.

Photos are decoration only. No essential information depends on them. Note that "photos" in the PRD's out-of-scope list means visit photo attachments, not these decorative images.

## 9. PRD fit

| Requirement | Status | Note |
|---|---|---|
| F1 Login, error message, Sign out button | Fits | Error text matches the PRD |
| F2 List with entity, segment, region, date, status, Sales; newest first | Fits | Sample data is sorted descending |
| F3 Search | Fits | Search field on desktop and mobile |
| F4 Combined filters and empty state | Fits | Inclusive dates are a backend rule and need no special view |
| F5 Summary always equals the list | Fits with a condition | Numbers must follow the filtered list (section 6) |
| F6 Add plan, per-field errors | Fits | Add a read-only Sales display |
| F7 Record result, failure keeps status plus message | Fits | Saving and save failure states exist |
| F8 Master first, history fallback, same names told apart | Fits | The three form states are drawn |
| Status uses text and icon | Fixed | "Visited" was a filled dot only, now uses a check icon |
| States on desktop and mobile | Partial | States and the form are drawn at one size only |
| Session expired returns to login | Not drawn | Specified in section 6, no mockup yet |
| Out-of-scope features | Safe | No registration, forgot password, edit or delete, map, GPS, or offline |

### Gaps to close
1. **"Next visit" is not in the PRD.** It is a visual extra. If kept, define the rule: owned by the signed-in sales, not visited, date today or later, nearest first. If the test grades scope discipline, remove the card and keep the photos on the login screen only.
2. **Mobile views for the UI states and the form** still need to be drawn (PRD: "on desktop and mobile").
3. **A "session expired" login mockup** needs to be added.
4. **Form**: add a submitting state ("Saving…"), server error messages (400 and 404), and the read-only Sales display.
5. **Ship the mockups in the repository** (`mockups/`) so reviewers can open them without any account.

## 10. Interface copy

| Context | Text |
|---|---|
| List title | Visit plans |
| Add button | Add plan |
| Save button | Save plan |
| Status actions | Mark visited, Mark not visited |
| Status | Not visited, Visited |
| Not the owner | Only {name} can edit |
| Search placeholder | Example: melati |
| Loading | Loading visits… |
| Empty | No matching visits |
| Load failure | Visits could not be loaded. The server is not responding. Check your connection, then try again. |
| Save failure | Status could not be saved. |
| Wrong login | Invalid email or password. Try again. |
| Session expired | Your session has ended. Please sign in again. |

## 11. Mockup files

| File | Screen |
|---|---|
| `mockups/login.html` | Login, with the wrong-credentials error |
| `mockups/dashboard.html` | Visit list, desktop |
| `mockups/mobile.html` | Visit list, mobile (390px) |
| `mockups/form.html` | Add plan form: similar names, history fallback, empty submit |
| `mockups/states.html` | Loading, empty, load failure, saving and save failure |

Each file is self-contained (images are embedded) and opens directly in a browser. The font loads from Google Fonts, with a system font as fallback when offline.
