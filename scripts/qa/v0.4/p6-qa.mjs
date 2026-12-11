// V0.4 P6 browser checks (F06 Roadmap enhancement, no AI).
import { check, connect, sleep } from './cdp.mjs'
const port = Number(process.argv[2]); const U = process.argv[3].replace(/\/$/, '')
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1'
const personal = async () => JSON.parse(await ev(`localStorage.getItem('${PK}')`))
const demoData = async () => JSON.parse(await ev(`localStorage.getItem('${DK}')`))
const main = () => ev(`document.querySelector('main')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
const dlg = () => ev(`(document.querySelector('dialog[open]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
const save = async () => { await realClick('dialog[open] button[type=submit]', ''); await sleep(450) }
const val = (label) => ev(`$field(${JSON.stringify(label)}).value`)
const opts = (label) => ev(`[...$field(${JSON.stringify(label)}).options].map((o) => o.value)`)
const toasts = () => ev(`[...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ')`)
const statusSelect = (title) => `document.querySelector('select[aria-label="Status: ${title}"]')`
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
const failWriteAfter = (key, allow) => ev(`(() => { const orig = Storage.prototype.setItem; let n = ${allow};
  Storage.prototype.setItem = function (k, v) { if (k === '${key}') { if (n === 0) { Storage.prototype.setItem = orig; throw new DOMException('The quota has been exceeded.', 'QuotaExceededError') } n -= 1 } return orig.call(this, k, v) }; return true })()`)

await go(U + '/')
await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace')
await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)

// An opportunity to link later
await go(U + '/opportunities'); await waitFor(`!!$byText('.page-header button', 'Add Opportunity')`)
await realClick('.page-header button', 'Add Opportunity')
await ev(`($set('Company', 'Acme Bank'), $set('Position', 'Analyst Intern'), $set('Category', 'internship'), true)`); await save()
let p = await personal()
const opp = p.opportunities[0]

// ---- Tabs + goal with SMART
await go(U + '/roadmap'); await waitFor(`!!$byText('.page-header button', 'Add Goal')`)
const tabs = await ev(`[...document.querySelectorAll('[role=tab]')].map((t) => t.textContent)`)
check(R, 'Q1 Career Roadmap has Goals / Weekly Reviews tabs; header Add Goal', tabs.join() === 'Goals,Weekly Reviews', JSON.stringify(tabs))
await realClick('.page-header button', 'Add Goal'); await sleep(300)
const goalStatuses = await opts('Status')
const goalDlg = await dlg()
await ev(`($set('Goal', 'Data internship'), $set('Target date', $day(60)), $set('Specific', 'A data analyst internship in Taipei'), $set('Relevant', 'Tests my interest'), true)`); await save()
await waitFor(`location.pathname.startsWith('/roadmap/') && !!document.querySelector('#goal-smart')`)
p = await personal()
const goal = p.roadmapGoals[0]
const goalPage = await main()
check(R, 'Q2 goal form: no Blocked; SMART section with examples; saved and shown with Time-bound',
  !goalStatuses.includes('blocked') && goalDlg.includes('Time-bound is the target date above') && goalDlg.includes('e.g. A data analyst internship') && goal.specific === 'A data analyst internship in Taipei' && goal.measurable === null && goalPage.includes('A data analyst internship in Taipei') && goalPage.toLowerCase().includes('time-bound (target date)'), JSON.stringify([goal.specific, goal.measurable, goalStatuses]))

// ---- Milestone (dated after the goal, for the backward warning)
await realClick('main button', 'Add Milestone'); await sleep(300)
const msStatuses = await opts('Status')
await ev(`($set('Milestone', 'Skills'), $set('Target date', $day(70)), true)`); await save()
p = await personal()
check(R, 'Q3 milestone form and inline status have no Blocked', !msStatuses.includes('blocked') && !(await ev(`[...${statusSelect('Skills')}.options].map((o) => o.value).includes('blocked')`)))

// ---- Action with the new fields
await realClick('main button', 'Add Action'); await sleep(300)
const acStatuses = await opts('Status')
await ev(`($set('Action', 'SQL course'), $set('Priority', 'high'), $set('Start date', $day(10)), $set('Due date', $day(5)), $set('Estimated hours', '3'), true)`); await sleep(200)
const hint = await dlg()
await ev(`$set('Related opportunities', '${opp.id}')`); await sleep(200)
await save()
p = await personal()
let action = p.roadmapActions[0]
check(R, 'Q4 action form: Blocked offered; start-after-due hint; priority, dates, hours, linked opportunity saved',
  acStatuses.includes('blocked') && hint.includes('The start date is after the due date.') && action.priority === 'high' && action.estimatedHours === 3 && action.startDate && action.dueDate && action.opportunityIds.join() === opp.id && action.completedAt === null, JSON.stringify(action).slice(0, 300))
const acRow = await ev(`document.querySelector('.action-item')?.innerText.replace(/\\s+/g, ' ')`)
check(R, 'Q5 action row shows priority, start, due, hours, warning, and the linked opportunity',
  acRow.includes('High priority') && acRow.includes('Starts') && acRow.includes('Due') && acRow.includes('3 hours') && acRow.includes('The start date is after the due date.') && acRow.includes('Acme Bank · Analyst Intern') && !!(await ev(`!!document.querySelector('.action-item a[href="/opportunities/${opp.id}"]')`)), acRow)

// ---- Status: Blocked inline; completedAt set, cleared, set again
await ev(`$set(${statusSelect('SQL course')}, 'blocked')`); await sleep(300)
p = await personal(); const blocked = p.roadmapActions[0]
await ev(`$set(${statusSelect('SQL course')}, 'completed')`); await sleep(300)
p = await personal(); const done1 = p.roadmapActions[0].completedAt
await ev(`$set(${statusSelect('SQL course')}, 'in_progress')`); await sleep(300)
p = await personal(); const reopened = p.roadmapActions[0].completedAt
await sleep(1100)
await ev(`$set(${statusSelect('SQL course')}, 'completed')`); await sleep(300)
p = await personal(); const done2 = p.roadmapActions[0].completedAt
check(R, 'Q6 action can be Blocked; completedAt recorded, cleared on reopen, recorded again',
  blocked.status === 'blocked' && blocked.completedAt === null && !!done1 && reopened === null && !!done2 && done2 !== done1 && (await toasts()).includes('Marked as Completed'), JSON.stringify({ done1, reopened, done2 }))

// ---- Checklist
const toggle = `document.querySelector('.action-item button[aria-expanded]')`
const collapsed = await ev(`${toggle}.getAttribute('aria-expanded')`)
await realClick('.action-item button', 'Checklist'); await sleep(300)
await ev(`$set('New step', 'Watch the lesson')`); await realClick('.action-item .checklist-add button[type=submit]', 'Add'); await sleep(300)
await ev(`$set('New step', 'Do the exercises')`); await realClick('.action-item .checklist-add button[type=submit]', 'Add'); await sleep(300)
await ev(`document.querySelector('.action-item .checklist-check input').click()`); await sleep(300)
p = await personal(); action = p.roadmapActions[0]
check(R, 'Q7 checklist opens below the action; steps added and ticked; toggle shows 1/2',
  collapsed === 'false' && (await ev(`${toggle}.getAttribute('aria-expanded')`)) === 'true' && action.checklist.map((c) => `${c.text}:${c.done}:${c.sortOrder}`).join('|') === 'Watch the lesson:true:0|Do the exercises:false:1' && (await ev(`${toggle}.textContent`)) === 'Checklist 1/2')

// ---- Save failure on the checklist
await failWriteAfter(PK, 0)
await ev(`$set('New step', 'Will not save')`); await realClick('.action-item .checklist-add button[type=submit]', 'Add'); await sleep(300)
p = await personal()
check(R, 'Q8 a failed checklist write shows an error and keeps the stored steps', (await toasts()).includes('Could not save.') && p.roadmapActions[0].checklist.length === 2)

// ---- Backward view
await realClick('[role=tab]', 'Backward'); await sleep(300)
const back = await main()
check(R, 'Q9 Backward view: target date first, milestone after the goal flagged, edits only in Plan view',
  back.includes('Goal: Data internship') && back.includes('This milestone is dated after the goal\'s target date.') && back.includes('1 date needs checking.') && !(await ev(`!!document.querySelector('.backward-plan select')`)), back.slice(0, 300))
await realClick('[role=tab]', 'Plan'); await sleep(300)
check(R, 'Q10 Plan view returns with the milestone list', await ev(`!!document.querySelector('.milestone-list')`))

// ---- Weekly reviews
await go(U + '/roadmap?tab=weekly'); await waitFor(`!!$byText('.page-header button', 'Add Weekly Review')`)
const emptyWeekly = await main()
await realClick('.page-header button', 'Add Weekly Review'); await sleep(300)
const monday = await ev(`(() => { const d = new Date(); const w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? -6 : 1 - w)); return d.toLocaleDateString('en-CA') })()`)
const defWeek = await val('Week starting')
const ref = await dlg()
await ev(`$set('Week starting', $day(0))`); await sleep(200)
const snapped = await val('Week starting')
await ev(`($set('Accomplishments', 'Finished the SQL course'), $set('Next week focus', 'Apply to two roles'), true)`); await save()
p = await personal()
const wr = p.weeklyReviews[0]
check(R, 'Q11 weekly review: defaults to this Monday; any day snaps to Monday; reference lists the completed and due actions; only text saved',
  emptyWeekly.includes('No weekly reviews yet') && defWeek === monday && snapped === monday && ref.includes('Completed this week (1)') && ref.includes('SQL course') && ref.includes('3 hours estimated') && ref.includes('For reference only') && wr.weekStart === monday && wr.accomplishments === 'Finished the SQL course' && Object.keys(wr).sort().join() === 'accomplishments,blockers,createdAt,id,nextFocus,notes,unfinished,updatedAt,weekStart', ref.slice(0, 400))
const list = await main()
check(R, 'Q12 list shows the week range, This week, and the written fields', list.includes('This week') && list.includes('Week of') && list.includes('Finished the SQL course'), list.slice(0, 200))
await realClick('.page-header button', 'Add Weekly Review'); await sleep(300)
const dupHint = await dlg()
await save()
const dupErr = await dlg()
p = await personal()
check(R, 'Q13 a second review for the same week is flagged and not saved', dupHint.includes('This week already has a review') && dupErr.length > 0 && p.weeklyReviews.length === 1, dupErr.slice(0, 300))
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
await realClick('main .row-actions button', 'Edit'); await sleep(300)
await ev(`$set('Blockers', 'Midterms')`); await save()
p = await personal()
check(R, 'Q14 editing keeps the same week and saves the change', p.weeklyReviews.length === 1 && p.weeklyReviews[0].blockers === 'Midterms' && p.weeklyReviews[0].weekStart === monday)
await realClick('main .row-actions button', 'Delete'); await sleep(300)
await realClick('dialog[open] button', 'Delete'); await sleep(400)
p = await personal()
check(R, 'Q15 a weekly review can be deleted', p.weeklyReviews.length === 0 && p.roadmapActions.length === 1)

// ---- Goals tab unchanged
await realClick('[role=tab]', 'Goals'); await sleep(300)
check(R, 'Q16 Goals tab keeps the status filter (no Blocked) and goal cards', (await ev(`location.search`)) === '' && !(await ev(`[...document.querySelector('main .filter-select select').options].some((o) => o.value === 'blocked')`)) && (await main()).includes('Data internship'))
const personalBytes = await ev(`localStorage.getItem('${PK}')`)

// ---- Demo
await realClick('.workspace-switcher button', 'Demo'); await sleep(600)
const d = await demoData()
const dGoal = d.roadmapGoals.find((g) => g.specific)
await go(U + `/roadmap/${dGoal.id}`); await waitFor(`!!document.querySelector('.milestone-list')`)
const demoGoal = await main()
check(R, 'Q17 Demo goal: SMART, a Blocked action, checklist 1/3, priorities and hours',
  demoGoal.includes('A data analyst internship at a tech') && (await ev(`[...document.querySelectorAll('.action-item select')].some((s) => s.value === 'blocked')`)) && demoGoal.includes('Checklist 1/3') && demoGoal.includes('High priority') && demoGoal.includes('8 hours') && (await ev(`localStorage.getItem('${PK}')`)) === personalBytes, demoGoal.slice(0, 300))
await go(U + '/roadmap?tab=weekly'); await waitFor(`document.querySelectorAll('.weekly-review').length === 2`)
check(R, 'Q18 Demo has two weekly reviews, latest first', (await main()).indexOf('Held the Harborview coffee chat') < (await main()).indexOf('Finished the SQL window functions course'))

// ---- zh-TW
await ev(`$set(document.querySelector('.language-picker-select'), 'zh-TW')`); await sleep(500)
await go(U + `/roadmap/${dGoal.id}`); await waitFor(`!!document.querySelector('.milestone-list')`)
const zhGoal = await main()
const zhTabs = await ev(`[...document.querySelectorAll('[role=tab]')].map((t) => t.textContent)`)
await go(U + '/roadmap?tab=weekly'); await waitFor(`!!$byText('.page-header button', '新增週回顧')`)
const zhWeekly = await main()
check(R, 'Q19 zh-TW: 規劃／倒推, 受阻, 優先級, SMART, 週回顧 tab',
  zhTabs.join() === '規劃,倒推' && zhGoal.includes('受阻') && zhGoal.includes('暫緩') && !zhGoal.includes('暫停') && zhGoal.includes('優先級：高') && zhGoal.includes('檢查清單1／3') && zhGoal.includes('時限（目標日期）') && zhWeekly.includes('週回顧') && zhWeekly.includes('這一週'), JSON.stringify(zhTabs) + zhGoal.slice(0, 200))
await ev(`$set(document.querySelector('.language-picker-select'), 'en')`); await sleep(500)

// ---- Help
await go(U + '/help')
const help = await ev(`document.querySelector('#career-roadmap')?.innerText ?? ''`)
check(R, 'Q20 Help documents action fields, Blocked, SMART, Backward, and Weekly Reviews', ['Only actions can be Blocked', 'SMART', 'Backward view', 'Weekly Reviews'].every((s) => help.includes(s)))

// ---- Phone width
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true })
const fits = () => ev(`(() => { const w = innerWidth; const page = document.documentElement.scrollWidth <= w; const dl = document.querySelector('dialog[open]'); const r = dl?.getBoundingClientRect(); return page && (!r || (r.left >= 0 && r.right <= w + 0.5)) })()`)
const bad = []
await go(U + `/roadmap/${dGoal.id}`); await waitFor(`!!document.querySelector('.milestone-list')`)
await realClick('.action-item button', 'Checklist'); await sleep(300); if (!(await fits())) bad.push('goal plan + checklist')
await realClick('[role=tab]', 'Backward'); await sleep(300); if (!(await fits())) bad.push('backward')
await realClick('[role=tab]', 'Plan'); await sleep(300)
await realClick('.action-item .row-actions button', 'Edit'); await sleep(300); if (!(await fits())) bad.push('action form')
await realClick('dialog[open] button', 'Cancel'); await sleep(300)
await go(U + '/roadmap?tab=weekly'); await waitFor(`document.querySelectorAll('.weekly-review').length === 2`); if (!(await fits())) bad.push('weekly list')
await realClick('main .row-actions button', 'Edit'); await sleep(300); if (!(await fits())) bad.push('weekly form')
check(R, 'Q21 roadmap screens and forms fit 375px', bad.length === 0, bad.join(', '))

const passed = R.filter((r) => r.ok).length
console.log(`\n${passed}/${R.length} passed; console problems: ${problems.length}`)
for (const pr of problems) console.log('  problem: ' + pr)
process.exit(passed === R.length && problems.length === 0 ? 0 : 1)
