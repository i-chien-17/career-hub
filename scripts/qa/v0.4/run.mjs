// Runs the V0.4 browser QA suites against an already running Career Hub build. Each suite gets
// its own headless browser with a fresh, empty profile and English UI; afterwards the browser is
// closed and the temporary profile and work folder are deleted. Node built-ins only.
//
// Usage: node scripts/qa/v0.4/run.mjs [--suite all|v03,p2,p3,p4,p5,p6,p7,p8,p9] [--url http://localhost:4173] [--port 9333] [--browser <path>]
// The app must already be served (npm run build && npm run preview). The upgrade test is separate: upgrade.mjs. See README.md.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { HERE, arg, browserArgs, findBrowser } from './browser.mjs'

const SUITES = {
  v03: 'v03-qa.mjs',
  p2: 'p2-qa.mjs',
  p3: 'p3-qa.mjs',
  p4: 'p4-qa.mjs',
  p5: 'p5-qa.mjs',
  p6: 'p6-qa.mjs',
  p7: 'p7-qa.mjs',
  p8: 'p8-qa.mjs',
  p9: 'p9-qa.mjs',
}

const requested = arg('suite', 'all')
const names = requested === 'all' ? Object.keys(SUITES) : requested.split(',').map((s) => s.trim())
const unknown = names.filter((n) => !SUITES[n])
if (unknown.length) {
  console.error(`Unknown suite: ${unknown.join(', ')}. Choose from: all, ${Object.keys(SUITES).join(', ')}`)
  process.exit(2)
}

const url = arg('url', 'http://localhost:4173')
const port = Number(arg('port', '9333'))
const browser = findBrowser()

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

const summary = []
for (const name of names) {
  console.log(`\n===== ${name} (${SUITES[name]}) =====`)
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-qa-profile-'))
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'career-hub-qa-'))
  const browserProcess = spawn(browser, browserArgs(port, profile), { stdio: 'ignore' })
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(HERE, SUITES[name]), String(port), url, work], { stdio: 'inherit' })
    child.on('exit', (c) => resolve(c ?? 1))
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
  summary.push([name, code])
}

console.log('\n===== Summary =====')
for (const [name, code] of summary) console.log(`${code === 0 ? 'PASS' : 'FAIL'}  ${name}`)
process.exit(summary.every(([, code]) => code === 0) ? 0 : 1)
