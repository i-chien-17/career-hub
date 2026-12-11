// Career Hub V0.3 browser QA (from scripts/qa/v0.3), adapted for V0.4: J1 expects schema 4; otherwise unchanged.
// Backup round trip with V0.3 data, broken V0.3 backups, Personal/Demo isolation, language switch keeps data, error situations (missing records,
// storage full, another tab, unreadable storage), and V0.3 screens at phone width.
//
// Usage: node v03-qa.mjs <debug-port> <app-url> [work-dir]
// Needs a browser with an EMPTY profile and English UI (see README.md); run.mjs sets that up.
// work-dir receives the exported test backup and the broken variants (fictional QA data only);
// default: a new folder in the OS temp directory.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { check, connect, sleep } from './cdp.mjs'
const port = Number(process.argv[2])
const U = (process.argv[3] ?? '').replace(/\/$/, '')
if (!port || !U) {
  console.error('Usage: node v03-qa.mjs <debug-port> <app-url> [work-dir]')
  process.exit(2)
}
const OUT = process.argv[4] ? path.resolve(process.argv[4]) : fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-qa-'))
fs.mkdirSync(OUT, { recursive: true })
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__blobs = []; const __o = URL.createObjectURL; URL.createObjectURL = (b) => { window.__blobs.push(b); return __o.call(URL, b) }` })
const desktop = () => send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
await desktop()
const PK = 'career_hub_personal_v1'
const DK = 'career_hub_demo_v1'
const raw = (k) => ev(`localStorage.getItem('${k}')`)
const personal = async () => JSON.parse(await raw(PK))
const main = () => ev(`document.querySelector('main')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
const dlg = () => ev(`(document.querySelector('dialog[open]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(400) }
const pad = (n) => String(n).padStart(2, '0')
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const setFile = async (file) => {
  const { result: { root } } = await send('DOM.getDocument', { depth: -1 })
  const { result: { nodeId } } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' })
  await send('DOM.setFileInputFiles', { nodeId, files: [path.resolve(file)] }); await sleep(800)
}
const V03 = ['roadmapGoals', 'roadmapMilestones', 'roadmapActions', 'coffeeChats', 'coffeeChatQuestions']
const strip = (d) => JSON.stringify(Object.fromEntries([...V03.map((k) => [k, d[k]]), ['favorites', d.settings?.favoriteBuiltinQuestionKeys]]))
const switchWorkspace = async (name) => { await realClick('.workspace-switcher button', name); await sleep(500) }

await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// ---- V0.3 data through the UI: goal → milestone → action, inbox link; chat with a custom question
await go(U + '/inbox')
await ev(`$set(document.querySelector('.inbox-quick-add textarea'), 'Idea: talk to analysts')`)
await realClick('.inbox-quick-add button[type=submit]', ''); await sleep(300)
await go(U + '/roadmap')
await realClick('.page-header button', 'Add Goal')
await ev(`($set('Goal', 'QA goal'), $set('Target date', '${day(90)}'), $set('Status', 'in_progress'), true)`)
await save()
await waitFor(`location.pathname.startsWith('/roadmap/')`)
await realClick('main button', 'Add Milestone'); await ev(`$set('Milestone', 'QA milestone')`); await save()
await realClick('main button', 'Add action to QA milestone'); await ev(`($set('Action', 'QA action'), $set('Due date', '${day(10)}'), true)`); await save()
await go(U + '/coffee-chats?tab=questions')
await realClick('main button', 'Add Custom Question')
await ev(`$set('Question', 'What would you do differently?')`); await save()
await realClick('main button', 'Add to favorites: What do people often misunderstand'); await sleep(300)
await go(U + '/coffee-chats')
await realClick('main button', 'Add Coffee Chat')
await ev(`($set('Contact name', 'QA Person'), $set('Company', 'QA Co'), $set('Meeting date', '${day(4)}'), $set('Meeting time', '10:00'), true)`)
await save()
await waitFor(`location.pathname.startsWith('/coffee-chats/')`)
await realClick('main button', 'Add from Question Bank')
await waitFor(`!!document.querySelector('dialog[open] .picker-option')`)
await realClick('dialog[open] .picker-option', 'What would you do differently')
await realClick('dialog[open] .picker-option', 'How is success measured')
await save()
let d = await personal()
check(R, 'P0 V0.3 data created in Personal', d.roadmapGoals.length === 1 && d.roadmapMilestones.length === 1 && d.roadmapActions.length === 1 && d.coffeeChats[0]?.selectedQuestions.length === 2 && d.coffeeChatQuestions.length === 1 && d.settings.favoriteBuiltinQuestionKeys.length === 1,
  V03.map((k) => `${k}=${d[k]?.length}`).join(' '))

// ---- Round trip ----
await go(U + '/settings')
await realClick('button', 'Export Personal Data'); await sleep(300)
const backupText = await ev(`window.__blobs.at(-1).text()`)
fs.writeFileSync(`${OUT}/v03-backup.json`, backupText)
const backup = JSON.parse(backupText)
check(R, 'J1 export is schema 4 (V0.4) with every V0.3 collection and favorites', backup.schemaVersion === 4 && strip(backup) === strip(d))
check(R, 'J2 language preference and tips are not in the export', !/"locale"|dismissedTips/.test(backupText))
// change things after the backup
await go(U + '/roadmap')
await realClick('.page-header button', 'Add Goal'); await ev(`$set('Goal', 'Added after backup')`); await save()
await go(U + '/settings')
await setFile(`${OUT}/v03-backup.json`)
check(R, 'J3 import asks before replacing Personal', await waitFor(`document.querySelector('dialog[open]')?.innerText.includes('Replace Personal data?')`))
await realClick('dialog[open] button', 'Replace Personal Data'); await sleep(500)
const restored = await personal()
check(R, 'J4 import restores goals, milestones, actions, chats, questions, favorites exactly', strip(restored) === strip(backup) && !restored.roadmapGoals.some((g) => g.title === 'Added after backup'))
await go(U + `/coffee-chats/${restored.coffeeChats[0].id}`)
check(R, 'J5 restored chat shows its custom and built-in questions', (await main()).includes('What would you do differently?') && (await main()).includes('How is success measured'))

// ---- Broken V0.3 backups: rejected, nothing changed ----
const cases = {
  'milestone points to a missing goal': (b) => { b.roadmapMilestones[0].goalId = 'missing-goal' },
  'unknown coffee chat status': (b) => { b.coffeeChats[0].status = 'maybe' },
  'coffee chat without a meeting date': (b) => { b.coffeeChats[0].meetingDate = '' },
  'invalid meeting time': (b) => { b.coffeeChats[0].meetingTime = '25:99' },
  'question entry without text': (b) => { b.coffeeChats[0].selectedQuestions[0].text = '' },
  'duplicate goal id': (b) => { b.roadmapGoals.push({ ...b.roadmapGoals[0] }) },
  'javascript: URL on an inbox item': (b) => { b.inboxItems[0].url = 'javascript:alert(1)' },
}
await go(U + '/settings')
for (const [name, mutate] of Object.entries(cases)) {
  const b = JSON.parse(backupText); mutate(b)
  fs.writeFileSync(`${OUT}/broken.json`, JSON.stringify(b))
  const before = await raw(PK)
  await go(U + '/settings')
  await setFile(`${OUT}/broken.json`)
  const err = await ev(`document.querySelector('.settings-import-error')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
  const asked = await ev(`!!document.querySelector('dialog[open]')`)
  check(R, `B ${name}: rejected, nothing changed`, err.length > 0 && !asked && before === (await raw(PK)), err.slice(0, 140))
}

// ---- Isolation and language ----
await switchWorkspace('Demo')
await go(U + '/roadmap')
const demoRoadmap = await main()
check(R, 'I1 Demo shows its own goals, not Personal ones', !demoRoadmap.includes('QA goal') && /Understand how consulting teams work/.test(demoRoadmap))
const personalBefore = await raw(PK)
await go(U + '/coffee-chats?tab=questions')
await realClick('main button', 'Add to favorites: How did you get to your current role'); await sleep(300)
check(R, 'I2 a favourite in Demo leaves Personal untouched', personalBefore === (await raw(PK)) && JSON.parse(await raw(DK)).settings.favoriteBuiltinQuestionKeys.length > 0)
await go(U + '/settings')
await realClick('main button', 'Reset Demo Data')
await realClick('dialog[open] button', 'Reset Demo Data'); await sleep(500)
check(R, 'I3 Demo reset leaves Personal V0.3 data untouched', personalBefore === (await raw(PK)))
const bytes = async () => `${await raw(PK)}|${await raw(DK)}`
const beforeLang = await bytes()
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
await go(U + '/roadmap'); await go(U + '/coffee-chats')
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)
check(R, 'I4 switching language twice changes no workspace data', beforeLang === (await bytes()))
await switchWorkspace('Personal')

// ---- Error situations ----
await go(U + '/roadmap/not-a-goal')
check(R, 'E1 unknown goal link: "Goal not found"', await waitFor(`document.querySelector('main')?.innerText.includes('Goal not found')`))
await go(U + '/coffee-chats/not-a-chat')
check(R, 'E2 unknown chat link: "Coffee chat not found"', await waitFor(`document.querySelector('main')?.innerText.includes('Coffee chat not found')`))

// storage full while saving
await go(U + '/roadmap')
const beforeFull = await raw(PK)
await ev(`(() => { window.__setItem = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === '${PK}') throw new DOMException('full', 'QuotaExceededError'); return window.__setItem.call(this, k, v) }; return true })()`)
await realClick('.page-header button', 'Add Goal'); await ev(`$set('Goal', 'Will not fit')`); await save()
const fullMsg = await ev(`document.body.innerText`)
check(R, 'E3 storage full: clear message, dialog stays open, nothing saved', fullMsg.includes('Browser storage is full') && (await ev(`!!document.querySelector('dialog[open]')`)) && beforeFull === (await raw(PK)))
await ev(`(() => { Storage.prototype.setItem = window.__setItem; return true })()`)
await save()
check(R, 'E4 after space is freed, the same form saves', (await personal()).roadmapGoals.some((g) => g.title === 'Will not fit'))

// another tab changes the data
await go(U + '/roadmap')
const otherTab = async (mutate) => ev(`(() => { const old = localStorage.getItem('${PK}'); const d = JSON.parse(old); (${mutate})(d); const v = JSON.stringify(d); window.__setItem ? window.__setItem.call(localStorage, '${PK}', v) : localStorage.setItem('${PK}', v); window.dispatchEvent(new StorageEvent('storage', { key: '${PK}', oldValue: old, newValue: v, storageArea: localStorage })); return true })()`)
const now = new Date().toISOString()
await otherTab(`(d) => d.roadmapGoals.push({ id: 'from-other-tab', title: 'Goal from another tab', description: '', targetDate: null, status: 'not_started', notes: '', linkedInboxItemIds: [], createdAt: '${now}', updatedAt: '${now}' })`)
await sleep(500)
check(R, 'E5 change in another tab appears without reloading', (await main()).includes('Goal from another tab'))
await go(U + '/roadmap/from-other-tab')
await realClick('main button', 'Edit')
await waitFor(`!!document.querySelector('dialog[open]')`)
await ev(`$set('Goal', 'Typed here')`)
await otherTab(`(d) => { d.roadmapGoals.find((g) => g.id === 'from-other-tab').notes = 'changed elsewhere' }`)
await sleep(500)
check(R, 'E6 open form keeps typed input and says the data changed in another tab', (await dlg()).includes('updated in another tab') && (await ev(`$field('Goal').value`)) === 'Typed here')
await realClick('dialog[open] button', 'Cancel'); await sleep(300)

// unreadable storage
const good = await raw(PK)
await ev(`localStorage.setItem('${PK}', '{"schemaVersion": 3, "roadmapGoals": [broken')`)
await go(U + '/')
check(R, 'E7 unreadable Personal data: error screen, data left as is', await waitFor(`document.body.innerText.includes("We couldn't read your Personal workspace data")`) && (await raw(PK)).includes('[broken'))
check(R, 'E8 error screen offers download and reset', (await ev(`document.body.innerText`)).includes('Download Raw Data') && (await ev(`document.body.innerText`)).includes('Reset This Workspace'))
await ev(`localStorage.setItem('${PK}', ${JSON.stringify(good)})`)
await go(U + '/')
check(R, 'E9 once the data is readable again, the app opens normally', await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`))

// ---- Phone width ----
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const goal = (await personal()).roadmapGoals.find((g) => g.title === 'QA goal')
const chatId = (await personal()).coffeeChats[0].id
const screens = [
  ['/', null], ['/roadmap', null], [`/roadmap/${goal.id}`, null], [`/roadmap/${goal.id}`, 'Add Milestone'],
  ['/coffee-chats', null], ['/coffee-chats?tab=questions', null], [`/coffee-chats/${chatId}`, null], [`/coffee-chats/${chatId}`, 'Add from Question Bank'],
  ['/opportunities', 'Import with AI'], ['/calendar', null], ['/help#coffee-chat', null],
]
const bad = []
for (const [path, button] of screens) {
  await go(U + path); await sleep(300)
  if (button) { await realClick('main button', button); await waitFor(`!!document.querySelector('dialog[open]')`) }
  if (!(await fits())) bad.push(`${path}${button ? ' + ' + button : ''}`)
  if (button) { await ev(`(() => { document.querySelector('dialog[open] .modal-close, dialog[open] button[aria-label="Close"]')?.click(); return true })()`); await sleep(200) }
}
check(R, `M1 ${screens.length} V0.3 screens and dialogs fit 375px without sideways scrolling`, bad.length === 0, bad.join(', '))
await go(U + `/coffee-chats/${chatId}`)
await realClick('main button', 'Add from Question Bank')
await waitFor(`!!document.querySelector('dialog[open] .picker-option')`)
check(R, 'M2 question picker scrolls inside the dialog on a phone', await ev(`(() => { const dl = document.querySelector('dialog[open]'); const r = dl.getBoundingClientRect(); const body = dl.querySelector('.modal-body') ?? dl; return r.bottom <= innerHeight + 0.5 && body.scrollHeight > body.clientHeight })()`))
await desktop()

const failed = R.filter((r) => !r.ok).length
console.log(`\n${R.length - failed}/${R.length} passed; console problems: ${problems.length}`)
for (const p of problems) console.log('  ' + p)
console.log(`work files: ${OUT}`)
process.exit(failed || problems.length ? 1 : 0)
