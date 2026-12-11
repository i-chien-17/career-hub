/**
 * Test helpers: turn a current workspace into the exact shape an older app
 * stored.
 *   toV1Workspace — V0.1: schemaVersion 1, no settings, no V0.2/V0.3/V0.4
 *     collections, and no V0.2 record fields.
 *   toV2Workspace — V0.2: schemaVersion 2, settings without V0.3 entries, no
 *     V0.3/V0.4 collections.
 *   toV3Workspace — V0.3: schemaVersion 3, no V0.4 collections and no V0.4
 *     record fields; Action statuses limited to the V0.3 four.
 */
import { FIELD_DEFINITIONS, RATING_FIELDS, defaultValueFor } from '../data/schema.js'

const V2_OPPORTUNITY_FIELDS = [...RATING_FIELDS, 'evaluationNotes', 'evaluatedAt']
const V2_KNOWLEDGE_FIELDS = ['relatedInternshipIds', 'relatedProjectIds']

const omit = (record, fields) => Object.fromEntries(Object.entries(record).filter(([key]) => !fields.includes(key)))

const V3_COLLECTIONS = ['roadmapGoals', 'roadmapMilestones', 'roadmapActions', 'coffeeChats', 'coffeeChatQuestions']

/** V0.4 (schema 4) additions. */
export const V4_COLLECTIONS = ['industries', 'companies', 'roles', 'resources', 'contacts', 'interviewPreparations', 'weeklyReviews']
export const V4_FIELDS = {
  opportunities: ['companyId', 'roleId'],
  knowledgeItems: ['industryIds', 'companyIds', 'roleIds'],
  roadmapGoals: ['specific', 'measurable', 'achievable', 'relevant'],
  roadmapActions: [
    'priority',
    'startDate',
    'estimatedHours',
    'checklist',
    'completedAt',
    'knowledgeIds',
    'internshipIds',
    'projectIds',
    'opportunityIds',
    'coffeeChatId',
  ],
  coffeeChats: ['generalNotes', 'keyTakeaways', 'followUps', 'contactId', 'companyId', 'roleId', 'knowledgeIds'],
}

/**
 * Records with the V0.4 fields removed, for exact (toEqual) comparison of
 * upgraded records with what an older app stored.
 */
export function withoutV4Fields(collection, records) {
  return records.map((record) => omit(record, V4_FIELDS[collection] ?? []))
}

/**
 * V0.4 fields that are missing or not at their default value on upgraded
 * records, as "collection[index].field" strings; [] when every one is present
 * with its default.
 */
export function v4FieldsNotDefault(collection, records) {
  const problems = []
  records.forEach((record, index) => {
    for (const field of V4_FIELDS[collection] ?? []) {
      const expected = JSON.stringify(defaultValueFor(FIELD_DEFINITIONS[collection][field]))
      if (!Object.hasOwn(record, field) || JSON.stringify(record[field]) !== expected) problems.push(`${collection}[${index}].${field}`)
    }
  })
  return problems
}

export function toV3Workspace(workspace) {
  const v3 = { ...workspace, schemaVersion: 3 }
  for (const collection of V4_COLLECTIONS) delete v3[collection]
  for (const [collection, fields] of Object.entries(V4_FIELDS)) {
    v3[collection] = (workspace[collection] ?? []).map((record) => omit(record, fields))
  }
  v3.roadmapActions = v3.roadmapActions.map((record) => (record.status === 'blocked' ? { ...record, status: 'on_hold' } : record))
  return v3
}

export function toV2Workspace(workspace) {
  const v3 = toV3Workspace(workspace)
  const v2 = { ...v3, schemaVersion: 2, settings: { opportunityEvaluationWeights: { ...workspace.settings.opportunityEvaluationWeights } } }
  for (const collection of V3_COLLECTIONS) delete v2[collection]
  return v2
}

export function toV1Workspace(workspace) {
  const v1 = { ...toV2Workspace(workspace), schemaVersion: 1 }
  delete v1.settings
  delete v1.enterpriseEvents
  delete v1.inboxItems
  v1.opportunities = v1.opportunities.map((record) => omit(record, V2_OPPORTUNITY_FIELDS))
  v1.knowledgeItems = v1.knowledgeItems.map((record) => omit(record, V2_KNOWLEDGE_FIELDS))
  return v1
}
