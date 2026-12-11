/** Single-record Markdown export (V0.4 F08, §4.8). */
export default {
  markdownExport: {
    open: 'Export Markdown',
    title: 'Export as Markdown',
    description: 'Preview of this {type}. Copy it, or download it as a .md file.',
    types: { knowledgeItems: 'Knowledge Article', internships: 'Internship', projects: 'Project', coffeeChats: 'Coffee Chat' },
    sections: { questions: 'Questions and answers', followUps: 'Follow-ups' },
    note: 'The preview is exactly what will be copied or downloaded. Only this record\'s own fields are included, not its linked records. Everything happens in your browser; nothing is sent anywhere.',
    thirdParty:
      'This coffee chat may include other people\'s personal information: their name, company, job title, and what you talked about. Check the preview before you copy or download it. Career Hub does not remove or hide anything; to leave something out, edit the coffee chat first.',
    preview: 'Markdown preview',
    fileName: 'File name: {file}',
    copy: 'Copy Markdown',
    copied: 'Markdown copied.',
    copyFailed: 'Could not copy automatically. The text is selected: press Ctrl+C (Cmd+C on Mac).',
    download: 'Download .md',
    downloaded: 'Downloaded {file}.',
  },
}
