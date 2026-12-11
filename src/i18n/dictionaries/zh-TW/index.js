/**
 * zh-TW dictionary, assembled from one file per area. Keys must match the other
 * language exactly (checked by src/i18n/i18n.test.js).
 */
import core from './core.js'
import app from './app.js'
import common from './common.js'
import dashboard from './dashboard.js'
import enums from './enums.js'
import fields from './fields.js'
import lists from './lists.js'
import help from './help.js'
import calendar from './calendar.js'
import inbox from './inbox.js'
import experience from './experience.js'
import knowledge from './knowledge.js'
import events from './events.js'
import opportunities from './opportunities.js'
import forms from './forms.js'
import settings from './settings.js'
import coffeeChat from './coffeeChat.js'
import roadmap from './roadmap.js'
import aiImport from './aiImport.js'
import taxonomy from './taxonomy.js'
import resources from './resources.js'
import contacts from './contacts.js'
import interviewPrep from './interviewPrep.js'
import aiPrompt from './aiPrompt.js'
import markdownExport from './markdownExport.js'

export default {
  ...core,
  ...app,
  ...common,
  ...dashboard,
  ...enums,
  ...fields,
  ...lists,
  ...help,
  ...calendar,
  ...inbox,
  ...experience,
  ...knowledge,
  ...events,
  ...opportunities,
  ...forms,
  ...settings,
  ...coffeeChat,
  ...roadmap,
  ...aiImport,
  ...taxonomy,
  ...resources,
  ...contacts,
  ...interviewPrep,
  ...aiPrompt,
  ...markdownExport,
}
