// V0.4 P5 browser checks (F04 Interview Preparation, no AI).
import { check, connect, sleep } from './cdp.mjs'
const port = Number(process.argv[2]); const U = process.argv[3].replace(/\/$/, '')
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1'
const personal = async () => JSON.parse(await ev(`localStorage.getItem('${PK}')`))
const demoData = async () => JSON.parse(await ev(`localStorage.getItem('${DK}')`))
const main = () => ev(`document.querySelector('main')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
const dlg = () => ev(`(document.querySelector('dialog[open]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
const topTitle = () => ev(`document.querySelector('.topbar-title')?.textContent`)
const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(450) }
const val = (label) => ev(`$field(${JSON.stringify(label)}).value`)
const rows = () => ev(`document.querySelectorAll('main tbody tr').length`)
const toasts = () => ev(`[...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ')`)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
const failWriteAfter = (key, allow) => ev(`(() => { const orig = Storage.prototype.setItem; let n = ${allow};
  Storage.prototype.setItem = function (k, v) { if (k === '${key}') { if (n === 0) { Storage.prototype.setItem = orig; throw new DOMException('The quota has been exceeded.', 'QuotaExceededError') } n -= 1 } return orig.call(this, k, v) }; return true })()`)

await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// ---- Navigation + empty list
const nav = await ev(`[...document.querySelectorAll('nav a')].map((a) => a.textContent.trim())`)
// Updated in P8: Interview Prep moved to the Develop group, after Career Roadmap (V0.4 §6).
check(R, 'P1 sidebar lists Interview Prep in Develop, right after Career Roadmap', nav.indexOf('Interview Prep') === nav.indexOf('Career Roadmap') + 1, JSON.stringify(nav))
await realClick('nav a', 'Interview Prep'); await waitFor(`location.pathname === '/interview-prep' && document.querySelector('main h1')?.textContent === 'Interview Prep'`)
check(R, 'P2 /interview-prep: title and empty state', (await topTitle()) === 'Interview Prep' && (await main()).includes('No interview preparations yet'))

// ---- Two opportunities (UI)
const addOpp = async (company, position) => {
  await go(U + '/opportunities'); await waitFor(`!!$byText('.page-header button', 'Add Opportunity')`)
  await realClick('.page-header button', 'Add Opportunity')
  await ev(`($set('Company', ${JSON.stringify(company)}), $set('Position', ${JSON.stringify(position)}), $set('Category', 'internship'), true)`); await save()
}
await addOpp('Acme Bank', 'Analyst Intern')
await addOpp('Globex', 'Engineer')
let p = await personal()
const acme = p.opportunities.find((o) => o.company === 'Acme Bank'), globex = p.opportunities.find((o) => o.company === 'Globex')

// ---- Start from the opportunity page (FR-IP-01)
await go(U + `/opportunities/${acme.id}`); await waitFor(`!!$byText('main button', 'Start Interview Prep')`)
const oppBefore = await main()
await realClick('main button', 'Start Interview Prep'); await sleep(300)
const pre = { title: await val('Title'), company: await val('Company'), position: await val('Position'), opp: await val('Related opportunity'), text: await dlg() }
check(R, 'P3 opportunity page: empty section; Start Interview Prep prefills title, company, position, opportunity',
  oppBefore.includes('No interview preparation yet') && pre.title === 'Acme Bank · Analyst Intern interview' && pre.company === 'Acme Bank' && pre.position === 'Analyst Intern' && pre.opp === acme.id && pre.text.includes('Prefilled from this opportunity'), JSON.stringify(pre).slice(0, 250))
await save()
await waitFor(`location.pathname.startsWith('/interview-prep/')`)
p = await personal()
let prep = p.interviewPreparations[0]
check(R, 'P4 saved and opened the prep page (top-bar title, status Preparing, link to opportunity)',
  p.interviewPreparations.length === 1 && prep.opportunityId === acme.id && prep.status === 'preparing' && (await topTitle()) === 'Interview Prep Details' && (await main()).includes('Opportunity: Acme Bank · Analyst Intern'), JSON.stringify(prep).slice(0, 200))

// ---- Questions (FR-IP-04, FR-IP-05)
await realClick('main button', 'Add Question'); await save()
const qReq = await dlg()
await ev(`($set('Question', 'Why banking?'), $set('Answer draft', 'I like markets.'), true)`); await save()
await realClick('main button', 'Add Question'); await ev(`$set('Question', 'Walk me through a DCF')`); await save()
p = await personal(); prep = p.interviewPreparations[0]
check(R, 'P5 question required; two questions saved in order; 1/2 answered',
  qReq.includes('Enter the question.') && prep.questions.map((q) => [q.question, q.sortOrder, q.answerDraft]).join('|') === 'Why banking?,0,I like markets.|Walk me through a DCF,1,' && (await main()).includes('1/2 answered'), JSON.stringify(prep.questions).slice(0, 250))
await realClick('main button', 'Edit question: Walk me through a DCF'); await sleep(300)
const editVal = await val('Question')
await ev(`$set('Answer draft', 'Project cash flows, discount at WACC.')`); await save()
await realClick('main button', 'Move up: Walk me through a DCF'); await sleep(300)
p = await personal(); prep = p.interviewPreparations[0]
const focusOk = await ev(`document.activeElement?.id?.startsWith('pq-')`)
check(R, 'P6 edit fills the modal; draft saved; move up reorders and keeps focus on the move buttons',
  editVal === 'Walk me through a DCF' && prep.questions.find((q) => q.sortOrder === 0).question === 'Walk me through a DCF' && (await main()).includes('2/2 answered') && focusOk, JSON.stringify(prep.questions.map((q) => [q.question, q.sortOrder])))
await realClick('main button', 'Remove question: Why banking?'); await sleep(300)
const confirmText = await dlg()
await realClick('dialog[open] button', 'Delete'); await sleep(400)
p = await personal(); prep = p.interviewPreparations[0]
check(R, 'P7 remove asks for confirmation, then removes the question and its draft',
  confirmText.includes('"Why banking?" and its answer draft will be removed') && prep.questions.length === 1 && prep.questions[0].sortOrder === 0, confirmText.slice(0, 160))

// ---- Checklist (FR-IP-07)
const addItem = async (text) => { await ev(`$set('New checklist item', ${JSON.stringify(text)})`); await realClick('main .checklist-add button[type=submit]', 'Add'); await sleep(350) }
await addItem('')
const ckReq = await main()
await addItem('Print resume'); await addItem('Test camera')
await ev(`document.querySelectorAll('main .checklist-check input')[0].click()`); await sleep(300)
await realClick('main .checklist-item button', 'Move up: Test camera'); await sleep(300)
p = await personal(); prep = p.interviewPreparations[0]
const ck = prep.checklist.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((c) => `${c.text}:${c.done}`).join('|')
check(R, 'P8 checklist: required text, add, tick, reorder; progress shown', ckReq.includes('Enter the checklist item.') && ck === 'Test camera:false|Print resume:true' && (await main()).includes('1 of 2 done'), ck)
await realClick('main .checklist-item button', 'Remove checklist item: Test camera'); await sleep(300)
p = await personal()
check(R, 'P9 checklist item removed with a toast', p.interviewPreparations[0].checklist.length === 1 && (await toasts()).includes('Checklist item removed.'))

// ---- Edit research + status (FR-IP-03, FR-IP-06)
await realClick('.page-header button', 'Edit'); await sleep(300)
await ev(`($set('Company research', 'Retail banking focus.'), $set('Skill gaps', 'Valuation basics'), $set('Status', 'ready'), true)`); await save()
p = await personal(); prep = p.interviewPreparations[0]
const afterEdit = await main()
check(R, 'P10 research and status saved; questions and checklist kept by the form', prep.companyResearch === 'Retail banking focus.' && prep.status === 'ready' && prep.questions.length === 1 && prep.checklist.length === 1 && afterEdit.includes('Retail banking focus.') && afterEdit.includes('Ready'), JSON.stringify(prep).slice(0, 200))

// ---- Changing the opportunity: fill vs. replace (same rule as contacts)
await realClick('.page-header button', 'Edit'); await sleep(300)
await ev(`$set('Related opportunity', '${globex.id}')`); await sleep(300)
const diff = await dlg()
const keptBefore = await val('Company')
await realClick('dialog[open] button', 'Use Opportunity Details'); await sleep(200)
const replaced = [await val('Company'), await val('Position')]
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
p = await personal()
check(R, 'P11 another opportunity lists each change; replaced only on request; Cancel saves nothing',
  diff.includes('Company: "Acme Bank" → "Globex"') && diff.includes('Position: "Analyst Intern" → "Engineer"') && keptBefore === 'Acme Bank' && replaced.join() === 'Globex,Engineer' && p.interviewPreparations[0].opportunityId === acme.id, diff.slice(0, 250))

// ---- Interview reviews (FR-IP-09)
const noReviews = await main()
await realClick('main button', 'Add Interview Review'); await sleep(300)
const revDlg = { company: await val('Company'), text: await dlg() }
await ev(`$set('Interview date', $day(-1))`); await save()
p = await personal()
const review = p.reviews[0]
check(R, 'P12 Add Interview Review: linked to the opportunity and listed on the prep page',
  noReviews.includes('No interview reviews for this opportunity yet') && revDlg.company === 'Acme Bank' && review?.type === 'interview' && review?.opportunityId === acme.id && (await ev(`!!document.querySelector('#prep-reviews')?.closest('section').querySelector('a[href*="review=${review?.id}"]')`)), JSON.stringify(revDlg).slice(0, 200))

// ---- Opportunity page lists the prep
await go(U + `/opportunities/${acme.id}`); await waitFor(`!!document.querySelector('#related-preps')`)
check(R, 'P13 opportunity page lists the preparation with status and progress', (await ev(`document.querySelector('#related-preps').closest('section').innerText.replace(/\\s+/g, ' ')`)).includes('Acme Bank · Analyst Intern interview Ready · 1/1 answers drafted · 1/1 checklist done'))

// ---- List page: search, status filter, counts (FR-IP-02)
await go(U + '/interview-prep'); await waitFor(`document.querySelectorAll('main tbody tr').length === 1`)
const statusOpts = await ev(`[...document.querySelectorAll('main .filter-select select')[0].options].map((o) => o.textContent)`)
await ev(`$set(document.querySelector('main input[type=search]'), 'dcf')`); await sleep(300)
const byQ = await rows()
await ev(`$set(document.querySelector('main input[type=search]'), 'nothing-like-this')`); await sleep(300)
const none = await main()
await ev(`$set(document.querySelector('main input[type=search]'), '')`); await sleep(200)
await ev(`$set(document.querySelectorAll('main .filter-select select')[0], 'completed')`); await sleep(300)
const byStatus = await main()
check(R, 'P14 list: status counts, question search, no-match state, status filter',
  statusOpts.join('|') === 'All statuses (1)|Preparing (0)|Ready (1)|Completed (0)' && byQ === 1 && none.includes('No matching interview preparations') && byStatus.includes('No matching interview preparations') && (await ev(`location.search`)) === '?status=completed', JSON.stringify(statusOpts))

// ---- Deleting the opportunity keeps the prep (FR-IP-11)
await go(U + `/opportunities/${acme.id}`); await waitFor(`!!$byText('.page-header button', 'Delete')`)
await realClick('.page-header button', 'Delete'); await sleep(300)
const delText = await dlg()
await realClick('dialog[open] button', 'Delete'); await sleep(500)
p = await personal(); prep = p.interviewPreparations[0]
await go(U + `/interview-prep/${prep.id}`); await waitFor(`!!document.querySelector('#prep-reviews')`)
const orphan = await main()
check(R, 'P15 deleting the opportunity keeps the prep (snapshot kept, link cleared)',
  p.opportunities.length === 1 && prep.opportunityId === null && prep.company === 'Acme Bank' && orphan.includes('No opportunity linked') && orphan.includes('Link an opportunity to see and add its interview reviews here.') && !orphan.includes('Add Interview Review'), delText.slice(0, 200))

// ---- Save failure
const before = JSON.stringify((await personal()).interviewPreparations[0].checklist)
await failWriteAfter(PK, 0)
await addItem('Will not save')
const failToast = await toasts()
const after = JSON.stringify((await personal()).interviewPreparations[0].checklist)
check(R, 'P16 a failed write shows an error and keeps the stored checklist', failToast.includes('Could not save.') && before === after && (await val('New checklist item')) === 'Will not save', failToast.slice(0, 160))

// ---- Delete prep from the list
await go(U + '/interview-prep'); await waitFor(`document.querySelectorAll('main tbody tr').length === 1`)
const personalBytes = await ev(`localStorage.getItem('${PK}')`)

// ---- Demo
await realClick('.workspace-switcher button', 'Demo'); await sleep(600)
await go(U + '/interview-prep'); await waitFor(`document.querySelectorAll('main tbody tr').length === 2`)
const d = await demoData()
const hv = d.interviewPreparations.find((x) => x.title === 'Harborview second round')
await go(U + `/interview-prep/${hv.id}`); await waitFor(`!!document.querySelector('#prep-reviews')`)
const demoPage = await main()
check(R, 'P17 Demo: two preps; Harborview shows research, questions, checklist, links, and its interview review',
  d.interviewPreparations.length === 2 && demoPage.includes('2/3 answered') && demoPage.includes('2 of 4 done') && demoPage.includes('First round (HR + case)') && demoPage.includes('City Bike-Share Demand Analysis') && demoPage.includes('Mei Lin') && (await ev(`localStorage.getItem('${PK}')`)) === personalBytes, demoPage.slice(0, 300))

// ---- zh-TW
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
await go(U + `/interview-prep/${hv.id}`); await waitFor(`!!document.querySelector('#prep-reviews')`)
const zhNav = await ev(`[...document.querySelectorAll('nav a')].map((a) => a.textContent.trim())`)
const zhPage = await main()
check(R, 'P18 zh-TW: nav 面試準備 after 職涯藍圖 (P8); prep page UI in Chinese (Demo text stays in the language it was created in)',
  zhNav.indexOf('面試準備') === zhNav.indexOf('職涯藍圖') + 1 && (await topTitle()) === '面試準備詳情' && zhPage.includes('已擬答2／3') && zhPage.includes('企業研究') && zhPage.includes('面試心得') && zhPage.includes('新的清單項目') && zhPage.includes('職涯機會：'), zhPage.slice(0, 300))
await go(U + '/interview-prep'); await waitFor(`document.querySelectorAll('main tbody tr').length === 2`)
check(R, 'P19 zh-TW list: progress summary wording', (await main()).includes('已擬答2／3題 · 清單完成2／4'), (await main()).slice(0, 300))
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)

// ---- Help
await go(U + '/help')
check(R, 'P20 Help has an Interview preparation section linking to /interview-prep', await ev(`!!document.querySelector('#interview-prep a[href="/interview-prep"]')`))

// ---- Phone width
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const bad = []
for (const path of ['/interview-prep', `/interview-prep/${hv.id}`]) { await go(U + path); await sleep(300); if (!(await fits())) bad.push(path) }
await go(U + `/interview-prep/${hv.id}`); await waitFor(`!!document.querySelector('#prep-reviews')`)
await realClick('.page-header button', 'Edit'); await sleep(300); if (!(await fits())) bad.push('prep form')
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
await realClick('main button', 'Add Question'); await sleep(300); if (!(await fits())) bad.push('question modal')
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
check(R, 'P21 interview prep screens and forms fit 375px', bad.length === 0, bad.join(', '))

const passed = R.filter((r) => r.ok).length
console.log(`\n${passed}/${R.length} passed; console problems: ${problems.length}`)
for (const pr of problems) console.log('  problem: ' + pr)
process.exit(passed === R.length && problems.length === 0 ? 0 : 1)
