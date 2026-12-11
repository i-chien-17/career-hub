# Career Hub — User Flow & Data Structure

**Version:** 0.1  
**Spec revision:** 2026-12-08 (rev. 2) — V0.1 decisions applied (see PRD §10 Decision Log)

## Part A — User Flows

### A1. First visit and workspace selection
1. User opens Career Hub.
2. App reads the app meta key and checks whether a Personal workspace exists in the current browser.
3. If no Personal workspace exists and no workspace was previously selected, show a welcome state with `Create Personal Workspace` and `Explore Demo` actions.
4. User enters either Personal or Demo workspace.
   - `Create Personal Workspace` writes an empty workspace (B1) to the Personal key.
   - `Explore Demo` seeds the Demo key from the bundled sample dataset if the Demo key is missing. Sample dates are computed relative to the seed day and then stored (C4).
5. The active workspace is visibly identified in the top bar.
6. User can switch workspaces without merging records. The last active workspace is remembered in the app meta key (B1).

Requirements:
- Use separate LocalStorage keys for Personal and Demo.
- Resetting Demo must not alter Personal data.
- Do not require login in V0.1.

### A2. Add and track an opportunity
1. Open Opportunities.
2. Select Add Opportunity.
3. Enter company, position, category, and optional source/job details.
4. Save; the record appears in the opportunity list.
5. Search, filter, sort, use the status quick tabs, or open its detail view.
6. Update its status as it moves through researching, preparing, applied, and interview stages.
7. When applying, record applied date, resume version, and cover letter notes. The resume version is selected from the versions managed in Experience Hub → Resume Library; the opportunity form does not create or edit resume versions.
8. Add an interview review for each interview round and optionally link it to this opportunity.
9. Update the final result/status.

If the opportunity has a `deadline`, it automatically appears on the Career Calendar and in Dashboard Upcoming Deadlines as a read-only derived item (B13). No CalendarEvent is created.

### A3. Save and study knowledge
1. Open Knowledge Library.
2. Select Add Knowledge.
3. Enter title, category, URL/source, related roles/skills, and tags.
4. Set reading status to To Read, Reading, or Completed.
5. Add summary, key takeaways, and personal notes over time.
6. Search or filter by category, status, role, skill, and tags.

### A4. Record an internship or project
1. Open Experience Hub.
2. Select Internships or Projects tab.
3. Select Add Record.
4. Enter basic information and relevant dates.
5. Record responsibilities/contribution, tools, skills, problems, solutions, outcomes, and reflection.
6. Save and revisit later to update the record.

### A5. Record an interview/work review and prepare it for sharing
1. Open Experience Hub → Reviews.
2. Select Add Review and choose Interview or Work Review.
3. Enter company, position, date, and relevant details.
4. For an interview, record stage, round, format, process, and questions; optionally link an opportunity.
5. For a work review, record work period, work experience, highlights, reflection, and advice.
6. Save the original record.
7. Select Prepare for Publishing. The app generates a plain-text copy from the saved record (B7.1) and shows it in a separate panel together with a confidentiality reminder.
8. Review the copy and remove confidential company information, client data, and non-public information. Edits in this panel affect only the copy and are not saved back to the review.
9. Select Copy and publish manually on the external platform.
10. Return to Career Hub and record publish status, platform, external URL, and published date.

The publishing workflow must not overwrite the original notes, must not post automatically, and must not use any AI API or external platform integration.

### A6. Manage calendar events
1. Open Career Calendar.
2. Navigate month or view upcoming agenda.
3. Select Add Event or click a date in the calendar (the date is prefilled as `startDate`).
4. Enter title, type, start/end date, all-day toggle or start/end time, and optional location, URL, description, or linked opportunity.
5. Save; the event appears on the calendar and agenda.
6. Open an event to edit, complete, cancel, or delete it.

Opportunity deadlines are shown on the calendar as read-only derived items. Clicking one opens the opportunity detail view; it cannot be edited or deleted from the calendar.

V0.1 provides in-app date visibility only. It does not promise background notifications after the site is closed.

### A7. Backup and restore
Export and import always target the **Personal** workspace, regardless of which workspace is currently active.

Export:
1. Open Settings → Data Management.
2. Select Export Personal Data (disabled if no Personal workspace exists).
3. Download `career-hub-personal-YYYY-MM-DD.json`, containing the workspace root object (B1) including `schemaVersion`.

Import:
1. Open Settings → Data Management.
2. Select a JSON backup file.
3. Validate the whole file (B12.2) without writing anything.
4. Show a summary (schema version, `lastUpdatedAt`, record count per collection) and warn that current Personal data will be replaced.
5. On confirmation, replace Personal workspace data in a single write, then switch the active workspace to Personal.
6. If validation fails, the write fails, or the user cancels, keep existing data unchanged and show the reason.

### A8. Delete a record that other records reference
1. User selects Delete on an opportunity or resume version.
2. The confirmation dialog states how many records reference it (for example, "2 reviews and 1 calendar event are linked to this opportunity. The links will be removed; those records will be kept.").
3. On confirmation, the record is deleted and every reference to it is set to `null` (B11). Referencing records are never deleted.

## Part B — Data Structure

### B1. Root workspace object and storage keys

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

LocalStorage keys:
- Personal workspace: `career_hub_personal_v1`
- Demo workspace: `career_hub_demo_v1`
- App meta (not part of any workspace, never exported): `career_hub_meta_v1`

```js
// career_hub_meta_v1
{
  activeWorkspace: "personal", // "personal" | "demo" | null
  lastExportAt: null,          // ISO timestamp or null
  lastImportAt: null           // ISO timestamp or null
}
```

`lastUpdatedAt` is set whenever the workspace is successfully written.

### B2. Shared conventions

Every record:
- `id`: UUID string, unique within its collection. Generated with native `crypto.randomUUID()` when available, otherwise a fallback RFC 4122 v4 generator.
- `createdAt`: ISO 8601 timestamp (UTC, `toISOString()`), set once when the user creates the record.
- `updatedAt`: ISO 8601 timestamp (UTC). **Definition: the time the user last deliberately changed this record** (saving a form, changing status/reading status inline, saving publish metadata). System actions — reference cleanup (B11), import, Demo seeding/reset, migrations — never set `updatedAt`; imported and seeded records keep the values they carry.

Value formats:

| Kind | Format | Example | Used for |
|---|---|---|---|
| System timestamp | ISO 8601 UTC | `2026-12-07T12:00:00.000Z` | `createdAt`, `updatedAt`, `lastUpdatedAt`, meta timestamps |
| Calendar date | `YYYY-MM-DD` (local, no timezone) | `2026-12-20` | All user-entered dates |
| Time of day | `HH:mm` (24-hour, local, no timezone) | `14:30` | CalendarEvent times |

Rules:
- User-entered dates and times are wall-clock values and are never converted through a timezone. Never parse `YYYY-MM-DD` with `new Date("YYYY-MM-DD")` (it is read as UTC).
- "Today" is the browser's local calendar date, formatted as `YYYY-MM-DD`. Date comparisons use these strings or local-date helpers.
- Optional single values that are absent are `null`. Optional text inputs are trimmed; an empty result is stored as `null`.
- Absent arrays are `[]`. Array items are trimmed; empty items are removed.
- Enum values are lowercase `snake_case` strings. UI labels are mapped from these values.
- Every record of a collection stores the same set of fields (absent → `null` / `[]`), so the shape is predictable.

Array input conventions (UI):
- **TagInput** (type, press Enter or comma to add a chip): `tags`, `tools`, `skills`, `methods`, `relatedRoles`, `relatedSkills`.
- **Multiline text, one item per line**: `responsibilities`, `questions`, `keyTakeaways`.

### B3. Opportunity (`opportunities`)

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2 |
| `company` | string | Required |
| `position` | string | Required |
| `category` | enum | Required. `internship`, `full_time`, `part_time`, `program`, `other` |
| `source` | string \| null | e.g. "University career center" |
| `sourceUrl` | URL \| null | |
| `jobUrl` | URL \| null | |
| `location` | string \| null | |
| `workMode` | enum | `on_site`, `hybrid`, `remote`, `unknown`. Default `unknown` |
| `description` | string \| null | |
| `requirements` | string \| null | |
| `postedDate` | date \| null | |
| `deadline` | date \| null | Shown on calendar/dashboard as a derived item (B13) |
| `status` | enum | Default `saved`. See below |
| `appliedDate` | date \| null | |
| `resumeVersionId` | string \| null | Reference to ResumeVersion |
| `coverLetterNotes` | string \| null | |
| `result` | string \| null | Free-text outcome notes |
| `notes` | string \| null | |
| `tags` | string[] | |

Controlled status values:
`saved`, `researching`, `planned`, `preparing`, `applied`, `interviewing`, `offered`, `rejected`, `withdrawn`, `closed`.

Status groups (used by quick tabs and Dashboard):

| Group key | UI label | Statuses |
|---|---|---|
| `saved` | Saved | `saved`, `researching`, `planned` |
| `in_progress` | In Progress | `preparing`, `applied` |
| `interviewing` | Interviewing | `interviewing` |
| `completed` | Completed | `offered`, `rejected`, `withdrawn`, `closed` |
| `active` | Active applications | `preparing`, `applied`, `interviewing` (= In Progress ∪ Interviewing; used by Dashboard link, not a quick tab) |
| `open` | Not closed | every status except the `completed` group (used by Dashboard Overdue link, not a quick tab) |

Statuses in `completed` (`offered`, `rejected`, `withdrawn`, `closed`) are **terminal**.

### B4. KnowledgeItem (`knowledgeItems`)

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2 |
| `title` | string | Required |
| `category` | enum | Required. `article`, `industry_research`, `role_knowledge`, `skill_note`, `career_insight` |
| `url` | URL \| null | |
| `source` | string \| null | |
| `author` | string \| null | |
| `relatedRoles` | string[] | TagInput |
| `relatedSkills` | string[] | TagInput |
| `readStatus` | enum | `to_read`, `reading`, `completed`. Default `to_read` |
| `summary` | string \| null | |
| `keyTakeaways` | string[] | Multiline, one per line |
| `personalNotes` | string \| null | |
| `tags` | string[] | |

### B5. Internship (`internships`)

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2 |
| `company` | string | Required |
| `position` | string | Required |
| `startDate`, `endDate` | date \| null | `endDate` ≥ `startDate` when both set; `endDate` null = ongoing |
| `description` | string \| null | |
| `responsibilities` | string[] | Multiline, one per line |
| `tools`, `skills` | string[] | TagInput |
| `problems`, `solutions`, `outcomes`, `reflection` | string \| null | |
| `tags` | string[] | |

### B6. Project (`projects`)

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2 |
| `name` | string | Required |
| `category` | string \| null | Free text (e.g. "Course project") |
| `startDate`, `endDate` | date \| null | `endDate` ≥ `startDate` when both set |
| `objective`, `role`, `contribution` | string \| null | |
| `methods`, `tools`, `skills` | string[] | TagInput |
| `results`, `reflection` | string \| null | |
| `githubUrl`, `demoUrl` | URL \| null | |
| `tags` | string[] | |

### B7. Review (`reviews`)

One collection for interview and work reviews. Each interview round is a separate record with `type: "interview"`. Every record stores all fields below; fields that do not apply to its `type` are `null` / `[]`.

| Field | Type | Applies to | Notes |
|---|---|---|---|
| `id`, `createdAt`, `updatedAt` | | both | B2 |
| `type` | enum | both | Required. `interview`, `work` |
| `company` | string | both | Required |
| `position` | string \| null | both | |
| `date` | date | both | Required. Interview date, or the date the work review was written |
| `highlights` | string \| null | both | |
| `reflection` | string \| null | both | |
| `advice` | string \| null | both | |
| `tags` | string[] | both | |
| `opportunityId` | string \| null | interview | Reference to Opportunity |
| `stage` | string \| null | interview | Free text, e.g. "HR screen", "Technical" |
| `round` | integer \| null | interview | ≥ 1 |
| `format` | enum \| null | interview | `online`, `on_site`, `phone`, `other` |
| `process` | string \| null | interview | |
| `questions` | string[] | interview | Multiline, one per line |
| `workPeriod` | string \| null | work | Free text, e.g. "2025/07 – 2025/08" |
| `roleDescription` | string \| null | work | UI label: "Work Experience" |
| `publishStatus` | enum | both | `draft`, `ready`, `published`. Default `draft` |
| `publishPlatform` | string \| null | both | |
| `publishUrl` | URL \| null | both | |
| `publishedDate` | date \| null | both | |

`round` and `format` apply only to interview reviews; for `type: "work"` they (and all other interview-only fields) are always `null` / `[]`. Likewise `workPeriod` and `roleDescription` are always `null` for interview reviews. Validation rejects a record that violates this.

When `type` changes in the edit form, fields that no longer apply are reset to `null` / `[]` on save.

#### B7.1 Prepare for Publishing (plain-text copy)

- Generated on demand by a pure function from the saved review. **Not stored.**
- Includes only non-empty fields, in this order:
  - Interview: heading (`Interview Review — {company} · {position}`), Date, Stage / Round, Format, Process, Questions (numbered), Highlights, Reflection, Advice.
  - Work: heading (`Work Review — {company} · {position}`), Work Period, Work Experience, Highlights, Reflection, Advice.
- Never includes `tags`, `opportunityId`, publish fields, or system fields.
- The copy is shown in an editable text area; edits are not persisted. The original review is never modified by this workflow.
- Publish metadata (`publishStatus`, `publishPlatform`, `publishUrl`, `publishedDate`) is edited through the normal review update.

### B8. ResumeVersion (`resumeVersions`)

Managed **only** in Experience Hub → Resume Library. Opportunities reference it via `resumeVersionId`.

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2 |
| `name` | string | Required |
| `targetRole` | string \| null | |
| `updatedDate` | date \| null | User-entered date the resume file was last revised (UI label: "Resume Last Revised"). Distinct from system `updatedAt` |
| `fileName` | string \| null | |
| `externalUrl` | URL \| null | |
| `notes` | string \| null | |

### B9. ProfileItem (`profileItems`)

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2. UI "Updated" column uses `updatedAt` |
| `type` | enum | Required. `portfolio`, `github`, `linkedin`, `website`, `certificate`, `other` |
| `title` | string | Required |
| `url` | URL \| null | |
| `description` | string \| null | |

### B10. CalendarEvent (`calendarEvents`)

| Field | Type | Notes |
|---|---|---|
| `id`, `createdAt`, `updatedAt` | | B2 |
| `title` | string | Required |
| `type` | enum | Required. `deadline`, `interview`, `career_event`, `workshop`, `task`, `other` |
| `startDate` | date | Required |
| `endDate` | date \| null | `null` = same day as `startDate`. Must be ≥ `startDate` |
| `allDay` | boolean | Default `true` |
| `startTime` | `HH:mm` \| null | Must be `null` when `allDay` is true; required when `allDay` is false |
| `endTime` | `HH:mm` \| null | Must be `null` when `allDay` is true; optional otherwise. If the event ends on its start date, `endTime` must be ≥ `startTime` |
| `location` | string \| null | |
| `description` | string \| null | |
| `sourceUrl` | URL \| null | |
| `relatedOpportunityId` | string \| null | Reference to Opportunity |
| `status` | enum | `upcoming`, `completed`, `cancelled`. Default `upcoming` |

Multi-day events appear on every date from `startDate` to `endDate` in the month grid. Sorting key: `startDate`, then `startTime` (all-day before timed events).

### B11. Relationships and deletion

| Reference | Target | On target delete |
|---|---|---|
| `opportunity.resumeVersionId` | `resumeVersion.id` | Set to `null` |
| `review.opportunityId` (interview only) | `opportunity.id` | Set to `null` |
| `calendarEvent.relatedOpportunityId` | `opportunity.id` | Set to `null` |

- Deleting never cascades to referencing records.
- Reference cleanup is a system action: it does **not** change the referencing records' `updatedAt` (so "recently updated" lists are not disturbed).
- KnowledgeItem roles/skills and Internship/Project skills use string arrays in V0.1; do not create separate Skill or Role tables.

### B12. Validation

#### B12.1 Form/record validation
- Required strings must not be empty after trimming.
- Enum fields must hold one of the listed values.
- Dates must be valid `YYYY-MM-DD` calendar dates; times must be valid `HH:mm` (00:00–23:59).
- `endDate` must not be earlier than `startDate` (Internship, Project, CalendarEvent).
- CalendarEvent `allDay` / time rules in B10.
- URL fields: empty is allowed; otherwise must parse as an absolute URL with protocol `http:` or `https:`. Other protocols (e.g. `javascript:`) are rejected.
- Review: `round` must be an integer ≥ 1 or `null`; `format` must be a listed value or `null`; both must be `null` when `type` is `work` (B7).
- Every record must have a unique ID within its collection.
- Update `updatedAt` after every successful user edit.

#### B12.2 Import validation
Run on the parsed file before any write. Any failure rejects the whole import and leaves all stored data untouched.
1. File parses as JSON and the root is a plain object.
2. `schemaVersion` is a number the app supports (V0.1: exactly `1`). Higher or unknown versions are rejected as unsupported.
3. All eight collection keys exist and are arrays.
4. Every record passes B12.1, plus: `id` is a non-empty string, `createdAt`/`updatedAt` are valid ISO timestamps.
5. IDs are unique within each collection.
6. Every non-null reference (B11) points to an existing record in the same file. A dangling reference rejects the whole import; references are never silently cleared on import.
7. Missing optional fields are filled with defaults (`null` / `[]`); unknown fields are dropped.

Error reporting: each failure names the location, e.g. `reviews[3] (id: 9f2c…) · opportunityId: no opportunity with this id` or `calendarEvents[0] · startDate: invalid date "2026-13-01"`. Show up to 10 errors plus the total count.

The import summary (on success) lists the record count per collection.

### B13. Derived data (computed, never stored)

**Derived deadline items** — one per opportunity with a non-null `deadline`:

```js
{
  source: "opportunity",
  opportunityId: "…",
  date: "2026-12-20",            // opportunity.deadline
  title: "Company A · Data Intern",
  status: "preparing",           // opportunity.status
  isTerminal: false
}
```

**Deduplication** — a derived deadline item is hidden when a CalendarEvent exists with `type: "deadline"`, `status` ≠ `cancelled`, `relatedOpportunityId` equal to the opportunity's `id`, and `startDate` equal to the opportunity's `deadline`. The manual event is shown instead.

**Where they appear**
- Calendar month grid: all derived deadline items (terminal-status ones shown muted), read-only.
- Calendar Upcoming agenda: non-terminal derived items with `date` ≥ today, merged with non-cancelled events.
- Dashboard: see below.

**Dashboard metrics** (`today` = local date):

| Metric | Definition | Card link |
|---|---|---|
| Saved Opportunities | `opportunities.length` | `/opportunities` |
| Active Applications | opportunities with status in group `active` | `/opportunities?group=active` |
| Upcoming Deadlines | merged set of (a) non-terminal derived deadline items and (b) CalendarEvents with `type: "deadline"` and `status: "upcoming"`, after dedup, with date in `[today, today + 14 days]` inclusive | `/calendar` |
| Knowledge Items | `knowledgeItems.length` | `/knowledge` |

Dashboard lists:
- Upcoming Deadlines: the first 5 of the Upcoming Deadlines set, sorted by date ascending.
- Application Snapshot: up to 5 `active` opportunities, sorted by `updatedAt` descending.
- Overdue: opportunities with `deadline` < today and status in group `open` (i.e. excluding `offered`, `rejected`, `withdrawn`, `closed`). Sorted by `deadline` ascending (most overdue first); show up to 5 plus the total count; link `/opportunities?deadline=expired&group=open`. Only opportunities are included (manual events are not). Hidden when empty. A deadline equal to today is not overdue.
- Recent Knowledge: 3 most recent knowledge items by `createdAt`.
- Recent Experiences: 3 most recent internships or projects combined, by `updatedAt`.

## Part C — Architecture Notes

### C1. Persistence
- Page components must not call LocalStorage directly.
- Centralize persistence in `storageService.js`. It is the only module that reads or writes LocalStorage, catches write failures (quota, private mode), and reports them to the UI instead of failing silently.
- Keep data models, validation, derived-data selectors, and publishing-copy generation as pure functions independent from UI components.
- Use a migration/version strategy (`migrations.js`) for future schema changes; V0.1 supports only `schemaVersion: 1`.

### C2. Corrupted stored data
- If the active workspace's stored string cannot be parsed or fails validation on load, the app shows a data error screen instead of the workspace and **does not modify the stored string**.
- The screen offers exactly two actions: `Download Raw Data` (the stored string, unchanged) and `Reset This Workspace`.
- Reset requires a second, explicit confirmation. Only then is the key replaced (Personal → empty workspace; Demo → freshly generated sample data). Nothing is deleted automatically.

### C3. Changes from another tab
- Listen to the browser `storage` event for the Personal, Demo, and meta keys.
- When the active workspace key changes in another tab, reload it into memory and show a toast ("Data was updated in another tab").
- Open create/edit forms keep their unsaved input; the form shows a notice that the data changed elsewhere. Saving applies the form's values to that record (last write wins). If the record was deleted in the other tab, saving reports that it no longer exists.
- V0.1 does not implement full multi-tab conflict resolution.

### C4. Demo dataset
- The bundled sample dataset defines dates as offsets from a base day (e.g. "+5 days").
- When the Demo workspace is seeded or reset, offsets are resolved once against that day's local date, and the resulting `YYYY-MM-DD` values are stored. They are never recalculated on render or refresh.
- All sample content is fictional.

### C5. Browser API fallbacks
- Native API first, fallback second: `crypto.randomUUID()` → fallback UUID v4 generator; `navigator.clipboard.writeText()` → select-text-and-ask-user fallback. Fallbacks are needed for non-secure contexts (e.g. testing over `http://<LAN-IP>`).

### C6. Other
- Generate Dashboard figures, overdue items, and derived deadline items from the current workspace data (B13).
- Do not implement a separate `interviews` root collection in V0.1; interview rounds are `reviews` records with `type: "interview"`.
- Unit tests (Vitest) cover pure logic only: date helpers, import validation (including located error messages), Personal/Demo isolation, Demo date generation, dashboard metrics/overdue/deadline dedup, reference cleanup on delete (`updatedAt` unchanged).

---

## Appendix — V0.4 changes

This appendix lists the user flows that V0.4 adds or changes. The V0.4 data structure (schema 4: 22 collections, the 31 links between records, migration, delete and import rules) is described in [13_V0.4_Data_Architecture.md](13_V0.4_Data_Architecture.md), which replaces Part B wherever they differ. Requirements and decisions: [11_V0.4_Product_Spec.md](11_V0.4_Product_Spec.md), [12_V0.4_P0_Inventory.md](12_V0.4_P0_Inventory.md).

### V0.4-A1. Organize knowledge by industry, company, and role
1. Knowledge Library → Industries / Companies / Roles tab → add a record (name required; a company website must be a full `http(s)` URL).
2. A name that is already used shows a hint with a link to the existing record; saving is still allowed.
3. In an article form, pick existing industries, companies, and roles, or create one inline (an existing name is offered instead of a duplicate).
4. An article's role keyword without a Role record offers **Create as Role**: the role is created on Save and linked; the keyword text stays.
5. Each Industry / Company / Role page lists the articles, resources, contacts, coffee chats, and opportunities linked to it.

### V0.4-A2. Link an opportunity to a company and role
1. The opportunity keeps its company and position text.
2. When the text matches a Company or Role record, the form suggests linking it; nothing is linked automatically.
3. The opportunity page links to the Company and Role; their pages list the opportunity.

### V0.4-A3. Collect resources
1. Resource Directory → Add Resource: name, URL, and category are required; optional tags, notes, and links to industries, companies, and roles.
2. A URL that matches an existing resource (ignoring http/https, a leading `www.`, the host's case, a default port, a trailing slash, and the `#` part) shows a hint; saving is still allowed.
3. Filter by category tab, keyword, tag, or linked industry / company / role (kept in the URL).

### V0.4-A4. Record a contact and a coffee chat
1. Contacts → Add Contact (name required; LinkedIn and other links must be full URLs), or create one from a Career Inbox item.
2. In a coffee chat form, choose a contact: empty name, company, and job title fields are filled; a different existing name is only replaced if the user chooses.
3. The chat keeps its own name, company, and job title as recorded, even if the contact is later changed or deleted.
4. A chat without a contact offers **Create Contact** (prefilled) or **Link Existing**.
5. After the chat: general notes, key takeaways, and follow-ups (add, tick, reorder, remove).
6. **Add to Roadmap** on a follow-up creates a Roadmap action under a chosen milestone; the action records the chat it came from. Adding the same follow-up again warns that another action will be created.

### V0.4-A5. Prepare for an interview
1. From an opportunity page: **Start Interview Prep** (company, position, title, and the opportunity are prefilled), or from the Interview Prep page.
2. On the preparation page: status, company and role research, questions with answer drafts (reorder, remove after confirmation), skill gaps, and a checklist with progress.
3. Link knowledge articles, internships, projects, and coffee chats; the opportunity's interview reviews are listed, and **Add Interview Review** creates one linked to the opportunity.
4. Choosing another opportunity lists what would change; values are replaced only on request.
5. Deleting the opportunity keeps the preparation and its company and position text; only the link is cleared.

### V0.4-A6. Plan and review a career goal
1. Goal form: optional SMART fields (Time-bound is the target date). Actions: priority, start date, due date, estimated hours, checklist, links, and the extra **Blocked** status.
2. **Backward** view on a goal: from the target date back through milestones and actions, with dates that fall after their parent flagged. Editing happens in the Plan view.
3. Roadmap → Weekly Reviews: one review per week (any date picks that week's Monday). While writing, the week's completed, due, and blocked actions are listed for reference.

### V0.4-A7. Use an AI prompt
1. Open an AI button (AI Planning on a goal, AI Summary on a coffee chat, AI Interview Prep, AI Resume Writing on an internship or project, AI Inbox Analysis).
2. Review the data sections: each can be opened to read exactly what is included and unticked. Sections about other people are unticked by default.
3. **Generate Prompt**, edit if needed, **Copy Prompt**, and run it in your own AI chat.
4. Paste the answer back. Depending on the template: view and copy only; create a new Knowledge Article in the usual form; or append to a text field after a preview of the full result. Results are never written automatically and never replace existing text.

### V0.4-A8. Plan a goal with AI (AI Roadmap Planning)
1. AI Planning on a goal → copy the prompt → paste the AI's JSON plan back → **Check Plan**.
2. The whole plan is checked first; any problem (type, date, value, more than 10 milestones, 10 actions per milestone, or 100 actions) rejects it with the location, and nothing is saved.
3. Preview: edit, delete, and reorder milestones and actions on screen; nothing is written yet. **Back to JSON** keeps the pasted JSON but discards preview edits.
4. **Confirm & Create** checks the preview again and creates everything in one save, after the goal's existing milestones, all as Not Started. A failed save keeps nothing and keeps the preview.

### V0.4-A9. Export one record as Markdown
1. On a knowledge article, coffee chat, internship, or project: **Export Markdown**.
2. The preview shows exactly what will be copied or downloaded (the record's own fields only). Coffee chats show a reminder about other people's information.
3. **Copy Markdown** or **Download .md**. The record is not changed.

### V0.4-A10. Send feedback
1. Help or Settings → **Open Feedback Form**: the external form opens in a new tab; Career Hub stays open.
2. **Copy Version Info** copies the version, interface language, and browser to the clipboard only.

### V0.4-A11. Upgrade from V0.3
- Opening V0.4 upgrades V0.3 (and older) data in memory; the stored data is rewritten as schema 4 only after the next change. Existing records and their `updatedAt` are unchanged; new collections start empty.
- V0.3 backups can be imported; a V0.4 backup with a link to a missing record is rejected as a whole.
