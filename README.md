# Career Hub

個人職涯管理平台 — a personal workspace for career opportunities, knowledge, experience records, goals, coffee chats, and career dates.

> Status: **V0.3** — see [What's new in V0.3](#whats-new-in-v03)

**Live demo:** https://career-hub-web-psi.vercel.app — open it and choose **Explore Demo** to try the app with fictional sample data.

![Dashboard](docs/screenshots/dashboard.png)

## Overview

Career Hub brings your career planning into one browser-based workspace, in **English or Traditional Chinese (繁體中文)**:

- **Opportunities** — collect jobs, internships, and programs; track application status; rate each one and get a **Priority Score**.
- **Enterprise Events** — company briefings, career fairs, company visits, and workshops, with registration deadlines.
- **Knowledge Library** — articles, industry research, role knowledge, and skill notes, linkable to your internships and projects.
- **Experience Hub** — internships, projects, interview/work reviews, resume versions, career profile links.
- **Coffee Chat** — a bilingual question bank and records of your informational interviews: questions, answers, reflections.
- **Career Inbox** — a quick place for ideas, questions, and resources to sort out later.
- **Career Roadmap** — career goals broken into milestones and actions, with progress.
- **Career Calendar** — everything with a date in one month view, exportable as an `.ics` file.
- **AI-assisted Import** — turn a job post, event page, or article into a record with the help of an AI chat you already use.

Career Hub runs entirely in the browser. Data is stored in LocalStorage; there is no login, cloud database, scraping, or paid API. Career Hub never calls an AI service itself.

## What's new in V0.3

- **English / Traditional Chinese interface** — switch in the top bar or Settings. The first visit follows the browser language (`zh-TW`, `zh-HK`, `zh-MO` and `zh-Hant` use Traditional Chinese; others use English). Dates and numbers follow the language. Switching never changes your data, and the preference is not part of JSON backups.
- **AI-assisted Import** — choose Opportunity, Enterprise Event, or Knowledge Item, paste a link and/or the page text, and Career Hub writes a prompt for you to copy into your own AI chat. Paste the JSON reply back; it is validated as a whole (an invalid reply is rejected with the reasons), opened in the usual form for review, and saved only when you confirm. Start from Quick Add, the Opportunities / Enterprise Events / Knowledge pages, or a Career Inbox item — the inbox item is kept.
- **Career Roadmap** — goals → milestones → actions, each with a status and date. Goal progress counts completed milestones. Reorder milestones and actions; deleting a goal or milestone also deletes what is under it (the confirmation shows how many). Goals can link to the Career Inbox items that inspired them.
- **Coffee Chat** — a question bank with built-in questions by topic in both languages, your own questions, search, topic filter, and favorites. Each chat records the person, date and optional time, chosen questions in your order, answers, a reflection, and follow-up actions. Built-in questions follow the interface language, also in past chats; your own questions keep your wording. Privacy reminders appear when you create chats and export data.
- **Dashboard** — new **Active Roadmap Goals** and **Upcoming Coffee Chats** cards.
- **Calendar and `.ics`** — dated coffee chats appear read-only on the calendar and in the `.ics` export (cancelled ones are left out unless included). The export includes who, when, and the meeting type — never questions, answers, or notes.
- **Help & Guide and first-use tips** cover AI-assisted Import, Career Roadmap, and Coffee Chat.
- **Upgrading from V0.2 (or V0.1)** is automatic: existing data is kept and the new sections start empty. Stored data is only rewritten in the new format after your next change. V0.2 backups can be imported. Export a backup first if you want to be extra safe.

| Career Roadmap | Coffee Chat |
|---|---|
| ![Goal details with milestones and actions](docs/screenshots/roadmap.png) | ![Coffee chat with questions and answers](docs/screenshots/coffee-chat.png) |

| AI-assisted Import | Traditional Chinese interface |
|---|---|
| ![AI-assisted Import dialog with a generated prompt](docs/screenshots/ai-import.png) | ![Dashboard in Traditional Chinese](docs/screenshots/dashboard-zh-TW.png) |

![Dashboard cards: Upcoming Coffee Chats and Active Roadmap Goals](docs/screenshots/dashboard-cards.png)

## Features

| Area | What you can do |
|---|---|
| Dashboard | Metrics, Overdue list, Top Priorities (by Priority Score), Upcoming Deadlines (next 14 days), Upcoming Events, Upcoming Coffee Chats, Active Roadmap Goals, Application Snapshot, recent knowledge and experiences, Career Inbox summary, Quick Add (including AI-assisted Import). All values are derived from your records. |
| Opportunities | Add / view / edit / delete; import with AI; status tabs, search, filters, sorting (including by score); evaluation with a per-dimension breakdown; linked reviews, calendar events, and resume version. |
| Enterprise Events | Add / view / edit / delete; import with AI; filter by date, organizer, type, and status; change status inline; registration deadline with a countdown. |
| Knowledge Library | Add / view / edit / delete; import with AI; category tabs, search, reading-status filter, tags, related roles and skills; related internships and projects. |
| Experience Hub | Internships, Projects (with related knowledge), Reviews, Resume Library (with "used by" opportunities), Career Profile links. **Prepare for Publishing** builds a plain-text copy of a review with a confidentiality reminder — it never changes the original or posts anything. |
| Coffee Chat | Chats list with search and status filter; chat details with question picker, chat-only questions, reordering, answers, reflection, follow-up actions; Question Bank with built-in and custom questions, topics, search, and favorites. |
| Career Inbox | Quick add (Ctrl+Enter), types, optional link, archive / restore, search and type filter, import an item with AI. |
| Career Roadmap | Goals list with status filter; goal details with progress, milestones, actions, reordering, inline status, and linked Career Inbox items. |
| Career Calendar | Month grid + agenda; manual events with an optional opportunity link; opportunity deadlines, enterprise events, registration deadlines, and coffee chats appear automatically as read-only items; `.ics` export. Roadmap action due dates are not added. |
| Settings | Language, Help & Guide, first-use tips, Personal / Demo workspace, Demo reset, evaluation weights, JSON export, and validated JSON import. |

Other behaviour worth knowing:

- **Personal and Demo workspaces are separate.** Demo data is fictional; resetting it never touches Personal data.
- **Filters live in the URL**, so a filtered list can be bookmarked or refreshed.
- **Deleting a record never deletes unrelated records** — references to it are cleared. Only a roadmap goal or milestone deletes the items under it, after confirmation.
- **Reordering does not change "last updated"** dates.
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

_Screenshots use the fictional Demo workspace. The Opportunities, Evaluation, Enterprise Events, Career Inbox, and Experience Hub screenshots are from V0.2; those pages now also have an **Import with AI** button where applicable._

## Your data and privacy

- Personal records stay **only in this browser's LocalStorage**. Another browser, device, or a private window will not see them, and clearing site data deletes them.
- Use **Settings → Export Personal Data** regularly. Backups are named `career-hub-personal-YYYY-MM-DD.json`.
- Import replaces the Personal workspace only after the whole file passes validation; an invalid file leaves your data unchanged.
- Never commit backup files to a public repository (`.gitignore` already excludes `career-hub-personal-*.json`).
- **Coffee chats can contain personal information about other people** (names, companies, answers). Record only what you need, and check a JSON backup or `.ics` file before sharing it. Demo chats are fictional.
- **AI-assisted Import sends nothing by itself.** Only the text you paste into your own AI chat is shared with it — leave out details you do not want to share. AI replies can be wrong: check deadlines, dates, and company details against the source before saving. The source link is kept on the record.

## Tech stack

- React + Vite (JavaScript)
- React Router (`BrowserRouter`; list filters in URL query parameters)
- Plain CSS with design tokens; icons from `lucide-react`
- A small built-in i18n layer (dictionaries per area in `src/i18n/dictionaries/{en,zh-TW}`); no i18n library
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

Vitest covers the pure logic (578 tests in 38 files): translation keys and placeholders in both languages, language preference, date and number formatting, validation and import, schema migration (V0.1 / V0.2 → V0.3), workspace isolation, Demo seeding, reference cleanup and cascade deletes, evaluation scores, knowledge links, roadmap progress and ordering, the coffee chat question bank and snapshots, AI import parsing and validation, dashboard selectors, calendar derivation and deduplication, `.ics` serialization, and inbox filters. End-to-end data flows run against an in-memory storage:

- `src/test/acceptance.test.js` — V0.1 flows (CRUD, isolation, backup round trip, corrupted data).
- `src/test/upgrade.test.js` — V0.1 / V0.2 → V0.3 upgrade of stored data and backups.
- `src/test/v02Acceptance.test.js` — V0.2 flows: evaluation, links, enterprise events on the calendar, `.ics` export, Career Inbox, isolation of V0.2 data.

Browser checks for V0.3 live in [`scripts/qa/v0.3/`](scripts/qa/v0.3/README.md): 28 end-to-end checks (backup round trip with V0.3 data, broken backups, isolation, language switching, error situations, phone width) that drive a real Chromium browser through the DevTools Protocol with Node built-ins only. They are not part of `npm test`; see that folder's README for requirements.

## Deployment (Vercel)

1. On Vercel, **Add New → Project** and import this GitHub repository.
2. Framework preset **Vite**; build command `npm run build`; output directory `dist` (Vercel detects these).
3. `vercel.json` rewrites every path to `index.html`, so deep links such as `/roadmap/<id>` survive a refresh.
4. No environment variables are needed. The build splits React and React Router into a separate `vendor-react` chunk (see `vite.config.js`).

## Project structure

```
src/
  components/   layout (shell, sidebar, top bar), ui (reusable controls), workspace (record dialogs), i18n
  pages/        one folder per module: dashboard, opportunities, events, knowledge, experience, coffeeChats,
                inbox, roadmap, calendar, aiImport, settings, help (pages other than Dashboard load on demand)
  selectors/    pure functions for filtering, sorting, and derived data (unit-tested)
  data/         schema, validators, migrations, workspace operations, backup format, Demo data, AI import
  config/       navigation, first-use tips, built-in coffee chat questions
  i18n/         translation function, language detection, dictionaries (en, zh-TW), bilingual Demo content
  services/     storageService (the only LocalStorage access) and workspaceStore
  state/        WorkspaceProvider (React context)
  hooks/        form, save, dialog, and URL-state helpers
  utils/        dates, formatting, clipboard, form values, .ics serialization
  styles/       tokens, base, layout, components
scripts/qa/     browser QA scripts (not part of npm test)
docs/           product specs, inventories, glossary, backlog, screenshots
```

## Documentation

Specifications live in [`docs/`](docs/):

1. [PRD](docs/01_PRD.md)
2. [User Flow & Data Structure](docs/02_User_Flow_and_Data_Structure.md)
3. [UI Spec & Development Checklist](docs/03_UI_Spec_and_Development_Checklist.md)
4. [V0.2 Product Spec (Traditional Chinese)](docs/04_V0.2_Product_Spec.md)
5. [V0.2 P0 Inventory (Traditional Chinese)](docs/05_V0.2_P0_Inventory.md)
6. [V0.3 Planning Handoff (Traditional Chinese)](docs/06_V0.3_Planning_Handoff.md)
7. [V0.3 Product Spec (Traditional Chinese)](docs/07_V0.3_Product_Spec.md) — decisions D1–D26 in §11, future versions in §10
8. [V0.3 P0 Inventory (Traditional Chinese)](docs/08_V0.3_P0_Inventory.md)
9. [V0.3 zh-TW Glossary](docs/09_V0.3_zh-TW_Glossary.md)
10. [V0.3 Deferred Items (Traditional Chinese)](docs/10_V0.3_Deferred_Items.md)

## Known limitations (V0.3)

- Data lives only in the current browser's LocalStorage — no accounts, no cloud database, no cross-device sync. Export JSON backups regularly.
- LocalStorage size is limited by the browser (typically about 5 MB per site).
- No background reminders or notifications while the site is closed.
- AI-assisted Import is manual: you run the prompt in your own AI chat and paste the reply back, one record at a time. Career Hub does not open links or read web pages itself.
- The `.ics` file is a one-time export, not a live subscription; export again after changes. Times are exported as entered (local time, no time-zone conversion). Whether re-importing updates or duplicates items depends on the calendar app.
- Date fields use the browser's built-in date picker, so their format follows the browser's language rather than the Career Hub language.
- Demo company names stay in English in both languages.
- Your own coffee chat questions and all your records are never translated automatically.
- After a new version is deployed, a tab that was already open may show "This page could not be loaded" when opening another page; reloading fixes it and no data is lost.
- Two tabs editing the same record: the later save wins (the app announces outside changes but does not merge them).
- Opportunities, knowledge items, and events are entered manually or through AI-assisted Import — no scraping or job-board integrations.
- Prepare for Publishing produces plain text only and never posts to external platforms.

## Roadmap

Candidates for the next versions (not commitments) are in the [V0.3 Product Spec §10](docs/07_V0.3_Product_Spec.md):

- Career Assessment (interests, work values, skills) with periodic reviews.
- Networking notes building on Coffee Chat feedback.
- Enterprise event reflections recorded as Reviews and linked to the event.
- Curated government career resources.
- Roadmap templates, reviews, and optional calendar integration.
- Loading only the active language's dictionary to reduce the first download.
