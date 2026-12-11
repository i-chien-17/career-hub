// V0.4 P3 browser checks (F02 Resource Directory).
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
const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(400) }
const rowCount = () => ev(`document.querySelectorAll('main tbody tr').length`)
const catTabs = () => ev(`[...document.querySelectorAll('[role=tablist] [role=tab]')].map((t) => t.firstChild.textContent + (t.getAttribute('aria-selected') === 'true' ? '*' : ''))`)
const selectByLabel = (label, value) => ev(`$set(document.getElementById([...document.querySelectorAll('main .toolbar label')].find((l) => l.textContent === ${JSON.stringify(label)}).htmlFor), ${JSON.stringify(value)})`)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })

await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// ---- Navigation
const growth = await ev(`[...document.querySelectorAll('nav a')].map((a) => a.textContent.trim())`)
check(R, 'R1 sidebar lists Resource Directory right after Knowledge Library', growth.indexOf('Resource Directory') === growth.indexOf('Knowledge Library') + 1, JSON.stringify(growth))
await realClick('nav a', 'Resource Directory'); await waitFor(`location.pathname === '/resources' && !!document.querySelector('main [role=tablist]')`)
check(R, 'R2 /resources: title, empty state, All + 6 full category tabs',
  (await topTitle()) === 'Resource Directory' && (await main()).includes('No resources yet') &&
  JSON.stringify(await catTabs()) === JSON.stringify(['All*', 'Job Platforms', 'Learning Resources', 'Technical Resources', 'Career Insights', 'Industry Research', 'Company Research']),
  JSON.stringify(await catTabs()))

// ---- Create: required fields and URL validation
await realClick('.page-header button', 'Add Resource'); await save()
const req = await dlg()
check(R, 'R3 name, URL, and category are required', /Resource name.*required/i.test(req) && /URL.*required/i.test(req) && /Category.*required/i.test(req), req.slice(0, 260))
await ev(`($set('Resource name', 'Job Board'), $set('URL', 'jobs.example.com'), $set('Category', 'job_platform'), true)`); await save()
const badUrl = await dlg()
check(R, 'R4 a URL without http(s) is refused', /full http:\/\/ or https:\/\/ URL/.test(badUrl), badUrl.slice(0, 200))
await ev(`($set('URL', 'https://jobs.example.com/search'), $set('Description', 'Daily listings'), true)`)
await realClick('dialog[open] button', 'New role'); await sleep(200)
await ev(`$set('Name of the new role', 'Data Analyst')`); await realClick('dialog[open] .entity-picker-create button', 'Create'); await sleep(400)
await realClick('dialog[open] button', 'New industry'); await sleep(200)
await ev(`$set('Name of the new industry', 'Fintech')`); await realClick('dialog[open] .entity-picker-create button', 'Create'); await sleep(400)
await save()
let p = await personal()
const jobs = p.resources[0]
check(R, 'R5 resource saved with its links (inline-created role and industry)', p.resources.length === 1 && jobs.roleIds.length === 1 && jobs.industryIds.length === 1 && p.roles.length === 1 && p.industries.length === 1, JSON.stringify(jobs))
const a = await ev(`(() => { const a = document.querySelector('main tbody a.external-link'); return a && [a.getAttribute('href'), a.target, a.rel] })()`)
check(R, 'R6 URL opens in a new tab with noopener noreferrer', JSON.stringify(a) === JSON.stringify(['https://jobs.example.com/search', '_blank', 'noopener noreferrer']), JSON.stringify(a))

// ---- Duplicate URL hint (FR-RD-07)
await realClick('.page-header button', 'Add Resource')
await ev(`($set('Resource name', 'Job Board copy'), $set('URL', 'http://WWW.jobs.example.com/search/#top'), $set('Category', 'job_platform'), true)`); await sleep(200)
const dup = await dlg()
check(R, 'R7 normalized duplicate URL shows a hint linking to the existing resource', dup.includes('Another resource already uses this URL: Job Board. You can still save.') && (await ev(`document.querySelector('dialog[open] .form-hint a')?.getAttribute('href')`)) === `/resources/${jobs.id}`, dup.slice(0, 220))
await ev(`$set('URL', 'https://jobs.example.com/search?q=data')`); await sleep(200)
const noDup = !(await dlg()).includes('already uses this URL')
await ev(`$set('URL', 'http://www.jobs.example.com/search/')`); await sleep(200)
await save()
p = await personal()
check(R, 'R8 a different query string is not a duplicate; the duplicate still saves (hint only)', noDup && p.resources.length === 2, `resources=${p.resources.length}`)

// third resource for filters
await realClick('.page-header button', 'Add Resource')
await ev(`($set('Resource name', 'SQL course'), $set('URL', 'https://learn.example.com/sql'), $set('Category', 'learning'), $set('Notes', 'window functions'), true)`)
await ev(`(() => { const i = $field('Tags'); return $set(i, 'sql') })()`); await ev(`$field('Tags').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`); await sleep(150)
await save()
p = await personal()
check(R, 'R9 third resource saved with a tag', p.resources.length === 3 && p.resources.find((r) => r.name === 'SQL course')?.tags.join() === 'sql', JSON.stringify(p.resources.map((r) => r.tags)))

// ---- Filters (FR-RD-03, FR-RD-06)
await realClick('[role=tab]', 'Learning Resources'); await sleep(300)
const learning = await rowCount()
await realClick('[role=tab]', 'All'); await sleep(300)
await ev(`$set(document.querySelector('main input[type=search]'), 'WINDOW')`); await sleep(300)
const search = await rowCount(); const searchMeta = await main()
await ev(`$set(document.querySelector('main input[type=search]'), '')`); await sleep(300)
check(R, 'R10 category tab and keyword search (notes) narrow the list', learning === 1 && search === 1 && searchMeta.includes('Showing 1 resource of 3'), JSON.stringify({ learning, search }))
await realClick('main .tag--link', 'sql'); await sleep(300)
const tagRows = await rowCount(); const tagMeta = await main()
await realClick('main .chip-remove', ''); await sleep(300)
check(R, 'R11 clicking a tag filters, the chip removes the filter', tagRows === 1 && tagMeta.includes('Tag: sql') && (await rowCount()) === 3, JSON.stringify({ tagRows }))
await selectByLabel('Role', p.roles[0].id); await sleep(300)
const roleRows = await rowCount(); const qs = await ev('location.search')
await go(U + '/resources' + qs)
const kept = await rowCount()
await realClick('main button', 'Clear filters'); await sleep(300)
check(R, 'R12 role filter narrows to linked resources, survives reload via URL, clears', roleRows === 1 && kept === 1 && qs === `?role=${p.roles[0].id}` && (await rowCount()) === 3, JSON.stringify({ roleRows, kept, qs }))

// ---- Detail + reverse link + taxonomy page
await go(U + `/resources/${jobs.id}`)
const det = await main()
check(R, 'R13 detail page: category, URL, linked industry and role with links; top-bar title',
  det.includes('Job Platforms') && det.includes('Industries (1)') && det.includes('Roles (1)') && (await topTitle()) === 'Resource Details' &&
  (await ev(`!!document.querySelector('main a[href="/knowledge/roles/${p.roles[0].id}"]')`)) && (await ev(`document.querySelector('.source-link a')?.target`)) === '_blank', det.slice(0, 300))
await go(U + `/knowledge/industries/${p.industries[0].id}`)
check(R, 'R14 industry page lists the resource and links to it; top-bar title is Industry Details (P2 fix)',
  (await main()).includes('Resources (1)') && (await ev(`!!document.querySelector('main a[href="/resources/${jobs.id}"]')`)) && (await topTitle()) === 'Industry Details', await topTitle())
await go(U + '/knowledge/industries')
const listTitle = await topTitle()
check(R, 'R15 /knowledge/industries top-bar title is Knowledge Library (P2 fix)', listTitle === 'Knowledge Library', listTitle)

// ---- Delete an entity clears the link; delete a resource
await go(U + `/knowledge/industries/${p.industries[0].id}`)
await realClick('.page-header button', 'Delete'); await sleep(300)
const delMsg = await dlg()
await realClick('dialog[open] button', 'Delete'); await sleep(500)
p = await personal()
const jobsAfter = p.resources.find((r) => r.id === jobs.id)
check(R, 'R16 deleting the industry keeps the resource, clears the link, updatedAt unchanged', /1 resource/.test(delMsg) && jobsAfter && jobsAfter.industryIds.length === 0 && jobsAfter.updatedAt === jobs.updatedAt, delMsg.slice(0, 200))
await go(U + `/resources/${jobs.id}`)
await realClick('.page-header button', 'Delete'); await sleep(300)
await realClick('dialog[open] button', 'Delete'); await sleep(500)
p = await personal()
check(R, 'R17 deleting a resource from its page returns to the list', p.resources.length === 2 && (await ev('location.pathname')) === '/resources')
await go(U + `/resources/${jobs.id}`)
check(R, 'R18 a missing resource shows not found with a way back', (await main()).includes('Resource not found') && (await ev(`!!document.querySelector('main a[href="/resources"]')`)))

// ---- Demo
const personalBytes = await ev(`localStorage.getItem('${PK}')`)
await realClick('.workspace-switcher button', 'Demo'); await sleep(600)
await go(U + '/resources')
const d = await demoData()
const dTabs = await catTabs()
const analyst = d.roles.find((r) => r.name === 'Data Analyst')
await selectByLabel('Role', analyst.id); await sleep(300)
const demoRole = await rowCount()
check(R, 'R19 Demo: 6 resources, one per category; Data Analyst filter shows 2', d.resources.length === 6 && dTabs[0] === 'All*' && demoRole === 2, JSON.stringify({ dTabs, demoRole }))
await go(U + `/knowledge/companies/${d.companies.find((c) => c.name === 'Harborview Consulting').id}`)
check(R, 'R20 Demo company page lists its resource', (await main()).includes('Harborview Consulting – Insights'))
check(R, 'R21 Demo browsing leaves Personal untouched', (await ev(`localStorage.getItem('${PK}')`)) === personalBytes)

// ---- zh-TW
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
await go(U + '/resources')
const zh = await catTabs(); const zhNav = await ev(`[...document.querySelectorAll('nav a')].map((a) => a.textContent.trim())`)
check(R, 'R22 zh-TW: nav 資源目錄, title, category tabs', zhNav.includes('資源目錄') && (await topTitle()) === '資源目錄' &&
  zh.join('/') === '全部*/求職平台/學習資源/技術資源/職涯洞察/產業研究/企業研究', JSON.stringify(zh))
await realClick('.page-header button', '新增資源'); await ev(`$set('網址', 'https://example.com/jobs/')`); await sleep(200)
const zhDup = await dlg()
check(R, 'R23 zh-TW duplicate hint', zhDup.includes('已有其他資源使用這個網址：Campus Job Board。仍可儲存。'), zhDup.slice(0, 200))
await realClick('dialog[open] button', '取消'); await sleep(300)
await go(U + '/knowledge/industries')
await realClick('.page-header button', '新增產業'); await ev(`$set('產業名稱', 'management consulting')`); await sleep(200)
const zhSame = await dlg()
check(R, 'R26 zh-TW same-name hint has no space around the link (P2 fix)', /：Management Consulting。仍可儲存。/.test(zhSame), zhSame.slice(0, 160))
await realClick('dialog[open] button', '取消'); await sleep(300)
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)

// ---- Help
await go(U + '/help')
check(R, 'R24 Help has a Resource Directory section linking to /resources', await ev(`!!document.querySelector('#resource-directory a[href="/resources"]')`))

// ---- Phone width
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const bad = []
for (const path of ['/resources', `/resources/${d.resources[0].id}`, `/resources/${d.resources[5].id}`]) { await go(U + path); if (!(await fits())) bad.push(path) }
await go(U + '/resources'); await realClick('.page-header button', 'Add Resource'); await sleep(300)
if (!(await fits())) bad.push('resource form')
check(R, 'R25 resource screens and form fit 375px without sideways scrolling', bad.length === 0, bad.join(', '))

const passed = R.filter((r) => r.ok).length
console.log(`\n${passed}/${R.length} passed; console problems: ${problems.length}`)
for (const pr of problems) console.log('  problem: ' + pr)
process.exit(passed === R.length && problems.length === 0 ? 0 : 1)
