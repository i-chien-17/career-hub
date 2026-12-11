// V0.4 P9 browser sweep: every page in Demo and Personal, English and Chinese, 1280px and 375px,
// each opened by full navigation (deep link); missing records and unknown paths; isolation; console.
// Usage: node p9-qa.mjs <debug-port> <app-url> [work-dir]  (normally started by run.mjs)
import { REPO_ROOT } from './browser.mjs'
import { check, connect, sleep } from './cdp.mjs'
import { loadDictionaries, sweepExpr, sweep, routesFor } from './sweep.mjs'
const port = Number(process.argv[2]); const U = process.argv[3].replace(/\/$/, '')
const REPO = REPO_ROOT
const { send, ev, realClick, go, waitFor, problems } = await connect(port, U)
const R = []
const PK = 'career_hub_personal_v1', DK = 'career_hub_demo_v1'
const raw = (k) => ev(`localStorage.getItem('${k}')`)
const desk = () => send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
const phone = () => send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true })
const lang = async (l) => { await ev(`$set(document.querySelector('.language-picker-select'), '${l}')`); await sleep(600) }
const dict = await loadDictionaries(REPO)
const topKeys = [...new Set([...Object.keys(dict.en), ...Object.keys(dict['zh-TW'])])]
const expr = sweepExpr(topKeys, [dict.en.detail.notFoundText, dict['zh-TW'].detail.notFoundText])
await desk()
await go(U + '/'); await waitFor(`!!$byText('button', 'Create Personal Workspace')`)
await realClick('button', 'Create Personal Workspace'); await waitFor(`document.querySelector('h1')?.textContent.startsWith('Good')`)
const personal0 = await raw(PK)

// V1 the sweep itself catches what it is meant to catch (negative control)
await go(U + '/opportunities')
await ev(`(() => { const p = document.createElement('p'); p.textContent = 'settings.feedback.title {count} undefined'; p.style.minWidth = '3000px'; document.querySelector('main').append(p); return true })()`)
const ctl = await ev(expr)
check(R, 'V1 control: an injected raw key, {placeholder}, "undefined" and a too-wide element are all detected', ctl.rawKeys.includes('settings.feedback.title') && ctl.placeholders.includes('{count}') && ctl.junk.includes('undefined') && ctl.overflow > 0, JSON.stringify(ctl))

// Personal (empty): empty states
const empty = routesFor(JSON.parse(personal0)).list
const pe = [...await sweep({ ev, go }, U, empty, expr)]
await phone(); pe.push(...await sweep({ ev, go }, U, empty, expr)); await desk()
await lang('zh-TW'); pe.push(...await sweep({ ev, go }, U, empty, expr))
await phone(); pe.push(...await sweep({ ev, go }, U, empty, expr)); await desk(); await lang('en')
check(R, `V2 empty Personal: ${empty.length} pages × English/Chinese × 1280/375px render cleanly`, pe.length === 0, pe.slice(0, 6).join(' | '))

// Demo
await go(U + '/'); await realClick('.workspace-switcher button', 'Demo'); await sleep(900)
const d = JSON.parse(await raw(DK)); const rt = routesFor(d); const all = [...rt.list, ...rt.detail]
const en1 = await sweep({ ev, go }, U, all, expr)
check(R, `V3 Demo English 1280px: ${all.length} pages (${rt.detail.length} detail pages, one per record type) by deep link`, en1.length === 0 && rt.detail.length === 11, en1.slice(0, 6).join(' | '))
await phone(); const en2 = await sweep({ ev, go }, U, all, expr); await desk()
check(R, `V4 Demo English 375px: no sideways scroll or rendering gaps on ${all.length} pages`, en2.length === 0, en2.slice(0, 6).join(' | '))
await lang('zh-TW')
const zh1 = await sweep({ ev, go }, U, all, expr)
check(R, `V5 Demo Chinese 1280px: ${all.length} pages`, zh1.length === 0, zh1.slice(0, 6).join(' | '))
await phone(); const zh2 = await sweep({ ev, go }, U, all, expr); await desk()
check(R, `V6 Demo Chinese 375px: ${all.length} pages`, zh2.length === 0, zh2.slice(0, 6).join(' | '))
// Chinese UI really is Chinese: sidebar and page titles contain no English words (Demo text is English here, created in English)
await go(U + '/')
const side = await ev(`document.querySelector('.sidebar').innerText`)
const titles = []; for (const p of rt.list) { await go(U + p); titles.push(await ev(`document.querySelector('h1').textContent`)) }
check(R, 'V7 Chinese: sidebar and every list page title are Chinese (Coffee Chat stays English per the glossary)', !/[A-Za-z]{3,}/.test(side.replace(/Career Hub|Demo|SMART|AI|Coffee Chat/g, '')) && titles.every((x) => x === 'Coffee Chat' || /[\u4e00-\u9fff]/.test(x)), `${side.replace(/\s+/g, ' ').slice(0, 120)} | ${titles.join('/')}`)
await lang('en')
// sidebar in Chinese at 720px
await lang('zh-TW'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }); await go(U + '/')
const fit = await ev(`(() => { const n = document.querySelector('.sidebar-nav'); return [n.scrollHeight, n.clientHeight] })()`)
await desk(); await lang('en')
check(R, 'V8 Chinese sidebar also fits a 720px window', fit[0] <= fit[1], JSON.stringify(fit))

// V9 missing records and unknown paths (deep links)
const missing = rt.detail.map((p) => p.replace(/[^/]+$/, 'no-such-id'))
const mi = []
for (const p of missing) { await go(U + p); const r = await ev(expr); const back = await ev(`!!document.querySelector('main .card a[href]')`); if (!r.notFound || !back || r.rawKeys.length) mi.push(`${p}: nf=${r.notFound} back=${back}`) }
await go(U + '/no-such-page'); const nf = await ev(`({ h1: document.querySelector('h1').textContent, link: !!document.querySelector('main a[href="/"]') })`)
check(R, `V9 ${missing.length} detail pages with a missing id show "not found" with a way back; an unknown path shows Page Not Found`, mi.length === 0 && nf.h1 === 'Page not found' && nf.link, [...mi, JSON.stringify(nf)].join(' | '))

// V10 isolation
check(R, 'V10 Personal bytes unchanged after browsing Demo in both languages and widths', (await raw(PK)) === personal0)
const demoBefore = await raw(DK)
await go(U + '/settings'); await realClick('button', 'Reset Demo Data'); await waitFor(`!!document.querySelector('dialog[open]')`)
await realClick('dialog[open] button', 'Reset Demo Data'); await sleep(800)
const dAfter = JSON.parse(await raw(DK))
check(R, 'V11 Reset Demo Data writes fresh V0.4 sample data and leaves Personal untouched', (await raw(PK)) === personal0 && dAfter.schemaVersion === 4 && dAfter.contacts.length > 0 && (await raw(DK)) !== null, `same-as-before=${(await raw(DK)) === demoBefore}`)
check(R, 'V12 no console errors or warnings', problems.length === 0, problems.slice(0, 5).join(' | '))
console.log(`\n${R.filter((r) => r.ok).length}/${R.length} passed`)
process.exit(R.every((r) => r.ok) ? 0 : 1)
