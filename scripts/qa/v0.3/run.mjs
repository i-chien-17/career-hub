// Starts a headless Chromium-based browser with a fresh, empty profile and English UI,
// runs v03-qa.mjs against an already running Career Hub build, then closes the browser
// and deletes the temporary profile. Node built-ins only.
//
// Usage: node scripts/qa/v0.3/run.mjs [--url http://localhost:4173] [--browser <path>] [--port 9333]
// The app must already be served (npm run build && npm run preview). See README.md.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

const CANDIDATES = {
  win32: [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'],
}

const url = arg('url', 'http://localhost:4173')
const port = Number(arg('port', '9333'))
const browser = arg('browser', process.env.QA_BROWSER) ?? (CANDIDATES[process.platform] ?? []).find((p) => fs.existsSync(p))
if (!browser || !fs.existsSync(browser)) {
  console.error('No Chromium-based browser found. Pass --browser <path> or set QA_BROWSER.')
  process.exit(2)
}

// Wait up to 10 s, so the script can be started right after "npm run preview".
let served = false
for (let i = 0; i < 20 && !served; i++) {
  try {
    await fetch(url)
    served = true
  } catch {
    await new Promise((r) => setTimeout(r, 500))
  }
}
if (!served) {
  console.error(`Nothing is served at ${url}. Run "npm run build" and "npm run preview" first.`)
  process.exit(2)
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-qa-profile-'))
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-qa-'))
const browserProcess = spawn(
  browser,
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--lang=en-US', '--accept-lang=en-US', 'about:blank'],
  { stdio: 'ignore' },
)

const exitCode = await new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(here, 'v03-qa.mjs'), String(port), url, work], { stdio: 'inherit' })
  child.on('exit', (code) => resolve(code ?? 1))
})

browserProcess.kill()
await new Promise((r) => setTimeout(r, 1500))
for (const dir of [profile, work]) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
  } catch {
    console.warn(`Could not delete ${dir}; remove it manually.`)
  }
}
process.exit(exitCode)
