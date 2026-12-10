/**
 * English UI text. Keys must match zh-TW.js exactly (checked by i18n tests).
 * Terms follow docs/09_V0.3_zh-TW_Glossary.md.
 */
export default {
  language: {
    pickerLabel: 'Interface language',
    settingsTitle: 'Language',
    settingsDescription:
      'Choose the interface language. Only labels and messages change; your records stay exactly as you entered them. The choice applies to both Personal and Demo and is not included in exported data.',
  },

  nav: {
    mainNavigation: 'Main navigation',
    openNavigation: 'Open navigation',
    closeNavigation: 'Close navigation',
    groups: {
      jobSearch: 'Job Search',
      growth: 'Growth',
      planning: 'Planning',
    },
    items: {
      dashboard: 'Dashboard',
      opportunities: 'Opportunities',
      events: 'Enterprise Events',
      knowledge: 'Knowledge Library',
      experience: 'Experience Hub',
      coffeeChats: 'Coffee Chat',
      inbox: 'Career Inbox',
      roadmap: 'Career Roadmap',
      calendar: 'Career Calendar',
      settings: 'Settings',
      help: 'Help & Guide',
    },
  },

  pageTitles: {
    opportunityDetails: 'Opportunity Details',
    knowledgeDetails: 'Knowledge Details',
    eventDetails: 'Event Details',
    goalDetails: 'Goal Details',
    coffeeChatDetails: 'Coffee Chat Details',
    notFound: 'Page Not Found',
  },

  deadline: {
    overdue: { one: 'Overdue by {count} day', other: 'Overdue by {count} days' },
    dueToday: 'Due today',
    dueTomorrow: 'Due tomorrow',
    inDays: { one: 'In {count} day', other: 'In {count} days' },
  },

  validation: {
    required: '{label} is required.',
    invalidValue: '{label} has an invalid value.',
    mustBeText: '{label} must be text.',
    unsupportedValue: '{label} has an unsupported value "{value}".',
    invalidDate: '{label} must be a valid date (YYYY-MM-DD).',
    invalidTime: '{label} must be a valid time (HH:mm).',
    invalidUrl: '{label} must be a full http:// or https:// URL.',
    mustBeTextList: '{label} must be a list of text items.',
    mustBeBoolean: '{label} must be true or false.',
    intRange: '{label} must be a whole number from {min} to {max}.',
    intMin: '{label} must be a whole number of at least {min}.',
    invalidReference: '{label} has an invalid reference.',
    mustBeIdList: '{label} must be a list of record IDs.',
    mustBeTimestamp: '{label} must be an ISO timestamp.',
    idMissing: 'ID is missing.',
    endDateBeforeStart: 'End date cannot be earlier than start date.',
    allDayNoStartTime: 'All-day events cannot have a start time.',
    allDayNoEndTime: 'All-day events cannot have an end time.',
    startTimeRequired: 'Start time is required when the event is not all-day.',
    endTimeBeforeStart: 'End time cannot be earlier than start time on the same day.',
    notForWorkReviews: '{label} does not apply to work reviews.',
    notForInterviewReviews: '{label} does not apply to interview reviews.',
    danglingReference: '{label}: no {target} with this ID.',
    referenceTargets: {
      opportunities: 'opportunity',
      resumeVersions: 'resume version',
      internships: 'internship',
      projects: 'project',
      inboxItems: 'Career Inbox item',
      roadmapGoals: 'goal',
      roadmapMilestones: 'milestone',
    },
    mustBeObjectList: '{label} must be a list of items.',
    itemNotObject: '{label}: item {index} is not a valid entry.',
    itemFieldRequired: '{label}: item {index} is missing its {part}.',
    itemFieldInvalid: '{label}: item {index} has an invalid {part}.',
    itemDuplicateId: '{label}: item {index} repeats an ID used by another item.',
    favoritesInvalid: 'Favorite built-in questions must be a list of question keys.',
    weightsInvalid: 'Evaluation weights are missing or invalid.',
    weightRange: '{label} weight must be a whole number from 0 to 100.',
    weightUnknown: 'Unknown evaluation weight "{key}".',
    weightsTotal: 'Weights must add up to 100% (currently {total}%).',
  },
}
