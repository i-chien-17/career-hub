/**
 * V0.1 data schema — single source of truth for 02_User_Flow_and_Data_Structure Part B.
 * Pure data: enums (value + UI label), status groups, field definitions per
 * collection, references, storage keys, and the empty workspace.
 */

export const SCHEMA_VERSION = 1

export const STORAGE_KEYS = Object.freeze({
  personal: 'career_hub_personal_v1',
  demo: 'career_hub_demo_v1',
  meta: 'career_hub_meta_v1',
})

export const WORKSPACE_KINDS = ['personal', 'demo']

export const COLLECTIONS = [
  'opportunities',
  'knowledgeItems',
  'internships',
  'projects',
  'reviews',
  'resumeVersions',
  'profileItems',
  'calendarEvents',
]

/* ------------------------------------------------------------------ */
/* Enums: lowercase snake_case values, readable UI labels (02 §B2)     */
/* ------------------------------------------------------------------ */

const options = (pairs) => pairs.map(([value, label]) => ({ value, label }))

export const OPPORTUNITY_CATEGORIES = options([
  ['internship', 'Internship'],
  ['full_time', 'Full-time'],
  ['part_time', 'Part-time'],
  ['program', 'Program'],
  ['other', 'Other'],
])

export const WORK_MODES = options([
  ['on_site', 'On-site'],
  ['hybrid', 'Hybrid'],
  ['remote', 'Remote'],
  ['unknown', 'Unknown'],
])

export const OPPORTUNITY_STATUSES = options([
  ['saved', 'Saved'],
  ['researching', 'Researching'],
  ['planned', 'Planned'],
  ['preparing', 'Preparing'],
  ['applied', 'Applied'],
  ['interviewing', 'Interviewing'],
  ['offered', 'Offered'],
  ['rejected', 'Rejected'],
  ['withdrawn', 'Withdrawn'],
  ['closed', 'Closed'],
])

export const KNOWLEDGE_CATEGORIES = options([
  ['article', 'Article'],
  ['industry_research', 'Industry Research'],
  ['role_knowledge', 'Role Knowledge'],
  ['skill_note', 'Skill Note'],
  ['career_insight', 'Career Insight'],
])

export const READ_STATUSES = options([
  ['to_read', 'To Read'],
  ['reading', 'Reading'],
  ['completed', 'Completed'],
])

export const REVIEW_TYPES = options([
  ['interview', 'Interview'],
  ['work', 'Work Review'],
])

export const INTERVIEW_FORMATS = options([
  ['online', 'Online'],
  ['on_site', 'On-site'],
  ['phone', 'Phone'],
  ['other', 'Other'],
])

export const PUBLISH_STATUSES = options([
  ['draft', 'Draft'],
  ['ready', 'Ready'],
  ['published', 'Published'],
])

export const PROFILE_TYPES = options([
  ['portfolio', 'Portfolio'],
  ['github', 'GitHub'],
  ['linkedin', 'LinkedIn'],
  ['website', 'Personal Website'],
  ['certificate', 'Certificate'],
  ['other', 'Other'],
])

export const EVENT_TYPES = options([
  ['deadline', 'Application Deadline'],
  ['interview', 'Interview'],
  ['career_event', 'Career Event'],
  ['workshop', 'Workshop'],
  ['task', 'Personal Task'],
  ['other', 'Other'],
])

export const EVENT_STATUSES = options([
  ['upcoming', 'Upcoming'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
])

/** UI label for an enum value; falls back to the raw value. */
export function getLabel(optionList, value) {
  return optionList.find((option) => option.value === value)?.label ?? value ?? ''
}

/* ------------------------------------------------------------------ */
/* Opportunity status groups (02 §B3)                                  */
/* ------------------------------------------------------------------ */

export const TERMINAL_STATUSES = ['offered', 'rejected', 'withdrawn', 'closed']

export const STATUS_GROUPS = {
  saved: { label: 'Saved', statuses: ['saved', 'researching', 'planned'] },
  in_progress: { label: 'In Progress', statuses: ['preparing', 'applied'] },
  interviewing: { label: 'Interviewing', statuses: ['interviewing'] },
  completed: { label: 'Completed', statuses: TERMINAL_STATUSES },
  active: { label: 'Active applications', statuses: ['preparing', 'applied', 'interviewing'] },
  open: {
    label: 'Not closed',
    statuses: OPPORTUNITY_STATUSES.map((s) => s.value).filter((s) => !TERMINAL_STATUSES.includes(s)),
  },
}

/** Quick tabs on the Opportunities page, in order (03 §3.2). */
export const QUICK_TAB_GROUPS = ['saved', 'in_progress', 'interviewing', 'completed']

export const isTerminalStatus = (status) => TERMINAL_STATUSES.includes(status)

/* ------------------------------------------------------------------ */
/* Badge tones (StatusBadge) — label text is always shown as well      */
/* ------------------------------------------------------------------ */

export const STATUS_TONES = {
  opportunity: {
    saved: 'neutral',
    researching: 'info',
    planned: 'info',
    preparing: 'warning',
    applied: 'primary',
    interviewing: 'primary',
    offered: 'success',
    rejected: 'danger',
    withdrawn: 'muted',
    closed: 'muted',
  },
  readStatus: { to_read: 'neutral', reading: 'info', completed: 'success' },
  event: { upcoming: 'primary', completed: 'success', cancelled: 'muted' },
  publish: { draft: 'neutral', ready: 'warning', published: 'success' },
}

/* ------------------------------------------------------------------ */
/* Field definitions (02 §B3–§B10)                                     */
/* ------------------------------------------------------------------ */
/*
 * Field kinds:
 *   text   string | null       (trimmed; empty → null)
 *   enum   one of `options`    (non-null when `default` is set; else nullable unless required)
 *   date   "YYYY-MM-DD" | null
 *   time   "HH:mm" | null
 *   url    http(s) URL | null
 *   list   string[]            (items trimmed; empty items removed)
 *   bool   boolean
 *   int    integer ≥ `min` | null
 *   ref    id string | null    (points to `collection`)
 */
const text = (extra = {}) => ({ kind: 'text', ...extra })
const enumOf = (optionList, extra = {}) => ({
  kind: 'enum',
  values: optionList.map((o) => o.value),
  ...extra,
})
const date = (extra = {}) => ({ kind: 'date', ...extra })
const time = () => ({ kind: 'time' })
const url = () => ({ kind: 'url' })
const list = () => ({ kind: 'list' })
const bool = (defaultValue) => ({ kind: 'bool', default: defaultValue })
const int = (min) => ({ kind: 'int', min })
const ref = (collection) => ({ kind: 'ref', collection })

export const FIELD_DEFINITIONS = {
  opportunities: {
    company: text({ required: true }),
    position: text({ required: true }),
    category: enumOf(OPPORTUNITY_CATEGORIES, { required: true }),
    source: text(),
    sourceUrl: url(),
    jobUrl: url(),
    location: text(),
    workMode: enumOf(WORK_MODES, { default: 'unknown' }),
    description: text(),
    requirements: text(),
    postedDate: date(),
    deadline: date(),
    status: enumOf(OPPORTUNITY_STATUSES, { default: 'saved' }),
    appliedDate: date(),
    resumeVersionId: ref('resumeVersions'),
    coverLetterNotes: text(),
    result: text(),
    notes: text(),
    tags: list(),
  },
  knowledgeItems: {
    title: text({ required: true }),
    category: enumOf(KNOWLEDGE_CATEGORIES, { required: true }),
    url: url(),
    source: text(),
    author: text(),
    relatedRoles: list(),
    relatedSkills: list(),
    readStatus: enumOf(READ_STATUSES, { default: 'to_read' }),
    summary: text(),
    keyTakeaways: list(),
    personalNotes: text(),
    tags: list(),
  },
  internships: {
    company: text({ required: true }),
    position: text({ required: true }),
    startDate: date(),
    endDate: date(),
    description: text(),
    responsibilities: list(),
    tools: list(),
    skills: list(),
    problems: text(),
    solutions: text(),
    outcomes: text(),
    reflection: text(),
    tags: list(),
  },
  projects: {
    name: text({ required: true }),
    category: text(),
    startDate: date(),
    endDate: date(),
    objective: text(),
    role: text(),
    contribution: text(),
    methods: list(),
    tools: list(),
    skills: list(),
    results: text(),
    reflection: text(),
    githubUrl: url(),
    demoUrl: url(),
    tags: list(),
  },
  reviews: {
    type: enumOf(REVIEW_TYPES, { required: true }),
    company: text({ required: true }),
    position: text(),
    date: date({ required: true }),
    highlights: text(),
    reflection: text(),
    advice: text(),
    tags: list(),
    // interview only
    opportunityId: ref('opportunities'),
    stage: text(),
    round: int(1),
    format: enumOf(INTERVIEW_FORMATS),
    process: text(),
    questions: list(),
    // work only
    workPeriod: text(),
    roleDescription: text(),
    // publishing
    publishStatus: enumOf(PUBLISH_STATUSES, { default: 'draft' }),
    publishPlatform: text(),
    publishUrl: url(),
    publishedDate: date(),
  },
  resumeVersions: {
    name: text({ required: true }),
    targetRole: text(),
    updatedDate: date(),
    fileName: text(),
    externalUrl: url(),
    notes: text(),
  },
  profileItems: {
    type: enumOf(PROFILE_TYPES, { required: true }),
    title: text({ required: true }),
    url: url(),
    description: text(),
  },
  calendarEvents: {
    title: text({ required: true }),
    type: enumOf(EVENT_TYPES, { required: true }),
    startDate: date({ required: true }),
    endDate: date(),
    allDay: bool(true),
    startTime: time(),
    endTime: time(),
    location: text(),
    description: text(),
    sourceUrl: url(),
    relatedOpportunityId: ref('opportunities'),
    status: enumOf(EVENT_STATUSES, { default: 'upcoming' }),
  },
}

/** Review fields that apply to only one type (02 §B7). */
export const REVIEW_INTERVIEW_ONLY_FIELDS = ['opportunityId', 'stage', 'round', 'format', 'process', 'questions']
export const REVIEW_WORK_ONLY_FIELDS = ['workPeriod', 'roleDescription']

/** System fields present on every record. */
export const SYSTEM_FIELDS = ['id', 'createdAt', 'updatedAt']

/* ------------------------------------------------------------------ */
/* References (02 §B11)                                                */
/* ------------------------------------------------------------------ */

export const REFERENCES = [
  { from: 'opportunities', field: 'resumeVersionId', to: 'resumeVersions' },
  { from: 'reviews', field: 'opportunityId', to: 'opportunities' },
  { from: 'calendarEvents', field: 'relatedOpportunityId', to: 'opportunities' },
]

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

/** Default value for one field definition (null, [], false/true, or enum default). */
export function defaultValueFor(definition) {
  if (definition.kind === 'list') return []
  if (definition.kind === 'bool') return definition.default ?? false
  if (definition.default !== undefined) return definition.default
  return null
}

/** A fresh empty workspace root object (02 §B1). */
export function createEmptyWorkspace() {
  const workspace = { schemaVersion: SCHEMA_VERSION, lastUpdatedAt: null }
  for (const collection of COLLECTIONS) workspace[collection] = []
  return workspace
}

/** Default app meta object (02 §B1). */
export function createDefaultMeta() {
  return { activeWorkspace: null, lastExportAt: null, lastImportAt: null }
}
