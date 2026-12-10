/**
 * Test helpers: turn a current workspace into the exact shape an older app
 * stored.
 *   toV1Workspace — V0.1: schemaVersion 1, no settings, no V0.2/V0.3
 *     collections, and no V0.2 record fields.
 *   toV2Workspace — V0.2: schemaVersion 2, settings without V0.3 entries, no
 *     V0.3 collections.
 */
import { RATING_FIELDS } from '../data/schema.js'

const V2_OPPORTUNITY_FIELDS = [...RATING_FIELDS, 'evaluationNotes', 'evaluatedAt']
const V2_KNOWLEDGE_FIELDS = ['relatedInternshipIds', 'relatedProjectIds']

const omit = (record, fields) => Object.fromEntries(Object.entries(record).filter(([key]) => !fields.includes(key)))

const V3_COLLECTIONS = ['roadmapGoals', 'roadmapMilestones', 'roadmapActions', 'coffeeChats', 'coffeeChatQuestions']

export function toV2Workspace(workspace) {
  const v2 = { ...workspace, schemaVersion: 2, settings: { opportunityEvaluationWeights: { ...workspace.settings.opportunityEvaluationWeights } } }
  for (const collection of V3_COLLECTIONS) delete v2[collection]
  return v2
}

export function toV1Workspace(workspace) {
  const v1 = { ...toV2Workspace(workspace), schemaVersion: 1 }
  delete v1.settings
  delete v1.enterpriseEvents
  delete v1.inboxItems
  v1.opportunities = workspace.opportunities.map((record) => omit(record, V2_OPPORTUNITY_FIELDS))
  v1.knowledgeItems = workspace.knowledgeItems.map((record) => omit(record, V2_KNOWLEDGE_FIELDS))
  return v1
}
