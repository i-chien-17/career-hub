/**
 * Test helper: turns a current (schema 2) workspace into the exact shape a
 * V0.1 app stored — schemaVersion 1, no settings, no V0.2 collections, and no
 * V0.2 record fields.
 */
import { RATING_FIELDS } from '../data/schema.js'

const V2_OPPORTUNITY_FIELDS = [...RATING_FIELDS, 'evaluationNotes', 'evaluatedAt']
const V2_KNOWLEDGE_FIELDS = ['relatedInternshipIds', 'relatedProjectIds']

const omit = (record, fields) => Object.fromEntries(Object.entries(record).filter(([key]) => !fields.includes(key)))

export function toV1Workspace(workspace) {
  const v1 = { ...workspace, schemaVersion: 1 }
  delete v1.settings
  delete v1.enterpriseEvents
  delete v1.inboxItems
  v1.opportunities = workspace.opportunities.map((record) => omit(record, V2_OPPORTUNITY_FIELDS))
  v1.knowledgeItems = workspace.knowledgeItems.map((record) => omit(record, V2_KNOWLEDGE_FIELDS))
  return v1
}
