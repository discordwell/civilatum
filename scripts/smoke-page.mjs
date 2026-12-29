// Does a built game open where it is released? Serves a dist folder under its game's subpath, the way the site does
// (discordwell.com/streamer/, discordwell.com/civilatum/), opens it in headless Chrome, and exits 1 on any failed
// request, any response of 400 or more, any console error and any page error. Run it by hand after a build:
//
//   pnpm build:streamer && node scripts/smoke-page.mjs dist streamer
//   pnpm build:civilatum && node scripts/smoke-page.mjs dist civilatum
//
// For Streamer Mode it opens the page on its Streamr.tv login, presses Enter to log in under the default name and Go live to go
// live, then the dev pages ?only=deadwatch and ?fixture=midRun; every Streamer Mode address carries the senses' fakes,
// so no device is ever opened. The login asks the game's nickname server (nickname-server/), which a static host has
// not: that one request's failure is the game's to shrug off, and is no failure of the page. For both games
// it also opens ?game= naming the other game (a built page is one game and must still open its own), and fetches the
// og.png the page's link preview names. Chrome is muted.
// A third argument picks the port (default 5491).
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const [distArg, game, portArg] = process.argv.slice(2)
const GAMES = { streamer: 'Streamer Mode', civilatum: 'Civilatum' }
if (!distArg || !(game in GAMES)) {
  console.error('usage: node scripts/smoke-page.mjs <dist folder> <streamer|civilatum> [port]')
  process.exit(2)
}
const dist = resolve(distArg)
const port = Number(portArg ?? 5491)
const base = `http://127.0.0.1:${port}/${game}/`
const other = game === 'streamer' ? 'civilatum' : 'streamer'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
}

// Only the game's subpath is served: a page that asks for a file at the site's root fails here as it would there.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', base).pathname)
  const inside = path.startsWith(`/${game}/`) ? normalize(path.slice(game.length + 2)) : null
  let file = inside === null || inside.startsWith('..') ? null : join(dist, inside)
  if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!file || !existsSync(file)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise((ok) => server.listen(port, '127.0.0.1', ok))

const FAKES = 'voice=fake&speech=fake&camera=fake'
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio'] })
const problems = []

/** Open one address, run `check` on the page, and keep every failure it meets. */
async function visit(query, check) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const before = problems.length
  const fail = (what) => problems.push(`${query || '(bare)'}: ${what}`)
  let title = ''
  const nicknames = (url) => /\/api\/nicknames$/.test(url ?? '')
  page.on('console', (m) => m.type() === 'error' && !nicknames(m.location().url) && fail(`console error: ${m.text()}`))
  page.on('pageerror', (e) => fail(`page error: ${e.message}`))
  page.on('requestfailed', (r) => !nicknames(r.url()) && fail(`request failed: ${r.url()} (${r.failure()?.errorText})`))
  page.on('response', (r) => r.status() >= 400 && !nicknames(r.url()) && fail(`${r.status()}: ${r.url()}`))
  try {
    await page.goto(base + query, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => !document.querySelector('#root > .boot'), null, { timeout: 15000 })
    title = await page.title()
    if (title !== GAMES[game] && !(query.includes('only=') && title)) fail(`title "${title}", not "${GAMES[game]}"`)
    await check?.(page, fail)
    await page.waitForTimeout(1500)
  } catch (e) {
    fail(String(e).split('\n')[0])
  } finally {
    page.removeAllListeners() // what closing the page aborts is no failure of the page
    await page.close()
    console.log(`${problems.length === before ? 'ok  ' : 'FAIL'}  ${base}${query}  "${title}"`)
  }
}

const phase = (page) => page.evaluate(() => window.streamer?.getState().clock.phase ?? null)

try {
  // The link preview each page names: the game's own og.png, beside its page.
  const og = await fetch(`${base}og.png`)
  if (og.status !== 200 || og.headers.get('content-type') !== 'image/png') problems.push(`og.png: ${og.status}`)
  console.log(`${og.status === 200 ? 'ok  ' : 'FAIL'}  ${base}og.png`)
  if (game === 'streamer') {
    await visit(`?${FAKES}`, async (page, fail) => {
      if (!(await page.locator('[data-login]').count())) return fail('opened without the login')
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.streamer?.channel?.get().loggedIn, null, { timeout: 5000 })
        .catch(() => fail('Enter did not log in'))
      if ((await phase(page)) !== 'offline') return fail(`opened on ${await phase(page)}, not before the first stream`)
      await page.waitForTimeout(1000)
      await page.locator('[data-setup] button', { hasText: 'Go live' }).click({ timeout: 5000 }).catch(() => fail('no Go live on the set-up screen'))
      await page.waitForFunction(() => window.streamer?.getState().clock.phase === 'live', null, { timeout: 5000 })
        .catch(() => fail('Go live did not go live'))
      await page.waitForTimeout(3000) // a few seconds of the stream itself
    })
    await visit(`?only=deadwatch&${FAKES}`)
    await visit(`?fixture=midRun&${FAKES}`, async (page, fail) => {
      if ((await phase(page)) !== 'live') fail(`midRun opened on ${await phase(page)}, not live`)
    })
    await visit(`?game=${other}&${FAKES}`, async (page, fail) => {
      if (!(await page.evaluate(() => typeof window.streamer === 'object'))) fail('?game= started another game')
    })
  } else {
    await visit('', async (page, fail) => {
      if (!(await page.locator('.sc-wordmark').count())) fail('no Civilatum title screen')
    })
    await visit(`?game=${other}`, async (page, fail) => {
      if (await page.evaluate(() => typeof window.streamer === 'object')) fail('?game= started another game')
      if (!(await page.locator('.sc-wordmark').count())) fail('no Civilatum title screen')
    })
  }
} finally {
  await browser.close()
  server.close()
}

if (problems.length) {
  console.error(`FAILED: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`passed: ${GAMES[game]} from ${dist} at ${base}`)
