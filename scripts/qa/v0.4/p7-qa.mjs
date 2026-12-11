// V0.4 P7 browser checks (F07 AI Prompt Builder + AI Roadmap Planning).
import { check, connect, sleep } from './cdp.mjs'
const port = Number(process.argv[2]); const U = process.argv[3].replace(/\/$/, '')
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1'
const personal = async () => JSON.parse(await ev(`localStorage.getItem('${PK}')`))
const demoData = async () => JSON.parse(await ev(`localStorage.getItem('${DK}')`))
const raw = (key) => ev(`localStorage.getItem('${key}')`)
const dlg = () => ev(`(document.querySelector('dialog[open]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
const dlgTitle = () => ev(`document.querySelector('dialog[open] .modal-title')?.textContent ?? ''`)
const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(450) }
const toasts = () => ev(`[...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ')`)
const box = (label) => `$byText('dialog[open] .prompt-section label', ${JSON.stringify(label)}).querySelector('input')`
const promptValue = () => ev(`document.querySelector('dialog[open] .ai-import-prompt')?.value ?? null`)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
const failWriteAfter = (key, allow) => ev(`(() => { const orig = Storage.prototype.setItem; let n = ${allow};
  Storage.prototype.setItem = function (k, v) { if (k === '${key}') { if (n === 0) { Storage.prototype.setItem = orig; throw new DOMException('The quota has been exceeded.', 'QuotaExceededError') } n -= 1 } return orig.call(this, k, v) }; return true })()`)

await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// ---- A goal with SMART and one existing milestone + action
await go(U + '/roadmap'); await waitFor(`!!$byText('.page-header button', 'Add Goal')`)
await realClick('.page-header button', 'Add Goal'); await sleep(300)
await ev(`($set('Goal', 'Data internship'), $set('Target date', $day(60)), $set('Specific', 'A data analyst internship in Taipei'), true)`); await save()
await waitFor(`location.pathname.startsWith('/roadmap/')`)
await realClick('main button', 'Add Milestone'); await sleep(300)
await ev(`($set('Milestone', 'Existing step'), $set('Target date', $day(20)), true)`); await save()
await realClick('main button', 'Add Action'); await sleep(300)
await ev(`$set('Action', 'Existing action')`); await save()
let p = await personal()
const goal = p.roadmapGoals[0]
const existing = p.roadmapMilestones[0]

// ---- Q1 AI Planning: sections listed with checkboxes
await realClick('.page-header button', 'AI Planning'); await sleep(400)
const sec = await ev(`[...document.querySelectorAll('dialog[open] .prompt-section')].map((li) => { const i = li.querySelector('input'); return [li.querySelector('label').textContent.trim(), i.checked, i.disabled] })`)
const goalBox = sec.find((s) => s[0].startsWith('Goal'))
const smartBox = sec.find((s) => s[0].startsWith('SMART'))
const planBox = sec.find((s) => s[0].startsWith('Existing milestones'))
const inboxBox = sec.find((s) => s[0].startsWith('Linked Career Inbox'))
check(R, 'Q1 AI Planning lists data sections: Goal always included; SMART and existing plan ticked; empty inbox section disabled',
  (await dlgTitle()) === 'AI Planning' && goalBox?.[1] && goalBox[2] && goalBox[0].includes('always included') && smartBox?.[1] && !smartBox[2] && planBox?.[1] && inboxBox && !inboxBox[1] && inboxBox[2] && inboxBox[0].includes('no data') && (await dlg()).includes('Career Hub does not send anything to an AI'), JSON.stringify(sec))
const shown = await ev(`(() => { const d = $byText('dialog[open] .prompt-section', 'Existing milestones').querySelector('details'); d.open = true; return d.innerText })()`)
check(R, 'Q2 each section can be opened to see exactly what is sent', shown.includes('Existing step') && shown.includes('Existing action'), shown)

// ---- Q3 prompt: rules, limits, data; editable; outdated after untick
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(300)
let prompt = await promptValue()
const today = await ev(`$day(0)`)
check(R, 'Q3 prompt has the task, no-fabrication rule, today, limits, JSON format, and only ticked data',
  prompt.includes('Help me plan the career goal below') && prompt.includes('Do not invent facts') && prompt.includes(`Today is ${today}`) && prompt.includes('At most 10 milestones, at most 10 actions per milestone, and at most 100 actions in total.') && prompt.includes('"milestones"') && prompt.includes('## Goal') && prompt.includes('Data internship') && prompt.includes('## SMART details') && prompt.includes('## Existing milestones and actions') && !prompt.includes('## Linked Career Inbox'), prompt.slice(0, 200))
await ev(`$set(document.querySelector('dialog[open] .ai-import-prompt'), document.querySelector('dialog[open] .ai-import-prompt').value + '\\nExtra line by me')`)
const edited = (await promptValue()).endsWith('Extra line by me')
await ev(`(${box('SMART')}.click(), true)`); await sleep(200)
const outdated = await dlg()
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(300)
prompt = await promptValue()
check(R, 'Q4 prompt is editable; unticking a section warns the prompt is outdated; regenerating leaves it out',
  edited && outdated.includes('The selected data changed. Generate the prompt again.') && !prompt.includes('## SMART details') && !(await dlg()).includes('The selected data changed'), String(edited))
await realClick('dialog[open] button', 'Copy Prompt'); await sleep(400)
const copyToast = await toasts()
check(R, 'Q5 Copy Prompt copies (or selects the text with a Ctrl+C hint)', copyToast.includes('Prompt copied.') || copyToast.includes('press Ctrl+C'), copyToast)

// ---- Q6 invalid JSON rejected as a whole, with locations
const bytes0 = await raw(PK)
const setJson = (value) => ev(`$set(document.querySelector('dialog[open] .ai-import-json'), ${JSON.stringify(value)})`)
const A = (o = {}) => ({ title: 'Act', description: null, dueDate: null, priority: 'medium', estimatedHours: 2, ...o })
await setJson(JSON.stringify({ milestones: [{ title: 'One', actions: [A(), A({ estimatedHours: '4' })] }, { title: 'Two', actions: [A(), A(), A({ dueDate: 'soon' })] }] }))
await realClick('dialog[open] button', 'Check Plan'); await sleep(300)
let errs = await ev(`document.querySelector('dialog[open] .ai-import-problems')?.innerText ?? ''`)
check(R, 'Q6 type errors reject the whole plan with 1-based locations; nothing saved, no preview',
  errs.includes('This plan cannot be used') && errs.includes('Milestone 1, action 2: estimatedHours must be a whole number, not "4".') && errs.includes('Milestone 2, action 3: dueDate is not a valid date') && (await dlgTitle()) === 'AI Planning' && (await raw(PK)) === bytes0, errs)
await setJson(JSON.stringify({ milestones: Array.from({ length: 11 }, (_, i) => ({ title: `M${i}` })) }))
await realClick('dialog[open] button', 'Check Plan'); await sleep(300)
errs = await ev(`document.querySelector('dialog[open] .ai-import-problems')?.innerText ?? ''`)
await setJson(JSON.stringify({ milestones: [{ title: 'Big', actions: Array.from({ length: 11 }, (_, i) => A({ title: `A${i}` })) }] }))
await realClick('dialog[open] button', 'Check Plan'); await sleep(300)
const errs2 = await ev(`document.querySelector('dialog[open] .ai-import-problems')?.innerText ?? ''`)
check(R, 'Q7 more than 10 milestones or 10 actions per milestone is rejected with a hint to split',
  errs.includes('11 milestones; the limit is 10') && errs.includes('import it in parts') && errs2.includes('Milestone 1: has 11 actions; the limit is 10 per milestone') && (await raw(PK)) === bytes0, errs + ' / ' + errs2)

// ---- Q8 valid plan → preview (ignored fields, late hints, counts)
const plan = {
  note: 'x',
  milestones: [
    { id: 'ai-1', status: 'completed', title: 'Learn SQL', description: 'Basics first', targetDate: await ev(`$day(30)`), actions: [A({ title: 'Course', dueDate: await ev(`$day(40)`), status: 'completed' }), A({ title: 'Practice', estimatedHours: 0, priority: null })] },
    { title: 'Apply', targetDate: await ev(`$day(90)`), actions: [] },
  ],
}
await setJson('```json\n' + JSON.stringify(plan, null, 2) + '\n```')
await realClick('dialog[open] button', 'Check Plan'); await sleep(400)
const review = await dlg()
check(R, 'Q8 valid plan (in a code block) opens the preview: ignored fields listed, Not Started note, late-date hints only, counts',
  (await dlgTitle()) === 'Review the plan: Data internship' && review.includes('Ignored fields (not saved): note, id, status') && review.includes('starts as Not Started') && review.includes('Back to JSON keeps the JSON you pasted but discards the edits') && review.includes('Later than this milestone\'s target date') && review.includes('Later than the goal\'s target date') && review.includes('No actions in this milestone.') && review.includes('Creates 2 milestones and 2 actions.') && (await raw(PK)) === bytes0, review.slice(0, 400))

// ---- Q9 edit, delete, reorder on screen only
const inputsIn = (n) => `document.querySelectorAll('dialog[open] .plan-milestone')[${n}]`
await ev(`$set(${inputsIn(0)}.querySelector('input'), 'Learn SQL well')`)
await realClick('dialog[open] button', 'Delete action 2 of milestone 1'); await sleep(150)
await realClick('dialog[open] button', 'Move milestone 2 up'); await sleep(150)
const order = await ev(`[...document.querySelectorAll('dialog[open] .plan-milestone')].map((m) => m.querySelector('input').value)`)
const afterEdit = await dlg()
check(R, 'Q9 preview edits, deletes, and reorders on screen only (nothing written)',
  order.join() === 'Apply,Learn SQL well' && afterEdit.includes('Creates 2 milestones and 1 action.') && (await raw(PK)) === bytes0, JSON.stringify(order))
await ev(`$set(${inputsIn(0)}.querySelector('input'), '  ')`)
await realClick('dialog[open] button', 'Confirm & Create'); await sleep(300)
const fieldErr = await dlg()
const focusedTitle = await ev(`document.activeElement === ${inputsIn(0)}.querySelector('input')`)
check(R, 'Q10 confirm checks the preview again: empty title is flagged and focused; nothing saved',
  fieldErr.includes('Fix the highlighted fields before creating.') && fieldErr.includes('Enter a title.') && focusedTitle && (await raw(PK)) === bytes0, String(focusedTitle))
await ev(`$set(${inputsIn(0)}.querySelector('input'), 'Apply')`)

// ---- Q11 storage failure: nothing kept, preview stays
await failWriteAfter(PK, 0)
await realClick('dialog[open] button', 'Confirm & Create'); await sleep(400)
const failed = await dlg()
check(R, 'Q11 a failed write keeps nothing and keeps the preview with an error',
  failed.includes('Nothing was saved.') && failed.includes('Your plan is still here') && (await dlgTitle()).startsWith('Review the plan') && (await raw(PK)) === bytes0, failed.slice(0, 300))

// ---- Q12 success: one write, after existing milestones, Not Started, links
await ev(`(() => { window.__writes = 0; const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === '${PK}') window.__writes += 1; return orig.call(this, k, v) }; return true })()`)
await realClick('dialog[open] button', 'Confirm & Create'); await sleep(500)
const writes = await ev(`window.__writes`)
p = await personal()
const ms = p.roadmapMilestones.filter((m) => m.goalId === goal.id).sort((a, b) => a.sortOrder - b.sortOrder)
const newActs = p.roadmapActions.filter((a) => a.title === 'Course')
check(R, 'Q12 confirm creates everything in one write: new milestones after the existing one, all Not Started, actions linked, existing untouched',
  writes === 1 && ms.map((m) => m.title).join() === 'Existing step,Apply,Learn SQL well' && ms.slice(1).every((m) => m.status === 'not_started' && !m.completedAt) && newActs.length === 1 && newActs[0].milestoneId === ms[2].id && newActs[0].status === 'not_started' && JSON.stringify(ms[0]) === JSON.stringify(existing) && !(await ev(`!!document.querySelector('dialog[open]')`)) && (await toasts()).includes('Created 2 milestones and 1 action.'), `writes=${writes} ` + JSON.stringify([ms.slice(1).map((m) => [m.status, m.completedAt]), newActs.map((a) => [a.milestoneId === ms[2]?.id, a.status]), JSON.stringify(ms[0]) === JSON.stringify(existing), await toasts()]))

// ---- Q13 cancel saves nothing
const bytes1 = await raw(PK)
await realClick('.page-header button', 'AI Planning'); await sleep(300)
await setJson(JSON.stringify({ milestones: [{ title: 'X' }] }))
await realClick('dialog[open] button', 'Check Plan'); await sleep(300)
await realClick('dialog[open] button', 'Back to JSON'); await sleep(200)
const backJson = await ev(`document.querySelector('dialog[open] .ai-import-json').value`)
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
check(R, 'Q13 Back keeps the JSON; Cancel closes without writing', backJson.includes('"X"') && (await raw(PK)) === bytes1 && !(await ev(`!!document.querySelector('dialog[open]')`)))

// ---- Q14 Inbox Analysis: view / copy only
await go(U + '/inbox'); await waitFor(`!!document.querySelector('.inbox-quick-add textarea, .inbox-quick-add input')`)
await ev(`$set(document.querySelector('.inbox-quick-add textarea, .inbox-quick-add input'), 'Look into data bootcamps')`)
await realClick('.inbox-quick-add button[type=submit]', ''); await sleep(400)
const bytes2 = await raw(PK)
await realClick('.page-header button', 'AI Inbox Analysis'); await sleep(300)
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(200)
const inboxPrompt = await promptValue()
const inboxDlg = await dlg()
await ev(`$set($field('AI answer'), 'Theme: learning')`)
await realClick('dialog[open] button', 'Copy Answer'); await sleep(300)
const footer = await ev(`[...document.querySelectorAll('dialog[open] .modal-footer button')].map((b) => b.textContent)`)
await realClick('dialog[open] .modal-footer button', 'Close'); await sleep(300)
check(R, 'Q14 Inbox Analysis: prompt lists open items; answer is view / copy only; nothing saved',
  inboxPrompt.includes('Look into data bootcamps') && inboxDlg.includes('This answer is for reading only.') && footer.join() === 'Close,Copy Answer' && (await raw(PK)) === bytes2, JSON.stringify(footer))

// ---- Demo workspace
await realClick('.workspace-switcher button', 'Demo'); await sleep(600)
let d = await demoData()
const personalBytes = await raw(PK)

// ---- Q15 Coffee Chat Summary → Knowledge Article
const chat = d.coffeeChats.find((c) => c.status === 'completed' && c.contactName && c.companyId && c.roleId)
const coName = d.companies.find((c) => c.id === chat.companyId).name
const roleName = d.roles.find((r) => r.id === chat.roleId).name
await go(U + `/coffee-chats/${chat.id}`); await waitFor(`!!$byText('.page-header button', 'AI Summary')`)
await realClick('.page-header button', 'AI Summary'); await sleep(300)
const chatDlg = await dlg()
const contactBox = await ev(`[${box('Contact name')}.checked, ${box('Contact name')}.disabled]`)
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(200)
const chatPrompt = await promptValue()
check(R, 'Q15 Coffee Chat Summary: third-party reminder; contact name off by default and not in the prompt',
  chatDlg.includes('These notes may describe other people') && contactBox[0] === false && contactBox[1] === false && !chatPrompt.includes(chat.contactName) && chatPrompt.includes('Keep what the other person said separate'), JSON.stringify(contactBox))
await realClick('dialog[open] button', 'Create Knowledge Article'); await sleep(300)
const needAnswer = await dlg()
await ev(`$set($field('AI answer'), 'Summary: small teams, fast ownership.')`)
await realClick('dialog[open] button', 'Create Knowledge Article'); await sleep(400)
const kForm = await dlg()
const kTitle = await ev(`$field('Title').value`)
const kSummary = await ev(`$field('Summary').value`)
await realClick('dialog[open] .modal-footer button', 'Cancel'); await sleep(300)
const backAnswer = await ev(`$field('AI answer').value`)
await realClick('dialog[open] button', 'Create Knowledge Article'); await sleep(400)
const chips = await ev(`[...document.querySelectorAll('dialog[open] .entity-picker-chips button')].map((b) => b.getAttribute('aria-label'))`)
await realClick('dialog[open] .entity-picker-chips button', `Remove ${coName}`); await sleep(200)
const kBefore = d.knowledgeItems.length
await save()
d = await demoData()
const article = d.knowledgeItems.find((k) => k.summary === 'Summary: small teams, fast ownership.')
const chatAfter = d.coffeeChats.find((c) => c.id === chat.id)
check(R, 'Q16 answer prefills a new Knowledge Article (category, status, source, company + role links); Cancel returns to the answer; a prefilled link can be removed; Save creates it; chat unchanged and not linked back',
  needAnswer.includes('Paste the AI\'s answer first.') && kForm.includes('Prefilled from the AI coffee chat summary') && kTitle.startsWith('Coffee chat: ') && kSummary === 'Summary: small teams, fast ownership.' && backAnswer === 'Summary: small teams, fast ownership.' && d.knowledgeItems.length === kBefore + 1 && article?.category === 'career_insight' && article.readStatus === 'completed' && article.source === 'Coffee Chat' && chips.includes(`Remove ${coName}`) && chips.includes(`Remove ${roleName}`) && article.companyIds.length === 0 && article.roleIds.join() === chat.roleId && !(chatAfter.knowledgeIds ?? []).includes(article.id) && JSON.stringify(chatAfter) === JSON.stringify(chat) && (await raw(PK)) === personalBytes, kTitle)

// ---- Q17 Interview Preparation → append (preview, back, confirm)
const prep = d.interviewPreparations.find((x) => x.title === 'Harborview second round')
await go(U + `/interview-prep/${prep.id}`); await waitFor(`!!$byText('.page-header button', 'AI Interview Prep')`)
await realClick('.page-header button', 'AI Interview Prep'); await sleep(300)
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(200)
const prepPrompt = await promptValue()
const prepFields = await ev(`[...$field('Append to').options].map((o) => o.textContent)`)
await ev(`($set($field('AI answer'), '  Practice a profitability case.  '), $set('Append to', 'skillGaps'), true)`)
await realClick('dialog[open] button', 'Preview Append'); await sleep(300)
const appendDlg = await dlg()
await realClick('dialog[open] button', 'Back'); await sleep(200)
const keptAnswer = await ev(`$field('AI answer').value`)
await realClick('dialog[open] button', 'Preview Append'); await sleep(300)
await realClick('dialog[open] button', 'Confirm Append'); await sleep(400)
d = await demoData()
const prepAfter = d.interviewPreparations.find((x) => x.id === prep.id)
check(R, 'Q17 Interview Prep: choose a research field, preview the full text (current + added), Back keeps the answer, Confirm appends',
  prepFields.join() === 'Company research,Role research,Skill gaps' && prepPrompt.includes('Help me prepare for the interview below.') && prepPrompt.includes('Do not invent facts') && (await dlgTitle()) === '' && appendDlg.includes('The current text stays exactly as it is') && appendDlg.includes(prep.skillGaps) && appendDlg.includes('Practice a profitability case.') && keptAnswer.includes('Practice a profitability case.') && prepAfter.skillGaps === `${prep.skillGaps}\n\nPractice a profitability case.` && prepAfter.companyResearch === prep.companyResearch && (await toasts()).includes('Added to Skill gaps.'), JSON.stringify(prepFields))
check(R, 'Q18 no replace option anywhere in the append flow', !appendDlg.toLowerCase().includes('replace') && !prepFields.some((f) => /replace/i.test(f)))

// ---- Q19 Resume Writing from an internship view; empty field takes the answer
const intern = d.internships.find((i) => !i.reflection) ?? d.internships[0]
await go(U + `/experience?tab=internships&internship=${intern.id}`); await waitFor(`!!document.querySelector('dialog[open]')`)
await realClick('dialog[open] .modal-footer button', 'AI Resume Bullets'); await sleep(400)
const resumeTitle = await dlgTitle()
const resumeFields = await ev(`[...$field('Append to').options].map((o) => o.value)`)
const expLocked = await ev(`[${box('Experience details')}.checked, ${box('Experience details')}.disabled]`)
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(200)
const resumePrompt = await promptValue()
await ev(`($set($field('AI answer'), '- Built a dashboard'), $set('Append to', 'reflection'), true)`)
await realClick('dialog[open] button', 'Preview Append'); await sleep(300)
const emptyDlg = await dlg()
await realClick('dialog[open] button', 'Confirm Append'); await sleep(400)
d = await demoData()
const internAfter = d.internships.find((i) => i.id === intern.id)
check(R, 'Q19 Resume Writing opens from the internship view; experience always included; append to an empty field sets it',
  resumeTitle === 'Resume Writing' && resumeFields.join() === 'description,outcomes,reflection' && expLocked[0] && expLocked[1] && resumePrompt.includes(intern.company) && resumePrompt.includes('Use numbers only when they appear in my data') &&
  (intern.reflection ? internAfter.reflection === `${intern.reflection}\n\n- Built a dashboard` : emptyDlg.includes('This field is empty, so the answer becomes its content.') && internAfter.reflection === '- Built a dashboard'), String(intern.reflection))
const project = d.projects[0]
await go(U + `/experience?tab=projects&project=${project.id}`); await waitFor(`!!document.querySelector('dialog[open]')`)
await realClick('dialog[open] .modal-footer button', 'AI Resume Bullets'); await sleep(400)
const projFields = await ev(`[...$field('Append to').options].map((o) => o.value)`)
const projPrompt = (await realClick('dialog[open] button', 'Generate Prompt'), await sleep(200), await promptValue())
await realClick('dialog[open] .modal-footer button', 'Cancel'); await sleep(300)
check(R, 'Q20 projects offer Resume Writing too (contribution / results / reflection)', projFields.join() === 'contribution,results,reflection' && projPrompt.includes(project.name))

// ---- Q21 zh-TW
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
const dGoal = d.roadmapGoals.find((g) => d.roadmapMilestones.some((m) => m.goalId === g.id))
await go(U + `/roadmap/${dGoal.id}`); await waitFor(`!!$byText('.page-header button', 'AI規劃')`)
await realClick('.page-header button', 'AI規劃'); await sleep(300)
await realClick('dialog[open] button', '產生Prompt'); await sleep(200)
const zhPrompt = await promptValue()
await setJson(JSON.stringify({ milestones: [{ title: 'A', actions: [A(), A({ estimatedHours: '4' })] }] }))
await realClick('dialog[open] button', '檢查規劃'); await sleep(300)
const zhErr = await ev(`document.querySelector('dialog[open] .ai-import-problems')?.innerText ?? ''`)
await realClick('dialog[open] .modal-footer button', '取消'); await sleep(300)
check(R, 'Q21 zh-TW: prompt in Traditional Chinese; errors located in Chinese',
  zhPrompt.includes('請以繁體中文（台灣）撰寫。') && zhPrompt.includes('不得虛構事實') && zhPrompt.includes('最多10個里程碑') && zhErr.includes('第1個里程碑的第2個行動：estimatedHours必須是整數，不能是"4"。'), zhErr)
const zhGen = async (url, open, button) => {
  await go(U + url); await waitFor(open.startsWith('dialog') ? `!!document.querySelector('dialog[open]')` : `!!$byText('.page-header button', ${JSON.stringify(button)})`)
  if (open.startsWith('dialog')) await realClick('dialog[open] .modal-footer button', button); else await realClick('.page-header button', button)
  await sleep(400); await realClick('dialog[open] button', '產生Prompt'); await sleep(200)
  const text = await promptValue(); await realClick('dialog[open] .modal-close', ''); await sleep(300)
  return text ?? ''
}
const zhPrompts = [
  await zhGen(`/coffee-chats/${chat.id}`, 'page', 'AI摘要'),
  await zhGen(`/interview-prep/${prep.id}`, 'page', 'AI面試準備'),
  await zhGen(`/experience?tab=projects&project=${project.id}`, 'dialog', 'AI履歷條列'),
  await zhGen('/inbox', 'page', 'AI收集箱分析'),
]
check(R, 'Q21b zh-TW: the other four templates also generate Chinese prompts with the no-fabrication rule',
  zhPrompts.every((x) => x.includes('請以繁體中文（台灣）撰寫。') && x.includes('不得虛構事實') && x.includes('我的資料：') && !/prompts\./.test(x)), zhPrompts.map((x) => x.slice(0, 30)).join(' | '))
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)

// ---- Q22 Help
await go(U + '/help')
const help = await ev(`document.querySelector('#ai-prompts')?.innerText ?? ''`)
check(R, 'Q22 Help explains the AI buttons, data sections, append-only results, and AI Planning limits',
  ['AI Planning', 'AI Summary', 'AI Interview Prep', 'AI Resume Bullets', 'AI Inbox Analysis', 'untick', 'never replaces', '100 actions in total'].every((s) => help.includes(s)), help.slice(0, 200))

// ---- Q23 Phone width
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const bad = []
await go(U + `/roadmap/${dGoal.id}`); await waitFor(`!!$byText('.page-header button', 'AI Planning')`)
await realClick('.page-header button', 'AI Planning'); await sleep(300)
await realClick('dialog[open] button', 'Generate Prompt'); await sleep(200); if (!(await fits())) bad.push('planning prompt')
await setJson(JSON.stringify(plan)); await realClick('dialog[open] button', 'Check Plan'); await sleep(300); if (!(await fits())) bad.push('plan review')
await realClick('dialog[open] button', 'Back to JSON'); await sleep(200); await realClick('dialog[open] .modal-footer button', 'Cancel'); await sleep(300)
await go(U + `/interview-prep/${prep.id}`); await waitFor(`!!$byText('.page-header button', 'AI Interview Prep')`)
if (!(await fits())) bad.push('prep header')
await realClick('.page-header button', 'AI Interview Prep'); await sleep(300); if (!(await fits())) bad.push('prep builder')
await ev(`$set($field('AI answer'), 'x')`); await realClick('dialog[open] button', 'Preview Append'); await sleep(300); if (!(await fits())) bad.push('append preview')
await realClick('dialog[open] button', 'Back'); await sleep(200); await realClick('dialog[open] .modal-footer button', 'Cancel'); await sleep(200)
check(R, 'Q23 AI dialogs and the plan preview fit 375px', bad.length === 0, bad.join(', '))
check(R, 'Q24 Personal workspace untouched while working in Demo', (await raw(PK)) === personalBytes)

const passed = R.filter((r) => r.ok).length
console.log(`\n${passed}/${R.length} passed; console problems: ${problems.length}`)
for (const pr of problems) console.log('  problem: ' + pr)
process.exit(passed === R.length && problems.length === 0 ? 0 : 1)
