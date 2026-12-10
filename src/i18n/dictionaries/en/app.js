/** App shell, welcome screen, error screens, and data/storage messages. */
export default {
  app: {
    skipToContent: 'Skip to main content',
    loading: 'Loading…',
  },

  welcome: {
    title: 'Your personal career workspace',
    description:
      'Track opportunities and applications, build a career knowledge library, record internships, projects, and interview reviews, and keep career dates in one calendar.',
    createPersonal: 'Create Personal Workspace',
    exploreDemo: 'Explore Demo',
    note: 'Your data stays in this browser only (no account, no cloud). Other browsers or devices will not see it, and clearing browser data removes it — export backups regularly from Settings. The Demo workspace uses fictional sample data and is kept separate from your Personal data.',
  },

  pageError: {
    title: 'This page could not be loaded',
    body: 'Career Hub may have been updated since you opened it, or the connection was interrupted.',
    hint: 'Reload to continue. Your data is safe — it is stored in this browser.',
    reload: 'Reload',
  },

  dataError: {
    unavailableTitle: 'Browser storage is unavailable',
    unavailableHint:
      "Career Hub stores data in this browser's LocalStorage. Allow site data for this page (or leave strict private mode) and reload.",
    title: "We couldn't read your {workspace} workspace data",
    body: 'The stored data has not been changed. You can download it exactly as it is (for example to fix it or keep a copy), or reset this workspace. You can also switch to the other workspace from the top bar.',
    showDetails: { one: 'Show details ({count} problem)', other: 'Show details ({count} problems)' },
    more: '…and {count} more.',
    download: 'Download Raw Data',
    reset: 'Reset This Workspace',
    resetTitle: 'Reset the {workspace} workspace?',
    resetDemoMessage:
      'The stored Demo data will be permanently replaced with fresh sample data. Your Personal workspace is not affected.',
    resetPersonalMessage:
      'The stored Personal data will be permanently replaced with an empty workspace. Download the raw data first if you may need it. The Demo workspace is not affected.',
    resetConfirm: 'Reset Workspace',
    noRawData: 'There is no stored data to download.',
  },

  externalChange: {
    notice: 'This workspace was updated in another tab. Your input here has been kept.',
    overwrite: 'Saving will overwrite this record with the values in this form.',
  },

  storage: {
    full: 'Browser storage is full. Export a backup and remove some data, then try again.',
    unavailable: 'Browser storage is not available (it may be blocked or in a restricted private mode).',
    notAvailable: 'Browser storage is not available.',
    invalidJson: 'The stored data is not valid JSON.',
    wrongFormat: 'The stored data does not match the expected format.',
    notSerializable: 'The data could not be serialized.',
    noPersonalToExport: 'There is no Personal workspace to export yet.',
    personalUnreadableExport:
      'Personal data cannot be read, so it cannot be exported. Open the Personal workspace to download the raw data.',
    personalUnreadableCount: 'The current Personal data cannot be read, so its records cannot be counted.',
  },

  dataFormat: {
    notWorkspace: 'The data is not a Career Hub workspace object.',
    unknownVersion: 'Unknown schema version: {version}.',
    newerVersion: 'This data was created by a newer version of Career Hub (schema {version}). This app supports schema {supported}.',
    noMigration: 'No migration from schema {version}.',
    unsupportedVersion: 'Unsupported schema version: {version} (this app supports {supported}).',
    invalidLastUpdated: 'lastUpdatedAt must be an ISO timestamp or null.',
    missingCollection: '"{collection}" is missing or is not a list.',
    notRecord: '{path} is not a record object.',
    duplicateId: '{location} · id: duplicate ID in {collection}.',
    danglingReference: '{location} · {field}: no {target} with this ID.',
    fileEmpty: 'The file is empty.',
    fileNotJson: 'The file is not valid JSON ({detail}).',
    backupProblems: { one: 'The backup has {count} problem. Nothing was imported.', other: 'The backup has {count} problems. Nothing was imported.' },
  },

  workspaceToast: {
    notReady: 'No workspace is open.',
    createFailed: 'Could not create the Personal workspace. {detail}',
    created: 'Personal workspace created.',
    resetDemoFailed: 'Could not reset Demo data. {detail}',
    demoReset: 'Demo data has been reset.',
    resetFailed: 'Could not reset the workspace. {detail}',
    personalReset: 'Personal workspace has been reset.',
    demoWorkspaceReset: 'Demo workspace has been reset.',
    importFailed: 'Import failed. Your data was not changed. {detail}',
    imported: 'Backup imported into the Personal workspace.',
    saveFailed: 'Could not save. {detail}',
    recordGone: 'This record no longer exists.',
    updatedElsewhere: 'Data was updated in another tab.',
    unreadableElsewhere: 'Data was changed in another tab and can no longer be read here.',
  },
}
