# Career Hub

個人職涯管理平台 — a personal workspace for career opportunities, knowledge, experience records, and career dates.

> Status: **V0.1** (MVP)

**Live demo:** https://career-hub-web-psi.vercel.app — open it and choose **Explore Demo** to try the app with fictional sample data.

![Dashboard](docs/screenshots/dashboard.png)

## Overview

Career Hub brings together four areas in one browser-based workspace:

- **Opportunities** — collect jobs, internships, and programs; track application status.
- **Knowledge Library** — save articles, industry research, role knowledge, skill notes, and career insights.
- **Experience Hub** — internships, projects, interview/work reviews, resume versions, career profile links.
- **Career Calendar** — deadlines, interviews, events, workshops, and tasks.

V0.1 runs entirely in the browser. Data is stored in LocalStorage; there is no login, cloud database, scraping, or paid API.

## Features (V0.1)

| Area | What you can do |
|---|---|
| Dashboard | Metrics (saved opportunities, active applications, upcoming deadlines, knowledge items), Overdue list, Upcoming Deadlines (next 14 days), Application Snapshot, recent knowledge and experiences, Quick Add. All values are derived from your records. |
| Opportunities | Add / view / edit / delete; status tabs, search, category / status / deadline filters, sorting; detail page with linked reviews and calendar events; select a resume version. |
| Knowledge Library | Add / view / edit / delete; category tabs, search, reading-status filter, tags, related roles and skills. |
| Experience Hub | Internships, Projects, Reviews (interview / work), Resume Library, Career Profile links. **Prepare for Publishing** builds a plain-text copy of a review with a confidentiality reminder and a Copy button — it never changes the original or posts anything. |
| Career Calendar | Month grid + agenda; manual events (deadline, interview, career event, workshop, task, other) with optional opportunity link. Opportunity deadlines appear automatically as read-only items, without duplicating a matching manual deadline event. |
| Settings | Switch Personal / Demo workspace, reset Demo, export the Personal workspace as JSON, import a backup after full validation and a side-by-side confirmation. |

Other behaviour worth knowing:

- **Personal and Demo workspaces are separate.** Demo data is fictional; resetting it never touches Personal data.
- **Filters live in the URL**, so a filtered list can be bookmarked or refreshed.
- **Deleting a record never deletes other records** — references to it are cleared.
- **Corrupted stored data is never changed automatically**; the app offers a raw-data download and a double-confirmed reset.
- **Changes from another browser tab** are picked up and announced without discarding an open form.
- **External links** accept only `http` / `https` and open in a new tab with `rel="noopener noreferrer"`.

| Opportunities | Career Calendar |
|---|---|
| ![Opportunities list](docs/screenshots/opportunities.png) | ![Career Calendar](docs/screenshots/calendar.png) |

| Experience Hub — Reviews | Narrow screen |
|---|---|
| ![Experience Hub reviews](docs/screenshots/experience.png) | ![Calendar on a narrow screen](docs/screenshots/mobile.png) |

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

Vitest covers the pure logic: date handling, validation and import, workspace isolation, Demo seeding, reference cleanup, dashboard metrics, calendar derivation and deduplication, filters and sorting, publishing copy, and end-to-end data flows against an in-memory storage (`src/test/acceptance.test.js`). V0.1 intentionally has no UI test framework.

## Deployment (Vercel)

1. On Vercel, **Add New → Project** and import this GitHub repository.
2. Framework preset **Vite**; build command `npm run build`; output directory `dist` (Vercel detects these).
3. `vercel.json` rewrites every path to `index.html`, so deep links such as `/opportunities/<id>` survive a refresh.
4. No environment variables are needed.

## Project structure

```
src/
  components/   layout (shell, sidebar, top bar), ui (reusable controls), workspace (record dialogs)
  pages/        one folder per module: dashboard, opportunities, knowledge, experience, calendar, settings
  selectors/    pure functions for filtering, sorting, and derived data (unit-tested)
  data/         schema, validators, migrations, workspace operations, backup format, Demo data
  services/     storageService (the only LocalStorage access) and workspaceStore
  state/        WorkspaceProvider (React context)
  hooks/        form, save, dialog, and URL-state helpers
  utils/        dates, formatting, clipboard, form values
  styles/       tokens, base, layout, components
docs/           PRD, user flow & data structure, UI spec & checklist, screenshots
```

## Documentation

Specifications live in [`docs/`](docs/):

1. [PRD](docs/01_PRD.md)
2. [User Flow & Data Structure](docs/02_User_Flow_and_Data_Structure.md)
3. [UI Spec & Development Checklist](docs/03_UI_Spec_and_Development_Checklist.md)
4. [V0.2 Product Spec (draft, Traditional Chinese)](docs/04_V0.2_Product_Spec.md)

## Known limitations (V0.1)

- Data lives only in the current browser's LocalStorage — no accounts, no cloud database, no cross-device sync. Export JSON backups regularly.
- LocalStorage size is limited by the browser (typically about 5 MB per site).
- No background reminders or notifications while the site is closed; no Google Calendar sync or `.ics` export.
- Two tabs editing the same record: the later save wins (the app announces outside changes but does not merge them).
- Opportunities, knowledge items, and events are entered manually — no scraping or job-board integrations.
- Prepare for Publishing produces plain text only and never posts to external platforms.

## Roadmap

V0.2 (in planning, see the [V0.2 Product Spec](docs/04_V0.2_Product_Spec.md)): opportunity evaluation scores with custom weights, Knowledge–Experience links, Enterprise Events, date-range `.ics` export, a simple Career Inbox, resume/opportunity workflow improvements, and a usage guide. Later directions and the backlog are in [PRD §5](docs/01_PRD.md#5-later-versions).
