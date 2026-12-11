# Changelog

All notable changes to Career Hub. Each version keeps the previous versions' data: stored data and JSON backups from older versions are upgraded automatically.

Specifications and decision records for each version are in [`docs/`](docs/).

## [0.4.0] — 2026-12-12

Data schema 4. Specification: [`docs/11_V0.4_Product_Spec.md`](docs/11_V0.4_Product_Spec.md); data architecture: [`docs/13_V0.4_Data_Architecture.md`](docs/13_V0.4_Data_Architecture.md); closing report: [`docs/14_V0.4_Closing_Report.md`](docs/14_V0.4_Closing_Report.md).

### Added

- **Knowledge Taxonomy** — Industries, Companies, and Roles as their own records in tabs of the Knowledge Library, each with a details page listing everything linked to it. Knowledge articles link to any number of them. Opportunities keep their company and position text and can also link to a Company and a Role; matching names are suggested. Same-name records show a hint without blocking. A role keyword in an article can be turned into a Role ("Create as Role").
- **Resource Directory** — job platforms, learning, technical, career insight, industry research, and company research links, with tags, notes, links to industries, companies, and roles, search, filters, and a duplicate-URL hint.
- **Contacts** — people you met, with company (text or linked Company), job title, LinkedIn and other links, notes, and tags; a details page lists their coffee chats. A Career Inbox item can become a contact.
- **Coffee Chat enhancements** — link a chat to a contact (the name, company, and job title recorded for the chat stay as they were), company, role, and knowledge articles; general notes, key takeaways, and checkable, reorderable follow-ups. A follow-up can be added to the Career Roadmap as an action that records the chat it came from.
- **Interview Preparation** — a workspace per interview, started from an opportunity: company and role research, questions with answer drafts, skill gaps, a checklist, links to knowledge, experience, and coffee chats, and the opportunity's interview reviews.
- **Career Roadmap enhancements** — actions get priority, start date, estimated hours, a checklist, links to knowledge, experience, opportunities, and a coffee chat, and a new **Blocked** status (actions only). Goals get SMART fields. A **Backward** view works back from the target date. **Weekly Reviews** (one per week, Monday to Sunday) list what was completed and due that week for reference.
- **AI Prompt Builder** — five prompt templates (Roadmap Planning, Career Inbox Analysis, Coffee Chat Summary, Interview Preparation, Resume Writing). You see and choose which data sections go into the prompt before copying it to your own AI chat. Text results can only be appended to a field after a preview — never replacing what is there.
- **AI Roadmap Planning** — paste the AI's JSON plan back; it is checked as a whole (up to 10 milestones, 10 actions each, 100 actions in total), then shown in a preview where you can edit, delete, and reorder before everything is created in one save.
- **Markdown export** — knowledge articles, internships, projects, and coffee chats can be exported one at a time as Markdown: preview first, then copy or download a `.md` file. Coffee chats show a reminder about other people's information.
- **Feedback** — Help and Settings link to an external feedback form (opens in a new tab); Copy Version Info copies the version, language, and browser to the clipboard only.
- **Dashboard** — Upcoming Interview Prep and This Week's Actions cards.

### Changed

- Sidebar grouped by task: **Discover** (Opportunities, Enterprise Events, Knowledge Library, Resource Directory), **Connect** (Contacts, Coffee Chat), **Develop** (Experience Hub, Career Roadmap, Interview Prep), **Organize** (Career Inbox, Career Calendar); compact spacing so it fits a 720px-high window.
- Help & Guide covers every new module, the sidebar groups, Markdown export, and feedback.
- zh-TW: "On Hold" is shown as「暫緩」throughout.

### Upgrading

- V0.3 (and older) data is upgraded when the app opens; existing records and their "last updated" dates are unchanged, and the new sections start empty. Stored data is rewritten in the new format only after your next change. V0.3 backups can be imported.
- Older Demo data is replaced by the new sample data; Personal data is never rebuilt.
- Export a backup first if you want to be extra safe.

## [0.3.0] — 2026-12-11

Data schema 3. Specification: [`docs/07_V0.3_Product_Spec.md`](docs/07_V0.3_Product_Spec.md); closing report: [`docs/10_V0.3_Deferred_Items.md`](docs/10_V0.3_Deferred_Items.md).

### Added

- **English / Traditional Chinese interface** — switch in the top bar or Settings; the first visit follows the browser language. Dates and numbers follow the language; switching never changes data, and the preference is not part of backups.
- **AI-assisted Import** — for Opportunities, Enterprise Events, and Knowledge Items: Career Hub writes a prompt for your own AI chat; the pasted JSON reply is validated as a whole and opened in the usual form for review before saving. Also available from Quick Add and Career Inbox items.
- **Career Roadmap** — goals → milestones → actions with status, dates, progress, and reordering; deleting a goal or milestone also deletes what is under it, after confirmation. Goals can link to Career Inbox items.
- **Coffee Chat** — a bilingual built-in question bank plus your own questions, topics, search, and favorites; chat records with chosen questions, answers, a reflection, and follow-up actions; privacy reminders.
- **Dashboard** — Active Roadmap Goals and Upcoming Coffee Chats cards.
- **Calendar and `.ics`** — dated coffee chats appear read-only and in the export (who, when, and meeting type only).
- Help & Guide and first-use tips for the new modules.

## [0.2.0] — 2026-12-09

Data schema 2. Specification: [`docs/04_V0.2_Product_Spec.md`](docs/04_V0.2_Product_Spec.md).

### Added

- **Opportunity evaluation** — five 1–5 ratings and a Priority Score (20–100) with weights set in Settings.
- **Knowledge ↔ Experience links** — link knowledge items to internships and projects; both sides show the link.
- **Enterprise Events** — company briefings, career fairs, company visits, and workshops with status and registration deadlines; shown on the calendar automatically.
- **Calendar `.ics` export** — this month, next 30 days, or a custom range, deduplicated.
- **Career Inbox** — quick capture with types, archive and restore, search and filters.
- **Resume workflow** — create a resume version from the opportunity form; resumes list the opportunities that use them.
- **Dashboard** — Top Priorities by score, Upcoming Events, Career Inbox card; Quick Add for every record type.
- **Help & Guide** and dismissible first-use tips.

### Changed

- Grouped sidebar (Job Search, Growth, Planning).

## [0.1.0] — 2026-12-09

First release (MVP). Data schema 1. Specifications: [`docs/01_PRD.md`](docs/01_PRD.md), [`docs/02_User_Flow_and_Data_Structure.md`](docs/02_User_Flow_and_Data_Structure.md), [`docs/03_UI_Spec_and_Development_Checklist.md`](docs/03_UI_Spec_and_Development_Checklist.md).

### Added

- **Dashboard** — metrics, overdue list, upcoming deadlines, application snapshot, recent items, Quick Add.
- **Opportunities** — add, view, edit, delete; status tabs, search, filters, sorting; linked reviews, calendar events, and resume version.
- **Knowledge Library** — articles, industry research, role knowledge, skill notes, and career insights with reading status and tags.
- **Experience Hub** — internships, projects, interview and work reviews (with Prepare for Publishing, plain text only), resume versions, career profile links.
- **Career Calendar** — month grid and agenda; manual events; opportunity deadlines shown automatically.
- **Settings** — Personal and Demo workspaces, Demo reset, JSON export, and validated JSON import.
- Data stays in the browser's LocalStorage: no login, cloud database, scraping, or paid API.
