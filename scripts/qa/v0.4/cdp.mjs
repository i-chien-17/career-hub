// Minimal Chrome DevTools Protocol client for the Career Hub browser QA scripts (copied from scripts/qa/v0.3).
// Uses only Node built-ins (global fetch and WebSocket, Node 22+); no test framework.
// connect(port, url) attaches to a Chromium-based browser started with
// --remote-debugging-port=<port> and returns small helpers that drive the app.
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export async function connect(port, U) {
  let tabs
  for (let i = 0; i < 80; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) } }
  for (let i = 0; i < 80; i++) { try { await fetch(U); break } catch { await sleep(500) } }
  // Drive a tab of our own. A fresh Edge profile may open its own pages (e.g. edge://sync-confirmation-dialog/),
  // and the first page in the list is then not the app tab (V0.4 P9 fix).
  // The new tab is then brought to the front and the other pages are closed: a background tab is throttled.
  let target = null
  try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json() } catch { /* older browsers: fall back below */ }
  if (!target?.webSocketDebuggerUrl) target = tabs.find((t) => t.type === 'page' && t.url === 'about:blank') ?? tabs.find((t) => t.type === 'page' && !/^(edge|chrome):\/\//.test(t.url))
  for (const t of tabs) if (t.type === 'page' && t.id !== target.id) await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => {})
  await fetch(`http://127.0.0.1:${port}/json/activate/${target.id}`).catch(() => {})
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let id = 0; const pending = new Map(); const problems = []
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
    if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? 'exception')
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) problems.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200)) })
  // An evaluate issued while the page is navigating can be dropped by the browser and never answered;
  // time such calls out so a readiness poll retries instead of hanging the script.
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params }))
    if (method === 'Runtime.evaluate') setTimeout(() => { if (pending.has(i)) { pending.delete(i); r({ result: { result: { value: undefined } } }) } }, 5000) })
  const HELPERS = `
    const $dlg = () => document.querySelector('dialog[open]') ?? document;
    const $byText = (sel, text, root = document) => [...root.querySelectorAll(sel)].find((e) => (e.textContent + ' ' + (e.getAttribute('aria-label') ?? '')).includes(text));
    const $field = (label) => { const ls = [...$dlg().querySelectorAll('label')]; const clean = (l) => l.textContent.replace(/[*]|\\(required\\)/g, '').trim();
      const l = ls.find((l) => clean(l) === label) ?? ls.find((l) => clean(l).startsWith(label)); if (!l) throw new Error('no field ' + label);
      return l.htmlFor ? document.getElementById(l.htmlFor) : l.querySelector('input,select,textarea') };
    const $set = (label, value) => { const el = typeof label === 'string' ? $field(label) : label;
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, value);
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return el.value };
    const $day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA') };
  `
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${HELPERS} return (${expr}) })()`, returnByValue: true, awaitPromise: true })
    if (r.result?.exceptionDetails) return 'ERR ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).split('\n')[0]; return r.result?.result?.value }
  const realClick = async (sel, text, root = 'document') => {
    const box = await ev(`(() => { const e = $byText(${JSON.stringify(sel)}, ${JSON.stringify(text)}, ${root}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getClientRects()[0]; return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
    if (!box) { problems.push(`[script] not found: ${sel} "${text}"`); return false }
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
    await sleep(500); return true
  }
  const waitFor = async (expr, ms = 6000) => { for (let t = 0; t < ms; t += 200) { if (await ev(expr) === true) return true; await sleep(200) } return false }
  // Navigate, then wait for a structural "page ready" state instead of a fixed sleep:
  // the old document is gone (marker cleared), the lazy page chunk has rendered an h1,
  // and the route-level loading placeholder is gone. Never waits on expected values.
  const go = async (U2) => {
    await ev('window.__oldDoc = true')
    await send('Page.navigate', { url: U2 })
    const ok = await waitFor(`!window.__oldDoc && document.readyState === 'complete' && !!document.querySelector('h1') && !document.querySelector('.page-loading')`, 10000)
    if (!ok) problems.push(`[script] page not ready: ${U2}`)
    await sleep(150)
    return ok
  }
  // Leave whatever page a previous script ended on: Runtime.enable replays that page's old
  // console messages, which would be reported as this script's problems.
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300)
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable'); await send('Network.enable'); await send('Page.bringToFront')
  return { ws, send, ev, realClick, go, waitFor, problems }
}
export const check = (results, name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`) }
