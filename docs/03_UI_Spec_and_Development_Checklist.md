# Career Hub — UI Structure & Development Checklist

**Version:** 0.1  
**Scope:** V0.1 MVP  
**Platform:** Responsive web app, desktop-first  
**UI language:** English (all labels, messages, and demo data)  
**Spec revision:** 2026-12-08 (rev. 2) — V0.1 decisions applied (see PRD §10 Decision Log)

Field names, enum values, validation rules, and derived-data definitions referenced below are defined in `02_User_Flow_and_Data_Structure.md` Part B, which is authoritative for data.

---

## 1. UI Design Direction

### 1.1 Product experience

Career Hub should feel like a calm, organized personal workspace: professional enough for career management, but approachable rather than resembling a corporate HR system.

Design priorities:
- Clear information hierarchy and predictable navigation.
- Fast access to common actions such as adding an opportunity or recording an experience.
- Dense information should remain easy to scan.
- Consistent forms, status labels, filters, and empty states across modules.
- Avoid decorative charts or animations that do not help users make decisions.

### 1.2 Visual defaults

These are initial design tokens. They can be adjusted after seeing the first running version.

| Token | Suggested value | Usage |
|---|---|---|
| App background | `#F6F7F9` | Main page background |
| Surface | `#FFFFFF` | Cards, tables, dialogs |
| Sidebar | `#1D3342` | Main navigation |
| Primary | `#397D78` | Primary actions, selected states |
| Accent | `#E7B66A` | Highlights and due-soon indicators |
| Main text | `#202B35` | Headings and body text |
| Secondary text | `#6B7280` | Hints and metadata |
| Border | `#E5E9ED` | Dividers and input borders |
| Danger | `#C65B5B` | Delete and destructive actions |

Typography: the UI is English, but user-entered content may be Traditional Chinese, so use a clean sans-serif stack with Traditional Chinese support, such as `Inter`, `Noto Sans TC`, `Microsoft JhengHei`, `PingFang TC`, and `sans-serif` fallbacks.

Component styling:
- Cards: white surface, 12–16px radius, subtle border and restrained shadow.
- Buttons: clear primary, secondary, and danger variants.
- Inputs: consistent height, visible focus state, clear labels and validation messages.
- Status badges: soft background with readable text; do not rely on color alone.
- Icons: use one consistent icon set (for example, `lucide-react`) rather than mixing styles.
- Motion: brief, subtle transitions only; respect reduced-motion preferences.

### 1.3 Layout defaults

Desktop:
- Fixed left sidebar: approximately 240px wide.
- Top bar: approximately 64px high.
- Main content: flexible width, maximum content width around 1440px.
- Main content padding: approximately 28–32px.

Mobile:
- Sidebar becomes a slide-out navigation drawer opened by a menu button.
- Main content uses 16px side padding.
- Tables become horizontally scrollable or transform into compact cards where that is clearer.
- Forms use a single-column layout.

---

## 2. Global App Shell

### 2.1 Sidebar navigation

Order:
1. Career Hub logo / product name
2. Dashboard
3. Opportunities
4. Knowledge Library
5. Experience Hub
6. Career Calendar
7. Settings (anchored near the bottom)

> V0.2 update: the sidebar is grouped (Dashboard; Job Search; Growth; Planning) — see 04_V0.2_Product_Spec §9.2 D18.
>
> V0.4 update: the sidebar is regrouped as Discover / Connect / Develop / Organize — see the V0.4 appendix at the end of this document.

The current page should have a clear selected state. Each navigation item should have a consistent icon and text label.

### 2.2 Top bar

Show:
- Current page title or breadcrumb.
- Workspace switcher: `Personal` / `Demo`. If no Personal workspace exists yet, selecting `Personal` offers `Create Personal Workspace`.
- Optional page-level quick action where appropriate.

Do not add a fake user avatar, notification bell, or account menu in V0.1 because there is no authentication system.

### 2.3 Shared interaction patterns

Use the same patterns across all modules:
- `Add` button in the page header.
- Search and filter toolbar above the data list.
- Consistent table/card row actions: View, Edit, Delete.
- Create/edit forms in a modal or side panel for short records.
- Long-form records may use a dedicated detail page or a larger scrollable panel.
- Destructive actions require a confirmation dialog.
- Successful actions show a small toast message.
- Empty results show a helpful empty state and an action to add the first record.
- Form validation appears beside the relevant field and at the top only when needed.
- Array fields use one of two inputs (02 §B2): `TagInput` chips for tags/tools/skills/methods/roles, or a multiline text area (one item per line) for responsibilities, questions, and key takeaways.
- Deleting a record that others reference shows how many linked records exist and that only the links will be removed (02 §A8).
- List filters, search text, sort, and quick tabs are stored in URL query parameters so links (e.g. from Dashboard cards) can open a filtered view.

### 2.4 Welcome state

Shown on first visit when no Personal workspace exists and no workspace has been selected (02 §A1): product name, one-sentence description, a note that data stays in this browser, and two actions — `Create Personal Workspace` and `Explore Demo`.

### 2.5 Data error screen

Shown instead of the workspace when the stored data for the active workspace cannot be parsed or validated (02 §C2). It shows a short explanation and two actions:
- `Download Raw Data` — saves the stored string exactly as found, as a `.txt`/`.json` file.
- `Reset This Workspace` — opens a second confirmation dialog stating that the stored data will be permanently replaced with an empty workspace (Personal) or fresh sample data (Demo). Nothing is deleted without this confirmation.

The user can still switch to the other workspace from the top bar.

### 2.6 Changes from another tab

When another browser tab writes to the active workspace (02 §C3), the app reloads the data and shows a toast: "Data was updated in another tab." If a create/edit form is open, its inputs are kept; a notice in the form says the data changed in another tab and saving will overwrite that record with the form's values. No full conflict resolution in V0.1.

---

## 3. Page Wireframes and Requirements

The layouts below are structural wireframes, not pixel-perfect designs.

## 3.1 Dashboard (`/`)

### Purpose
Give the user a quick view of current applications, upcoming deadlines, and recently updated career materials.

### Layout

```text
┌──────────────────────────────────────────────────────────────────┐
│ Sidebar │ Top bar: Dashboard                  [Personal / Demo]   │
│        ├─────────────────────────────────────────────────────────┤
│        │ Good morning / Welcome back                             │
│        │ A short sentence describing the workspace               │
│        │                                      [+ Quick Add]       │
│        │                                                         │
│        │ [Saved Opportunities] [Active Applications]             │
│        │ [Upcoming Deadlines]   [Knowledge Items]                  │
│        │                                                         │
│        │ ┌─────────────────────────┐ ┌─────────────────────────┐ │
│        │ │ Upcoming Deadlines      │ │ Application Snapshot    │ │
│        │ │ date / title / status   │ │ company / role / status  │ │
│        │ └─────────────────────────┘ └─────────────────────────┘ │
│        │                                                         │
│        │ ┌─────────────────────────────────────────────────────┐ │
│        │ │ Overdue (shown only when non-empty)                 │ │
│        │ │ deadline / company · position / status              │ │
│        │ └─────────────────────────────────────────────────────┘ │
│        │                                                         │
│        │ ┌─────────────────────────┐ ┌─────────────────────────┐ │
│        │ │ Recent Knowledge        │ │ Recent Experiences      │ │
│        │ │ title / category        │ │ internship / project    │ │
│        │ └─────────────────────────┘ └─────────────────────────┘ │
│        └─────────────────────────────────────────────────────────┘
└──────────────────────────────────────────────────────────────────┘
```

### Components
- Welcome header with a `Quick Add` action.
- Four summary cards:
  - Saved Opportunities.
  - Active Applications.
  - Upcoming Deadlines.
  - Knowledge Items.
- Upcoming Deadlines list: the nearest 5 items, merging opportunity deadlines (derived) and manual Deadline events without duplicates. Each row shows date, title, and its source (opportunity status badge or event).
- Application Snapshot: up to 5 most recently updated active applications.
- Overdue: opportunities whose deadline is before today and whose status is not Offered, Rejected, Withdrawn, or Closed. Shows up to 5 (oldest deadline first), the total count, and a "View all" link to `/opportunities?deadline=expired&group=open`. Rows use the accent/danger styling plus the word "Overdue" (not color alone). Hidden when empty.
- Recent Knowledge: show the latest 3 saved items.
- Recent Experiences: show the latest 3 updated internships or projects.

Exact metric definitions, time window (today to today + 14 days), overdue rule, and deduplication rules: 02 §B13.

### Behaviour
- Each card links to the relevant module with an appropriate filter applied (02 §B13 card links).
- Clicking a list item opens its detail view; a derived deadline opens the opportunity detail.
- `Quick Add` offers: Opportunity, Knowledge Item, Internship, Project, Review, Calendar Event.
- Dashboard metrics are calculated from the source collections; do not store duplicate KPI values.
- If there is no data, show empty states with links to create the first record.

## 3.2 Opportunities (`/opportunities`)

### Purpose
Collect opportunities and track each application from initial discovery to final result.

### Default view
Use a table/list view for V0.1. A Kanban board is not required for the first release.

```text
┌──────────────────────────────────────────────────────────────────┐
│ Opportunities                                  [+ Add Opportunity]│
│ Manage jobs, internships, and other career opportunities.        │
│                                                                  │
│ [Search company or role...] [Category ▾] [Status ▾] [Sort ▾]     │
│                                                                  │
│ Company      Position        Type       Status       Deadline    │
│ Company A    Data Intern      Intern     Preparing    12/20       │
│ Company B    Analyst          Full-time  Applied      12/24       │
│ Company C    Consulting Intern Intern    Interviewing 12/28       │
│                                                                  │
│ [All] [Saved] [In Progress] [Interviewing] [Completed]           │
└──────────────────────────────────────────────────────────────────┘
```

### List columns
- Company.
- Position.
- Category.
- Status.
- Deadline.
- Last updated.
- Row actions.

### Quick tabs (status groups)

| Tab | Statuses |
|---|---|
| All | all |
| Saved | Saved, Researching, Planned |
| In Progress | Preparing, Applied |
| Interviewing | Interviewing |
| Completed | Offered, Rejected, Withdrawn, Closed |

The Dashboard "Active Applications" card opens `/opportunities?group=active` (In Progress + Interviewing), shown as a removable "Active applications" filter chip rather than a tab.

### Filters and sorting
- Search by company, position, or notes.
- Filter by category and status.
- Deadline filter: All / Upcoming / Expired (`?deadline=upcoming|expired`), compared with the local date. The Dashboard Overdue "View all" link uses `deadline=expired` together with excluding Completed-group statuses (`?deadline=expired&group=open`, where `open` = all non-terminal statuses).
- Sort by deadline, created date, or updated date. Records without a deadline sort last.

### Add/edit form fields
Required:
- Company.
- Position.
- Category.

Optional:
- Source and source URL.
- Job URL.
- Location and work mode.
- Description and requirements.
- Posted date and deadline.
- Status and notes.

Application fields (shown in an Application section or after the status moves into an application stage):
- Applied date.
- Resume version: a select listing versions from Experience Hub → Resume Library, with a "None" option and a "Manage resume versions" link to `/experience?tab=resumes`. The form does not create or edit resume versions.
- Cover letter notes.
- Result.

Category options: Internship, Full-time, Part-time, Program, Other. Work mode options: On-site, Hybrid, Remote, Unknown.

### Detail view
Show:
- Company and position header with status badge.
- External job link.
- Job information and requirements.
- Application information.
- Related interview/work review records.
- Related calendar events.
- Edit and Delete actions. Delete shows how many reviews/events are linked (links are cleared, records kept).

### Status values
Use a controlled list:
- Saved
- Researching
- Planned
- Preparing
- Applied
- Interviewing
- Offered
- Rejected
- Withdrawn
- Closed

Do not let users create arbitrary status values in V0.1. Tags can provide flexible classification.

## 3.3 Knowledge Library (`/knowledge`)

### Purpose
Save career-related articles, industry research, role information, skill notes, and personal insights.

### Default view
Use a searchable list with category and reading-status filters. Each row/card should show title, category, source, date added, reading status, and tags.

```text
┌──────────────────────────────────────────────────────────────────┐
│ Knowledge Library                              [+ Add Knowledge] │
│ Build your personal career knowledge base.                       │
│                                                                  │
│ [Search title or notes...] [Category ▾] [Reading Status ▾]       │
│ [All] [Articles] [Industry] [Roles] [Skills] [Insights]           │
│                                                                  │
│ Title                         Category      Status      Added     │
│ How consulting teams work     Article       To Read     12/06     │
│ Taiwan fintech landscape      Industry      Reading     12/04     │
│ SQL window functions          Skill Note    Completed   11/29     │
└──────────────────────────────────────────────────────────────────┘
```

### Add/edit form fields
- Title (required).
- Category (required).
- URL.
- Source / author.
- Related roles.
- Related skills.
- Reading status.
- Summary.
- Key takeaways.
- Personal notes.
- Tags.

### Detail view
Show the source link prominently, followed by summary, key takeaways, notes, related roles/skills, and tags.

### Behaviour
- Opening an external URL should use a new browser tab and safe link attributes.
- Reading status can be changed directly from the list.
- Search should include title, source, summary, notes, and tags where practical.

## 3.4 Experience Hub (`/experience`)

### Purpose
Keep a structured record of internships, projects, interview/work reviews, and career assets.

### Page structure
Use tabs within Experience Hub; the active tab is kept in the URL (`?tab=`):
1. Internships (`internships`)
2. Projects (`projects`)
3. Reviews (`reviews`)
4. Resume Library (`resumes`)
5. Career Profile (`profile`)

### Internships tab
List columns/cards:
- Company and position.
- Internship period.
- Key tools/skills.
- Last updated.

Add/edit fields:
- Company and position (required).
- Start/end date.
- Description and responsibilities.
- Tools and skills.
- Problems and solutions.
- Outcomes and reflection.
- Tags.

### Projects tab
List columns/cards:
- Project name.
- Category.
- Period.
- Role.
- GitHub/Demo links.

Add/edit fields:
- Name (required).
- Category and dates.
- Objective.
- Personal role and contribution.
- Methods, tools, and skills.
- Results and reflection.
- GitHub URL and Demo URL.
- Tags.

### Reviews tab
Show both `Interview` and `Work Review` records, filterable by type, company, and date.

For an Interview review, support:
- Company and position.
- Related opportunity (optional).
- Interview date, stage, and round.
- Format (online/on-site/phone/other).
- Process and questions.
- Highlights and reflection.
- Publishing status, platform, and external URL.

For a Work Review, support:
- Company and position.
- Date (required) and work period (free text).
- Work experience (`roleDescription`) and highlights.
- Reflection and advice.
- Publishing status, platform, external URL, and published date.

Interview review also has Advice, Tags, and published date. Company, type, and date are required for both types.

#### Prepare for Publishing (V0.1 minimal)
Opened from a review's detail view. Shows, in a modal or side panel:
1. A confidentiality reminder banner: "Before sharing, remove confidential company information, client data, and any non-public information."
2. An editable text area pre-filled with the plain-text copy generated from the saved review (02 §B7.1), with a visible label `Edits are not saved` next to it.
3. A `Copy` button (toast "Copied to clipboard"). Uses the native Clipboard API first; if it is unavailable or fails, falls back to selecting the text and asking the user to press Ctrl/Cmd+C.
4. A short form for publish status, platform, external URL, and published date, saved to the review.

It must not modify the original review notes, must not post automatically, and must not call any AI or external service.

### Resume Library tab
This tab is the **only** place to create, edit, and delete resume versions. Opportunities only select one.

List resume versions with:
- Version name.
- Target role.
- Resume last revised date (`updatedDate`).
- File name or external file link.
- Notes.
- Number of opportunities using this version.

V0.1 does not require file upload or in-browser document preview. Deleting a version used by opportunities shows the count and clears those references.

### Career Profile tab
Manage links to:
- Portfolio.
- GitHub.
- LinkedIn.
- Personal website.
- Certificates.
- Other career assets.

Each item has a type, title, URL, description, and updated date.

## 3.5 Career Calendar (`/calendar`)

### Purpose
View application deadlines, interviews, career events, workshops, and personal career tasks together.

### Default view
Use a month calendar with a compact upcoming-agenda panel. Do not implement complex drag-and-drop scheduling in V0.1.

```text
┌──────────────────────────────────────────────────────────────────┐
│ Career Calendar                                  [+ Add Event]   │
│ [‹] [Today] [December 2026] [›]                                  │
│                                                                  │
│ ┌───────────────────────────────────────┐ ┌────────────────────┐ │
│ │ Month grid                            │ │ Upcoming           │ │
│ │ Sun Mon Tue Wed Thu Fri Sat           │ │ Dec 08 Workshop    │ │
│ │ ...                                   │ │ Dec 12 Deadline    │ │
│ │ Event chips on relevant dates         │ │ Dec 15 Interview   │ │
│ └───────────────────────────────────────┘ └────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

### Event types
- Application Deadline.
- Interview.
- Career Event.
- Workshop.
- Personal Task.
- Other.

### Add/edit form fields
- Title (required).
- Event type (required).
- Start date (required) and end date (optional; empty = same day).
- All-day toggle (default on).
- Start time (required when not all-day) and end time (optional), shown only when All-day is off.
- Location.
- Description.
- Source URL.
- Related opportunity (optional).
- Status (Upcoming / Completed / Cancelled).

Dates use `<input type="date">` and times `<input type="time">`; values are stored exactly as entered (`YYYY-MM-DD`, `HH:mm`) without timezone conversion (02 §B10).

### Opportunity deadlines (derived, read-only)
- Every opportunity with a deadline appears on its deadline date as a chip visually distinct from events (e.g. outlined chip with a flag icon and the label "Deadline").
- Terminal-status opportunities (Offered, Rejected, Withdrawn, Closed) are shown muted in the month grid and omitted from the agenda.
- Clicking the chip opens the opportunity detail view. It has no edit/delete actions on the calendar.
- If a manual Deadline event is linked to the same opportunity on the same date, only the manual event is shown (02 §B13).

### Behaviour
- Previous/next month and Today controls.
- Clicking a date can open the Add Event form with that date prefilled.
- Clicking an event opens its detail view.
- Multi-day events appear on each day they span.
- Upcoming agenda shows items from today onward, sorted by date then time (all-day first), and excludes cancelled events by default.
- On narrow screens, prioritize the agenda/list view over the full month grid.

## 3.6 Settings (`/settings`)

### Sections

**Data Management**
- Export and import always target the Personal workspace, even while Demo is active; the section states this clearly.
- Export Personal Data: downloads `career-hub-personal-YYYY-MM-DD.json` (workspace root object, 02 §B1). Disabled when no Personal workspace exists.
- Import JSON backup: validate the whole file first (02 §B12.2); show a summary with record counts per collection and a warning that current Personal data will be replaced; replace only after confirmation, then switch to Personal.
- Invalid files show the validation reason and change nothing.
- Show last export/import time (from the app meta key).

**Workspace and Demo**
- Switch between Personal and Demo workspaces.
- Reset Demo data to the original sample dataset.
- Clearly explain that resetting Demo does not affect Personal data.

**Privacy and Storage**
- Explain that V0.1 stores data in the current browser's LocalStorage.
- Explain that browser data clearing or changing devices may remove or make the data unavailable.
- Recommend regular JSON backups.

Do not add login, account settings, notification settings, or cloud sync in V0.1.

---

## 4. Shared Components Inventory

Create reusable components instead of duplicating markup across pages.

| Component | Responsibility |
|---|---|
| `AppLayout` | Sidebar, top bar, main content frame |
| `Sidebar` | Main navigation |
| `TopBar` | Page heading and workspace switcher |
| `PageHeader` | Title, description, primary action |
| `StatCard` | Dashboard metric |
| `SearchInput` | Consistent search control |
| `FilterSelect` | Category/status filter |
| `StatusBadge` | Consistent status display |
| `DataTable` or `RecordList` | Reusable data list |
| `EmptyState` | Helpful no-data/no-results state |
| `FormField` | Label, input, hint, validation |
| `Modal` / `Drawer` | Create/edit/detail container |
| `ConfirmDialog` | Destructive-action confirmation |
| `Toast` | Save/delete/import/export feedback |
| `TagList` | Display tags |
| `TagInput` | Edit string-array fields as chips (Enter/comma to add, × to remove) |
| `ExternalLink` | Safe external navigation: only `http`/`https`, `target="_blank"`, `rel="noopener noreferrer"`; renders plain text for invalid URLs |

Multiline list fields (responsibilities, questions, key takeaways) use a standard text area via `FormField`, converted to/from arrays one item per line; no separate component is needed.

Keep component APIs small and consistent. Do not build a generic framework that is more complicated than the pages require.

---

## 5. V0.1 Data Model Alignment

Use these root collections in the personal and demo workspace data object:

```js
{
  schemaVersion: 1,
  lastUpdatedAt: "2026-12-07T12:00:00.000Z",
  opportunities: [],
  knowledgeItems: [],
  internships: [],
  projects: [],
  reviews: [],
  resumeVersions: [],
  profileItems: [],
  calendarEvents: []
}
```

Important clarification for implementation:
- Do **not** create a separate `interviews` collection in V0.1.
- Store each interview-round record in `reviews` with `type: "interview"`.
- Store work reflections in `reviews` with `type: "work"`.
- An interview review can optionally link to an opportunity using `opportunityId`.
- A calendar event can optionally link to an opportunity using `relatedOpportunityId`.
- Calendar events use `startDate`/`endDate`/`startTime`/`endTime`/`allDay` (no timestamps).
- Opportunity deadlines on the calendar/dashboard are derived at render time and never stored as events.
- Resume versions live in `resumeVersions` and are edited only from the Resume Library tab.

This resolves the earlier ambiguity between the Interview Tracker and Reviews data structures while keeping the MVP relatively simple.

---

## 6. V0.1 Development Checklist

Each phase ends with a report: changed files, commands run, tests performed, known issues. The next phase starts only after confirmation.

### P0 — Environment and repository
- [ ] Confirm `node -v`, `npm.cmd -v` (PowerShell, if `npm` is blocked by execution policy), and `git --version` work.
- [ ] Confirm Node.js meets the current Vite requirement and that the npm registry is reachable (needed for P1 scaffolding).
- [ ] Confirm the working directory and `docs/` structure.
- [ ] `git init` locally; add a `.gitignore` suitable for a Vite/React project; add a README skeleton (overview, setup); make the initial commit.
- [ ] GitHub repository: **created or authorized by the project owner** (web UI or any method; GitHub CLI is not required). Connecting the remote and pushing happen after the owner provides the repository URL.

**Done when:** all commands print versions; the local repo has an initial commit with `docs/`, `.gitignore`, and README; actions required from the owner are reported.

### P1 — Project scaffold and app shell
- [ ] Create the React + Vite (JavaScript) project; install `react-router-dom`, `lucide-react`; add `vitest` as a dev dependency with an `npm test` script.
- [ ] Add `vercel.json` SPA rewrite.
- [ ] Set up `BrowserRouter` routes: `/`, `/opportunities`, `/opportunities/:id`, `/knowledge`, `/knowledge/:id`, `/experience`, `/calendar`, `/settings`, and a not-found page.
- [ ] Build `AppLayout`, `Sidebar`, `TopBar` (workspace switcher UI only), `PageHeader`.
- [ ] Add design tokens and base typography.

**Done when:** `npm run dev` serves all routes; the current nav item is highlighted; the mobile drawer opens and closes; `npm run build` and `npm test` (one placeholder test) succeed.

### P2 — Shared UI components
- [ ] Button, FormField, Modal (native `<dialog>`), ConfirmDialog, Toast, StatusBadge, TagList, TagInput, EmptyState, SearchInput, FilterSelect, RecordList, StatCard, ExternalLink.

**Done when:** a temporary preview page shows every component; dialogs work with keyboard (Tab, Esc); `ExternalLink` refuses non-`http(s)` URLs; the preview page is removed before P3 ends.

### P3 — Data layer and workspaces
- [ ] `schema.js` (enums, status groups, empty workspace, record defaults), `validators.js`, `migrations.js` (v1 only).
- [ ] Date helpers (local today, date/time parsing and comparison, no UTC parsing of `YYYY-MM-DD`).
- [ ] ID generator (native `crypto.randomUUID` first, fallback second).
- [ ] `storageService.js`: Personal/Demo/meta keys, safe read, write-failure reporting (02 Part C).
- [ ] Data error screen with Download Raw Data and confirmed Reset (§2.5, 02 §C2).
- [ ] Cross-tab `storage` event handling with toast; open forms keep their input (§2.6, 02 §C3).
- [ ] Workspace context with CRUD actions, `createdAt`/`updatedAt` (user edits only), reference cleanup on delete without touching `updatedAt` (02 §B11).
- [ ] Fictional Demo dataset covering all modules, with dates computed relative to the seed/reset day and then stored (02 §C4); Demo reset.
- [ ] Welcome state and workspace switching.
- [ ] Vitest: date helpers, record validation, Personal/Demo isolation, reference cleanup (`updatedAt` unchanged), Demo date generation.

**Done when:** no page/component references `localStorage`; data survives refresh; Personal JSON is byte-identical before and after Demo reset; first visit shows Welcome; a simulated write failure shows an error; corrupted stored data shows the error screen and is not modified until a confirmed reset; a write from a second tab shows the toast without clearing an open form; Demo dates do not change on re-render or refresh; tests pass.

### P4 — Opportunities and Resume Library
- [ ] Opportunities list, quick tabs, search/filter/sort in URL params, add/edit form (with application section), detail view (related reviews/events sections may be empty until P7/P8), delete with linked-record count.
- [ ] Experience Hub shell with tab routing; Resume Library tab CRUD; resume select in opportunity form.

**Done when:** flow A2 works end to end (except review linking); required/URL/date validation works; deleting a resume version clears `resumeVersionId` on its opportunities.

### P5 — Knowledge Library
- [ ] List, filters, search, inline reading-status change, add/edit form, detail view.

**Done when:** flow A3 works; search covers title, source, summary, notes, and tags.

### P6 — Experience Hub: internships, projects, profile
- [ ] Internships CRUD, Projects CRUD, Career Profile CRUD.

**Done when:** flow A4 works; `endDate` earlier than `startDate` cannot be saved; GitHub/Demo/profile links open safely.

### P7 — Reviews and Prepare for Publishing
- [ ] Review CRUD with type-specific fields and optional opportunity link; filters by type, company, date.
- [ ] Prepare for Publishing panel (02 §B7.1): plain-text copy, reminder, Copy, publish metadata.
- [ ] Opportunity detail lists linked reviews.
- [ ] Vitest: publishing-copy generation.

**Done when:** flow A5 works; the stored review is unchanged after preparing and copying; tests pass.

### P8 — Career Calendar
- [ ] Month grid (prev/next/Today), agenda, add (with date prefill), edit, delete, status update.
- [ ] Derived opportunity deadline chips with dedup (02 §B13).
- [ ] Opportunity detail lists linked events.
- [ ] Vitest: month-grid date generation, multi-day spans, deadline derivation and dedup.

**Done when:** flow A6 works; month and year boundaries render correctly; a deadline does not appear twice; all-day/timed validation works; tests pass.

### P9 — Dashboard
- [ ] Four metric cards with links, four lists, Overdue section, Quick Add, empty states.
- [ ] Vitest: metric definitions, 14-day window boundaries, overdue rule (yesterday = overdue, today = not; terminal statuses excluded).

**Done when:** after any change in another module, Dashboard values are correct on return; no KPI is stored; tests pass.

### P10 — Settings and data management
- [ ] Export Personal, import with full validation + summary + confirmation, Demo reset, last export/import time, storage/privacy explanation.
- [ ] Vitest: import validation (malformed JSON, unsupported version, missing collections, bad enums/dates/URLs, duplicate IDs, dangling references).

**Done when:** export → import round-trips to identical data; every invalid case is rejected with a message and leaves storage unchanged; tests pass.

### P11 — Quality assurance
- [ ] Test CRUD in every module; search, filters, sorting, empty states.
- [ ] Test refresh persistence; Personal/Demo isolation; Demo reset.
- [ ] Test export/re-import, malformed JSON, unsupported schema versions.
- [ ] Test date boundaries, overdue deadlines, deadline dedup.
- [ ] Test external links; mobile layout; keyboard navigation.
- [ ] Check the browser console for errors and warnings.
- [ ] Confirm no personal data or secrets are committed.

**Done when:** every item is checked or listed as a known issue; `npm test` and `npm run build` pass.

### P12 — Deployment and handoff
- [ ] Project owner logs in to Vercel and authorizes GitHub access, then imports the repository (owner action).
- [ ] Prepare and verify deployment settings (framework preset, build command, output directory, `vercel.json` rewrite).
- [ ] Test the deployed site, including refresh on deep links (e.g. `/opportunities/<id>`).
- [ ] README: features, setup, tests, live URL, screenshots, known limitations (browser-local storage, no cross-device sync, no background reminders).
- [ ] Tag the release `v0.1.0`.

**Done when:** the live site passes a smoke test of every module and the README is complete.

---

## 7. Development Order and Scope Guardrails

Implementation order follows §6 (P0 → P12).

Do not start V0.2 features until the V0.1 acceptance checklist is complete.

Explicitly defer:
- Multi-source job scraping.
- LinkedIn, Facebook, and LINE integrations.
- Automatic publishing to external review platforms.
- Richer publishing templates or saved edited publishing copies.
- Google Calendar API sync and `.ics` export.
- User accounts and cloud database.
- AI features requiring a paid API.
- Advanced analytics and chart dashboards.
- Drag-and-drop calendar scheduling.
- Kanban view for opportunities.

---

## 8. Claude Code Working Instructions

When implementation begins:
1. Read the PRD, User Flow, Data Structure, and this UI specification before changing files.
2. First explain the proposed implementation plan and identify any conflicts between documents.
3. Implement in small, testable phases; do not generate the entire product in one unreviewed pass.
4. After each phase, list changed files, commands run, tests performed, and known issues.
5. Do not add paid APIs, authentication, scraping, or deferred features unless explicitly requested.
6. Keep business logic and LocalStorage access out of page components; use the storage service.
7. Do not overwrite user data during Demo reset, import, or schema changes.
8. Ask before introducing a major dependency or changing the agreed data model.
9. Run `npm test` and `npm run build` before reporting a phase as done.

---

## Appendix — V0.4 changes

This appendix lists the UI changes in V0.4. Requirements: [11_V0.4_Product_Spec.md](11_V0.4_Product_Spec.md) (§4, §6); decisions: [12_V0.4_P0_Inventory.md](12_V0.4_P0_Inventory.md). Every screen is available in English and Traditional Chinese and works at 375px width.

### V0.4-1. Sidebar (replaces §2.1 and the V0.2 grouping)

| Group | Items |
|---|---|
| — | Dashboard |
| Discover | Opportunities, Enterprise Events, Knowledge Library, Resource Directory |
| Connect | Contacts, Coffee Chat |
| Develop | Experience Hub, Career Roadmap, Interview Prep |
| Organize | Career Inbox, Career Calendar |
| bottom | Settings |

- Industries, Companies, and Roles are tabs inside the Knowledge Library, not sidebar items.
- Spacing is compact so the whole list fits a 720px-high window. On lower windows the sidebar scrolls on its own. The list is not collapsible.
- Help and the feedback form are reached from Settings and Help, not from the sidebar.

### V0.4-2. New routes

| Route | Screen |
|---|---|
| `/knowledge/industries`, `/knowledge/companies`, `/knowledge/roles` | Taxonomy lists (tabs of the Knowledge Library) |
| `/knowledge/industries/:id` (and companies, roles) | Details page: fields plus lists of the records linked to it |
| `/resources`, `/resources/:id` | Resource Directory list (category tabs, search, tag and taxonomy filters) and details |
| `/contacts`, `/contacts/:id` | Contacts list and details (with the contact's coffee chats) |
| `/interview-prep`, `/interview-prep/:id` | Interview Prep list (status counts, search, filter) and preparation workspace |
| `/roadmap?tab=weekly` | Weekly Reviews tab of the Career Roadmap |

A missing record shows a "not found" state with a link back to its list, and an unknown path shows the Page Not Found screen.

### V0.4-3. Changes to existing screens

| Screen | Change |
|---|---|
| Dashboard | Two cards after Upcoming Coffee Chats: **Upcoming Interview Prep** (unfinished preparations, dated by the opportunity's next calendar interview) and **This Week's Actions** (overdue, due by Sunday, or blocked); max 5 rows each with a link to the full list |
| Opportunity details | Company / Role links; Interview Preparation section with **Start Interview Prep** |
| Knowledge article | Industry, company, and role chips; **Create as Role** for role keywords; **Export Markdown** |
| Coffee Chat details | Contact link or Create / Link Contact; company, role, and knowledge links; Notes and Reflection (general notes, key takeaways); follow-ups checklist with **Add to Roadmap**; **AI Summary**; **Export Markdown** |
| Experience Hub | Internship and project view dialogs: **AI Resume Writing** and **Export Markdown**. The view dialog closes first, then the new dialog opens; dialogs are never nested. |
| Career Roadmap | Goals / Weekly Reviews tabs; goal page: SMART section, Plan / Backward views, **AI Planning**; action rows: priority, start and due dates, hours, warnings, links, checklist toggle, Blocked badge |
| Career Inbox | **AI Inbox Analysis**; an item can create a contact |
| Settings | Feedback section: **Open Feedback Form** (new tab) and **Copy Version Info** |
| Help & Guide | Sections for every new module, the sidebar groups, AI helpers, Markdown export, and feedback |

### V0.4-4. New dialogs

| Dialog | Behaviour |
|---|---|
| AI prompt (5 templates) | Data sections with checkboxes and an expandable preview of each; Generate / Copy Prompt; editable prompt with an "outdated" notice after changes; answer area; result actions depend on the template |
| Append preview | Shows the field's full text after appending (current text first, then the AI answer); **Back** keeps the answer; no replace option |
| AI Planning → Review the plan | Editable milestones and actions with move up / down and delete; date hints; ignored-field list; counts in the footer; **Back to JSON** and **Confirm & Create** |
| Export as Markdown | Reminders (third-party information for coffee chats), read-only Markdown preview, file name; **Copy Markdown** and **Download .md** only here |
| Delete confirmation | Lists how many records lose a link, and for roadmap goals and milestones how many records are deleted with it |

Dialog footers wrap onto a second line on narrow screens.

### V0.4-5. Shared patterns

- **Same-name and duplicate hints** appear under the field with a link to the existing record and never block saving.
- **Link pickers** offer existing records and inline creation; picked records show as removable chips.
- **Checklists** (action steps, preparation checklist, coffee chat follow-ups) share one component: add, tick, reorder with keyboard-accessible move buttons, remove.
- **Text written in English uses straight quotes** (`'`, `"`): the font stack falls back to Chinese fonts, which draw curly quotes full-width.
