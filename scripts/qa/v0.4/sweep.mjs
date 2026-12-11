// Visits pages by full navigation (each one is a deep link) and reports rendering problems:
// raw dictionary keys, unfilled {placeholders}, undefined/NaN/[object Object]/Invalid Date,
// unexpected not-found pages, missing h1, and sideways scrolling at the current width.
import { pathToFileURL } from 'node:url'
export async function loadDictionaries(repoRoot) {
  const out = {}
  for (const lang of ['en', 'zh-TW']) { const m = await import(pathToFileURL(`${repoRoot}/src/i18n/dictionaries/${lang}/index.js`).href); out[lang] = m.default ?? Object.values(m)[0] }
  return out
}
export function sweepExpr(topKeys, notFoundTexts) {
  return String.raw`(() => {
    const m = document.querySelector('main'); const text = (m?.innerText ?? '') + ' ' + document.title + ' ' + (document.querySelector('.topbar, header')?.innerText ?? '');
    const top = new Set(${JSON.stringify(topKeys)});
    const rawKeys = [...text.matchAll(/\b([a-z][a-zA-Z0-9]*)(\.[a-zA-Z0-9]+)+\b/g)].map((x) => x[0]).filter((k) => top.has(k.split('.')[0]));
    const attrs = [...document.querySelectorAll('[aria-label],[title],[placeholder]')].flatMap((e) => ['aria-label', 'title', 'placeholder'].map((a) => e.getAttribute(a) ?? '')).join(' ');
    const rawAttr = [...attrs.matchAll(/\b([a-z][a-zA-Z0-9]*)(\.[a-zA-Z0-9]+)+\b/g)].map((x) => x[0]).filter((k) => top.has(k.split('.')[0]));
    const placeholders = [...(text + ' ' + attrs).matchAll(/\{[a-zA-Z]+\}/g)].map((x) => x[0]);
    const junk = [...text.matchAll(/\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|\bnull\b/g)].map((x) => x[0]);
    const notFound = ${JSON.stringify(notFoundTexts)}.some((s) => text.includes(s)) || !!document.querySelector('main h1')?.textContent.match(/page not found|找不到頁面/i);
    return { h1: document.querySelector('h1')?.textContent ?? '', rawKeys: [...rawKeys, ...rawAttr], placeholders, junk, notFound,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1 ? document.documentElement.scrollWidth : 0 }
  })()`
}
export async function sweep({ ev, go }, U, paths, expr, { expectNotFound = [] } = {}) {
  const issues = []
  for (const p of paths) {
    const ok = await go(U + p)
    const r = await ev(expr)
    if (!ok || !r || typeof r !== 'object') { issues.push(`${p}: did not load`); continue }
    const want = expectNotFound.includes(p)
    if (!r.h1) issues.push(`${p}: no h1`)
    if (r.notFound !== want) issues.push(`${p}: not-found=${r.notFound}`)
    if (r.rawKeys.length) issues.push(`${p}: raw keys ${r.rawKeys.slice(0, 3).join(',')}`)
    if (r.placeholders.length) issues.push(`${p}: placeholders ${r.placeholders.slice(0, 3).join(',')}`)
    if (r.junk.length) issues.push(`${p}: ${r.junk.slice(0, 3).join(',')}`)
    if (r.overflow) issues.push(`${p}: sideways scroll ${r.overflow}px`)
  }
  return issues
}
export function routesFor(d) {
  const first = (c) => d[c]?.[0]?.id
  const list = ['/', '/opportunities', '/interview-prep', '/events', '/knowledge', '/knowledge/industries', '/knowledge/companies', '/knowledge/roles',
    '/resources', '/contacts', '/coffee-chats', '/coffee-chats?tab=questions', '/experience?tab=internships', '/experience?tab=projects', '/experience?tab=reviews',
    '/experience?tab=resumes', '/experience?tab=profile', '/roadmap', '/roadmap?tab=weekly', '/inbox', '/calendar', '/settings', '/help']
  const detail = [['opportunities', '/opportunities/'], ['interviewPreparations', '/interview-prep/'], ['enterpriseEvents', '/events/'], ['knowledgeItems', '/knowledge/'],
    ['industries', '/knowledge/industries/'], ['companies', '/knowledge/companies/'], ['roles', '/knowledge/roles/'], ['resources', '/resources/'], ['contacts', '/contacts/'],
    ['coffeeChats', '/coffee-chats/'], ['roadmapGoals', '/roadmap/']].filter(([c]) => first(c)).map(([c, p]) => p + first(c))
  return { list, detail }
}
