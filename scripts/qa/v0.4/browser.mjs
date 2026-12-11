// Shared helpers for the V0.4 QA entry points: command-line options and locating a Chromium-based browser.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const HERE = path.dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = path.resolve(HERE, '../../..')

export const arg = (name, fallback) => {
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

/** --browser <path>, then QA_BROWSER, then the usual install locations. Exits with code 2 when none is found. */
export function findBrowser() {
  const browser = arg('browser', process.env.QA_BROWSER) ?? (CANDIDATES[process.platform] ?? []).find((p) => fs.existsSync(p))
  if (!browser || !fs.existsSync(browser)) {
    console.error('No Chromium-based browser found. Pass --browser <path> or set QA_BROWSER.')
    process.exit(2)
  }
  return browser
}

export const browserArgs = (port, profile) => [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-sync',
  '--lang=en-US',
  '--accept-lang=en-US',
  'about:blank',
]
