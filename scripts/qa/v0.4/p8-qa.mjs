// V0.4 P8 browser checks (sidebar, Dashboard cards, F09 feedback, F08 Markdown export, calendar/export check).
import fs from 'node:fs'
import path from 'node:path'
import { check, connect, sleep } from './cdp.mjs'
const port = Number(process.argv[2]); const U = process.argv[3].replace(/\/$/, ''); const WORK = process.argv[4]
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1'
const demoData = async () => JSON.parse(await ev(`localStorage.getItem('${DK}')`))
const raw = (key) => ev(`localStorage.getItem('${key}')`)
const main = () => ev(`document.querySelector('main')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
const dlg = () => ev(`(document.querySelector('dialog[open]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
const toasts = () => ev(`[...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ')`)
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSec88wZUPHEcZzJ1eAiSSvtLRaeOrrkhrYKZ2k8Y_SCE5rz3g/viewform?usp=header'
const dlDir = path.join(WORK, 'downloads'); fs.mkdirSync(dlDir, { recursive: true })
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dlDir }).catch(() => {})
await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: U })
await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dlDir }).catch(() => {})
const newDownload = async (before) => { for (let i = 0; i < 30; i++) { const f = fs.readdirSync(dlDir).filter((n) => !before.includes(n) && !n.endsWith('.crdownload')); if (f.length) return f[0]; await sleep(200) } return null }
const card = (title) => `[...document.querySelectorAll('.dashboard-list')].find((c) => c.querySelector('h2')?.textContent.startsWith(${JSON.stringify(title)}))`
const sizeAt = async (h) => { await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(300)
  return ev(`(() => { const n = document.querySelector('.sidebar-nav'); return { client: n.clientHeight, scroll: n.scrollHeight, link: document.querySelector('.sidebar-link').getBoundingClientRect().height, overflowY: getComputedStyle(n).overflowY } })()`) }

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// ---- S1/S2 sidebar
const groups = await ev(`[...document.querySelectorAll('.sidebar-group')].map((g) => [g.querySelector('.sidebar-group-label')?.textContent ?? null, [...g.querySelectorAll('.sidebar-link')].map((a) => a.textContent.trim())])`)
check(R, 'S1 sidebar: Dashboard, then Discover / Connect / Develop / Organize (11 items); Settings at the bottom; no Help or feedback item',
  JSON.stringify(groups) === JSON.stringify([[null, ['Dashboard']], ['Discover', ['Opportunities', 'Enterprise Events', 'Knowledge Library', 'Resource Directory']], ['Connect', ['Contacts', 'Coffee Chat']], ['Develop', ['Experience Hub', 'Career Roadmap', 'Interview Prep']], ['Organize', ['Career Inbox', 'Career Calendar']]]) &&
  (await ev(`document.querySelector('.sidebar-list--bottom').innerText.trim()`)) === 'Settings' && !(await ev(`document.querySelector('.sidebar').innerText`)).match(/Help|Feedback/), JSON.stringify(groups))
const at720 = await sizeAt(720)
const at640 = await sizeAt(640)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
check(R, 'S2 sidebar fits a 720px window without scrolling; at 640px it scrolls inside the sidebar; links stay ≥ 24px',
  at720.scroll <= at720.client && at640.scroll > at640.client && at640.overflowY === 'auto' && at720.link >= 24, JSON.stringify({ at720, at640 }))

// ---- S3 Dashboard empty states (Personal is empty)
await go(U + '/'); await waitFor(`!!${card('Upcoming Interview Prep')}`)
const emptyPrep = await ev(`${card('Upcoming Interview Prep')}.innerText`)
const emptyWeek = await ev(`${card('This Week\'s Actions')}.innerText`)
const order = await ev(`[...document.querySelectorAll('.dashboard-list h2')].map((h) => h.childNodes[0].textContent)`)
check(R, 'S3 two new Dashboard cards after Upcoming Coffee Chats and before Active Roadmap Goals, with empty states',
  emptyPrep.includes('No interview preparation in progress') && emptyWeek.includes('Nothing due this week') && order.indexOf('Upcoming Interview Prep') === order.indexOf('Upcoming Coffee Chats') + 1 && order.indexOf('This Week\'s Actions') + 1 === order.indexOf('Active Roadmap Goals'), JSON.stringify(order))

// ---- Demo
await realClick('.workspace-switcher button', 'Demo'); await sleep(700)
const d = await demoData()
const personalBytes = await raw(PK)
await go(U + '/'); await waitFor(`!!${card('Upcoming Interview Prep')}?.querySelector('.dashboard-row')`)
const prepRows = await ev(`[...${card('Upcoming Interview Prep')}.querySelectorAll('.dashboard-row')].map((a) => [a.getAttribute('href'), a.innerText.replace(/\\s+/g, ' ')])`)
const hv = d.interviewPreparations.find((p) => p.title === 'Harborview second round')
const openPreps = d.interviewPreparations.filter((p) => p.status !== 'completed')
check(R, 'S4 Upcoming Interview Prep: unfinished preparations, the one with the soonest calendar interview first, with its date and status',
  prepRows.length === openPreps.length && prepRows[0][0] === `/interview-prep/${hv.id}` && prepRows[0][1].includes('Interview ') && !prepRows.some((r) => r[1].includes('Completed')), JSON.stringify(prepRows))
const weekRows = await ev(`[...${card('This Week\'s Actions')}.querySelectorAll('.dashboard-row')].map((a) => [a.getAttribute('href'), a.innerText.replace(/\\s+/g, ' ')])`)
const blocked = d.roadmapActions.find((a) => a.status === 'blocked')
const blockedGoal = d.roadmapGoals.find((g) => g.id === d.roadmapMilestones.find((m) => m.id === blocked.milestoneId).goalId)
check(R, 'S5 This Week\'s Actions: includes the blocked action (badge, links to its goal); no completed or on-hold action',
  weekRows.some((r) => r[1].includes(blocked.title) && r[1].includes('Blocked') && r[0] === `/roadmap/${blockedGoal.id}`) &&
  !weekRows.some((r) => d.roadmapActions.some((a) => ['completed', 'on_hold'].includes(a.status) && r[1].includes(a.title))), JSON.stringify(weekRows))

// ---- S6 Settings feedback
await go(U + '/settings'); await waitFor(`!!document.querySelector('#settings-feedback')`)
const fb = await ev(`(() => { const s = document.querySelector('#settings-feedback').closest('section'); const a = s.querySelector('a.btn'); return { text: s.innerText.replace(/\\s+/g, ' '), href: a.getAttribute('href'), target: a.target, rel: a.rel, label: a.textContent } })()`)
check(R, 'S6 Settings: feedback section opens the external form in a new tab (noopener noreferrer) and says it goes to the developer, apart from the Inbox',
  fb.href === FORM && fb.target === '_blank' && fb.rel === 'noopener noreferrer' && fb.label.includes('(opens in a new tab)') && fb.text.includes('goes to the developer') && fb.text.includes('separate from your Career Inbox') && fb.text.includes('Nothing is attached automatically'), JSON.stringify(fb))
const targetsBefore = (await send('Target.getTargets'))?.result?.targetInfos?.length ?? null
await realClick('#settings-feedback ~ .feedback-actions a, section .feedback-actions a', 'Open Feedback Form'); await sleep(1500)
const targets = (await send('Target.getTargets'))?.result?.targetInfos ?? []

// Google may redirect an anonymous visitor to sign-in first, with the form as the continue address.
const formTab = targets.find((x) => x.type === 'page' && (x.url.startsWith('https://docs.google.com/forms/') || (x.url.startsWith('https://accounts.google.com/') && decodeURIComponent(x.url).includes('docs.google.com/forms/d/e/1FAIpQLSec88wZUPHEcZzJ1eAiSSvtLRaeOrrkhrYKZ2k8Y_SCE5rz3g'))))
const stillHere = await ev(`location.pathname`)
if (formTab) await send('Target.closeTarget', { targetId: formTab.targetId })
check(R, 'S7 clicking it opens the form in a new tab; Career Hub stays open on Settings', !!formTab && stillHere === '/settings', `targets before=${targetsBefore} form=${formTab?.url?.slice(0, 60)}`)
await realClick('section .feedback-actions button', 'Copy Version Info'); await sleep(400)
const copied = (await ev(`navigator.clipboard.readText().catch((e) => 'ERR ' + e.message)`)).replace(/\r\n/g, '\n') // Windows clipboard uses CRLF
const verToast = await toasts()
check(R, 'S8 Copy Version Info copies version, language, and browser only (to the clipboard)',
  verToast.includes('Version information copied.') && (copied.startsWith('ERR') || (copied.startsWith('Career Hub 0.4.0\nInterface language: en\nBrowser: ') && copied.split('\n').length === 3)), JSON.stringify(copied).slice(0, 120))

// ---- S9 Help feedback + new sections
await go(U + '/help'); await waitFor(`!!document.querySelector('#feedback')`)
const toc = await ev(`[...document.querySelectorAll('.help-toc a')].map((a) => a.textContent)`)
const helpFb = await ev(`document.querySelector('#feedback a.btn')?.getAttribute('href')`)
const helpMd = await ev(`document.querySelector('#markdown-export')?.innerText ?? ''`)
const helpSections = await ev(`document.querySelector('#sections')?.innerText ?? ''`)
check(R, 'S9 Help: feedback section with the form link; Markdown export section; sidebar groups and module order explained',
  toc.includes('Report a problem or suggestion') && toc.includes('Exporting one record as Markdown') && helpFb === FORM && helpMd.includes('Only the record\'s own fields') && helpSections.includes('Discover, Connect, Develop, and Organize') &&
  helpSections.indexOf('Contacts') < helpSections.indexOf('Experience Hub') && helpSections.includes("this week's roadmap actions"), JSON.stringify(toc.slice(-4)))

// ---- S10 Markdown: knowledge article (preview, copy, download = preview; record unchanged)
const article = d.knowledgeItems.find((k) => k.summary && k.keyTakeaways.length)
await go(U + `/knowledge/${article.id}`); await waitFor(`!!$byText('.page-header button', 'Export Markdown')`)
const before = await raw(DK)
await realClick('.page-header button', 'Export Markdown'); await sleep(400)
const mdDlg = await dlg()
const preview = await ev(`document.querySelector('dialog[open] .markdown-preview').value`)
const readOnly = await ev(`document.querySelector('dialog[open] .markdown-preview').readOnly`)
await realClick('dialog[open] button', 'Copy Markdown'); await sleep(400)
const mdClip = (await ev(`navigator.clipboard.readText().catch((e) => 'ERR ' + e.message)`)).replace(/\r\n/g, '\n')
const dl0 = fs.readdirSync(dlDir)
await realClick('dialog[open] button', 'Download .md'); await sleep(300)
const file = await newDownload(dl0)
const fileText = file ? fs.readFileSync(path.join(dlDir, file), 'utf8') : ''
check(R, 'S10 knowledge article: preview first (read-only); copy and download give exactly the preview; record unchanged',
  mdDlg.includes('The preview is exactly what will be copied or downloaded') && !mdDlg.includes('other people') && readOnly && preview.startsWith(`# ${article.title}\n`) && preview.includes(article.summary) &&
  (mdClip.startsWith('ERR') || mdClip === preview) && file === `${article.title.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim()}.md` && fileText === preview && (await raw(DK)) === before && (await toasts()).includes(`Downloaded ${file}.`), `${file} ${fileText.length}/${preview.length}`)
await realClick('dialog[open] .modal-footer button', 'Close'); await sleep(300)

// ---- S11 coffee chat: third-party reminder covers copy and download
const chat = d.coffeeChats.find((c) => c.contactName && c.selectedQuestions.some((q) => q.answer))
await go(U + `/coffee-chats/${chat.id}`); await waitFor(`!!$byText('.page-header button', 'Export Markdown')`)
await realClick('.page-header button', 'Export Markdown'); await sleep(400)
const chatDlg = await dlg()
const chatMd = await ev(`document.querySelector('dialog[open] .markdown-preview').value`)
const contact = d.contacts.find((c) => c.id === chat.contactId)
check(R, 'S11 coffee chat: third-party reminder in the preview (copy and download are only there); snapshot name included, linked contact details not',
  chatDlg.includes('may include other people\'s personal information') && chatDlg.includes('Check the preview before you copy or download it') && chatMd.includes(chat.contactName) && chatMd.includes('## Questions and answers') && (!contact?.email || !chatMd.includes(contact.email)) && !chatMd.includes(chat.id), chatMd.slice(0, 160))
await realClick('dialog[open] .modal-footer button', 'Close'); await sleep(300)

// ---- S12 internship and project views
const intern = d.internships[0]
await go(U + `/experience?tab=internships&internship=${intern.id}`); await waitFor(`!!document.querySelector('dialog[open]')`)
await realClick('dialog[open] .modal-footer button', 'Export Markdown'); await sleep(400)
const internMd = await ev(`document.querySelector('dialog[open] .markdown-preview')?.value ?? ''`)
await realClick('dialog[open] .modal-footer button', 'Close'); await sleep(300)
const project = d.projects[0]
await go(U + `/experience?tab=projects&project=${project.id}`); await waitFor(`!!document.querySelector('dialog[open]')`)
await realClick('dialog[open] .modal-footer button', 'Export Markdown'); await sleep(400)
const projMd = await ev(`document.querySelector('dialog[open] .markdown-preview')?.value ?? ''`)
await realClick('dialog[open] .modal-footer button', 'Close'); await sleep(300)
check(R, 'S12 internships and projects export from their view', internMd.startsWith(`# ${intern.company} · ${intern.position}\n`) && projMd.startsWith(`# ${project.name}\n`), internMd.slice(0, 60) + ' | ' + projMd.slice(0, 40))

// ---- S13 no export elsewhere
const noExport = []
const review = d.reviews[0]
for (const url of [`/opportunities/${d.opportunities[0].id}`, `/contacts/${d.contacts[0].id}`, `/experience?tab=reviews&review=${review.id}`]) {
  await go(U + url); await sleep(700)
  if (await ev(`!!$byText('button', 'Export Markdown')`)) noExport.push(url)
}
check(R, 'S13 no Markdown export for opportunities, contacts, or reviews', noExport.length === 0, noExport.join(', '))

// ---- S14 calendar and .ics with V0.4 data
await go(U + '/calendar'); await waitFor(`!!$byText('button', 'Export .ics')`)
await realClick('button', 'Export .ics'); await sleep(400)
const icsDlg = await dlg()
const dl1 = fs.readdirSync(dlDir)
await realClick('dialog[open] .modal-footer button', 'Export .ics'); await sleep(300)
const ics = await newDownload(dl1)
const icsText = ics ? fs.readFileSync(path.join(dlDir, ics), 'utf8') : ''
check(R, 'S14 calendar export works with V0.4 Demo data (coffee chats included)', icsText.startsWith('BEGIN:VCALENDAR') && icsText.includes('END:VCALENDAR') && /coffee chat/i.test(icsDlg), icsDlg.slice(0, 160))

// ---- S15 Personal backup round trip still v4
await realClick('.workspace-switcher button', 'Personal'); await sleep(500)
await go(U + '/settings'); await waitFor(`!!$byText('button', 'Export Personal Data')`)
const dl2 = fs.readdirSync(dlDir)
await realClick('button', 'Export Personal Data'); await sleep(300)
const bk = await newDownload(dl2)
const backup = bk ? JSON.parse(fs.readFileSync(path.join(dlDir, bk), 'utf8')) : {}
check(R, 'S15 Personal JSON backup still exports schema v4 with every V0.4 collection; Personal untouched by Demo work',
  backup.schemaVersion === 4 && ['industries', 'companies', 'roles', 'resources', 'contacts', 'interviewPreparations', 'weeklyReviews'].every((c) => Array.isArray(backup[c] ?? backup.workspace?.[c])) && (await raw(PK)) === personalBytes, `${bk} v${backup.schemaVersion}`)

// ---- S16 zh-TW
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
const zhGroups = await ev(`[...document.querySelectorAll('.sidebar-group-label')].map((g) => g.textContent)`)
const zhSettings = await ev(`document.querySelector('#settings-feedback')?.closest('section').innerText.replace(/\\s+/g, ' ') ?? ''`)
await realClick('.workspace-switcher button', '示範'); await sleep(600)
await go(U + '/'); await waitFor(`!!${card('即將到來的面試準備')}`)
const zhDash = await main()
await go(U + `/knowledge/${article.id}`); await waitFor(`!!$byText('.page-header button', '匯出Markdown')`)
await realClick('.page-header button', '匯出Markdown'); await sleep(400)
const zhMd = await dlg()
await realClick('dialog[open] .modal-footer button', '關閉'); await sleep(300)
await go(U + `/coffee-chats/${chat.id}`); await waitFor(`!!$byText('.page-header button', '匯出Markdown')`)
await realClick('.page-header button', '匯出Markdown'); await sleep(400)
const zhChat = await dlg()
await realClick('dialog[open] .modal-footer button', '關閉'); await sleep(300)
check(R, 'S16 zh-TW: 探索／人脈／發展／整理; 回報問題與建議; 本週行動; Markdown preview and third-party reminder',
  zhGroups.join() === '探索,人脈,發展,整理' && zhSettings.includes('回報問題與建議') && zhSettings.includes('開啟回報表單') && zhSettings.includes('複製版本資訊') && zhSettings.includes('傳送給開發者') &&
  zhDash.includes('本週行動') && zhDash.includes('受阻') && zhMd.includes('匯出為Markdown') && zhMd.includes('下載.md') && zhChat.includes('可能包含他人的個人資訊'), zhGroups.join() + ' | ' + zhSettings.slice(0, 80))
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)

// ---- S17 phone width
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const bad = []
await go(U + '/'); await sleep(600); if (!(await fits())) bad.push('dashboard')
await go(U + '/settings'); await sleep(500); if (!(await fits())) bad.push('settings')
await go(U + '/help#feedback'); await sleep(500); if (!(await fits())) bad.push('help')
await go(U + `/coffee-chats/${chat.id}`); await sleep(600); if (!(await fits())) bad.push('chat header')
await realClick('.page-header button', 'Export Markdown'); await sleep(400); if (!(await fits())) bad.push('chat export')
await realClick('dialog[open] .modal-footer button', 'Close'); await sleep(300)
await go(U + `/experience?tab=internships&internship=${intern.id}`); await waitFor(`!!document.querySelector('dialog[open]')`)
if (!(await fits())) bad.push('internship view footer')
const footerOk = await ev(`(() => { const f = document.querySelector('dialog[open] .modal-footer'); return [...f.querySelectorAll('button')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5 }) })()`)
if (!footerOk) bad.push('internship footer buttons')
check(R, 'S17 Dashboard, Settings, Help, export dialogs and the crowded view footer fit 375px', bad.length === 0, bad.join(', '))

const passed = R.filter((r) => r.ok).length
console.log(`\n${passed}/${R.length} passed; console problems: ${problems.length}`)
for (const pr of problems) console.log('  problem: ' + pr)
process.exit(passed === R.length && problems.length === 0 ? 0 : 1)
