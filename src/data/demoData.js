/**
 * Fictional Demo dataset (02 §C4). All companies, people, and URLs are invented;
 * URLs use example.com.
 *
 * Dates are written as day offsets and resolved ONCE against the seed/reset day
 * by buildDemoWorkspace(); the result is stored and never recalculated on render.
 *
 * The data deliberately covers later features: a manual deadline event that
 * duplicates an opportunity deadline (dedup), overdue open opportunities,
 * terminal statuses, multi-day and cancelled events, and every module.
 * V0.2 additions: complete and partial opportunity evaluations,
 * knowledge–experience links, Enterprise Events (incl. registration
 * deadlines, a cancelled and a past one), and Career Inbox items.
 * V0.3 additions: Career Roadmap goals (one with Milestones and Actions, one
 * without any Milestone, one on hold), Coffee Chats (completed with answers,
 * planned, cancelled) with built-in, custom, and chat-only questions, custom
 * questions, and favourite built-in questions. People are fictional.
 * V0.4 additions: Industries, Companies and Roles linked to articles and
 * opportunities — with one article role text not yet a Role (FR-KT-14) and one
 * opportunity whose company text matches a Company but is not linked (D2).
 */
import { getActiveLocale, translate } from '../i18n/index.js'
import { LOCALES } from '../i18n/locales.js'
import { addDays, getLocalToday } from '../utils/date.js'
import { createId as defaultCreateId } from '../utils/id.js'
import { COLLECTIONS, SCHEMA_VERSION, createDefaultSettings } from './schema.js'
import { normalizeRecord } from './validators.js'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Text comes from the locale's Demo pack (V0.3 P2): English is written here;
 * other languages override text fields by record key (src/i18n/demo/).
 * Structure, dates, statuses, ratings, and links are the same in every language.
 *
 * @param {{ today?: string, now?: Date, createId?: () => string, locale?: string }} [options]
 * @returns {object} a complete, valid workspace
 */
export function buildDemoWorkspace({
  now = new Date(),
  today = getLocalToday(now),
  createId = defaultCreateId,
  locale = getActiveLocale(),
} = {}) {
  const ids = new Map()
  const id = (key) => {
    if (!ids.has(key)) ids.set(key, createId())
    return ids.get(key)
  }
  const day = (offset) => addDays(today, offset)
  /** ISO timestamp `daysAgo` days before `now` (system fields). */
  const ts = (daysAgo) => new Date(now.getTime() - daysAgo * DAY_MS).toISOString()

  const template = buildTemplate({ id, day, ts })
  const localize = localizer(LOCALES[locale]?.demo)

  const settings = { ...createDefaultSettings(), favoriteBuiltinQuestionKeys: [...DEMO_FAVORITE_QUESTIONS] }
  const workspace = { schemaVersion: SCHEMA_VERSION, lastUpdatedAt: now.toISOString(), settings }
  for (const collection of COLLECTIONS) {
    workspace[collection] = (template[collection] ?? []).map(({ key, created, updated = created, ...fields }) => {
      const localized = localize(key, fields)
      if (localized.selectedQuestions) localized.selectedQuestions = snapshotQuestions(key, localized.selectedQuestions, id, locale)
      if (localized.followUps) localized.followUps = keyedChecklist(key, localized.followUps, id)
      if (localized.checklist) localized.checklist = keyedChecklist(key, localized.checklist, id)
      if (collection === 'interviewPreparations' && localized.questions) localized.questions = keyedQuestions(key, localized.questions, id)
      return normalizeRecord(collection, { id: id(key), createdAt: ts(created), updatedAt: ts(updated), ...localized })
    })
  }
  return workspace
}

/** Favourite built-in Coffee Chat questions in the Demo (settings.favoriteBuiltinQuestionKeys). */
const DEMO_FAVORITE_QUESTIONS = ['role.typical_day', 'advice.earlier']

/**
 * Coffee Chat questions as stored (08 §5.2): built-in ones get a text snapshot
 * in the Demo's language from the dictionary; custom and chat-only ones carry
 * their own (localized) text. Ids are stable per record and question key.
 */
function snapshotQuestions(recordKey, items, id, locale) {
  return items.map(({ key, builtinKey = null, text = null, answer = null }, index) => ({
    id: id(`${recordKey}:${key}`),
    builtinKey,
    text: builtinKey ? translate(locale, `builtinQuestions.${builtinKey}`) : text,
    answer,
    sortOrder: index,
  }))
}

/** Keyed checklist items ({ key, text, done }) as stored: stable ids, sortOrder by position (V0.4). */
function keyedChecklist(recordKey, items, id) {
  return items.map(({ key, text, done = false }, index) => ({ id: id(`${recordKey}:${key}`), text, done, sortOrder: index }))
}

/** Keyed interview questions ({ key, question, answerDraft }) as stored (V0.4 §4.4.2). */
function keyedQuestions(recordKey, items, id) {
  return items.map(({ key, question, answerDraft = null }, index) => ({ id: id(`${recordKey}:${key}`), question, answerDraft, sortOrder: index }))
}

/** Template record keys per collection, in record order (used to check Demo text packs). */
export function listDemoRecordKeys() {
  const template = buildTemplate({ id: (key) => key, day: () => '2000-01-01', ts: () => new Date(0).toISOString() })
  return Object.fromEntries(COLLECTIONS.map((collection) => [collection, (template[collection] ?? []).map(({ key }) => key)]))
}

/**
 * Applies a Demo text pack ({ records: { [key]: fields }, tags: { en: translated } }) to one record.
 * A list of keyed items (Coffee Chat questions) is overridden per item:
 * { selectedQuestions: { [itemKey]: { text, answer } } }.
 */
function localizer(pack) {
  if (!pack) return (key, fields) => fields
  const tagMap = pack.tags ?? {}
  return (key, fields) => {
    const overrides = pack.records?.[key] ?? {}
    const localized = { ...fields }
    for (const [field, value] of Object.entries(overrides)) {
      const base = fields[field]
      const keyedItems = Array.isArray(base) && base.every((item) => item && typeof item === 'object' && 'key' in item)
      localized[field] = keyedItems ? base.map((item) => ({ ...item, ...value[item.key] })) : value
    }
    if (Array.isArray(localized.tags)) localized.tags = localized.tags.map((tag) => tagMap[tag] ?? tag)
    return localized
  }
}

/**
 * Fictional evaluations (V0.2), merged into opportunities by key. Ratings are
 * interest, skill match, career value, working conditions, feasibility.
 * evaluatedAt is set only for complete evaluations (data-layer rule).
 */
function evaluation([interest, skillMatch, careerValue, workingConditions, feasibility], evaluatedDaysAgo, notes, ts) {
  const complete = [interest, skillMatch, careerValue, workingConditions, feasibility].every(Number.isInteger)
  return {
    interestRating: interest,
    skillMatchRating: skillMatch,
    careerValueRating: careerValue,
    workingConditionsRating: workingConditions,
    applicationFeasibilityRating: feasibility,
    evaluationNotes: notes,
    evaluatedAt: complete ? ts(evaluatedDaysAgo) : null,
  }
}

function buildTemplate({ id, day, ts }) {
  /** Monday of the week containing `date` (Weekly Reviews start on Monday). */
  const monday = (date) => {
    const [y, m, d] = date.split('-').map(Number)
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
    return addDays(date, weekday === 0 ? -6 : 1 - weekday)
  }
  const evaluations = {
    oppLumen: evaluation([5, 4, 4, 4, 4], 2, 'Strong data team; mentoring program mentioned in the interview.', ts),
    oppHarborview: evaluation([4, 3, 5, 3, 3], 4, 'Great learning curve; long hours expected.', ts),
    oppYuheng: evaluation([3, 4, 4, 5, 4], 6, 'Stable program with rotations; less hands-on analysis.', ts),
    oppTidewater: evaluation([4, 2, 4, 3, 2], 3, 'Interesting UX research work, but I lack research methods experience.', ts),
    oppNorthbeam: evaluation([3, 4, null, null, null], 0, 'Started rating; need to check the team first.', ts),
  }
  const withEvaluation = (opportunity) => ({ ...opportunity, ...evaluations[opportunity.key] })

  return {
    resumeVersions: [
      {
        key: 'resumeData',
        created: 60,
        updated: 9,
        name: 'Data Analyst Resume v3',
        targetRole: 'Data Analyst',
        updatedDate: day(-9),
        fileName: 'resume-data-analyst-v3.pdf',
        externalUrl: 'https://example.com/files/resume-data-analyst-v3',
        notes: 'Highlights SQL dashboards and the bike-share analysis project.',
      },
      {
        key: 'resumeConsulting',
        created: 40,
        updated: 20,
        name: 'Consulting Resume v1',
        targetRole: 'Business Analyst',
        updatedDate: day(-20),
        fileName: 'resume-consulting-v1.pdf',
        notes: 'Case-competition results first; one page.',
      },
    ],

    opportunities: [
      {
        key: 'oppLumen',
        created: 12,
        updated: 1,
        company: 'Lumen Data Co.',
        position: 'Data Analyst Intern',
        category: 'internship',
        source: 'University career center',
        jobUrl: 'https://example.com/jobs/lumen-data-analyst-intern',
        location: 'Taipei',
        workMode: 'hybrid',
        description: 'Taipei office of a global analytics company. Support the analytics team with weekly reporting and ad-hoc analysis.',
        requirements: 'SQL, spreadsheet skills, basic Python. Available 3 days a week.',
        postedDate: day(-14),
        deadline: day(5),
        status: 'preparing',
        resumeVersionId: id('resumeData'),
        coverLetterNotes: 'Mention the bike-share dashboard and the club data cleanup.',
        tags: ['data', 'sql', 'priority'],
        companyId: id('coLumen'),
        roleId: id('roleDataAnalyst'),
      },
      {
        key: 'oppHarborview',
        created: 30,
        updated: 2,
        company: 'Harborview Consulting',
        position: 'Business Analyst Intern',
        category: 'internship',
        description: 'Global strategy consulting firm, Taipei office. Interviews are in English.',
        source: 'Company careers page',
        jobUrl: 'https://example.com/careers/harborview-ba-intern',
        location: 'Taipei',
        workMode: 'on_site',
        requirements: 'Structured problem solving, Excel, presentation skills.',
        postedDate: day(-35),
        deadline: day(-10),
        status: 'interviewing',
        appliedDate: day(-14),
        resumeVersionId: id('resumeConsulting'),
        coverLetterNotes: 'Linked the case competition to their retail practice.',
        tags: ['consulting'],
        companyId: id('coHarborview'),
        roleId: id('roleBusinessAnalyst'),
      },
      {
        key: 'oppYuheng',
        created: 8,
        updated: 2,
        company: 'Yuheng Commercial Bank',
        position: 'Management Associate Program',
        category: 'program',
        source: 'Job fair',
        jobUrl: 'https://example.com/programs/yuheng-ma',
        location: 'Taipei / Hsinchu',
        workMode: 'on_site',
        description: 'Taiwanese bank. Two-year rotational program across retail banking, risk, and digital.',
        postedDate: day(-20),
        deadline: day(12),
        status: 'applied',
        appliedDate: day(-2),
        resumeVersionId: id('resumeConsulting'),
        tags: ['finance', 'rotational'],
      },
      {
        key: 'oppTidewater',
        created: 4,
        company: 'Tidewater Studio',
        position: 'UX Research Intern',
        category: 'internship',
        source: 'Friend referral',
        location: 'Remote',
        description: 'Overseas design studio with a fully remote, English-speaking team.',
        workMode: 'remote',
        deadline: day(25),
        status: 'researching',
        notes: 'Ask Amy (fictional contact) about the team culture before applying.',
        tags: ['ux'],
      },
      {
        key: 'oppNorthbeam',
        created: 20,
        updated: 15,
        company: 'Northbeam Health',
        position: 'Junior Data Analyst',
        category: 'full_time',
        description: 'International digital health company; Taichung data team.',
        source: 'Job board',
        jobUrl: 'https://example.com/jobs/northbeam-junior-analyst',
        location: 'Taichung',
        workMode: 'hybrid',
        deadline: day(-3),
        status: 'saved',
        notes: 'Missed the deadline? Check whether applications are still accepted.',
        tags: ['data', 'healthcare'],
      },
      {
        key: 'oppChangying',
        created: 50,
        updated: 18,
        company: 'Changying Logistics',
        position: 'Operations Intern',
        category: 'internship',
        location: 'Taoyuan',
        description: 'Taiwanese logistics group with an airport cargo hub.',
        deadline: day(-30),
        status: 'rejected',
        appliedDate: day(-40),
        result: 'Rejected after the on-site interview. Feedback: strengthen supply-chain examples.',
        tags: ['operations'],
      },
      {
        key: 'oppChengfeng',
        created: 70,
        updated: 25,
        company: 'Chengfeng Semiconductor',
        position: 'Sustainability Analyst (Part-time)',
        location: 'Hsinchu',
        description: 'Taiwanese chipmaker. Supports the ESG team with carbon-data reporting.',
        category: 'part_time',
        deadline: day(-45),
        status: 'offered',
        appliedDate: day(-55),
        result: 'Offer received; decision due next month.',
        tags: ['sustainability'],
      },
      {
        key: 'oppSongyue',
        created: 3,
        company: 'Songyue Youth Foundation',
        position: 'Youth Program Coordinator',
        category: 'other',
        workMode: 'unknown',
        status: 'planned',
        notes: 'No deadline published yet.',
      },
    ].map(withEvaluation),

    calendarEvents: [
      {
        key: 'evLumenDeadline',
        created: 10,
        title: 'Lumen Data application deadline',
        type: 'deadline',
        startDate: day(5),
        allDay: true,
        relatedOpportunityId: id('oppLumen'),
        description: 'Same date as the opportunity deadline — shown once (dedup).',
      },
      {
        key: 'evHarborviewR2',
        created: 3,
        title: 'Harborview Consulting — 2nd round interview',
        type: 'interview',
        startDate: day(2),
        allDay: false,
        startTime: '14:00',
        endTime: '15:00',
        location: 'Online (video call)',
        relatedOpportunityId: id('oppHarborview'),
      },
      {
        key: 'evHarborviewR1',
        created: 12,
        updated: 6,
        title: 'Harborview Consulting — 1st round interview',
        type: 'interview',
        startDate: day(-6),
        allDay: false,
        startTime: '10:00',
        endTime: '10:45',
        relatedOpportunityId: id('oppHarborview'),
        status: 'completed',
      },
      {
        key: 'evPortfolioTask',
        created: 2,
        title: 'Update portfolio case study',
        type: 'task',
        startDate: day(1),
        endDate: day(3),
        allDay: true,
      },
      {
        key: 'evCancelled',
        created: 9,
        updated: 4,
        title: 'Alumni coffee chat',
        type: 'career_event',
        startDate: day(4),
        allDay: false,
        startTime: '12:00',
        status: 'cancelled',
      },
      {
        key: 'evScholarship',
        created: 5,
        title: 'Exchange scholarship application due',
        type: 'deadline',
        startDate: day(10),
        allDay: true,
        sourceUrl: 'https://example.com/scholarships/exchange',
      },
    ],

    reviews: [
      {
        key: 'rvHarborviewR1',
        created: 6,
        type: 'interview',
        company: 'Harborview Consulting',
        position: 'Business Analyst Intern',
        date: day(-6),
        opportunityId: id('oppHarborview'),
        stage: 'First round (HR + case)',
        round: 1,
        format: 'online',
        process: '15 min HR questions, then a 30 min market-sizing case with a consultant.',
        questions: [
          'Why consulting, and why this firm?',
          'Estimate the annual market size for bubble tea in Taipei.',
          'Tell me about a time you worked with a difficult teammate.',
        ],
        highlights: 'Structured the case clearly; summarized at each step.',
        reflection: 'Slowed down on the math; should practice mental arithmetic.',
        advice: 'Ask clarifying questions before building the structure.',
        tags: ['case-interview'],
      },
      {
        key: 'rvChangying',
        created: 28,
        updated: 22,
        type: 'interview',
        company: 'Changying Logistics',
        position: 'Operations Intern',
        date: day(-28),
        opportunityId: id('oppChangying'),
        stage: 'On-site interview',
        round: 1,
        format: 'on_site',
        process: 'Panel interview with two managers, then a short Excel exercise.',
        questions: ['How would you reduce late deliveries?', 'Walk us through a pivot table you built.'],
        reflection: 'Needed more concrete supply-chain examples.',
        publishStatus: 'ready',
        tags: ['operations'],
      },
      {
        key: 'rvBrightlineWork',
        created: 60,
        updated: 50,
        type: 'work',
        company: 'Brightline Research',
        position: 'Research Assistant Intern',
        date: day(-60),
        workPeriod: 'Summer internship (2 months)',
        roleDescription: 'Cleaned survey data and drafted weekly summaries for the project lead.',
        highlights: 'Automated a weekly report that used to take half a day.',
        reflection: 'Learned to document data assumptions early.',
        advice: 'Ask for example deliverables in the first week.',
        publishStatus: 'published',
        publishPlatform: 'Personal blog',
        publishUrl: 'https://example.com/blog/brightline-internship-review',
        publishedDate: day(-50),
        tags: ['research'],
      },
    ],

    internships: [
      {
        key: 'inBrightline',
        created: 90,
        updated: 30,
        company: 'Brightline Research',
        position: 'Research Assistant Intern',
        startDate: day(-150),
        endDate: day(-90),
        description: 'International market research firm (fictional), Taipei office. Worked on a consumer survey project.',
        responsibilities: ['Cleaned and coded survey responses', 'Built weekly summary tables', 'Drafted slides for client updates'],
        tools: ['Excel', 'Python', 'Google Slides'],
        skills: ['Data cleaning', 'Survey analysis'],
        problems: 'Survey data arrived in inconsistent formats each week.',
        solutions: 'Wrote a small Python script to standardize the files.',
        outcomes: 'Cut weekly preparation time from 4 hours to about 1 hour.',
        reflection: 'Small automation can free time for actual analysis.',
        tags: ['research', 'automation'],
      },
      {
        key: 'inFengting',
        created: 200,
        updated: 180,
        company: 'Fengting Lifestyle Retail',
        position: 'Marketing Intern',
        startDate: day(-400),
        endDate: day(-340),
        responsibilities: ['Scheduled social posts', 'Tracked campaign metrics'],
        tools: ['Canva', 'Google Analytics'],
        skills: ['Content planning'],
        outcomes: 'Helped grow newsletter sign-ups during the spring campaign.',
        tags: ['marketing'],
      },
    ],

    projects: [
      {
        key: 'prBikeShare',
        created: 45,
        updated: 5,
        name: 'City Bike-Share Demand Analysis',
        category: 'Course project',
        startDate: day(-120),
        endDate: day(-60),
        objective: 'Find which stations run out of bikes and when.',
        role: 'Team lead (3 members)',
        contribution: 'Data pipeline, station clustering, and the final dashboard.',
        methods: ['Time-series analysis', 'K-means clustering'],
        tools: ['Python', 'pandas', 'Tableau'],
        skills: ['Data visualization', 'Storytelling'],
        results: 'Identified 12 high-shortage stations; presented to the class with a live dashboard.',
        reflection: 'Should have validated the clustering with the domain data earlier.',
        githubUrl: 'https://example.com/code/bike-share-analysis',
        demoUrl: 'https://example.com/demo/bike-share-dashboard',
        tags: ['data', 'dashboard'],
      },
      {
        key: 'prClubApp',
        created: 25,
        updated: 10,
        name: 'Student Club Membership Tracker',
        category: 'Side project',
        startDate: day(-80),
        objective: 'Replace a shared spreadsheet for club sign-ups.',
        role: 'Solo developer',
        methods: ['User interviews'],
        tools: ['React', 'Firebase'],
        skills: ['Front-end development'],
        results: 'Used by one club with about 60 members.',
        githubUrl: 'https://example.com/code/club-tracker',
        tags: ['web'],
      },
    ],

    knowledgeItems: [
      {
        key: 'knConsulting',
        created: 2,
        title: 'How consulting project teams are organized',
        category: 'article',
        url: 'https://example.com/articles/consulting-teams',
        source: 'Example Careers Blog',
        author: 'J. Example',
        relatedRoles: ['Business Analyst', 'Consultant'],
        readStatus: 'to_read',
        tags: ['consulting'],
        industryIds: [id('indConsulting')],
        companyIds: [id('coHarborview')],
        roleIds: [id('roleBusinessAnalyst')],
      },
      {
        key: 'knFintech',
        created: 4,
        updated: 1,
        title: 'Fintech landscape overview (fictional report)',
        category: 'industry_research',
        url: 'https://example.com/reports/fintech-landscape',
        source: 'Example Research',
        relatedRoles: ['Management Associate'],
        relatedSkills: ['Industry analysis'],
        readStatus: 'reading',
        summary: 'Payments and digital banking dominate growth; regulation shapes entry.',
        keyTakeaways: ['Digital-only banks focus on younger users', 'Compliance roles are growing'],
        tags: ['finance'],
        industryIds: [id('indFintech')],
        companyIds: [id('coYuheng')],
      },
      {
        key: 'knSql',
        created: 9,
        updated: 7,
        title: 'SQL window functions cheat sheet',
        category: 'skill_note',
        relatedSkills: ['SQL'],
        readStatus: 'completed',
        summary: 'ROW_NUMBER, RANK, LAG/LEAD, and running totals with examples.',
        keyTakeaways: ['PARTITION BY resets the window', 'Use LAG for period-over-period change'],
        personalNotes: 'Practice with the bike-share dataset.',
        tags: ['sql', 'data'],
        relatedInternshipIds: [id('inBrightline')],
        relatedProjectIds: [id('prBikeShare')],
      },
      {
        key: 'knAnalystRole',
        created: 15,
        title: 'What a data analyst does day to day',
        category: 'role_knowledge',
        url: 'https://example.com/articles/data-analyst-day',
        relatedRoles: ['Data Analyst'],
        relatedSkills: ['SQL', 'Communication'],
        readStatus: 'completed',
        keyTakeaways: ['Half the job is clarifying the question'],
        tags: ['data'],
        relatedInternshipIds: [id('inBrightline')],
        roleIds: [id('roleDataAnalyst')],
      },
      {
        key: 'knInsight',
        created: 20,
        title: 'Lessons from my first case interview',
        category: 'career_insight',
        readStatus: 'completed',
        personalNotes: 'Write the structure on paper before talking.',
        tags: ['consulting', 'interview'],
        relatedProjectIds: [id('prClubApp')],
      },
    ],

    // ---- V0.4: Knowledge Taxonomy ----
    industries: [
      {
        key: 'indConsulting',
        created: 25,
        name: 'Management Consulting',
        description: 'Strategy and operations advice for companies; project-based teams.',
        tags: ['consulting'],
      },
      {
        key: 'indFintech',
        created: 12,
        updated: 4,
        name: 'Financial Services & Fintech',
        description: 'Banks, payments, and digital banking.',
        notes: 'Compare traditional banks with digital-only ones.',
        tags: ['finance'],
      },
      { key: 'indSemiconductor', created: 8, name: 'Semiconductors', tags: ['sustainability'] },
    ],
    companies: [
      {
        key: 'coHarborview',
        created: 25,
        name: 'Harborview Consulting',
        description: 'Mid-sized strategy consultancy (fictional).',
        website: 'https://example.com/harborview',
        tags: ['consulting'],
      },
      { key: 'coYuheng', created: 12, name: 'Yuheng Commercial Bank', description: 'Retail and corporate bank (fictional).', tags: ['finance'] },
      { key: 'coLumen', created: 10, name: 'Lumen Data Co.', website: 'https://example.com/lumen', tags: ['data'] },
    ],
    roles: [
      {
        key: 'roleDataAnalyst',
        created: 15,
        name: 'Data Analyst',
        description: 'Turns business questions into data analysis and reports.',
        notes: 'Core skills: SQL, spreadsheets, communication.',
        tags: ['data'],
      },
      { key: 'roleBusinessAnalyst', created: 25, name: 'Business Analyst', description: 'Supports projects with research, analysis, and slides.', tags: ['consulting'] },
    ],

    // ---- V0.4: Contacts (fictional people) ----
    contacts: [
      {
        key: 'ctMeiLin',
        created: 14,
        updated: 5,
        name: 'Mei Lin',
        companyId: id('coHarborview'),
        jobTitle: 'Senior Consultant',
        linkedinUrl: 'https://example.com/profile/mei-lin',
        notes: 'Met through the alumni network. Offered to run a mock case interview.',
        tags: ['consulting', 'alumni'],
      },
      {
        key: 'ctAlexChen',
        created: 9,
        name: 'Alex Chen',
        companyName: 'Lumen Data Co.',
        companyId: id('coLumen'),
        jobTitle: 'Analytics Lead',
        personalWebsite: 'https://example.com/blog/alex-chen',
        notes: 'Spoke briefly at the campus career fair; suggested getting in touch after applying.',
        tags: ['data'],
      },
    ],

    // ---- V0.4: Weekly Review (§4.6.5) ----
    weeklyReviews: [
      {
        key: 'wrLastWeek',
        created: 2,
        weekStart: monday(day(-7)),
        accomplishments: 'Held the Harborview coffee chat and sent a thank-you note. Cleaned the bike-share trip data.',
        unfinished: 'Demand charts for the case study.',
        blockers: 'Midterm reports took two evenings.',
        nextFocus: 'Finish the charts and draft the case study summary; practice one market-sizing case.',
      },
      {
        key: 'wrTwoWeeksAgo',
        created: 9,
        weekStart: monday(day(-14)),
        accomplishments: 'Finished the SQL window functions course.',
        nextFocus: 'Prepare questions for the Harborview chat.',
        notes: 'Studying in the morning worked better than at night.',
      },
    ],

    // ---- V0.4: Interview Preparation (fictional) ----
    interviewPreparations: [
      {
        key: 'prepHarborview',
        created: 5,
        updated: 1,
        opportunityId: id('oppHarborview'),
        company: 'Harborview Consulting',
        position: 'Business Analyst Intern',
        title: 'Harborview second round',
        status: 'preparing',
        companyResearch: 'Retail and consumer practice is growing in Taipei. Teams of three to five; juniors own one workstream from week one.',
        roleResearch: 'Business analysts build the case structure, run the numbers, and draft slides. The second round is a case with a manager.',
        skillGaps: 'Mental math under time pressure. Practice two market-sizing cases a week and summarize out loud.',
        questions: [
          {
            key: 'q1',
            question: 'Why consulting, and why Harborview?',
            answerDraft: 'The case competition showed me I enjoy structuring messy problems. Harborview\'s retail work matches my bike-share project.',
          },
          {
            key: 'q2',
            question: 'Walk me through a project where you used data to change a decision.',
            answerDraft: 'Bike-share demand analysis: found two stations short of bikes at rush hour; the club moved the weekend pickup point.',
          },
          { key: 'q3', question: 'Estimate the number of convenience stores in Taipei.' },
        ],
        checklist: [
          { key: 'c1', text: 'Reread the first-round review', done: true },
          { key: 'c2', text: 'Practice two market-sizing cases', done: true },
          { key: 'c3', text: 'Prepare two questions for the interviewer' },
          { key: 'c4', text: 'Test the video call setup' },
        ],
        knowledgeIds: [id('knConsulting')],
        projectIds: [id('prBikeShare')],
        coffeeChatIds: [id('ccHarborview')],
      },
      {
        key: 'prepLumen',
        created: 3,
        updated: 2,
        opportunityId: id('oppLumen'),
        company: 'Lumen Data Co.',
        position: 'Data Analyst Intern',
        title: 'Lumen Data first interview',
        status: 'ready',
        roleResearch: 'Weekly reporting and ad-hoc analysis for the analytics team; SQL is tested live.',
        questions: [
          {
            key: 'q1',
            question: 'How would you find the top three products by revenue each month in SQL?',
            answerDraft: 'Group by month and product, then rank with a window function and keep rank ≤ 3.',
          },
        ],
        checklist: [
          { key: 'c1', text: 'Finish the window functions unit', done: true },
          { key: 'c2', text: 'Print the resume version for data roles', done: true },
        ],
        knowledgeIds: [id('knSql')],
        internshipIds: [id('inBrightline')],
      },
    ],

    // ---- V0.4: Resource Directory ----
    resources: [
      {
        key: 'resJobBoard',
        created: 30,
        name: 'Campus Job Board',
        url: 'https://example.com/jobs',
        category: 'job_platform',
        description: 'Internship and graduate listings from the university career center.',
        tags: ['daily'],
        roleIds: [id('roleDataAnalyst'), id('roleBusinessAnalyst')],
      },
      {
        key: 'resSqlCourse',
        created: 22,
        updated: 6,
        name: 'SQL for Analysts',
        url: 'https://example.com/courses/sql-for-analysts',
        category: 'learning',
        description: 'Free online course: joins, aggregation, and window functions.',
        notes: 'Finish the window-functions module before the Lumen interview.',
        tags: ['sql', 'data'],
        roleIds: [id('roleDataAnalyst')],
      },
      {
        key: 'resChartGuide',
        created: 18,
        name: 'Chart Style Guide',
        url: 'https://example.com/guides/charts',
        category: 'technical',
        description: 'Which chart to use for which comparison.',
        tags: ['data'],
      },
      {
        key: 'resConsultingPodcast',
        created: 16,
        name: 'Inside Consulting Podcast',
        url: 'https://example.com/podcasts/inside-consulting',
        category: 'career_insight',
        description: 'Consultants talk about their first years on the job.',
        industryIds: [id('indConsulting')],
        roleIds: [id('roleBusinessAnalyst')],
      },
      {
        key: 'resFintechReport',
        created: 11,
        name: 'Digital Banking Market Report',
        url: 'https://example.com/research/digital-banking',
        category: 'industry_research',
        description: 'Yearly overview of digital-only banks and payments.',
        tags: ['finance'],
        industryIds: [id('indFintech')],
        companyIds: [id('coYuheng')],
      },
      {
        key: 'resHarborviewSite',
        created: 9,
        name: 'Harborview Consulting – Insights',
        url: 'https://example.com/harborview/insights',
        category: 'company_research',
        description: "Articles published by the firm; useful for interview questions about its work.",
        industryIds: [id('indConsulting')],
        companyIds: [id('coHarborview')],
      },
    ],

    enterpriseEvents: [
      {
        key: 'eeCareerFair',
        created: 20,
        updated: 5,
        title: 'Campus career fair',
        organizer: 'University Career Center',
        type: 'career_fair',
        startDate: day(15),
        allDay: false,
        startTime: '18:30',
        endTime: '20:30',
        location: 'Main Hall',
        sourceUrl: 'https://example.com/events/campus-career-fair',
        registrationDeadline: day(12),
        status: 'registered',
        notes: 'Bring printed resumes; check the exhibitor list the week before.',
        tags: ['networking'],
      },
      {
        key: 'eeWorkshop',
        created: 14,
        title: 'Resume writing workshop (2 days)',
        organizer: 'Student Career Services',
        type: 'workshop',
        startDate: day(8),
        endDate: day(9),
        allDay: true,
        location: 'Student Center, Room 301',
        sourceUrl: 'https://example.com/events/resume-workshop',
        status: 'registered',
      },
      {
        key: 'eeYuhengBriefing',
        created: 4,
        title: 'Yuheng Commercial Bank management associate briefing',
        organizer: 'Yuheng Commercial Bank',
        type: 'company_briefing',
        startDate: day(6),
        allDay: false,
        startTime: '19:00',
        endTime: '20:30',
        location: 'Online (webinar)',
        sourceUrl: 'https://example.com/events/yuheng-briefing',
        registrationDeadline: day(3),
        status: 'saved',
        tags: ['finance'],
      },
      {
        key: 'eeTidewaterVisit',
        created: 25,
        updated: 9,
        title: 'Tidewater Studio office visit',
        organizer: 'Tidewater Studio',
        type: 'company_visit',
        startDate: day(-10),
        allDay: false,
        startTime: '14:00',
        endTime: '16:00',
        location: 'Tidewater Studio, 5F',
        status: 'attended',
        notes: 'Met two UX researchers; they value usability-test write-ups.',
      },
      {
        key: 'eeChangyingSession',
        created: 12,
        updated: 3,
        title: 'Changying Logistics info session',
        organizer: 'Changying Logistics',
        type: 'company_briefing',
        startDate: day(11),
        allDay: true,
        status: 'cancelled',
        notes: 'Cancelled after the rejection; kept for reference.',
      },
    ],

    inboxItems: [
      {
        key: 'ibIdea',
        created: 1,
        content: 'Turn the bike-share analysis into a short case study for the portfolio.',
        type: 'idea',
      },
      {
        key: 'ibQuestion',
        created: 3,
        content: 'Do analyst roles in fintech expect Python, or is SQL enough for interns?',
        type: 'question',
      },
      {
        key: 'ibResource',
        created: 5,
        content: 'Free course on survey design to strengthen UX research skills.',
        type: 'resource',
        url: 'https://example.com/courses/survey-design',
      },
      {
        key: 'ibGoal',
        created: 30,
        updated: 2,
        content: 'Apply to at least three data internships this semester.',
        type: 'goal',
        archivedAt: ts(2),
      },
    ],

    // ---------------- V0.3: Career Roadmap ----------------
    roadmapGoals: [
      {
        key: 'goalDataInternship',
        created: 45,
        updated: 4,
        title: 'Land a data analyst internship for next summer',
        description: 'Build the skills and portfolio that data teams ask for, then apply early.',
        targetDate: day(150),
        status: 'in_progress',
        notes: 'Most programs open applications three to four months ahead.',
        linkedInboxItemIds: [id('ibGoal'), id('ibQuestion')],
        // V0.4 SMART (§4.6.4)
        specific: 'A data analyst internship at a tech or analytics company in Taipei.',
        measurable: 'At least one offer, or three final-round interviews.',
        achievable: 'SQL course done; two portfolio case studies published before applying.',
        relevant: 'Tests whether I enjoy analytics work before choosing my thesis topic.',
      },
      {
        key: 'goalConsulting',
        created: 20,
        updated: 6,
        title: 'Understand how consulting teams work',
        description: 'Talk to people in consulting before deciding whether to apply.',
        targetDate: day(60),
        status: 'in_progress',
      },
      {
        key: 'goalEnglish',
        created: 90,
        updated: 30,
        title: 'Reach business-level English for interviews',
        description: 'Practice case discussions and self-introductions in English.',
        status: 'on_hold',
        notes: 'Paused during midterms; restart next month.',
      },
    ],

    roadmapMilestones: [
      { key: 'msSkills', created: 45, updated: 15, goalId: id('goalDataInternship'), title: 'Strengthen SQL and Python', targetDate: day(-15), status: 'completed', sortOrder: 0 },
      { key: 'msPortfolio', created: 45, updated: 4, goalId: id('goalDataInternship'), title: 'Publish two portfolio case studies', targetDate: day(30), status: 'in_progress', sortOrder: 1 },
      { key: 'msApply', created: 45, goalId: id('goalDataInternship'), title: 'Apply to eight internships', description: 'Mix of local and international companies.', targetDate: day(90), status: 'not_started', sortOrder: 2 },
      { key: 'msChats', created: 20, updated: 6, goalId: id('goalConsulting'), title: 'Hold three coffee chats with consultants', targetDate: day(30), status: 'in_progress', sortOrder: 0 },
    ],

    roadmapActions: [
      { key: 'acSqlCourse', created: 44, updated: 16, milestoneId: id('msSkills'), title: 'Finish the SQL window functions course', dueDate: day(-16), status: 'completed', sortOrder: 0 },
      { key: 'acPythonPractice', created: 44, updated: 15, milestoneId: id('msSkills'), title: 'Solve 20 pandas practice exercises', dueDate: day(-15), status: 'completed', sortOrder: 1 },
      // V0.4 (§4.6.3): priority, start date, hours, checklist, links
      {
        key: 'acCaseStudy',
        created: 30,
        updated: 4,
        milestoneId: id('msPortfolio'),
        title: 'Write the bike-share case study',
        dueDate: day(7),
        status: 'in_progress',
        sortOrder: 0,
        priority: 'high',
        startDate: day(-10),
        estimatedHours: 8,
        checklist: [
          { key: 'c1', text: 'Clean the trip data', done: true },
          { key: 'c2', text: 'Draw the demand charts' },
          { key: 'c3', text: 'Write the summary and README' },
        ],
        projectIds: [id('prBikeShare')],
        knowledgeIds: [id('knSql')],
      },
      // V0.4: Blocked (actions only)
      {
        key: 'acReview',
        created: 30,
        updated: 4,
        milestoneId: id('msPortfolio'),
        title: 'Ask a senior to review the case study',
        description: 'Waiting for the case study draft.',
        dueDate: day(14),
        status: 'blocked',
        sortOrder: 1,
        priority: 'medium',
        estimatedHours: 1,
      },
      { key: 'acShortlist', created: 20, milestoneId: id('msApply'), title: 'Shortlist companies from the career fair', dueDate: day(21), status: 'not_started', sortOrder: 0, priority: 'low', opportunityIds: [id('oppLumen')] },
      { key: 'acPrepQuestions', created: 15, updated: 7, milestoneId: id('msChats'), title: 'Prepare questions for the Harborview chat', dueDate: day(-7), status: 'completed', sortOrder: 0, estimatedHours: 2, completedAt: ts(7) },
      { key: 'acThankYou', created: 6, milestoneId: id('msChats'), title: 'Send a thank-you note after each chat', dueDate: day(2), status: 'not_started', sortOrder: 1 },
      // V0.4 FR-CH-12: created from a coffee chat follow-up
      {
        key: 'acMarketSizing',
        created: 5,
        updated: 3,
        milestoneId: id('msChats'),
        title: 'Practice two market-sizing cases',
        dueDate: day(4),
        status: 'in_progress',
        sortOrder: 2,
        coffeeChatId: id('ccHarborview'),
      },
    ],

    // ---------------- V0.3: Coffee Chat (fictional people) ----------------
    coffeeChats: [
      {
        key: 'ccHarborview',
        created: 14,
        updated: 5,
        contactName: 'Mei Lin',
        company: 'Harborview Consulting',
        jobTitle: 'Senior Consultant',
        meetingDate: day(-6),
        meetingTime: '19:30',
        meetingType: 'online',
        status: 'completed',
        selectedQuestions: [
          { key: 'q1', builtinKey: 'career_path.journey', answer: 'Started in market research, moved to consulting after an MBA case competition.' },
          { key: 'q2', builtinKey: 'role.typical_day', answer: 'Client calls in the morning, analysis and slides in the afternoon; travel about one week a month.' },
          { key: 'q3', text: 'How do junior consultants choose an industry focus?', answer: 'Usually after two or three projects; staffing preferences are discussed every six months.' },
        ],
        reflection: 'The pace sounds intense, but the learning curve matches what I want in my first job.',
        followUpActions: 'Send a thank-you note. Practice two market-sizing cases this week.',
        // V0.4 (§4.5)
        contactId: id('ctMeiLin'),
        companyId: id('coHarborview'),
        roleId: id('roleBusinessAnalyst'),
        knowledgeIds: [id('knConsulting')],
        generalNotes: 'Project teams are small (three to five people). Junior consultants own one workstream from the first week.',
        keyTakeaways: ['Case interviews test structure more than the right answer', 'Industry focus is chosen after a few projects'],
        followUps: [
          { key: 'f1', text: 'Send a thank-you note', done: true },
          { key: 'f2', text: 'Practice two market-sizing cases' },
          { key: 'f3', text: 'Ask for a mock case interview in two weeks' },
        ],
      },
      {
        key: 'ccChengfeng',
        created: 3,
        contactName: 'Ming Wang',
        company: 'Chengfeng Semiconductor',
        jobTitle: 'Data Engineer',
        meetingDate: day(5),
        meetingTime: '12:30',
        meetingType: 'in_person',
        status: 'planned',
        selectedQuestions: [
          { key: 'q1', builtinKey: 'skills.most_useful' },
          { key: 'q2', text: 'Which data tools does your team use day to day?' },
          { key: 'q3', builtinKey: 'advice.earlier' },
        ],
      },
      {
        key: 'ccTidewater',
        created: 10,
        updated: 2,
        company: 'Tidewater Studio',
        meetingDate: day(9),
        meetingType: 'online',
        status: 'cancelled',
        followUpActions: 'Reschedule after the portfolio review.',
      },
    ],

    /** Custom questions (built-in ones are constants). */
    coffeeChatQuestions: [
      { key: 'cqIndustryFocus', created: 15, text: 'How do junior consultants choose an industry focus?', topic: 'career_path', favorite: true },
      { key: 'cqDataTools', created: 4, text: 'Which data tools does your team use day to day?', topic: 'role_responsibilities' },
    ],

    profileItems: [
      { key: 'pfPortfolio', created: 30, type: 'portfolio', title: 'Portfolio site', url: 'https://example.com/portfolio/demo-user', description: 'Selected data and UX projects.' },
      { key: 'pfGithub', created: 30, type: 'github', title: 'Code repositories', url: 'https://example.com/code/demo-user' },
      { key: 'pfLinkedin', created: 30, type: 'linkedin', title: 'Professional profile', url: 'https://example.com/profile/demo-user' },
      { key: 'pfCert', created: 100, type: 'certificate', title: 'Data Analytics Certificate (fictional)', description: 'Completed online course, 6 modules.' },
    ],
  }
}
