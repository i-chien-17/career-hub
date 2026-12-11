// V0.4 P2 browser checks (F01 Knowledge Taxonomy).
import { check, connect, sleep } from './cdp.mjs'
const port = Number(process.argv[2]); const U = process.argv[3].replace(/\/$/, '')
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1'
const personal = async () => JSON.parse(await ev(`localStorage.getItem('${PK}')`))
const demoData = async () => JSON.parse(await ev(`localStorage.getItem('${DK}')`))
const main = () => ev(`document.querySelector('main')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
const dlg = () => ev(`(document.querySelector('dialog[open]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(400) }
const tabs = () => ev(`[...document.querySelectorAll('[role=tablist][aria-label="Knowledge Library sections"] [role=tab]')].map((t) => t.firstChild.textContent + (t.getAttribute('aria-selected') === 'true' ? '*' : ''))`)
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })

await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// ---- Sections
await go(U + '/knowledge')
check(R, 'K1 Knowledge Library has Articles / Industries / Companies / Roles tabs', JSON.stringify(await tabs()) === JSON.stringify(['Articles*', 'Industries', 'Companies', 'Roles']), JSON.stringify(await tabs()))
const catTabs = await ev(`[...document.querySelectorAll('[role=tablist][aria-label="Categories"] [role=tab]')].map((t) => t.firstChild.textContent)`)
check(R, 'K2 article category tabs use full names', JSON.stringify(catTabs) === JSON.stringify(['All', 'Article', 'Industry Research', 'Role Knowledge', 'Skill Note', 'Career Insight']), JSON.stringify(catTabs))
await realClick('[role=tab]', 'Industries'); await waitFor(`location.pathname === '/knowledge/industries' && (document.querySelector('main')?.innerText ?? '').includes('No industries yet')`)
check(R, 'K3 Industries tab opens /knowledge/industries with an empty state', (await ev('location.pathname')) === '/knowledge/industries' && (await main()).includes('No industries yet'))

// ---- CRUD + duplicate hint
await realClick('.page-header button', 'Add Industry')
await ev(`($set('Industry name', 'Fintech'), $set('Description', 'Payments and digital banks'), true)`); await save()
await realClick('.page-header button', 'Add Industry')
await ev(`$set('Industry name', '  FINTECH ')`); await sleep(200)
const hint = await dlg()
check(R, 'K4 same-name industry shows a hint with a link, without blocking', hint.includes('Another industry already uses this name: Fintech') && (await ev(`!!document.querySelector('dialog[open] .form-hint a[href^="/knowledge/industries/"]')`)), hint.slice(0, 160))
await save()
let p = await personal()
check(R, 'K5 the duplicate is still saved (hint only)', p.industries.length === 2, `industries=${p.industries.length}`)
await ev(`$set(document.querySelector('main input[type=search]'), 'payments')`); await sleep(300)
check(R, 'K6 search by description finds one industry', (await ev(`document.querySelectorAll('main tbody tr, main .record-card').length`)) >= 1 && (await main()).includes('Showing 1 industry of 2'), (await main()).slice(0, 200))

await go(U + '/knowledge/companies')
await realClick('.page-header button', 'Add Company')
await ev(`($set('Company name', 'Acme Bank'), $set('Website', 'acme.example'), true)`); await save()
const invalid = await dlg()
await ev(`$set('Website', 'https://example.com/acme')`); await save()
p = await personal()
check(R, 'K7 company website must be a full URL; fixed value saves', invalid.includes('Website must be a full http:// or https:// URL') && p.companies.length === 1, invalid.slice(0, 120))

// ---- Article with pickers + inline create
await go(U + '/knowledge')
await realClick('.page-header button', 'Add Knowledge')
await ev(`($set('Title', 'Fintech hiring notes'), $set('Category', 'industry_research'), true)`)
const fintechId = p.industries[0].id
await ev(`$set(document.getElementById($byText('dialog[open] label', 'Industries').htmlFor), '${fintechId}')`); await sleep(200)
await realClick('dialog[open] button', 'New company'); await sleep(200)
await ev(`$set('Name of the new company', 'Globex')`); await realClick('dialog[open] .entity-picker-create button', 'Create'); await sleep(400)
await realClick('dialog[open] button', 'New role'); await sleep(200)
await ev(`$set('Name of the new role', 'acme bank')`); await sleep(100)
await realClick('dialog[open] .entity-picker-create button', 'Create'); await sleep(400)
await realClick('dialog[open] button', 'New role'); await sleep(200)
await ev(`$set('Name of the new role', 'Data Analyst')`); await realClick('dialog[open] .entity-picker-create button', 'Create'); await sleep(400)
// inline create of an existing name offers to use the existing one
await realClick('dialog[open] button', 'New company'); await sleep(200)
await ev(`$set('Name of the new company', 'acme bank')`); await sleep(200)
const offer = await dlg()
check(R, 'K8 inline create with an existing name offers the existing record', offer.includes('Another company is already named "Acme Bank".') && offer.includes('Use the existing one'), offer.slice(-200))
await realClick('dialog[open] button', 'Use the existing one'); await sleep(300)
const chips = await ev(`[...document.querySelectorAll('dialog[open] .entity-picker-chips li')].map((li) => li.textContent.trim())`)
check(R, 'K9 picked and created entities show as chips', JSON.stringify(chips) === JSON.stringify(['Fintech', 'Globex', 'Acme Bank', 'acme bank', 'Data Analyst']), JSON.stringify(chips))
// remove the accidental role "acme bank"
await realClick('dialog[open] .tag-remove', 'Remove acme bank'); await sleep(200)
await save()
await waitFor(`location.pathname === '/knowledge'`)
p = await personal()
const art = p.knowledgeItems[0]
check(R, 'K10 article saved with its links; inline-created entities exist', art.industryIds.length === 1 && art.companyIds.length === 2 && art.roleIds.length === 1 && p.companies.length === 2 && p.roles.length === 2, JSON.stringify({ i: art.industryIds.length, c: art.companyIds.length, r: art.roleIds.length, companies: p.companies.length, roles: p.roles.length }))
await go(U + `/knowledge/${art.id}`)
const links = await ev(`[...document.querySelectorAll('section[aria-labelledby=knowledge-taxonomy] a.tag')].map((a) => a.textContent + '>' + a.getAttribute('href').split('/')[2])`)
check(R, 'K11 article page links to its industries, companies, roles', links.length === 4 && links.includes('Fintech>industries') && links.includes('Data Analyst>roles'), JSON.stringify(links))
await go(U + `/knowledge/industries/${fintechId}`)
const detail = await main()
check(R, 'K12 industry page lists the linked article', detail.includes('Knowledge items (1)') && detail.includes('Fintech hiring notes'), detail.slice(0, 300))

// ---- Opportunity suggestion + link + delete clears link
await go(U + '/opportunities')
await realClick('.page-header button', 'Add Opportunity')
await ev(`($set('Company', 'acme bank '), $set('Position', 'Data analyst'), $set('Category', 'internship'), true)`); await sleep(300)
const sugg = await dlg()
check(R, 'K13 company / position text matching a record suggests a link', sugg.includes('Matching company found: "Acme Bank".') && sugg.includes('Matching role found: "Data Analyst".'), sugg.slice(0, 200))
await realClick('dialog[open] .entity-suggestion button', 'Link it'); await sleep(200)
await save()
p = await personal()
const opp = p.opportunities[0]
const acme = p.companies.find((c) => c.name === 'Acme Bank')
check(R, 'K14 opportunity keeps its text and links the company; role stays unlinked until chosen', opp.company === 'acme bank' && opp.companyId === acme.id && opp.roleId === null, JSON.stringify({ company: opp.company, companyId: opp.companyId, roleId: opp.roleId }))
await go(U + `/opportunities/${opp.id}`)
check(R, 'K15 opportunity page links to the company', await ev(`!!document.querySelector('main a[href="/knowledge/companies/${acme.id}"]')`))
await go(U + `/knowledge/companies/${acme.id}`)
await realClick('.page-header button', 'Delete'); await sleep(300)
const delMsg = await dlg()
check(R, 'K16 delete dialog counts the records that lose the link', /1 knowledge item and 1 opportunity/.test(delMsg), delMsg.slice(0, 220))
await realClick('dialog[open] button', 'Delete'); await sleep(500)
p = await personal()
const after = p.opportunities.find((o) => o.id === opp.id)
check(R, 'K17 after delete: opportunity and article kept, links cleared, updatedAt unchanged',
  after && after.companyId === null && after.company === 'acme bank' && after.updatedAt === opp.updatedAt && p.knowledgeItems[0].companyIds.length === 1 && p.knowledgeItems[0].updatedAt === art.updatedAt && (await ev('location.pathname')) === '/knowledge/companies')

// ---- Demo: role text → Role (FR-KT-14), suggestion in demo
const personalBytes = await ev(`localStorage.getItem('${PK}')`)
await realClick('.workspace-switcher button', 'Demo'); await sleep(600)
let d = await demoData()
const kc = d.knowledgeItems.find((k) => k.title.startsWith('How consulting'))
await go(U + `/knowledge/${kc.id}`)
const roleBox = await ev(`document.querySelector('.role-actions')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
check(R, 'K18 Demo article offers "Create as Role" only for the role text without a Role', roleBox.includes('Consultant') && roleBox.includes('Create as Role') && !roleBox.includes('Business Analyst'), roleBox)
await realClick('.role-actions button', 'Create Consultant as a role'); await sleep(300)
const prefilled = await ev(`$field('Role name').value`)
await save(); await sleep(300)
d = await demoData()
const consultant = d.roles.find((r) => r.name === 'Consultant')
const kc2 = d.knowledgeItems.find((k) => k.id === kc.id)
check(R, 'K19 prefilled role is created on Save and linked to the article; text kept', prefilled === 'Consultant' && consultant && kc2.roleIds.includes(consultant.id) && kc2.relatedRoles.includes('Consultant') && !(await ev(`!!document.querySelector('.role-actions')`)))
const yu = d.opportunities.find((o) => o.company === 'Yuheng Commercial Bank')
await go(U + `/opportunities/${yu.id}`)
await realClick('.page-header button', 'Edit'); await sleep(300)
check(R, 'K20 Demo opportunity shows the company link suggestion', (await dlg()).includes('Matching company found: "Yuheng Commercial Bank".'))
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
check(R, 'K21 Demo changes leave Personal untouched', (await ev(`localStorage.getItem('${PK}')`)) === personalBytes)

// ---- zh-TW
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
await go(U + '/knowledge')
const zhTabs = await ev(`[...document.querySelectorAll('[role=tablist]')].map((l) => [...l.querySelectorAll('[role=tab]')].map((t) => t.firstChild.textContent).join('/'))`)
check(R, 'K22 zh-TW: 文章/產業/公司/職務 and full category names', zhTabs[0] === '文章/產業/公司/職務' && zhTabs[1] === '全部/文章/產業研究/職務知識/技能筆記/職涯洞察', JSON.stringify(zhTabs))
await go(U + '/knowledge/roles')
const zhRoles = await main()
check(R, 'K23 zh-TW roles page (Demo text stays in the language it was created in)', zhRoles.includes('新增職務') && zhRoles.includes('Data Analyst'), zhRoles.slice(0, 200))
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)

// ---- Phone width
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const bad = []
d = await demoData()
for (const path of ['/knowledge', '/knowledge/industries', '/knowledge/companies', `/knowledge/companies/${d.companies[0].id}`, `/knowledge/roles/${d.roles[0].id}`, `/knowledge/${kc.id}`]) {
  await go(U + path); if (!(await fits())) bad.push(path)
}
await go(U + '/knowledge'); await realClick('.page-header button', 'Add Knowledge'); await realClick('dialog[open] button', 'New industry'); await sleep(200)
if (!(await fits())) bad.push('article form + inline create')
await realClick('dialog[open] button', 'Cancel'); await sleep(200); await realClick('dialog[open] .modal-footer button, dialog[open] footer button', 'Cancel'); await sleep(300)
await go(U + `/opportunities/${yu.id}`); await realClick('.page-header button', 'Edit'); await sleep(300)
if (!(await fits())) bad.push('opportunity form')
check(R, 'K24 taxonomy screens and forms fit 375px without sideways scrolling', bad.length === 0, bad.join(', '))

const passed = R.filter((r) => r.ok).length
console.log(`\n${passed}/${R.length} passed; console problems: ${problems.length}`)
for (const pr of problems) console.log('  problem: ' + pr)
process.exit(passed === R.length && problems.length === 0 ? 0 : 1)
