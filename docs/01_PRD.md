# Career Hub — Product Requirements Document

**Version:** 0.1  
**Spec revision:** 2026-12-08 (rev. 2) — V0.1 decisions applied (see §10 Decision Log)  
**Product type:** Personal career management web app  
**Primary users:** University students, graduate students, and early-career professionals

## 1. Product Overview

Career Hub is a personal workspace that brings together career opportunities, career knowledge, personal experience records, and career-related dates. It supports the journey from discovering an opportunity, preparing an application, and attending an interview to recording what was learned and organizing career assets.

### Core value areas
1. **Opportunities:** collect jobs, internships, programs, and track application progress.
2. **Knowledge Library:** save and organize articles, industry research, role information, skill notes, and career insights.
3. **Experience Hub:** record internships, projects, interview/work reviews, resume versions, and career profile links.
4. **Career Calendar:** manage application deadlines, interviews, events, workshops, and tasks.

## 2. Product Goals

- Reduce fragmentation of career information saved across websites, documents, and notes.
- Track opportunities and application progress in one place.
- Build a searchable personal career knowledge base.
- Turn internships, projects, and interviews into reusable career materials.
- Keep deadlines and career activities visible.
- Provide a useful public demo without exposing personal records.

## 3. Information Architecture

Main navigation:
- Dashboard
- Opportunities
- Knowledge Library
- Experience Hub
- Career Calendar
- Settings

### 3.1 Dashboard

Provide an at-a-glance view of:
- Saved opportunities.
- Active applications.
- Upcoming deadlines.
- Overdue opportunities: deadline has passed and status is not offered, rejected, withdrawn, or closed.
- Knowledge items.
- Recent knowledge records.
- Recent internships/projects.
- Quick-add actions.

Dashboard values are derived from the underlying collections and must not be stored as duplicate data.

### 3.2 Opportunities

**Job Board**
- Add, view, edit, and delete opportunities.
- Record company, position, opportunity type, source, original URL, location, work mode, description, requirements, posting date, and deadline.
- Search, filter, sort, and tag records.

**Application Tracking**
- Track a record through saved/researching/planned/preparing/applied/interviewing/offered/rejected/withdrawn/closed states.
- Record applied date, selected resume version, cover letter notes, and result.
- Link interviews and calendar events to the opportunity.
- Select a resume version for the application. Resume versions are managed only in Experience Hub → Resume Library (§3.4); the opportunity form only selects one.
- An opportunity's deadline is shown automatically on the Career Calendar and Dashboard as read-only derived data (no calendar event is created).

### 3.3 Knowledge Library

Support these categories:
- Articles.
- Industry Research.
- Role Knowledge.
- Skill Notes.
- Career Insights.

Each item can contain title, URL, source, author, category, related roles, related skills, reading status, summary, key takeaways, personal notes, and tags.

V0.1 uses manual entry. Do not scrape full article content.

### 3.4 Experience Hub

Tabs:
- Internships: company, position, dates, responsibilities, tools, skills, problems, solutions, outcomes, reflection.
- Projects: name, category, dates, objective, personal role/contribution, methods, tools, skills, results, reflection, GitHub URL, Demo URL.
- Reviews: interview and work reviews, including original notes and optional publishing metadata.
- Resume Library: the single place to manage resume versions — version name, target role, last revised date, file name or external file link, and notes. V0.1 does not require file upload or document preview.
- Career Profile: portfolio, GitHub, LinkedIn, personal website, certificates, and other career links.

**Prepare for Publishing (V0.1 minimal version)** — for external sharing of a review, V0.1:
- Generates a plain-text copy suitable for external sharing from the saved review.
- Shows a reminder to remove confidential company information, client data, and non-public information.
- Provides a Copy button for manual publication.
- Records publish status, platform, external URL, and published date.
- Never modifies the original review, never posts automatically, and uses no AI API or external platform integration.

### 3.5 Career Calendar

Support manually created:
- Application deadlines.
- Interviews.
- Career events.
- Workshops.
- Personal tasks.
- Other events.

Events can optionally link to an opportunity. Opportunity deadlines are also displayed on the calendar as read-only derived items; a manually created deadline event for the same opportunity and date is shown instead of the derived item (no duplicates).

Event dates and times are stored as local calendar values (date `YYYY-MM-DD`, time `HH:mm`) to avoid timezone shifts.

V0.1 does not provide reliable background reminders or Google Calendar API synchronization.

### 3.6 Settings

- Export Personal workspace as JSON (always the Personal workspace, even while Demo is active).
- Import a JSON backup into the Personal workspace after full validation and confirmation.
- Switch Personal/Demo workspace.
- Reset Demo data without affecting Personal data.
- Explain LocalStorage limitations and recommend regular backups.

## 4. V0.1 MVP Scope

Must-have:
1. Responsive application shell and navigation.
2. Dashboard with derived summary metrics and recent/upcoming lists.
3. Opportunity CRUD, detail view, status, search, filters, sorting.
4. Resume version records (managed in Experience Hub) and selection from opportunities.
5. Knowledge item CRUD, detail view, search, filters, reading status, tags.
6. Internship and project CRUD.
7. Interview and work review CRUD, plus minimal Prepare for Publishing (§3.4).
8. Career Profile link management.
9. Calendar event CRUD and basic month/agenda view, including read-only opportunity deadlines.
10. Personal and Demo workspace separation.
11. JSON export and validated import/restore.
12. Public deployment and README.

## 5. Later Versions

### V0.2 — Experience improvements

> V0.2 scope is now defined in [04_V0.2_Product_Spec.md](04_V0.2_Product_Spec.md); where the two differ, that document applies. The list below is the original outline written during V0.1.

- Link knowledge items to roles and skills more deeply.
- Link experiences to skills.
- Richer publishing formats for interview/work reviews (templates, saved edited copies) beyond the V0.1 plain-text copy.
- Export calendar events as `.ics`.
- Improve dashboard statistics and deadline views.
- Add more convenient resume-to-application workflows.

### V0.3 — Automation and integrations
- Scrape selected public school/government sources after checking their terms and site rules.
- Add individually configured company Careers page tracking.
- Add supported event/opportunity ingestion.
- Consider Google Calendar API integration.
- Consider cloud database, accounts, and cross-device synchronization.
- Consider advanced analytics.

### Backlog (V0.2 or later, not scheduled)

| Feature | Priority | Target | Design direction | Match criteria |
|---|---|---|---|---|
| Potential Duplicate Opportunity Detection | Medium-low | V0.2 or later | Soft reminder only; never blocks adding the opportunity | Company, Position, Job URL, Location, Source, Posted date |

## 6. Out of Scope for V0.1

- Direct scraping of LinkedIn, Facebook, LINE, 104, or 1111.
- Unapproved bulk collection of job data.
- Automatic publishing to Interview.tw or other external services.
- In-app AI generation or chat requiring a paid AI API.
- User registration, login, or cloud synchronization.
- Reliable background notifications while the website is closed.
- Advanced chart dashboards or drag-and-drop scheduling.

## 7. Technical Direction

- Frontend: React + Vite + JavaScript.
- UI language: English. Code, variables, and data fields: English. Developer docs and README may mix Chinese and English.
- Styling: plain CSS with reusable CSS variables/components (no Tailwind in V0.1).
- Icons: `lucide-react`.
- Routing: React Router with `BrowserRouter`; list filters are kept in URL query parameters.
- Storage: LocalStorage through a dedicated storage service.
- Testing: Vitest for pure logic (dates, import validation, workspace isolation, dashboard metrics, reference cleanup). No UI test framework in V0.1.
- Version control: Git and GitHub.
- Deployment: Vercel, with an SPA rewrite so deep links and refreshes resolve to `index.html`.
- Future crawler jobs may use Python and GitHub Actions, but not as a V0.1 dependency.

No paid API is required for V0.1. Claude Pro/Claude Code is a development tool, not a runtime AI service for website visitors.

## 8. Data and Privacy Requirements

- Personal and Demo workspaces must use separate storage keys.
- Demo reset must never modify Personal data.
- Personal records remain in the visitor's browser in V0.1; the app must explain that another browser/device will not automatically share this data.
- Provide JSON backup/restore.
- Validate imported files completely before changing current data; a failed import must leave existing data unchanged.
- Confirm before replacing or deleting important data.
- Deleting a record never deletes other records; references to it are set to `null`.
- `updatedAt` means the time the user last deliberately changed a record; system actions (reference cleanup, import, Demo seeding) do not change it.
- Corrupted stored data is never modified automatically: the app offers to download the raw data or, after a second confirmation, reset that workspace.
- Changes made in another browser tab are picked up and announced without discarding unsaved form input (no full conflict resolution in V0.1).
- Imports with references to non-existent records are rejected entirely, with the failing record and field identified.
- External links accept only `http`/`https` URLs and open in a new tab with safe link attributes.
- Demo data is entirely fictional.
- Never commit personal records or secrets to the public repository.

## 9. Acceptance Criteria

V0.1 is releasable when:
- Each core collection supports create, read, update, and delete.
- Search, filters, and sorting work for relevant lists.
- Data persists after page refresh.
- Personal and Demo data are isolated.
- Demo reset does not affect Personal data.
- JSON export and import work; invalid JSON cannot damage existing records.
- Dashboard values reflect current source records.
- Opportunity deadlines appear on the calendar and dashboard without duplicates; overdue open opportunities appear in the Dashboard Overdue section.
- Corrupted stored data shows the data error screen and is untouched until a confirmed reset.
- Deleting a referenced record clears references without deleting other records.
- External links open safely.
- Desktop and mobile layouts are usable.
- Vitest unit tests for pure logic pass.
- Production build succeeds and the deployed Vercel site is tested (including refresh on a deep link).
- README explains setup, features, known limitations, and live demo URL.

## 10. Decision Log

| Date | Decision |
|---|---|
| 2026-12-08 | Deploy on Vercel; use `BrowserRouter` with SPA rewrite. |
| 2026-12-08 | UI language English; code and data fields English; docs/README may mix Chinese and English. |
| 2026-12-08 | Prepare for Publishing ships in V0.1 as a minimal plain-text copy + reminder + Copy + publish metadata. Richer formatting moves to V0.2. |
| 2026-12-08 | CalendarEvent uses `startDate`/`endDate` (`YYYY-MM-DD`), `startTime`/`endTime` (`HH:mm` or `null`), and `allDay`, not timestamps. |
| 2026-12-08 | Opportunity deadlines appear on the calendar and dashboard as read-only derived data, deduplicated against manual deadline events. |
| 2026-12-08 | Vitest is added for pure-logic unit tests. |
| 2026-12-08 | Dashboard metric definitions, opportunity status groups, delete-nullifies-references, workspace-root export format, TagInput/multiline array inputs adopted as specified in 02 §B. |
| 2026-12-08 | Resume Library is managed only in Experience Hub; opportunities only select a version. |
| 2026-12-08 | Export/import always target the Personal workspace. |
| 2026-12-08 (rev. 2) | Enum values are lowercase `snake_case`; UI shows readable labels. |
| 2026-12-08 (rev. 2) | `appliedAt` → `appliedDate`, `publishedAt` → `publishedDate`. |
| 2026-12-08 (rev. 2) | Review: `type`, `company`, `date` required; `position` optional; `round` (integer ≥ 1) and `format` apply to interview reviews only and are `null` for work reviews. |
| 2026-12-08 (rev. 2) | Import with dangling references is rejected entirely, naming the failing record and field. |
| 2026-12-08 (rev. 2) | `updatedAt` = user's last deliberate change; system reference cleanup does not change it. |
| 2026-12-08 (rev. 2) | Demo dates are computed relative to the seed/reset day once, then stored. |
| 2026-12-08 (rev. 2) | Cross-tab changes detected via `storage` event with a toast; unsaved forms are preserved; no full conflict resolution. |
| 2026-12-08 (rev. 2) | Corrupted data → error screen with Download Raw Data and double-confirmed Reset. |
| 2026-12-08 (rev. 2) | Prepare for Publishing panel labelled `Edits are not saved`. |
| 2026-12-08 (rev. 2) | Dashboard adds an Overdue section (open opportunities past deadline). |
| 2026-12-08 (rev. 2) | Native browser APIs first (UUID, clipboard), fallbacks second. |
| 2026-12-08 (rev. 2) | Project owner handles Vercel login, GitHub authorization, and repository creation; GitHub CLI is not required. |
