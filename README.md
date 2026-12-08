# Career Hub

個人職涯管理平台 — a personal workspace for career opportunities, knowledge, experience records, and career dates.

> Status: **V0.1 in development** (P6 — Experience Hub: internships, projects, profile).

## Overview

Career Hub brings together four areas in one browser-based workspace:

- **Opportunities** — collect jobs, internships, and programs; track application status.
- **Knowledge Library** — save articles, industry research, role knowledge, skill notes, and career insights.
- **Experience Hub** — internships, projects, interview/work reviews, resume versions, career profile links.
- **Career Calendar** — deadlines, interviews, events, workshops, and tasks.

V0.1 runs entirely in the browser. Data is stored in LocalStorage; there is no login, cloud database, scraping, or paid API.

## Tech stack

- React + Vite (JavaScript)
- React Router (`BrowserRouter`)
- Plain CSS with design tokens
- Vitest (pure-logic unit tests)
- Deployment: Vercel

## Setup

Requirements: Node.js `^20.19.0 || >=22.12.0`, npm, Git.

```bash
npm install
npm run dev     # start the dev server
npm test        # run unit tests (Vitest)
npm run build   # production build
npm run lint    # lint (oxlint)
```

> Windows PowerShell: if `npm` is blocked by the execution policy, use `npm.cmd` instead.

## Documentation

Specifications live in [`docs/`](docs/):

1. [PRD](docs/01_PRD.md)
2. [User Flow & Data Structure](docs/02_User_Flow_and_Data_Structure.md)
3. [UI Spec & Development Checklist](docs/03_UI_Spec_and_Development_Checklist.md)

## Known limitations (V0.1)

- Data lives only in the current browser's LocalStorage — no cross-device sync. Export JSON backups regularly.
- No background reminders while the site is closed.

## Live demo

_TBD (added in P12)._
