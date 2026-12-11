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
 *   3 — V0.3: Career Roadmap (roadmapGoals → roadmapMilestones → roadmapActions,
 *       cascade delete), Coffee Chat (coffeeChats, custom coffeeChatQuestions),
 *       settings.favoriteBuiltinQuestionKeys (07 §5, 08 §3, D15–D18)
 *   4 — V0.4: Knowledge Taxonomy (industries, companies, roles), resources,
 *       contacts, interviewPreparations, weeklyReviews; new fields and links on
 *       knowledgeItems, opportunities, coffeeChats, roadmapGoals, roadmapActions
 *       (11_V0.4_Product_Spec §8.3, 12_V0.4_P0_Inventory D1–D10)
 */

import { t } from '../i18n/index.js'

export const SCHEMA_VERSION = 4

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
  // V0.3
  'roadmapGoals',
  'roadmapMilestones',
  'roadmapActions',
  'coffeeChats',
  'coffeeChatQuestions',
  // V0.4
  'industries',
  'companies',
  'roles',
  'resources',
  'contacts',
  'interviewPreparations',
  'weeklyReviews',
]

/* ------------------------------------------------------------------ */
/* Enums: lowercase snake_case values, translated UI labels (02 §B2)   */
/* ------------------------------------------------------------------ */

/**
 * Enum option list. `label` is read from the i18n dictionary
 * (enums.<name>.<value>) in the active language each time it is used.
 */
const options = (name, values) =>
  values.map((value) => ({
    value,
    get label() {
      return t(`enums.${name}.${value}`)
    },
  }))

export const OPPORTUNITY_CATEGORIES = options('opportunityCategory', ['internship', 'full_time', 'part_time', 'program', 'other'])

export const WORK_MODES = options('workMode', ['on_site', 'hybrid', 'remote', 'unknown'])

export const OPPORTUNITY_STATUSES = options('opportunityStatus', ['saved', 'researching', 'planned', 'preparing', 'applied', 'interviewing', 'offered', 'rejected', 'withdrawn', 'closed'])

export const KNOWLEDGE_CATEGORIES = options('knowledgeCategory', ['article', 'industry_research', 'role_knowledge', 'skill_note', 'career_insight'])

export const READ_STATUSES = options('readStatus', ['to_read', 'reading', 'completed'])

export const REVIEW_TYPES = options('reviewType', ['interview', 'work'])

export const INTERVIEW_FORMATS = options('interviewFormat', ['online', 'on_site', 'phone', 'other'])

export const PUBLISH_STATUSES = options('publishStatus', ['draft', 'ready', 'published'])

export const PROFILE_TYPES = options('profileType', ['portfolio', 'github', 'linkedin', 'website', 'certificate', 'other'])

export const EVENT_TYPES = options('eventType', ['deadline', 'interview', 'career_event', 'workshop', 'task', 'other'])

export const EVENT_STATUSES = options('eventStatus', ['upcoming', 'completed', 'cancelled'])

export const ENTERPRISE_EVENT_TYPES = options('enterpriseEventType', ['company_briefing', 'career_fair', 'company_visit', 'workshop', 'other'])

export const ENTERPRISE_EVENT_STATUSES = options('enterpriseEventStatus', ['saved', 'registered', 'attended', 'cancelled'])

export const INBOX_TYPES = options('inboxType', ['idea', 'question', 'goal', 'resource', 'other'])

/** Goals and Milestones (07 §3.3). */
export const ROADMAP_STATUSES = options('roadmapStatus', ['not_started', 'in_progress', 'completed', 'on_hold'])

/** Actions only: the four shared statuses plus `blocked` (V0.4 §4.6.2, Q5). */
export const ROADMAP_ACTION_STATUSES = options('roadmapStatus', ['not_started', 'in_progress', 'completed', 'on_hold', 'blocked'])

/** Roadmap Action priority (V0.4 §4.6.3). */
export const PRIORITIES = options('priority', ['high', 'medium', 'low'])

/** Resource Directory categories (V0.4 §4.2.2). */
export const RESOURCE_CATEGORIES = options('resourceCategory', [
  'job_platform',
  'learning',
  'technical',
  'career_insight',
  'industry_research',
  'company_research',
])

/** Interview Preparation status (V0.4 §4.4.2). */
export const INTERVIEW_PREP_STATUSES = options('interviewPrepStatus', ['preparing', 'ready', 'completed'])

export const COFFEE_CHAT_STATUSES = options('coffeeChatStatus', ['planned', 'completed', 'cancelled'])

export const MEETING_TYPES = options('meetingType', ['online', 'in_person', 'other'])

/** Question topics, shared by built-in and custom questions (07 §3.4 A). */
export const QUESTION_TOPICS = options('questionTopic', [
  'career_path',
  'role_responsibilities',
  'industry',
  'company_culture',
  'skills_and_development',
  'recruiting_and_application',
  'career_advice',
  'other',
])

/** UI label for an enum value; falls back to the raw value. */
export function getLabel(optionList, value) {
  return optionList.find((option) => option.value === value)?.label ?? value ?? ''
}

/* ------------------------------------------------------------------ */
/* Opportunity status groups (02 §B3)                                  */
/* ------------------------------------------------------------------ */

export const TERMINAL_STATUSES = ['offered', 'rejected', 'withdrawn', 'closed']

const statusGroup = (key, statuses) => ({
  statuses,
  get label() {
    return t(`enums.statusGroup.${key}`)
  },
})

export const STATUS_GROUPS = {
  saved: statusGroup('saved', ['saved', 'researching', 'planned']),
  in_progress: statusGroup('in_progress', ['preparing', 'applied']),
  interviewing: statusGroup('interviewing', ['interviewing']),
  completed: statusGroup('completed', TERMINAL_STATUSES),
  active: statusGroup('active', ['preparing', 'applied', 'interviewing']),
  open: statusGroup(
    'open',
    OPPORTUNITY_STATUSES.map((s) => s.value).filter((s) => !TERMINAL_STATUSES.includes(s)),
  ),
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
  roadmap: { not_started: 'neutral', in_progress: 'primary', completed: 'success', on_hold: 'muted' },
  coffeeChat: { planned: 'primary', completed: 'success', cancelled: 'muted' },
  interviewPrep: { preparing: 'warning', ready: 'primary', completed: 'success' },
}

/* ------------------------------------------------------------------ */
/* Opportunity evaluation (04 §3.1, decisions D2, D11, D12)            */
/* ------------------------------------------------------------------ */

export const RATING_MIN = 1
export const RATING_MAX = 5

/** The five dimensions, in display order. `key` names the weight, `field` the rating. */
const dimension = (key, field) => ({
  key,
  field,
  get label() {
    return t(`evaluation.dimensions.${key}`)
  },
  get description() {
    return t(`evaluation.descriptions.${key}`)
  },
})

export const EVALUATION_DIMENSIONS = [
  dimension('interest', 'interestRating'),
  dimension('skillMatch', 'skillMatchRating'),
  dimension('careerValue', 'careerValueRating'),
  dimension('workingConditions', 'workingConditionsRating'),
  dimension('applicationFeasibility', 'applicationFeasibilityRating'),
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
 *   objectList  object[]      (V0.3; items shaped by `item`, a map of sub-field kinds:
 *                              text, int, bool. Used by coffeeChats.selectedQuestions
 *                              and, from V0.4, by checklists, follow-ups and interview
 *                              questions — not a general nested-field system, 07 §5 / D15)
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
const int = (min, max, extra = {}) => ({ kind: 'int', min, ...(max === undefined ? {} : { max }), ...extra })
const ref = (collection, extra = {}) => ({ kind: 'ref', collection, ...extra })
const refList = (collection) => ({ kind: 'refList', collection })
const timestamp = (extra = {}) => ({ kind: 'timestamp', ...extra })
const rating = () => int(RATING_MIN, RATING_MAX)
/** itemLabels: dictionary node naming the item's parts in validation messages. */
const objectList = (item, itemLabels) => ({ kind: 'objectList', item, itemLabels })

/**
 * One question added to a Coffee Chat (07 §3.4 B, D17): a snapshot, so deleting
 * a custom question never leaves a dangling reference.
 *   id         unique within the chat
 *   builtinKey key of a built-in question (shown in the current interface
 *              language; `text` is the fallback), or null for custom and
 *              chat-only questions
 *   text       question text snapshot (required)
 *   answer     the answer, or null
 *   sortOrder  display order within the chat (integer ≥ 0)
 */
export const SELECTED_QUESTION_FIELDS = {
  id: { kind: 'text', required: true },
  builtinKey: { kind: 'text' },
  text: { kind: 'text', required: true },
  answer: { kind: 'text' },
  sortOrder: { kind: 'int', min: 0, required: true },
}

/** One checklist step or follow-up (V0.4: Action checklist, Interview Preparation checklist, Coffee Chat follow-ups). */
export const CHECKLIST_ITEM_FIELDS = {
  id: { kind: 'text', required: true },
  text: { kind: 'text', required: true },
  done: { kind: 'bool', default: false },
  sortOrder: { kind: 'int', min: 0, required: true },
}

/** One interview question with its answer draft (V0.4 §4.4.2). */
export const PREP_QUESTION_FIELDS = {
  id: { kind: 'text', required: true },
  question: { kind: 'text', required: true },
  answerDraft: { kind: 'text' },
  sortOrder: { kind: 'int', min: 0, required: true },
}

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
    // V0.4 (D2): optional links next to the company / position text
    companyId: ref('companies'),
    roleId: ref('roles'),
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
    // V0.4 (D1)
    industryIds: refList('industries'),
    companyIds: refList('companies'),
    roleIds: refList('roles'),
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
  // ---- V0.3: Career Roadmap (07 §3.3) ----
  roadmapGoals: {
    title: text({ required: true }),
    description: text(),
    targetDate: date(),
    status: enumOf(ROADMAP_STATUSES, { default: 'not_started' }),
    notes: text(),
    linkedInboxItemIds: refList('inboxItems'),
    // V0.4 SMART (§4.6.4); Time-bound is targetDate
    specific: text(),
    measurable: text(),
    achievable: text(),
    relevant: text(),
  },
  roadmapMilestones: {
    goalId: ref('roadmapGoals', { required: true }),
    title: text({ required: true }),
    description: text(),
    targetDate: date(),
    status: enumOf(ROADMAP_STATUSES, { default: 'not_started' }),
    sortOrder: int(0, undefined, { required: true }),
  },
  roadmapActions: {
    milestoneId: ref('roadmapMilestones', { required: true }),
    title: text({ required: true }),
    description: text(),
    dueDate: date(),
    status: enumOf(ROADMAP_ACTION_STATUSES, { default: 'not_started' }),
    sortOrder: int(0, undefined, { required: true }),
    // V0.4 (§4.6.3)
    priority: enumOf(PRIORITIES),
    startDate: date(),
    estimatedHours: int(0),
    checklist: objectList(CHECKLIST_ITEM_FIELDS, 'fields.checklistItem'),
    completedAt: timestamp({ system: true }),
    knowledgeIds: refList('knowledgeItems'),
    internshipIds: refList('internships'),
    projectIds: refList('projects'),
    opportunityIds: refList('opportunities'),
    coffeeChatId: ref('coffeeChats'),
  },
  // ---- V0.3: Coffee Chat (07 §3.4) ----
  coffeeChats: {
    contactName: text(),
    company: text(),
    jobTitle: text(),
    meetingDate: date({ required: true }),
    meetingTime: time(),
    meetingType: enumOf(MEETING_TYPES),
    selectedQuestions: objectList(SELECTED_QUESTION_FIELDS, 'fields.selectedQuestion'),
    reflection: text(),
    followUpActions: text(),
    status: enumOf(COFFEE_CHAT_STATUSES, { default: 'planned' }),
    // V0.4 (§4.5.2); contactName, company, jobTitle stay as the meeting-time snapshot
    generalNotes: text(),
    keyTakeaways: list(),
    followUps: objectList(CHECKLIST_ITEM_FIELDS, 'fields.checklistItem'),
    contactId: ref('contacts'),
    companyId: ref('companies'),
    roleId: ref('roles'),
    knowledgeIds: refList('knowledgeItems'),
  },
  /** Custom questions only; built-in ones are constants (src/config/coffeeChatQuestions.js). */
  coffeeChatQuestions: {
    text: text({ required: true }),
    topic: enumOf(QUESTION_TOPICS, { default: 'other' }),
    favorite: bool(false),
  },
  // ---- V0.4: Knowledge Taxonomy (§4.1.1, D1) ----
  industries: {
    name: text({ required: true }),
    description: text(),
    tags: list(),
    notes: text(),
  },
  companies: {
    name: text({ required: true }),
    description: text(),
    website: url(),
    tags: list(),
    notes: text(),
  },
  roles: {
    name: text({ required: true }),
    description: text(),
    tags: list(),
    notes: text(),
  },
  // ---- V0.4: Resource Directory (§4.2) ----
  resources: {
    name: text({ required: true }),
    url: { kind: 'url', required: true },
    category: enumOf(RESOURCE_CATEGORIES, { required: true }),
    description: text(),
    tags: list(),
    industryIds: refList('industries'),
    companyIds: refList('companies'),
    roleIds: refList('roles'),
    notes: text(),
  },
  // ---- V0.4: Contacts (§4.3.1, D3) ----
  contacts: {
    name: text({ required: true }),
    companyName: text(),
    companyId: ref('companies'),
    jobTitle: text(),
    linkedinUrl: url(),
    personalWebsite: url(),
    portfolioUrl: url(),
    notes: text(),
    tags: list(),
  },
  // ---- V0.4: Interview Preparation (§4.4.2, D4) ----
  interviewPreparations: {
    opportunityId: ref('opportunities'),
    company: text(),
    position: text(),
    title: text({ required: true }),
    status: enumOf(INTERVIEW_PREP_STATUSES, { default: 'preparing' }),
    companyResearch: text(),
    roleResearch: text(),
    questions: objectList(PREP_QUESTION_FIELDS, 'fields.prepQuestion'),
    skillGaps: text(),
    checklist: objectList(CHECKLIST_ITEM_FIELDS, 'fields.checklistItem'),
    knowledgeIds: refList('knowledgeItems'),
    internshipIds: refList('internships'),
    projectIds: refList('projects'),
    coffeeChatIds: refList('coffeeChats'),
  },
  // ---- V0.4: Weekly Review (§4.6.5) ----
  weeklyReviews: {
    weekStart: date({ required: true }),
    accomplishments: text(),
    unfinished: text(),
    blockers: text(),
    nextFocus: text(),
    notes: text(),
  },
}

/**
 * Fields whose value may appear on only one record of the collection
 * (V0.4: one Weekly Review per week). Checked on save and on import.
 */
export const UNIQUE_FIELDS = {
  weeklyReviews: ['weekStart'],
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

/**
 * many: the field is a refList; deleting the target removes the ID from the list.
 * onDelete: 'clear' (default) keeps the referencing record and clears the link;
 *   'cascade' (V0.3, Roadmap only) deletes the referencing record too, in the
 *   same write — Goal → its Milestones → their Actions (07 §5, 08 §3.3).
 */
export const REFERENCES = [
  { from: 'opportunities', field: 'resumeVersionId', to: 'resumeVersions' },
  { from: 'reviews', field: 'opportunityId', to: 'opportunities' },
  { from: 'calendarEvents', field: 'relatedOpportunityId', to: 'opportunities' },
  { from: 'knowledgeItems', field: 'relatedInternshipIds', to: 'internships', many: true },
  { from: 'knowledgeItems', field: 'relatedProjectIds', to: 'projects', many: true },
  // V0.3
  { from: 'roadmapMilestones', field: 'goalId', to: 'roadmapGoals', onDelete: 'cascade' },
  { from: 'roadmapActions', field: 'milestoneId', to: 'roadmapMilestones', onDelete: 'cascade' },
  { from: 'roadmapGoals', field: 'linkedInboxItemIds', to: 'inboxItems', many: true },
  // V0.4 (D7): 23 links, all onDelete 'clear'. Links live on the content side.
  { from: 'knowledgeItems', field: 'industryIds', to: 'industries', many: true },
  { from: 'knowledgeItems', field: 'companyIds', to: 'companies', many: true },
  { from: 'knowledgeItems', field: 'roleIds', to: 'roles', many: true },
  { from: 'resources', field: 'industryIds', to: 'industries', many: true },
  { from: 'resources', field: 'companyIds', to: 'companies', many: true },
  { from: 'resources', field: 'roleIds', to: 'roles', many: true },
  { from: 'opportunities', field: 'companyId', to: 'companies' },
  { from: 'opportunities', field: 'roleId', to: 'roles' },
  { from: 'contacts', field: 'companyId', to: 'companies' },
  { from: 'coffeeChats', field: 'contactId', to: 'contacts' },
  { from: 'coffeeChats', field: 'companyId', to: 'companies' },
  { from: 'coffeeChats', field: 'roleId', to: 'roles' },
  { from: 'coffeeChats', field: 'knowledgeIds', to: 'knowledgeItems', many: true },
  { from: 'interviewPreparations', field: 'opportunityId', to: 'opportunities' },
  { from: 'interviewPreparations', field: 'knowledgeIds', to: 'knowledgeItems', many: true },
  { from: 'interviewPreparations', field: 'internshipIds', to: 'internships', many: true },
  { from: 'interviewPreparations', field: 'projectIds', to: 'projects', many: true },
  { from: 'interviewPreparations', field: 'coffeeChatIds', to: 'coffeeChats', many: true },
  { from: 'roadmapActions', field: 'knowledgeIds', to: 'knowledgeItems', many: true },
  { from: 'roadmapActions', field: 'internshipIds', to: 'internships', many: true },
  { from: 'roadmapActions', field: 'projectIds', to: 'projects', many: true },
  { from: 'roadmapActions', field: 'opportunityIds', to: 'opportunities', many: true },
  { from: 'roadmapActions', field: 'coffeeChatId', to: 'coffeeChats' },
]

/**
 * Collections ordered by `sortOrder` within a parent (07 §3.3, D16):
 * collection → parent reference field. New records go to the end of their
 * parent's list; reordering changes only `sortOrder`, never `updatedAt`.
 */
export const SORTED_COLLECTIONS = {
  roadmapMilestones: 'goalId',
  roadmapActions: 'milestoneId',
}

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
  if (definition.kind === 'list' || definition.kind === 'refList' || definition.kind === 'objectList') return []
  if (definition.kind === 'bool') return definition.default ?? false
  if (definition.default !== undefined) return definition.default
  return null
}

/**
 * Workspace-level settings, stored per workspace and exported with it:
 *   opportunityEvaluationWeights (V0.2, D11)
 *   favoriteBuiltinQuestionKeys (V0.3, D15): favourite built-in Coffee Chat
 *     questions; custom questions keep their own `favorite` flag.
 */
export function createDefaultSettings() {
  return { opportunityEvaluationWeights: { ...DEFAULT_EVALUATION_WEIGHTS }, favoriteBuiltinQuestionKeys: [] }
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
