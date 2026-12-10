/** Text shared by record forms, detail pages, and list pages. */
export default {
  forms: {
    requiredNote: 'Fields marked * are required.',
    addHint: 'Press Enter or comma to add.',
    tagsHint: 'Press Enter or comma to add a tag.',
    closesWithoutSaving: '(closes this form without saving)',
    selectCategory: 'Select a category',
    selectType: 'Select a type',
    oneDayHint: 'Leave empty for a one-day event.',
    optionalHint: 'Optional.',
    httpOnlyHint: 'http or https only.',
    date: 'Date',
    time: 'Time',
    sections: {
      basic: 'Basic information',
      notesAndTags: 'Notes and tags',
      dateTime: 'Date and time',
      details: 'Details',
    },
  },

  saveRecord: {
    added: '{title} added.',
    saved: '{title} saved.',
    noChanges: 'No changes to save.',
    deletedElsewhere: 'This {noun} was deleted in another tab, so it can no longer be saved. Copy anything you need, then cancel.',
  },

  detail: {
    timestamps: 'Added {created} · Last updated {updated}',
    sourceLink: 'Source link',
    notFoundText: 'It may have been deleted, or it belongs to the other workspace.',
  },

  notFoundPage: {
    title: 'Page not found',
    description: 'The page you are looking for does not exist.',
    goToDashboard: 'Go to Dashboard',
  },

  knowledgeLink: {
    failed: 'Could not save the link. {reason}',
    fallback: 'The link could not be saved.',
    added: 'Link added.',
    removed: 'Link removed.',
  },

  listPage: {
    clearFilters: 'Clear filters',
    noMatchText: 'Try a different search or clear the filters.',
    showing: 'Showing {shown} of {total}',
    columns: {
      actions: 'Actions',
      lastUpdated: 'Last updated',
    },
  },
}
