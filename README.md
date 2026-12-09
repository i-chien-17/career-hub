# Career Hub

個人職涯管理平台 — a personal workspace for career opportunities, knowledge, experience records, and career dates.

> Status: **V0.2** — see [What's new in V0.2](#whats-new-in-v02)

**Live demo:** https://career-hub-web-psi.vercel.app — open it and choose **Explore Demo** to try the app with fictional sample data.

![Dashboard](docs/screenshots/dashboard.png)

## Overview

Career Hub brings your career planning into one browser-based workspace:

- **Opportunities** — collect jobs, internships, and programs; track application status; rate each one and get a **Priority Score**.
- **Enterprise Events** — company briefings, career fairs, company visits, and workshops, with registration deadlines.
- **Knowledge Library** — articles, industry research, role knowledge, and skill notes, linkable to your internships and projects.
- **Experience Hub** — internships, projects, interview/work reviews, resume versions, career profile links.
- **Career Inbox** — a quick place for ideas, questions, and resources to sort out later.
- **Career Calendar** — everything with a date in one month view, exportable as an `.ics` file.

Career Hub runs entirely in the browser. Data is stored in LocalStorage; there is no login, cloud database, scraping, or paid API.

## What's new in V0.2

- **Opportunity evaluation** — rate five dimensions (1–5) and get a Priority Score from 20 to 100 using weights you set in Settings (a weight can be 0%). The score is your own priority, not a chance of an offer, and is always shown next to — never merged with — the deadline.
- **Knowledge ↔ Experience links** — link a knowledge item to the internships and projects it relates to; both sides show the link, and deleting either side leaves no broken references.
- **Enterprise Events** — a separate list with status (Saved, Registered, Attended, Cancelled) and registration deadlines. Events and their registration deadlines appear on the calendar automatically, without copies.
- **Calendar `.ics` export** — choose This Month, Next 30 Days, or a custom range; includes calendar events, enterprise events, registration deadlines, and opportunity deadlines (deduplicated). Cancelled events and closed opportunities are optional.
- **Career Inbox** — quick capture with types (idea, question, goal, resource, other), archive and restore, search and filters.
- **Resume and opportunity workflow** — create a resume version from inside the opportunity form; resume details show which opportunities use them.
- **Dashboard** — Top Priorities by score, Upcoming Events, and a Career Inbox card; Quick Add covers every record type.
- **Help & Guide** — a usage guide (from Settings) and dismissible first-use tips.
- **Grouped sidebar** — Job Search, Growth, and Planning sections.
- **Upgrading from V0.1** is automatic: existing data is kept and new fields get defaults. Stored data is only rewritten in the new format after your next change. Export a backup first if you want to be extra safe.

## Features

| Area | What you can do |
|---|---|
| Dashboard | Metrics, Overdue list, Top Priorities (by Priority Score), Upcoming Deadlines (opportunity deadlines and registration deadlines in the next 14 days), Upcoming Events, Application Snapshot, recent knowledge and experiences, Career Inbox summary, Quick Add. All values are derived from your records. |
| Opportunities | Add / view / edit / delete; status tabs, search, filters, sorting (including by score); evaluation with a per-dimension breakdown; linked reviews, calendar events, and resume version. |
| Enterprise Events | Add / view / edit / delete; filter by date (upcoming / past), organizer, type, and status; change status inline; registration deadline with a countdown. |
| Knowledge Library | Add / view / edit / delete; category tabs, search, reading-status filter, tags, related roles and skills; related internships and projects. |
| Experience Hub | Internships, Projects (with related knowledge), Reviews, Resume Library (with "used by" opportunities), Career Profile links. **Prepare for Publishing** builds a plain-text copy of a review with a confidentiality reminder — it never changes the original or posts anything. |
| Career Inbox | Quick add (Ctrl+Enter), types, optional link, archive / restore, search and type filter. |
| Career Calendar | Month grid + agenda; manual events with an optional opportunity link; opportunity deadlines, enterprise events, and registration deadlines appear automatically as read-only items; `.ics` export. |
| Settings | Help & Guide, first-use tips, Personal / Demo workspace, Demo reset, evaluation weights, JSON export, and validated JSON import. |

Other behaviour worth knowing:

- **Personal and Demo workspaces are separate.** Demo data is fictional; resetting it never touches Personal data.
- **Filters live in the URL**, so a filtered list can be bookmarked or refreshed.
- **Deleting a record never deletes other records** — references to it are cleared.
- **Corrupted stored data is never changed automatically**; the app offers a raw-data download and a double-confirmed reset.
- **Changes from another browser tab** are picked up and announced without discarding an open form.
- **External links** accept only `http` / `https` and open in a new tab with `rel="noopener noreferrer"`.

| Opportunities with Priority Scores | Evaluation breakdown |
|---|---|
| ![Opportunities list](docs/screenshots/opportunities.png) | ![Evaluation card](docs/screenshots/evaluation.png) |

| Enterprise Events | Career Calendar |
|---|---|
| ![Enterprise Events](docs/screenshots/events.png) | ![Career Calendar](docs/screenshots/calendar.png) |

| Career Inbox | Experience Hub — Reviews |
|---|---|
| ![Career Inbox](docs/screenshots/inbox.png) | ![Experience Hub reviews](docs/screenshots/experience.png) |

| Narrow screen |
|---|
| ![Dashboard on a narrow screen](docs/screenshots/mobile.png) |

_Screenshots use the fictional Demo workspace._

## Your data

- Personal records stay **only in this browser's LocalStorage**. Another browser, device, or a private window will not see them, and clearing site data deletes them.
- Use **Settings → Export Personal Data** regularly. Backups are named `career-hub-personal-YYYY-MM-DD.json`.
- Import replaces the Personal workspace only after the whole file passes validation; an invalid file leaves your data unchanged.
- Never commit backup files to a public repository (`.gitignore` already excludes `career-hub-personal-*.json`).

## Tech stack

- React + Vite (JavaScript)
- React Router (`BrowserRouter`; list filters in URL query parameters)
- Plain CSS with design tokens; icons from `lucide-react`
- LocalStorage through a single storage service
- Vitest (pure-logic unit tests), oxlint
- Deployment: Vercel

## Setup

Requirements: Node.js `^20.19.0 || >=22.12.0`, npm, Git.

```bash
npm install
npm run dev       # start the dev server (http://localhost:5173)
npm test          # run unit tests (Vitest)
npm run lint      # lint (oxlint)
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

> Windows PowerShell: if `npm` is blocked by the execution policy, use `npm.cmd` instead.

## Tests

Vitest covers the pure logic: date handling, validation and import, schema migration, workspace isolation, Demo seeding, reference cleanup, evaluation scores and weights, knowledge links, dashboard selectors, calendar derivation and deduplication, `.ics` serialization, inbox filters, and publishing copy. End-to-end data flows run against an in-memory storage:

- `src/test/acceptance.test.js` — V0.1 flows (CRUD, isolation, backup round trip, corrupted data).
- `src/test/upgrade.test.js` — V0.1 → V0.2 upgrade of stored data and backups.
- `src/test/v02Acceptance.test.js` — V0.2 flows: evaluation, links, enterprise events on the calendar, `.ics` export, Career Inbox, isolation of V0.2 data.

There is no UI test framework in the repository; UI flows were checked in a real browser before each release.

## Deployment (Vercel)

1. On Vercel, **Add New → Project** and import this GitHub repository.
2. Framework preset **Vite**; build command `npm run build`; output directory `dist` (Vercel detects these).
3. `vercel.json` rewrites every path to `index.html`, so deep links such as `/opportunities/<id>` survive a refresh.
4. No environment variables are needed.

## Project structure

```
src/
  components/   layout (shell, sidebar, top bar), ui (reusable controls), workspace (record dialogs)
  pages/        one folder per module: dashboard, opportunities, events, knowledge, experience, inbox,
                calendar, settings, help (pages other than Dashboard are loaded on demand)
  selectors/    pure functions for filtering, sorting, and derived data (unit-tested)
  data/         schema, validators, migrations, workspace operations, backup format, Demo data
  services/     storageService (the only LocalStorage access) and workspaceStore
  state/        WorkspaceProvider (React context)
  hooks/        form, save, dialog, and URL-state helpers
  utils/        dates, formatting, clipboard, form values, .ics serialization
  styles/       tokens, base, layout, components
docs/           PRD, user flow & data structure, UI spec & checklist, V0.2 spec & inventory, screenshots
```

## Documentation

Specifications live in [`docs/`](docs/):

1. [PRD](docs/01_PRD.md)
2. [User Flow & Data Structure](docs/02_User_Flow_and_Data_Structure.md)
3. [UI Spec & Development Checklist](docs/03_UI_Spec_and_Development_Checklist.md)
4. [V0.2 Product Spec (Traditional Chinese)](docs/04_V0.2_Product_Spec.md) — decisions D1–D18 in §9, backlog in §10.1
5. [V0.2 P0 Inventory (Traditional Chinese)](docs/05_V0.2_P0_Inventory.md)

## Known limitations (V0.2)

- Data lives only in the current browser's LocalStorage — no accounts, no cloud database, no cross-device sync. Export JSON backups regularly.
- LocalStorage size is limited by the browser (typically about 5 MB per site).
- No background reminders or notifications while the site is closed.
- The `.ics` file is a one-time export, not a live subscription; export again after changes. Times are exported as entered (local time, no time-zone conversion). Whether re-importing updates or duplicates items depends on the calendar app.
- Date fields use the browser's built-in date picker, so their format follows the browser's language (for example, a Chinese browser shows `yyyy/月/dd` next to the English interface).
- After a new version is deployed, a tab that was already open may show "This page could not be loaded" when opening another page; reloading fixes it and no data is lost.
- Two tabs editing the same record: the later save wins (the app announces outside changes but does not merge them).
- Opportunities, knowledge items, and events are entered manually — no scraping, job-board integrations, or AI services.
- Prepare for Publishing produces plain text only and never posts to external platforms.

## Roadmap

Candidates for the next versions (not commitments) are in the [V0.2 Product Spec §10](docs/04_V0.2_Product_Spec.md#10-後續版本方向非-v02-承諾):

- Event reflections recorded as Reviews and linked to an enterprise event.
- A coffee chat question bank, possibly together with networking notes.
- AI-assisted entry without scraping or paid APIs: Career Hub prepares a prompt, you run it in your own AI assistant, and paste the result back for review before anything is saved.
- An English / Traditional Chinese interface.
- Career Roadmap and assessments; trials of public sources for campus and company events.
