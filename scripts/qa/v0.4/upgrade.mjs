// V0.4 P9: V0.3 → V0.4 upgrade in a real browser (U0–U12). The same browser profile and origin first runs
// the V0.3.0 build (creates Personal data, Chinese interface, V0.3 backup), then the V0.4 build.
// Serves both builds itself (static-server.mjs); no preview server needed. See README.md.
// Usage: node scripts/qa/v0.4/upgrade.mjs --v03-dist <V0.3.0 dist folder> [--v04-dist dist] [--http-port 4174] [--port 9334] [--browser <path>]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
import { check, connect, sleep } from './cdp.mjs'
import { loadDictionaries, sweepExpr, sweep, routesFor } from './sweep.mjs'
import { HERE as here, REPO_ROOT as REPO, arg, findBrowser, browserArgs } from './browser.mjs'
const V03 = arg('v03-dist') && path.resolve(arg('v03-dist')); const V04 = path.resolve(arg('v04-dist', path.join(REPO, 'dist')))
if (!V03 || !fs.existsSync(path.join(V03, 'index.html')) || !fs.existsSync(path.join(V04, 'index.html'))) {
  console.error('Usage: node scripts/qa/v0.4/upgrade.mjs --v03-dist <V0.3.0 dist> [--v04-dist dist]. Both folders need an index.html (build them first; see README.md).')
  process.exit(2)
}
const HTTP = Number(arg('http-port', '4174')); const DBG = Number(arg('port', '9334'))
const U = `http://localhost:${HTTP}`
const BROWSER = findBrowser()
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-upg-profile-')); const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-upg-'))
let server
const serve = async (dir) => { if (server) { server.kill(); await sleep(800) } server = spawn(process.execPath, [path.join(here, 'static-server.mjs'), dir, String(HTTP)], { stdio: 'ignore' })
  for (let i = 0; i < 40; i++) { try { await fetch(U); return } catch { await sleep(250) } } throw new Error('server did not start') }
await serve(V03)
const browser = spawn(BROWSER, browserArgs(DBG, profile), { stdio: 'ignore' })
const R = []; let exit = 1
try {
  const { send, ev, realClick, go, waitFor, problems } = await connect(DBG, U)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__blobs = []; const __o = URL.createObjectURL; URL.createObjectURL = (b) => { window.__blobs.push(b); return __o.call(URL, b) }` })
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
  const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1', MK = 'career_hub_meta_v1'
  const raw = (k) => ev(`localStorage.getItem('${k}')`)
  const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(500) }
  const setFile = async (file) => { const { result: { root } } = await send('DOM.getDocument', { depth: -1 }); const { result: { nodeId } } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' })
    await send('DOM.setFileInputFiles', { nodeId, files: [path.resolve(file)] }); await sleep(900) }
  const exportPersonal = async (label) => { await realClick('button', label); await sleep(400); return ev(`window.__blobs.at(-1).text()`) }

  // ================= Phase A: V0.3.0 =================
  await go(U + '/'); await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
  await realClick('button', 'Create Personal Workspace'); await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)
  await realClick('.workspace-switcher button', 'Demo'); await sleep(800)
  const v3demo = await raw(DK)
  await realClick('.workspace-switcher button', 'Personal'); await sleep(500)
  // Personal = the V0.3 sample data written by V0.3 code (rich V0.3 content in every V0.3 collection)
  await ev(`localStorage.setItem('${PK}', localStorage.getItem('${DK}'))`)
  await go(U + '/settings')
  const v3text = await exportPersonal('Export Personal Data')
  fs.writeFileSync(path.join(OUT, 'v03-backup.json'), v3text)
  await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(600)
  await go(U + '/opportunities')
  const v3Personal = await raw(PK); const v3Meta = await raw(MK)
  const P3 = JSON.parse(v3Personal); const B3 = JSON.parse(v3text)
  const v3OppTitle = await ev(`document.querySelector('h1').textContent`)
  check(R, 'U0 V0.3.0 build: Personal holds schema 3 data in all 15 V0.3 collections; V0.3 backup exported; interface in Chinese',
    P3.schemaVersion === 3 && B3.schemaVersion === 3 && P3.opportunities.length > 0 && P3.roadmapGoals.length > 0 && P3.coffeeChats.length > 0 && /[一-鿿]/.test(v3OppTitle) && JSON.parse(v3demo).schemaVersion === 3,
    `opps=${P3.opportunities.length} goals=${P3.roadmapGoals.length} chats=${P3.coffeeChats.length} h1=${v3OppTitle}`)
  const V3C = ['opportunities', 'knowledgeItems', 'internships', 'projects', 'reviews', 'resumeVersions', 'profileItems', 'calendarEvents', 'enterpriseEvents', 'inboxItems', 'roadmapGoals', 'roadmapMilestones', 'roadmapActions', 'coffeeChats', 'coffeeChatQuestions']
  const V4C = ['industries', 'companies', 'roles', 'resources', 'contacts', 'interviewPreparations', 'weeklyReviews']
  // every V0.3 record still has every V0.3 field with the same value; only new fields may be added
  const keptFrom = (src, dst) => { const diffs = []; const added = new Set()
    for (const c of V3C) { if ((src[c] ?? []).length !== (dst[c] ?? []).length) diffs.push(`${c} count ${src[c]?.length}→${dst[c]?.length}`)
      for (const r of src[c] ?? []) { const n = (dst[c] ?? []).find((x) => x.id === r.id); if (!n) { diffs.push(`${c}/${r.id} missing`); continue }
        for (const k of Object.keys(r)) if (JSON.stringify(r[k]) !== JSON.stringify(n[k])) diffs.push(`${c}.${k}`)
        for (const k of Object.keys(n)) if (!(k in r)) added.add(`${c}.${k}=${JSON.stringify(n[k])}`) } }
    return { diffs, added: [...added] } }

  // ================= Phase B: V0.4 on the same origin and profile =================
  await serve(V04)
  await go(U + '/')
  const dict = await loadDictionaries(REPO)
  const topKeys = [...new Set([...Object.keys(dict.en), ...Object.keys(dict['zh-TW'])])]
  const nf = [dict.en.detail?.notFoundText, dict['zh-TW'].detail?.notFoundText].filter(Boolean)
  const expr = sweepExpr(topKeys, nf)
  const h1 = await ev(`document.querySelector('h1')?.textContent ?? ''`)
  const active = await ev(`document.querySelector('.workspace-switcher [aria-pressed=true], .workspace-switcher .is-active')?.textContent ?? ''`)
  check(R, 'U1 V0.4 opens straight into Personal, still in Chinese (language and active workspace kept)', h1.length > 0 && !(await ev(`!!$byText('button', 'Create Personal Workspace')`)) && /個人/.test(active) && /[\u4e00-\u9fff]/.test(h1), `h1=${h1} active=${active}`)
  check(R, 'U2 opening V0.4 does not rewrite stored Personal data (migrated in memory only) or meta', (await raw(PK)) === v3Personal && (await raw(MK)) === v3Meta)
  await go(U + '/settings')
  const e1 = JSON.parse(await exportPersonal('匯出個人資料'))
  const k1 = keptFrom(P3, e1)
  check(R, 'U3 V0.4 export of the upgraded data: schema 4, every V0.3 record and field unchanged (incl. updatedAt), 7 new collections empty',
    e1.schemaVersion === 4 && k1.diffs.length === 0 && V4C.every((c) => Array.isArray(e1[c]) && e1[c].length === 0), `diffs=${k1.diffs.slice(0, 5)} added=${k1.added.join(' ')}`)
  // pages with the upgraded data, in Chinese, desktop and phone
  const routes = routesFor(e1)
  const zhDesk = await sweep({ ev, go }, U, [...routes.list, ...routes.detail], expr)
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true })
  const zhPhone = await sweep({ ev, go }, U, [...routes.list, ...routes.detail], expr)
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
  check(R, `U4 all ${routes.list.length + routes.detail.length} pages open with the upgraded data (zh-TW, 1280px and 375px): no raw keys, gaps, not-found, or sideways scroll`, zhDesk.length + zhPhone.length === 0, [...zhDesk, ...zhPhone].slice(0, 6).join(' | '))
  check(R, 'U5 browsing never wrote Personal (still the V0.3 bytes)', (await raw(PK)) === v3Personal)
  // Demo from an older schema is replaced by fresh V0.4 sample data (D14)
  await go(U + '/'); await realClick('.workspace-switcher button', '示範'); await sleep(900)
  const d4 = JSON.parse(await raw(DK))
  check(R, 'U6 old V0.3 Demo is replaced by V0.4 sample data with the new collections; Personal untouched', d4.schemaVersion === 4 && d4.contacts.length > 0 && d4.interviewPreparations.length > 0 && (await raw(PK)) === v3Personal, `contacts=${d4.contacts?.length}`)
  await realClick('.workspace-switcher button', '個人'); await sleep(500)
  // language switch does not write Personal
  await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(600)
  check(R, 'U7 switching to English keeps the stored Personal data byte for byte', (await raw(PK)) === v3Personal)
  // first edit: writes schema 4 with everything kept
  await go(U + '/contacts'); await realClick('.page-header button', 'Add Contact')
  await ev(`$set('Name', 'Upgrade QA Contact')`); await save()
  const w = JSON.parse(await raw(PK)); const k2 = keptFrom(P3, w)
  check(R, 'U8 first change after the upgrade saves schema 4: the new contact plus every V0.3 record unchanged', w.schemaVersion === 4 && w.contacts.length === 1 && k2.diffs.length === 0, `v=${w.schemaVersion} diffs=${k2.diffs.slice(0, 5)}`)
  // import the V0.3 backup file into V0.4
  await go(U + '/settings'); await setFile(path.join(OUT, 'v03-backup.json'))
  const asked = await waitFor(`document.querySelector('dialog[open]')?.innerText.includes('Replace Personal data?')`)
  await realClick('dialog[open] button', 'Replace Personal Data'); await sleep(700)
  const imp = JSON.parse(await raw(PK)); const k3 = keptFrom(B3, imp)
  check(R, 'U9 a V0.3 backup file imports into V0.4: confirmation, saved as schema 4, same V0.3 records, new collections empty (contact from U8 replaced)',
    asked && imp.schemaVersion === 4 && k3.diffs.length === 0 && V4C.every((c) => imp[c]?.length === 0), `diffs=${k3.diffs.slice(0, 5)}`)
  // full V0.4 round trip with data in every V0.4 collection: Personal = V0.4 sample data
  await ev(`localStorage.setItem('${PK}', localStorage.getItem('${DK}'))`); await go(U + '/settings')
  const t4 = await exportPersonal('Export Personal Data'); const e4 = JSON.parse(t4)
  fs.writeFileSync(path.join(OUT, 'v04-backup.json'), t4)
  await go(U + '/contacts'); await realClick('.page-header button', 'Add Contact'); await ev(`$set('Name', 'After backup')`); await save()
  await go(U + '/settings'); await setFile(path.join(OUT, 'v04-backup.json'))
  await waitFor(`!!document.querySelector('dialog[open]')`); await realClick('dialog[open] button', 'Replace Personal Data'); await sleep(700)
  const back = JSON.parse(await raw(PK))
  const same = [...V3C, ...V4C].every((c) => JSON.stringify(back[c]) === JSON.stringify(e4[c]))
  check(R, 'U10 V0.4 round trip: export → change → import restores all 22 collections exactly (every V0.4 collection non-empty)',
    e4.schemaVersion === 4 && V4C.every((c) => e4[c].length > 0) && same && !back.contacts.some((c) => c.name === 'After backup'), V4C.map((c) => `${c}=${e4[c]?.length}`).join(' '))
  // broken V0.4 backups are refused whole
  const broken = {
    'coffee chat → missing contact': (b) => { b.coffeeChats.find((c) => c.contactId).contactId = 'missing' },
    'article → missing company': (b) => { b.knowledgeItems.find((k) => k.companyIds?.length).companyIds = ['missing'] },
    'Goal stored as blocked': (b) => { b.roadmapGoals[0].status = 'blocked' },
    'schema 5 (newer)': (b) => { b.schemaVersion = 5 },
  }
  const refused = []
  for (const [name, mutate] of Object.entries(broken)) { const b = JSON.parse(t4); try { mutate(b) } catch (e) { refused.push(`${name}: setup ${e.message}`); continue }
    fs.writeFileSync(path.join(OUT, 'broken.json'), JSON.stringify(b)); const before = await raw(PK)
    await go(U + '/settings'); await setFile(path.join(OUT, 'broken.json'))
    const err = await ev(`document.querySelector('.settings-import-error')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
    if (!(err.length > 0 && !(await ev(`!!document.querySelector('dialog[open]')`)) && before === (await raw(PK)))) refused.push(`${name}: not refused (${err.slice(0, 80)})`) }
  check(R, `U11 broken V0.4 backups refused whole with an error, nothing changed (${Object.keys(broken).length} cases)`, refused.length === 0, refused.join(' | '))
  const real = problems
  check(R, 'U12 no console errors or warnings in either version', real.length === 0, real.slice(0, 5).join(' | '))
  console.log(`\n${R.filter((r) => r.ok).length}/${R.length} passed`); console.log('new fields added to V0.3 records:', k1.added.join(' ') || 'none')
  exit = R.every((r) => r.ok) ? 0 : 1
} catch (e) { console.error(e) }
browser.kill(); server?.kill(); await sleep(1500)
for (const dir of [profile, OUT]) { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }) } catch {} }
process.exit(exit)
