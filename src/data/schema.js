/**
 * Data schema — single source of truth for 02_User_Flow_and_Data_Structure Part B,
 * extended for V0.2 (04_V0.2_Product_Spec, 05_V0.2_P0_Inventory §3).
 * Pure data: enums (value + UI label), status groups, field definitions per
 * collection, references, storage keys, workspace settings, and the empty workspace.
 *
 * Schema history:
 *   1 — V0.1
 *   2 — V0.2: opportunity evaluation fields, workspace `settings`,
 *       knowledge–experience links, enterpriseEvents, inboxItems
 */

export const SCHEMA_VERSION = 2

/** Key names keep their `_v1` suffix: it versions the key, not the data format (see schemaVersion). */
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
  'enterpriseEvents',
  'inboxItems',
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

export const ENTERPRISE_EVENT_TYPES = options([
  ['company_briefing', 'Company Briefing'],
  ['career_fair', 'Career Fair'],
  ['company_visit', 'Company Visit'],
  ['workshop', 'Workshop'],
  ['other', 'Other'],
])

export const ENTERPRISE_EVENT_STATUSES = options([
  ['saved', 'Saved'],
  ['registered', 'Registered'],
  ['attended', 'Attended'],
  ['cancelled', 'Cancelled'],
])

export const INBOX_TYPES = options([
  ['idea', 'Idea'],
  ['question', 'Question'],
  ['goal', 'Goal'],
  ['resource', 'Resource'],
  ['other', 'Other'],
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
  enterpriseEvent: { saved: 'neutral', registered: 'primary', attended: 'success', cancelled: 'muted' },
}

/* ------------------------------------------------------------------ */
/* Opportunity evaluation (04 §3.1, decisions D2, D11, D12)            */
/* ------------------------------------------------------------------ */

export const RATING_MIN = 1
export const RATING_MAX = 5

/** The five dimensions, in display order. `key` names the weight, `field` the rating. */
export const EVALUATION_DIMENSIONS = [
  { key: 'interest', field: 'interestRating', label: 'Interest', description: 'Interest in the industry, role, and day-to-day work.' },
  { key: 'skillMatch', field: 'skillMatchRating', label: 'Skill Match', description: 'How well your skills and experience match the requirements.' },
  { key: 'careerValue', field: 'careerValueRating', label: 'Career Value', description: 'Value for your long-term skills, experience, and growth.' },
  {
    key: 'workingConditions',
    field: 'workingConditionsRating',
    label: 'Working Conditions',
    description: 'Pay, location, hours, work mode, and similar conditions.',
  },
  {
    key: 'applicationFeasibility',
    field: 'applicationFeasibilityRating',
    label: 'Application Feasibility',
    description: 'Eligibility, preparation effort, and the time you can invest.',
  },
]

/** Whole-number percentages summing to 100. */
export const DEFAULT_EVALUATION_WEIGHTS = Object.freeze({
  interest: 25,
  skillMatch: 25,
  careerValue: 20,
  workingConditions: 15,
  applicationFeasibility: 15,
})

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
 *   int    integer ≥ `min` (and ≤ `max` when set) | null
 *   ref    id string | null    (points to `collection`)
 *   refList id string[]        (points to `collection`; items unique)
 *   timestamp ISO timestamp | null
 *
 * `system: true` marks fields the data layer sets itself; user input for
 * them is ignored (e.g. opportunities.evaluatedAt).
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
const int = (min, max) => ({ kind: 'int', min, ...(max === undefined ? {} : { max }) })
const ref = (collection) => ({ kind: 'ref', collection })
const refList = (collection) => ({ kind: 'refList', collection })
const timestamp = (extra = {}) => ({ kind: 'timestamp', ...extra })
const rating = () => int(RATING_MIN, RATING_MAX)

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
    // evaluation (V0.2)
    interestRating: rating(),
    skillMatchRating: rating(),
    careerValueRating: rating(),
    workingConditionsRating: rating(),
    applicationFeasibilityRating: rating(),
    evaluationNotes: text(),
    evaluatedAt: timestamp({ system: true }),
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
    // knowledge–experience links (V0.2, D7): stored here only
    relatedInternshipIds: refList('internships'),
    relatedProjectIds: refList('projects'),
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
  enterpriseEvents: {
    title: text({ required: true }),
    organizer: text(),
    type: enumOf(ENTERPRISE_EVENT_TYPES, { required: true }),
    sourceUrl: url(),
    location: text(),
    startDate: date({ required: true }),
    endDate: date(),
    allDay: bool(true),
    startTime: time(),
    endTime: time(),
    registrationDeadline: date(),
    status: enumOf(ENTERPRISE_EVENT_STATUSES, { default: 'saved' }),
    notes: text(),
    tags: list(),
  },
  inboxItems: {
    content: text({ required: true }),
    type: enumOf(INBOX_TYPES, { default: 'other' }),
    url: url(),
    archivedAt: timestamp(),
  },
}

/** Opportunity rating fields, in dimension order. */
export const RATING_FIELDS = EVALUATION_DIMENSIONS.map((dimension) => dimension.field)

/** Review fields that apply to only one type (02 §B7). */
export const REVIEW_INTERVIEW_ONLY_FIELDS = ['opportunityId', 'stage', 'round', 'format', 'process', 'questions']
export const REVIEW_WORK_ONLY_FIELDS = ['workPeriod', 'roleDescription']

/** System fields present on every record. */
export const SYSTEM_FIELDS = ['id', 'createdAt', 'updatedAt']

/* ------------------------------------------------------------------ */
/* References (02 §B11)                                                */
/* ------------------------------------------------------------------ */

/** many: the field is a refList; deleting the target removes the ID from the list. */
export const REFERENCES = [
  { from: 'opportunities', field: 'resumeVersionId', to: 'resumeVersions' },
  { from: 'reviews', field: 'opportunityId', to: 'opportunities' },
  { from: 'calendarEvents', field: 'relatedOpportunityId', to: 'opportunities' },
  { from: 'knowledgeItems', field: 'relatedInternshipIds', to: 'internships', many: true },
  { from: 'knowledgeItems', field: 'relatedProjectIds', to: 'projects', many: true },
]

/** Does `record` point to `id` through `reference`? */
export function referencesId(reference, record, id) {
  const value = record?.[reference.field]
  return reference.many ? Array.isArray(value) && value.includes(id) : value === id
}

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

/** Default value for one field definition (null, [], false/true, or enum default). */
export function defaultValueFor(definition) {
  if (definition.kind === 'list' || definition.kind === 'refList') return []
  if (definition.kind === 'bool') return definition.default ?? false
  if (definition.default !== undefined) return definition.default
  return null
}

/** Workspace-level settings (V0.2, D11): stored per workspace and exported with it. */
export function createDefaultSettings() {
  return { opportunityEvaluationWeights: { ...DEFAULT_EVALUATION_WEIGHTS } }
}

/** A fresh empty workspace root object (02 §B1). */
export function createEmptyWorkspace() {
  const workspace = { schemaVersion: SCHEMA_VERSION, lastUpdatedAt: null, settings: createDefaultSettings() }
  for (const collection of COLLECTIONS) workspace[collection] = []
  return workspace
}

/**
 * Default app meta object (02 §B1). Shared by both workspaces, never exported.
 * dismissedTips (V0.2): ids of first-use tips the user closed.
 * locale (V0.3): interface language, or null until the user picks one.
 */
export function createDefaultMeta() {
  return { activeWorkspace: null, lastExportAt: null, lastImportAt: null, dismissedTips: [], locale: null }
}
