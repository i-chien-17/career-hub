# Career Hub

個人職涯管理平台 — a personal workspace for career opportunities, knowledge, contacts, interview preparation, goals, and career dates.

> Status: **V0.4** — see [What's new in V0.4](#whats-new-in-v04) and the [Changelog](CHANGELOG.md)

**Live demo:** https://career-hub-web-psi.vercel.app — open it and choose **Explore Demo** to try the app with fictional sample data.

![Dashboard](docs/screenshots/dashboard.png)

## Overview

Career Hub brings your career planning into one browser-based workspace, in **English or Traditional Chinese (繁體中文)**. The sidebar groups it by task:

- **Discover**
  - **Opportunities** — jobs, internships, and programs with application status and a **Priority Score**.
  - **Enterprise Events** — briefings, career fairs, company visits, workshops.
  - **Knowledge Library** — articles and notes, plus the **industries, companies, and roles** you are exploring.
  - **Resource Directory** — job platforms, learning and research links.
- **Connect**
  - **Contacts** — people you have met.
  - **Coffee Chat** — a bilingual question bank and records of your informational interviews.
- **Develop**
  - **Experience Hub** — internships, projects, reviews, resumes, profile links.
  - **Career Roadmap** — goals → milestones → actions, with weekly reviews.
  - **Interview Prep** — one workspace per interview.
- **Organize**
  - **Career Inbox** — a quick place for ideas to sort out later.
  - **Career Calendar** — everything with a date, exportable as `.ics`.

**AI helpers** write prompts for an AI chat you already use: they import a job post, event, or article as a record, plan a roadmap goal, or summarize and draft text. You choose what goes into each prompt and check the AI's answer before anything is saved.

Career Hub runs entirely in the browser. Data is stored in LocalStorage; there is no login, cloud database, scraping, or paid API. Career Hub never calls an AI service itself.

## What's new in V0.4

Full list: [CHANGELOG](CHANGELOG.md).

- **Knowledge Taxonomy**
  - Industries, Companies, and Roles have their own records and details pages in the Knowledge Library.
  - Articles, resources, opportunities, contacts, and coffee chats can link to them.
  - Opportunities keep their company and position text, and suggest a matching Company or Role.
- **Resource Directory** — useful links by category, with tags, notes, filters, and a duplicate-URL hint.
- **Contacts and Coffee Chat**
  - Contacts are linked to coffee chats; a chat keeps the name and company it recorded, even if the contact changes later.
  - Chats add general notes, key takeaways, and checkable follow-ups. A follow-up can become a Career Roadmap action.
- **Interview Prep**
  - Start from an opportunity.
  - Includes company and role research, questions with answer drafts, skill gaps, and a checklist.
  - Links to knowledge, experience, and coffee chats, and shows the opportunity's interview reviews.
- **Career Roadmap**
  - Actions get priority, start date, estimated hours, a checklist, links, and a **Blocked** status.
  - Goals get SMART fields and a **Backward** view.
  - **Weekly Reviews**: one per week.
- **AI Prompt Builder**
  - Five templates. You see and choose every data section before copying the prompt.
  - AI text can only be added after what you wrote, after a preview; it never replaces your text.
- **AI Roadmap Planning**
  - Paste the AI's plan back as JSON. It is checked as a whole: up to 10 milestones and 10 actions each.
  - Edit, delete, and reorder in a preview, then everything is created in one save.
- **Markdown export** — a knowledge article, internship, project, or coffee chat as Markdown. Preview first, then copy or download a `.md` file.
- **Feedback** — Help and Settings link to an external feedback form. **Copy Version Info** copies the version, language, and browser to your clipboard only.
- **Dashboard** — **Upcoming Interview Prep** and **This Week's Actions** cards.
- **Upgrading from V0.3 (or older)** is automatic:
  - Existing records and their dates are kept, and the new sections start empty.
  - Stored data is rewritten in the new format only after your next change.
  - V0.3 backups can be imported.

| Interview Prep | Coffee Chat with a contact |
|---|---|
| ![Interview preparation with research, questions, and checklist](docs/screenshots/interview-prep.png) | ![Coffee chat with contact, notes, takeaways, and follow-ups](docs/screenshots/coffee-chat.png) |

| AI Roadmap Planning preview | Markdown export |
|---|---|
| ![Review the plan before creating milestones and actions](docs/screenshots/ai-planning.png) | ![Markdown preview of a coffee chat with the third-party reminder](docs/screenshots/markdown-export.png) |

| Company details (Knowledge Taxonomy) | Resource Directory |
|---|---|
| ![Company page listing linked articles, resources, contacts, and opportunities](docs/screenshots/knowledge-company.png) | ![Resource Directory](docs/screenshots/resources.png) |

| Career Roadmap goal | Dashboard: Upcoming Interview Prep and This Week's Actions |
|---|---|
| ![Goal with SMART details, actions, priorities, and a blocked action](docs/screenshots/roadmap.png) | ![Dashboard cards](docs/screenshots/dashboard-cards.png) |

## Features

| Area | What you can do |
|---|---|
| Dashboard | Metrics, Overdue, Top Priorities, Upcoming Deadlines (14 days), Upcoming Events, Upcoming Coffee Chats, Upcoming Interview Prep, This Week's Actions, Active Roadmap Goals, Application Snapshot, recent knowledge and experiences, Career Inbox, Quick Add. Everything is derived from your records. |
| Opportunities | Add / view / edit / delete; import with AI; status tabs, search, filters, sorting by score; evaluation breakdown; link a Company and Role; linked reviews, calendar events, resume version, and interview preparations; Start Interview Prep. |
| Enterprise Events | Add / view / edit / delete; import with AI; filters; inline status; registration deadline countdown. |
| Knowledge Library | Articles with categories, reading status, tags, links to internships, projects, industries, companies, and roles; import with AI; Markdown export. Industries, Companies, and Roles tabs with details pages listing everything linked to them; "Create as Role" from a role keyword. |
| Resource Directory | Name, URL, category, tags, notes, links to industries, companies, and roles; category tabs, search, tag and taxonomy filters; duplicate-URL hint. |
| Contacts | Name, company (text or linked), job title, LinkedIn and other links, notes, tags; search and filters; details with their coffee chats. Create from a Career Inbox item. |
| Coffee Chat | Chats with a linked contact, company, role, and knowledge; question picker, answers, reflection, general notes, key takeaways, follow-ups (add one to the Roadmap); AI Summary; Markdown export. Question Bank with built-in and custom questions, topics, search, and favorites. |
| Experience Hub | Internships and Projects (with AI Resume Writing and Markdown export), Reviews, Resume Library, Career Profile links. **Prepare for Publishing** builds a plain-text copy of a review — it never changes the original or posts anything. |
| Career Roadmap | Goals (SMART, status filter, progress, Plan and Backward views, AI Planning), milestones and actions (priority, dates, estimated hours, checklist, links, Blocked), reordering, Weekly Reviews. |
| Interview Prep | Per-interview workspace: research, questions and answer drafts, skill gaps, checklist with progress, links, interview reviews; status counts, search, and filters; AI Interview Prep. |
| Career Inbox | Quick add (Ctrl+Enter), types, optional link, archive / restore, search; import an item with AI, create a contact, or analyze the inbox with AI. |
| Career Calendar | Month grid + agenda; manual events; opportunity deadlines, enterprise events, registration deadlines, and coffee chats appear automatically (read-only); `.ics` export. |
| Settings | Language, Help & Guide, feedback form and version info, first-use tips, Personal / Demo workspace, Demo reset, evaluation weights, JSON export and validated import. |

Other behaviour worth knowing:

- **Personal and Demo workspaces are separate.** Demo data is fictional; resetting it never touches Personal data.
- **Filters live in the URL**, so a filtered list can be bookmarked or refreshed.
- **Deleting a record never deletes unrelated records** — links to it are cleared, and the confirmation shows how many records lose a link. Only a roadmap goal or milestone deletes the items under it.
- **Same-name hints never block**: two companies or contacts may really share a name.
- **Reordering does not change "last updated"** dates.
- **Corrupted stored data is never changed automatically**; the app offers a raw-data download and a double-confirmed reset.
- **Changes from another browser tab** are picked up and announced without discarding an open form.
- **External links** accept only `http` / `https` and open in a new tab with `rel="noopener noreferrer"`.

| Opportunities with Priority Scores | Evaluation breakdown |
|---|---|
| ![Opportunities list](docs/screenshots/opportunities.png) | ![Evaluation card](docs/screenshots/evaluation.png) |

| Contacts | AI-assisted Import |
|---|---|
| ![Contacts list](docs/screenshots/contacts.png) | ![AI-assisted Import dialog with a generated prompt](docs/screenshots/ai-import.png) |

| Enterprise Events | Career Calendar |
|---|---|
| ![Enterprise Events](docs/screenshots/events.png) | ![Career Calendar](docs/screenshots/calendar.png) |

| Career Inbox | Experience Hub — Reviews |
|---|---|
| ![Career Inbox](docs/screenshots/inbox.png) | ![Experience Hub reviews](docs/screenshots/experience.png) |

| Traditional Chinese interface | Narrow screen |
|---|---|
| ![Dashboard in Traditional Chinese](docs/screenshots/dashboard-zh-TW.png) | ![Dashboard on a narrow screen](docs/screenshots/mobile.png) |

_All screenshots use the fictional Demo workspace._

## Your data and privacy

- Personal records stay **only in this browser's LocalStorage**. Another browser, device, or a private window will not see them, and clearing site data deletes them.
- Use **Settings → Export Personal Data** regularly. Backups are named `career-hub-personal-YYYY-MM-DD.json`.
- Import replaces the Personal workspace only after the whole file passes validation; an invalid file leaves your data unchanged.
- Never commit backup files to a public repository (`.gitignore` already excludes `career-hub-personal-*.json`).
- **Contacts and coffee chats contain information about other people** (names, companies, links, what you talked about). Record only what you need, and check a JSON backup, `.ics` file, or Markdown export before sharing it. A coffee chat's Markdown preview reminds you of this before you copy or download. Demo people are fictional.
- **The AI helpers send nothing by themselves.**
  - Before you copy a prompt you see every data section it contains, and you can untick sections.
  - Sections about other people, such as a contact's name, are unticked by default.
  - Only what you paste into your own AI chat is shared with it.
  - AI answers can be wrong: check them before saving. AI text is only ever added after your own text, never in place of it.
- **The feedback form is external** (Google Forms) and opens in a new tab. Career Hub attaches nothing to it automatically; Copy Version Info only copies the version, language, and browser to your clipboard.

## Tech stack

- React + Vite (JavaScript)
- React Router (`BrowserRouter`; list filters in URL query parameters)
- Plain CSS with design tokens; icons from `lucide-react`
- A small built-in i18n layer (dictionaries per area in `src/i18n/dictionaries/{en,zh-TW}`); no i18n library
- LocalStorage through a single storage service
- Vitest (pure-logic unit tests), oxlint
- Deployment: Vercel

No packages were added in V0.3 or V0.4.

## Setup

Requirements: Node.js `^20.19.0 || >=22.12.0`, npm, Git.

```bash
npm install
npm run dev       # start the dev server (http://localhost:5173)
npm test          # run unit tests (Vitest)
npm run lint      # lint (oxlint)
npm run build     # production build into dist/
npm run preview   # serve the production build locally (http://localhost:4173)
```

> Windows PowerShell: if `npm` is blocked by the execution policy, use `npm.cmd` instead.

## Developer guide

- **Data model** — [`docs/13_V0.4_Data_Architecture.md`](docs/13_V0.4_Data_Architecture.md) describes schema 4: 22 collections, fields, the 31 links between records, migrations, delete and import rules. In code, `src/data/schema.js` is the single source: `COLLECTIONS`, `FIELD_DEFINITIONS`, option lists, and `REFERENCES`.
- **Writes** — every change goes through the pure functions in `src/data/workspaceOps.js` (create, update, delete, reorder, batch create). They return a new workspace or errors; `WorkspaceProvider` then writes it once through `storageService`. A failed write leaves both memory and storage unchanged.
- **Links** — a link is stored on one side only (an id or a list of ids); the reverse lists are computed by selectors. Deleting a record clears links to it on the records that are kept (without changing their `updatedAt`); only roadmap goals and milestones delete what is under them.
- **Adding a field or collection** — add it to `schema.js` (and `REFERENCES` for links); a new collection also needs a migration step in `migrations.js` and a bump of `SCHEMA_VERSION`. Validation, import, export, and delete handling follow from the schema. Add labels to both dictionaries and Demo data in both languages.
- **Text** — all interface text comes from `t('area.key', params)` with English and Traditional Chinese dictionaries under `src/i18n/dictionaries/`; a test checks that both languages have the same keys and placeholders. Use straight quotes (`'`, `"`) in English text: the font stack falls back to Chinese fonts, which draw curly quotes full-width. Records the user writes are never translated.
- **AI prompts** — templates are code (`src/config/promptTemplates.js`); `src/data/promptBuilder.js` builds the prompt from the ticked data sections and `aiRoadmapPlan.js` checks a pasted plan. Nothing calls an AI service.
- **Pages** load on demand (except the Dashboard); keep new pages lazy-loaded in `src/App.jsx`.

## Tests

### Unit and integration tests (`npm test`)

Vitest: 785 tests in 48 files. They cover the pure logic:

- **Data model** — schema, validation, migrations V0.1 → V0.4, workspace operations (create, update, delete with link clearing, cascade, reorder, all-or-nothing batch create), backup round trip and refusal.
- **Feature logic** — every V0.4 link (delete → link cleared → the other record's `updatedAt` unchanged), `completedAt` transitions, Blocked only for actions, AI Roadmap Planning limits and types, prompt building, Markdown export and escaping.
- **Display and export** — selectors for every module, calendar and `.ics`, translation keys in both languages.

End-to-end data flows run against an in-memory storage in `src/test/`:

- `acceptance.test.js` — V0.1 flows: CRUD, isolation, backup, corrupted data.
- `v02Acceptance.test.js` — V0.2 flows.
- `upgrade.test.js` — upgrades from V0.1, V0.2, and V0.3, for stored data and for backups.

### Browser QA scripts

[`scripts/qa/v0.4/`](scripts/qa/v0.4/README.md) drives a real Chromium browser through the DevTools Protocol, with Node built-ins only. They are not part of `npm test`; see that folder's README.

- **Suites**: V0.3 regression and the V0.4 feature flows P2–P8, 194 checks in total.
- **Full-page sweep** (`p9`): every page in both languages at 1280px and 375px.
- **V0.3.0 → V0.4 upgrade test** (`upgrade.mjs`): runs both builds in one browser profile.

```bash
npm run build && npm run preview        # in one terminal
node scripts/qa/v0.4/run.mjs            # in another: all suites
```

`scripts/qa/v0.3/` keeps the V0.3 scripts as they were.

### Before a release

1. Run `npm test`, `npm run lint`, and `npm run build`.
2. Run all browser suites and the upgrade test.
3. Check the Vercel Preview deployment before merging to `main`.

## Deployment (Vercel)

1. On Vercel, **Add New → Project** and import this GitHub repository.
2. Framework preset **Vite**; build command `npm run build`; output directory `dist` (Vercel detects these).
3. `vercel.json` rewrites every path to `index.html`, so deep links such as `/interview-prep/<id>` survive a refresh.
4. No environment variables are needed. The feedback form address is set in `src/config/feedback.js`; when it is empty, the feedback entries are hidden.
5. Pushing a branch creates a Preview deployment; Production deploys from `main`.

## Project structure

```
src/
  components/   layout (shell, sidebar, top bar), ui (reusable controls), workspace (record dialogs), feedback, i18n
  pages/        one folder per module: dashboard, opportunities, events, knowledge (incl. industries, companies, roles),
                resources, contacts, coffeeChats, experience, roadmap, interviewPrep, inbox, calendar, settings, help,
                plus aiImport, aiPrompt, markdownExport (shared dialogs); pages other than Dashboard load on demand
  selectors/    pure functions for filtering, sorting, and derived data (unit-tested)
  data/         schema, validators, migrations, workspace operations, backup, Demo data, AI import,
                prompt building, AI plan checking, Markdown export
  config/       navigation, first-use tips, built-in coffee chat questions, prompt templates, feedback
  i18n/         translation function, language detection, dictionaries (en, zh-TW), bilingual Demo content
  services/     storageService (the only LocalStorage access) and workspaceStore
  state/        WorkspaceProvider (React context), toasts
  hooks/        form, save, dialog, and URL-state helpers
  utils/        dates, formatting, clipboard, downloads, form values, .ics serialization
  styles/       tokens, base, layout, components
scripts/qa/     browser QA scripts (v0.3, v0.4; not part of npm test)
docs/           product specs, inventories, data architecture, glossary, screenshots
```

## Documentation

- [CHANGELOG](CHANGELOG.md) — V0.1–V0.4

Specifications live in [`docs/`](docs/) (V0.2 onward in Traditional Chinese):

1. [PRD](docs/01_PRD.md)
2. [User Flow & Data Structure](docs/02_User_Flow_and_Data_Structure.md) — V0.4 appendix at the end
3. [UI Spec & Development Checklist](docs/03_UI_Spec_and_Development_Checklist.md) — V0.4 appendix at the end
4. [V0.2 Product Spec](docs/04_V0.2_Product_Spec.md)
5. [V0.2 P0 Inventory](docs/05_V0.2_P0_Inventory.md)
6. [V0.3 Planning Handoff](docs/06_V0.3_Planning_Handoff.md)
7. [V0.3 Product Spec](docs/07_V0.3_Product_Spec.md)
8. [V0.3 P0 Inventory](docs/08_V0.3_P0_Inventory.md)
9. [zh-TW Glossary](docs/09_V0.3_zh-TW_Glossary.md)
10. [V0.3 closing report and deferred items](docs/10_V0.3_Deferred_Items.md)
11. [V0.4 Product Spec](docs/11_V0.4_Product_Spec.md) — decision log in §16, deferred backlog in §13
12. [V0.4 P0 Inventory and decision record](docs/12_V0.4_P0_Inventory.md) — implementation and QA records in §8
13. [V0.4 Data Architecture](docs/13_V0.4_Data_Architecture.md)
14. [V0.4 closing report](docs/14_V0.4_Closing_Report.md) — release record, test results, known limitations

## Known limitations (V0.4)

- **Storage**
  - Data lives only in the current browser's LocalStorage: no accounts, no cloud database, no cross-device sync. Export JSON backups regularly.
  - LocalStorage size is limited by the browser, typically about 5 MB per site.
- **Reminders** — none while the site is closed.
- **AI helpers**
  - Manual: you run each prompt in your own AI chat and paste the reply back.
  - Career Hub does not open links or read web pages itself, and does not keep prompt or answer history.
  - AI answer quality depends on the AI you use.
- **Interview dates** — Interview Prep has no date of its own. The Dashboard uses the opportunity's next **Interview** event on the calendar.
- **Calendar**
  - Roadmap action due dates are not shown on the calendar.
  - The `.ics` file is a one-time export, not a live subscription, and times are exported as entered.
- **Markdown export**
  - One record at a time, for knowledge articles, internships, projects, and coffee chats only.
  - Linked records are not included.
- **Feedback form** — opens Google Forms. Whether you need a Google account depends on the form's settings.
- **Language**
  - Date fields use the browser's built-in date picker, so their format follows the browser language.
  - Demo company names stay in English in both languages; your own records are never translated.
- **First download** — both interface languages are loaded at once: about 225 KB gzip, 35 KB more than V0.3. Loading only the active language is on the backlog.
- **Two tabs editing the same record** — the later save wins. The app announces outside changes but does not merge them.
- **After a new version is deployed** — an already open tab may show "This page could not be loaded" when changing pages. Reloading fixes it, and no data is lost.
- **No scraping** — no scraping, job-board integrations, or automatic conversion of existing text into records.

## Roadmap

Candidates for later versions (not commitments) are in the [V0.4 Product Spec §13 Deferred Backlog](docs/11_V0.4_Product_Spec.md), for example:

- Industry and company research pages.
- A role skill map.
- Export bundles with linked records.
- Interview dates in Interview Prep linked to the calendar.
- Loading only the active language's dictionary.
