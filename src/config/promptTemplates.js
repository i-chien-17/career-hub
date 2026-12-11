/**
 * AI Prompt Builder templates (V0.4 §4.7.2 – §4.7.3, FR-AI-09/10). Written in
 * code: not stored, not editable by users, no prompt history.
 *
 * Each template:
 *   id, modules: the collections whose pages offer it
 *   output: 'text' | 'json' (json: outputInstructions() describes the schema)
 *   sections: data the user can tick — { key, collections, build(workspace, record, collection) → text,
 *     defaultOn?, locked? }. A section may read several collections (FR-AI-10).
 *   commonRules / rules: instruction keys; every template forbids made-up facts (FR-AI-11).
 *   ruleParams: extra placeholders for the rules ({today} is always given).
 *   result: what can be done with the pasted result —
 *     { kind: 'roadmapPlan' } | { kind: 'createKnowledge' } | { kind: 'append', fields(collection) } | { kind: 'view' }
 *   thirdParty: the data may describe other people (a reminder is shown before copying).
 * Text (task, rules, output, section labels) is in the i18n dictionaries under prompts.*.
 * Adding a template means adding an entry here and its text there.
 */
import { INBOX_TYPES, getLabel } from '../data/schema.js'
import { PLAN_LIMITS } from '../data/aiRoadmapPlan.js'
import { fieldLines, joinBlocks } from '../data/promptBuilder.js'
import { chatQuestions } from '../selectors/coffeeChats.js'
import { sortedItems } from '../selectors/orderedItems.js'
import { getLinkedKnowledge } from '../selectors/knowledgeLinks.js'
import { goalMilestones, linkedInboxItems, milestoneActions } from '../selectors/roadmap.js'
import { recordsByIds } from '../selectors/taxonomy.js'
import { t } from '../i18n/index.js'

const COMMON_RULES = ['prompts.common.noFabrication', 'prompts.common.markUnknown']

/** Experience fields sent to the AI (shared by Interview Preparation and Resume Writing). */
const INTERNSHIP_FIELDS = ['company', 'position', 'startDate', 'endDate', 'description', 'responsibilities', 'tools', 'skills', 'problems', 'solutions', 'outcomes']
const PROJECT_FIELDS = ['name', 'category', 'startDate', 'endDate', 'objective', 'role', 'contribution', 'methods', 'tools', 'skills', 'results']

const knowledgeBlock = (items) =>
  joinBlocks(items.map((item) => fieldLines('knowledgeItems', item, ['title', 'summary', 'keyTakeaways'])))

/* ------------------------------------------------------------------ */
/* Roadmap Planning (JSON, §4.6.7)                                     */
/* ------------------------------------------------------------------ */

const roadmapPlanning = {
  id: 'roadmapPlanning',
  modules: ['roadmapGoals'],
  output: 'json',
  sections: [
    {
      key: 'goal',
      collections: ['roadmapGoals'],
      locked: true,
      build: (ws, goal) => fieldLines('roadmapGoals', goal, ['title', 'description', 'targetDate', 'notes']),
    },
    {
      key: 'smart',
      collections: ['roadmapGoals'],
      build: (ws, goal) => fieldLines('roadmapGoals', goal, ['specific', 'measurable', 'achievable', 'relevant']),
    },
    {
      key: 'existingPlan',
      collections: ['roadmapMilestones', 'roadmapActions'],
      build: (ws, goal) =>
        goalMilestones(ws, goal.id)
          .map((milestone) => {
            const head = `- ${milestone.title} (${[milestone.targetDate, t(`enums.roadmapStatus.${milestone.status}`)].filter(Boolean).join(', ')})`
            const actions = milestoneActions(ws, milestone.id).map(
              (action) => `  - ${action.title} (${[action.dueDate, t(`enums.roadmapStatus.${action.status}`)].filter(Boolean).join(', ')})`,
            )
            return [head, ...actions].join('\n')
          })
          .join('\n'),
    },
    {
      key: 'linkedInbox',
      collections: ['inboxItems'],
      defaultOn: false,
      build: (ws, goal) => linkedInboxItems(ws, goal).map((item) => `- ${item.content}`).join('\n'),
    },
  ],
  commonRules: COMMON_RULES,
  rules: ['today', 'additions', 'realistic', 'dates', 'limits'],
  ruleParams: PLAN_LIMITS,
  outputInstructions: () =>
    [
      t('prompts.roadmapPlanning.output'),
      '```json',
      JSON.stringify(
        {
          milestones: [
            {
              title: '…',
              description: null,
              targetDate: 'YYYY-MM-DD',
              actions: [{ title: '…', description: null, dueDate: 'YYYY-MM-DD', priority: 'high', estimatedHours: 4 }],
            },
          ],
        },
        null,
        2,
      ),
      '```',
      t('prompts.roadmapPlanning.fields'),
    ].join('\n'),
  result: { kind: 'roadmapPlan' },
}

/* ------------------------------------------------------------------ */
/* Coffee Chat Summary (text → new Knowledge article)                   */
/* ------------------------------------------------------------------ */

const coffeeChatSummary = {
  id: 'coffeeChatSummary',
  modules: ['coffeeChats'],
  output: 'text',
  thirdParty: true,
  sections: [
    {
      key: 'meeting',
      collections: ['coffeeChats'],
      build: (ws, chat) => fieldLines('coffeeChats', chat, ['company', 'jobTitle', 'meetingDate']),
    },
    {
      key: 'contactName',
      collections: ['coffeeChats'],
      defaultOn: false,
      build: (ws, chat) => fieldLines('coffeeChats', chat, ['contactName']),
    },
    {
      key: 'questions',
      collections: ['coffeeChats'],
      build: (ws, chat) =>
        chatQuestions(chat)
          .filter((entry) => entry.answer?.trim())
          .map((entry) => `Q: ${entry.text}\nA: ${entry.answer}`)
          .join('\n\n'),
    },
    { key: 'generalNotes', collections: ['coffeeChats'], build: (ws, chat) => chat.generalNotes ?? '' },
    { key: 'keyTakeaways', collections: ['coffeeChats'], build: (ws, chat) => (chat.keyTakeaways ?? []).map((item) => `- ${item}`).join('\n') },
    { key: 'reflection', collections: ['coffeeChats'], build: (ws, chat) => chat.reflection ?? '' },
    {
      key: 'followUps',
      collections: ['coffeeChats'],
      defaultOn: false,
      build: (ws, chat) =>
        joinBlocks([sortedItems(chat.followUps).map((item) => `- ${item.text}`).join('\n'), chat.followUpActions ?? ''], '\n'),
    },
  ],
  commonRules: COMMON_RULES,
  rules: ['separate', 'noAdd', 'privacy'],
  result: { kind: 'createKnowledge' },
}

/* ------------------------------------------------------------------ */
/* Interview Preparation (text → append to a field)                     */
/* ------------------------------------------------------------------ */

const interviewPreparation = {
  id: 'interviewPreparation',
  modules: ['interviewPreparations'],
  output: 'text',
  sections: [
    {
      key: 'role',
      collections: ['interviewPreparations', 'opportunities'],
      build: (ws, prep) => {
        const opportunity = ws.opportunities.find((o) => o.id === prep.opportunityId)
        return joinBlocks([
          fieldLines('interviewPreparations', prep, ['company', 'position']),
          opportunity ? fieldLines('opportunities', opportunity, ['description', 'requirements']) : '',
        ], '\n')
      },
    },
    { key: 'research', collections: ['interviewPreparations'], build: (ws, prep) => fieldLines('interviewPreparations', prep, ['companyResearch', 'roleResearch']) },
    { key: 'skillGaps', collections: ['interviewPreparations'], build: (ws, prep) => prep.skillGaps ?? '' },
    {
      key: 'prepQuestions',
      collections: ['interviewPreparations'],
      build: (ws, prep) =>
        sortedItems(prep.questions)
          .map((q) => (q.answerDraft?.trim() ? `Q: ${q.question}\nA: ${q.answerDraft}` : `Q: ${q.question}`))
          .join('\n\n'),
    },
    { key: 'linkedKnowledge', collections: ['knowledgeItems'], build: (ws, prep) => knowledgeBlock(recordsByIds(ws, 'knowledgeItems', prep.knowledgeIds)) },
    {
      key: 'linkedExperience',
      collections: ['internships', 'projects'],
      build: (ws, prep) =>
        joinBlocks([
          ...recordsByIds(ws, 'internships', prep.internshipIds).map((r) => fieldLines('internships', r, INTERNSHIP_FIELDS)),
          ...recordsByIds(ws, 'projects', prep.projectIds).map((r) => fieldLines('projects', r, PROJECT_FIELDS)),
        ]),
    },
    {
      key: 'linkedChats',
      collections: ['coffeeChats'],
      defaultOn: false,
      build: (ws, prep) =>
        joinBlocks(recordsByIds(ws, 'coffeeChats', prep.coffeeChatIds).map((chat) => fieldLines('coffeeChats', chat, ['company', 'jobTitle', 'generalNotes', 'keyTakeaways']))),
    },
  ],
  commonRules: COMMON_RULES,
  rules: ['questions', 'feedback', 'gaps'],
  result: { kind: 'append', fields: () => ['companyResearch', 'roleResearch', 'skillGaps'] },
}

/* ------------------------------------------------------------------ */
/* Resume Writing (text → append to a field)                            */
/* ------------------------------------------------------------------ */

const resumeWriting = {
  id: 'resumeWriting',
  modules: ['internships', 'projects'],
  output: 'text',
  sections: [
    {
      key: 'experience',
      collections: ['internships', 'projects'],
      locked: true,
      build: (ws, record, collection) => fieldLines(collection, record, collection === 'internships' ? INTERNSHIP_FIELDS : PROJECT_FIELDS),
    },
    {
      key: 'reflection',
      collections: ['internships', 'projects'],
      defaultOn: false,
      build: (ws, record) => record.reflection ?? '',
    },
    {
      key: 'linkedKnowledge',
      collections: ['knowledgeItems'],
      defaultOn: false,
      build: (ws, record, collection) => knowledgeBlock(getLinkedKnowledge(ws, collection, record.id)),
    },
  ],
  commonRules: COMMON_RULES,
  rules: ['bullets', 'numbers', 'honest'],
  result: {
    kind: 'append',
    fields: (collection) => (collection === 'internships' ? ['description', 'outcomes', 'reflection'] : ['contribution', 'results', 'reflection']),
  },
}

/* ------------------------------------------------------------------ */
/* Career Inbox Analysis (text → view or copy only)                     */
/* ------------------------------------------------------------------ */

const inboxLines = (items) => items.map((item) => `- [${getLabel(INBOX_TYPES, item.type)}] ${item.content}${item.url ? ` (${item.url})` : ''}`).join('\n')

const inboxAnalysis = {
  id: 'inboxAnalysis',
  modules: ['inboxItems'],
  output: 'text',
  sections: [
    { key: 'openItems', collections: ['inboxItems'], build: (ws) => inboxLines(ws.inboxItems.filter((item) => !item.archivedAt)) },
    { key: 'archivedItems', collections: ['inboxItems'], defaultOn: false, build: (ws) => inboxLines(ws.inboxItems.filter((item) => item.archivedAt)) },
  ],
  commonRules: COMMON_RULES,
  rules: ['themes', 'next', 'modules'],
  result: { kind: 'view' },
}

export const PROMPT_TEMPLATES = { roadmapPlanning, coffeeChatSummary, interviewPreparation, resumeWriting, inboxAnalysis }

/** Templates offered on a collection's pages (FR-AI-02). */
export const templatesFor = (collection) => Object.values(PROMPT_TEMPLATES).filter((template) => template.modules.includes(collection))
