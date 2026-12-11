/** Help & Guide page. {placeholders} are filled with links or bold text by the page. */
export default {
  help: {
    title: 'Help & Guide',
    description: 'How Career Hub works, what each section is for, and where your data is kept.',
    onThisPage: 'On this page',
    sections: {
      about: 'What Career Hub is for',
      sections: 'Sections at a glance',
      workspaces: 'Personal and Demo workspaces',
      adding: 'Adding records',
      evaluation: 'Opportunity Priority Score',
      knowledgeTaxonomy: 'Industries, companies, and roles',
      resourceDirectory: 'Resource Directory',
      aiImport: 'AI-assisted Import',
      aiPrompt: 'AI prompts and AI Planning',
      roadmap: 'Career Roadmap',
      interviewPrep: 'Interview preparation',
      contacts: 'Contacts',
      coffeeChat: 'Coffee Chat',
      calendarAndEvents: 'Calendar events and enterprise events',
      calendarExport: 'Exporting to your calendar (.ics)',
      markdownExport: 'Exporting one record as Markdown',
      backup: 'Backups and storage limits',
      feedback: 'Report a problem or suggestion',
    },
    about:
      'Career Hub keeps your career planning in one place: the opportunities you are considering, what you learn, your experience and resumes, and the dates that matter. It is a personal tool — there is no account, and your data stays in this browser.',
    sidebar: 'The sidebar groups the sections by task: Discover, Connect, Develop, and Organize. Help & Guide and the feedback form are reached from Settings.',
    modules: {
      dashboard:
        "Today's priorities, upcoming deadlines, events, and coffee chats, interview preparation in progress, this week's roadmap actions, active goals, and recent activity. Quick Add creates any record.",
      opportunities: 'Jobs, internships, and programs you track, with status, deadline, and an optional evaluation.',
      interviewPrep: 'Research, practice questions with answer drafts, and a checklist for each interview.',
      events: 'Company briefings, career fairs, company visits, and workshops, with registration deadlines.',
      knowledge:
        'Articles, industry research, and skill notes, linkable to your internships and projects — plus the industries, companies, and roles you are exploring.',
      resources: 'Job boards, courses, tools, and research sites you use, by category, linked to industries, companies, and roles.',
      experience: 'Internships, projects, reviews (lessons learned), resume versions, and your career profile.',
      inbox: 'A quick place for ideas, questions, and resources to sort out later.',
      roadmap: 'Career goals broken into milestones and actions, with progress.',
      contacts: 'The people you meet, with the coffee chats linked to each of them.',
      coffeeChats: 'A bilingual question bank and records of your coffee chats: questions, notes, takeaways, reflections, and follow-ups.',
      calendar: 'A month view of everything with a date, including coffee chats. It can be exported as an .ics file.',
      settings: 'Language, backups, workspaces, evaluation weights, these tips, and the feedback form.',
    },
    workspaces: {
      personal: '{name} holds your own data. Only Personal is exported and imported as a backup.',
      demo: '{name} is filled with fictional sample data — the companies, people, and events in it are made up. Use it to try features freely; Settings can reset it at any time.',
      separate: 'The two workspaces are stored separately and never mix. Switch between them at the top of the page.',
    },
    adding: {
      quickAdd:
        '{quickAdd} on the Dashboard creates any kind of record: an opportunity, knowledge item, internship, project, review, calendar event, enterprise event, or inbox item. It can also start an AI-assisted import.',
      addButtons: 'Each section also has its own Add button at the top of the page.',
      inbox: 'Not sure where something belongs yet? Write it down in the {inbox} and sort it out later.',
      links:
        "Links between records — such as a knowledge item and the project it helped with, or the resume version used for an application — are added from the record's detail page or form.",
    },
    evaluation: {
      intro: 'You can rate an opportunity from 1 to 5 on five dimensions. Career Hub combines the ratings with your weights into a {score}.',
      scoreRange: 'Priority Score from 20 to 100',
      callout:
        'The score shows how much you want to pursue an opportunity, based on your own judgment. It is not a chance of getting an offer.',
      caption: 'Evaluation dimensions and default weights',
      consider: 'What to consider',
      defaultWeight: 'Default weight',
      formula: 'Score = the sum of (rating ÷ 5 × weight). All five ratings are needed; otherwise the opportunity shows "Not evaluated".',
      weights: 'Change the weights in {settings}. A weight of 0% leaves that dimension out.',
      deadline: 'The score is shown next to the deadline, never combined with it — check both when deciding what to do first.',
    },
    knowledgeTaxonomy: {
      intro: 'The {page} has four sections: Articles, Industries, Companies, and Roles. Each industry, company, and role has its own page listing everything linked to it.',
      link: 'Link an article to industries, companies, and roles in its form. You can also create a new one there by name and fill in the details later.',
      sameName: 'If a name is already used, Career Hub points you to the existing one. It only warns — two companies may really share a name.',
      roles: 'Role text you typed on older articles stays as it is. On the article page, turn each one into a Role yourself, or link a Role with the same name.',
      opportunities:
        'An opportunity can link to a company and a role. The company and position you typed stay as written on the posting; renaming the company record does not change them.',
      delete: 'Deleting an industry, company, or role only removes the links. Articles, opportunities, and other records are kept.',
    },
    resourceDirectory: {
      intro:
        'The {page} keeps the websites you return to: job platforms, courses, technical references, career insights, and industry or company research. Links open in a new tab.',
      find: 'Browse by category, search by name, URL, or notes, or show only the resources linked to an industry, company, or role.',
      duplicate: 'If a URL is already saved (ignoring http/https, "www.", and a trailing slash), Career Hub points you to the existing resource. It only warns; you can still save.',
      delete: 'Deleting an industry, company, or role only removes it from the resources linked to it. The resources are kept.',
    },
    aiImport: {
      intro:
        '{name} turns a job post, event page, or article into one opportunity, enterprise event, or knowledge item, using an AI chat you already use. Career Hub does not connect to any AI service itself.',
      step1: 'Choose the type and paste the link or text. Career Hub writes a prompt for you to copy.',
      step2: 'Paste the prompt into your AI chat, then copy its JSON reply back into Career Hub.',
      step3: 'Review and edit the result in the usual form. Nothing is saved until you confirm.',
      entry:
        'Start from Quick Add, the Opportunities, Enterprise Events, or Knowledge Library page, or from an item in the {inbox}. The inbox item stays where it is; archive it yourself when you are done.',
      privacy: 'Only what you paste into the AI chat is shared with it. Leave out personal details you do not want to share.',
      check:
        'If the JSON has an unknown field value, a wrong date format, or a missing required field, the whole reply is rejected with the reason. AI can make mistakes — check deadlines, dates, and company details against the source.',
    },
    aiPrompt: {
      intro:
        'Some pages have AI buttons that write a prompt from your own records for an AI chat you already use: {planning} on a roadmap goal, {summary} on a coffee chat, {prep} on an interview preparation, {resume} on an internship or project, and {inbox} on the Career Inbox. Career Hub never sends anything itself.',
      sections: 'Before copying, you see each data section that will be included and can untick it or open it to read exactly what it contains. Sections about other people, such as a contact\'s name, start unticked. You can also edit the prompt before copying it.',
      results:
        'Paste the AI\'s answer back. Depending on the prompt, you can turn it into a new Knowledge Article (checked in the usual form first), append it to a text field after previewing the full result, or just read and copy it. An answer is only ever added after existing text — it never replaces anything.',
      planning:
        'AI Planning asks for new milestones and actions as JSON. The whole reply is checked first: one problem, or more than 10 milestones, 10 actions per milestone, or 100 actions in total, rejects it. Then you can edit, delete, and reorder everything before creating it all at once. New items start as Not Started and go after the goal\'s existing milestones; existing ones are never changed.',
    },
    roadmap: {
      intro: 'The {page} breaks a career goal into smaller steps.',
      levels: 'A goal has milestones; a milestone has actions. Each level has its own status: Not Started, In Progress, Completed, or On Hold.',
      progress: 'Goal progress is the share of its milestones that are completed. Action status does not count toward it.',
      order: 'Use the up and down buttons to reorder milestones and actions. Goals are ordered by status, then target date.',
      delete: 'Deleting a goal also deletes its milestones and actions; deleting a milestone also deletes its actions. The confirmation shows how many.',
      inbox: 'A goal can link to Career Inbox items that inspired it. Deleting an inbox item only removes the link.',
      calendar: 'Action due dates are not added to the Career Calendar.',
      actions: 'An action can have a priority, start and due dates, estimated hours, and links to knowledge, internships, projects, and opportunities. Open its checklist to split it into smaller steps (there is no fourth level).',
      blocked: 'Only actions can be Blocked. Blocked does not count as completed. When an action is completed, the completion time is recorded; it is cleared if the action is reopened.',
      smart: 'A goal can have SMART details (Specific, Measurable, Achievable, Relevant). Time-bound is its target date. All are optional.',
      backward: 'On a goal page, the Backward view works back from the target date and flags a milestone dated after the goal, or an action due after its milestone.',
      weekly: 'Weekly Reviews (a tab on this page) hold one review per week. While writing, the week\'s completed, due, and blocked actions are listed for reference; only what you write is saved.',
    },
    interviewPrep: {
      intro: '{page} gathers what you need before an interview: company and role research, skill gaps, practice questions, and a checklist.',
      start: 'Start one from an opportunity\'s page (Start Interview Prep) or from the Interview Prep page. Choosing an opportunity fills the empty company, position, and title; they stay as written if the opportunity changes later.',
      questions: 'Add the questions you expect, write an answer draft for each, and reorder them. Drafts are saved only in this browser; nothing is generated for you.',
      checklist: 'The checklist works like coffee chat follow-ups: add items, tick them off, and reorder them.',
      links: 'Link related knowledge, internships, projects, and coffee chats in the form, to have your material at hand.',
      reviews: 'Interview reviews of the linked opportunity show on the preparation page, and Add Interview Review starts one already linked to it.',
      delete: 'Deleting an opportunity keeps its preparations; only the link is removed. Deleting a preparation does not delete any linked record.',
    },
    contacts: {
      intro: '{page} keeps the people you meet. A contact is a person; a coffee chat is one meeting with them.',
      chats: 'Choose a contact when adding a coffee chat, or create one there. Empty name, company, and job title fields are filled in from the contact; you can still edit them. The contact page lists all its chats.',
      existing: 'Older chats are not turned into contacts automatically. On a chat page, create a contact from it or link an existing one. If the contact is saved but the link fails, the chat page offers to link it again; no second contact is created.',
      inbox: 'On a Career Inbox item, Create Contact opens the form with the text in Notes and the link in LinkedIn or Website. You type the name; nothing is extracted automatically.',
      duplicates: 'If a contact with a similar name exists (ignoring case, spaces, and word order), Career Hub points you to it. It only warns; contacts are never merged.',
      delete: 'Deleting a contact keeps its coffee chats, with the name, company, and job title as recorded.',
      privacy: 'Contacts are information about other people. Record only what you need; they stay in this browser and are never synced. Check a backup before sharing it.',
    },
    coffeeChat: {
      intro: '{page} helps you prepare for and look back on informational interviews.',
      bank: 'The Question Bank has built-in questions by topic. Search, filter by topic, mark favorites, or add your own questions.',
      language:
        'Built-in questions follow the interface language, also inside past chats. Your own questions keep the text you wrote and are not translated.',
      record:
        'For each chat, pick questions or add chat-only questions, reorder them, then record answers. General notes, key takeaways, and your reflection do not depend on the questions. Mark it Completed when done.',
      followUps:
        'Add follow-ups on the chat page, tick them off, and reorder them. Add to Roadmap creates a new Roadmap action under a milestone you choose; the action shows which chat it came from. The follow-up itself is not marked, so adding the same one again creates another action (the form warns you). Older free-text follow-up notes are kept as they are.',
      links: 'A chat can link to a contact, a company, a role, and knowledge items. The name, company, and job title on the chat stay as recorded at the meeting.',
      calendar:
        'Chats with a date appear on the Career Calendar and in the .ics export. Cancelled chats are left out unless you include them. They are not copied into calendar events.',
      privacy:
        'Names, companies, and answers may be personal information about someone else. Record only what you need, and check the content before sharing a JSON backup or .ics file. Demo chats are fictional.',
    },
    calendar: {
      intro: 'The Career Calendar shows several kinds of items together:',
      eventsName: 'Calendar events',
      events: '{name} are entries you add on the calendar itself — interviews, personal tasks, reminders.',
      enterpriseName: 'Enterprise events',
      enterprise:
        '{name} are managed in {page}. They appear on the calendar automatically, together with their registration deadlines, so there is no need to add them twice.',
      deadlinesName: 'Opportunity deadlines',
      deadlines: '{name} come from the deadline you set on each opportunity.',
      coffeeChats: '{name} meetings with a date are shown read-only; open one to see the chat.',
      legacy:
        'Calendar events of type Career Event or Workshop that you created before Enterprise Events existed stay as they are; they are not converted. You can keep them, or re-create them as enterprise events to track registration and status.',
    },
    export: {
      intro:
        '{name} on the Career Calendar downloads a file that Google Calendar, Apple Calendar, and Outlook can import. It includes coffee chats with a date. Choose a date range; cancelled events, cancelled coffee chats, and closed opportunities are left out unless you include them.',
      oneTime: 'The file is a one-time copy, not a live subscription. After changing something in Career Hub, export again.',
      timeZone: 'Times use your local time zone as entered, without time-zone conversion.',
      reimport: 'Whether re-importing updates or duplicates items depends on your calendar app.',
    },
    markdownExport: {
      intro: 'A knowledge article, an internship, a project, or a coffee chat can be exported as a Markdown (.md) file with {name} on its page or in its view.',
      preview: 'You always see a preview first, and copying or downloading is only possible there. The preview is exactly what you get: Career Hub does not change, shorten, or hide your text.',
      scope: 'Only the record\'s own fields are included — not its linked records, and not reviews, contacts, or opportunities, which cannot be exported this way. For a full copy of your data, use the backup in Settings.',
      thirdParty: 'A coffee chat may contain other people\'s personal information. Its preview reminds you to check it before copying or downloading; edit the coffee chat first to leave something out.',
    },
    backup: {
      local: "All data is stored in this browser's LocalStorage. Nothing is sent to a server, and nothing syncs between devices.",
      risk: 'Clearing browsing data, private/incognito mode, or another browser or device can remove your data or make it unavailable.',
      export: 'Export a JSON backup regularly from {settings} and keep it somewhere safe. Importing a backup replaces the Personal workspace.',
      limit: 'Browsers limit LocalStorage to a few megabytes, which is plenty for text records; files and images are not stored.',
    },
  },
}
