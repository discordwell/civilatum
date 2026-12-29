// Drives the face's part page in Chrome and checks what a player would see, plus what it costs:
//  - while a scripted camera feeds poses, the face animates every frame and React commits only when a cue changes;
//  - each control moves the face (a slider, a mood button, "Face in view", "Play sequence");
//  - main-thread time per frame for the two faces on the page (Chrome's own Performance metrics);
//  - no page errors, and no request leaves the page's own origin.
// Exits 1 on any failed check.
//
//   npx vite --port 5434 --host 127.0.0.1 &
//   node src/streamer/senses/avatar/drive.mjs [http://127.0.0.1:5434/]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5434/'
const part = `${base}?game=streamer&only=senses-avatar`
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true })
const failures = []
const check = (ok, what, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `: ${detail}` : ''}`)
  if (!ok) failures.push(what)
}

const page = await browser.newPage({ viewport: { width: 1300, height: 900 } })
const errors = []
const foreign = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('request', (r) => !r.url().startsWith(new URL(base).origin) && !r.url().startsWith('data:') && foreign.push(r.url()))
// A stand-in for React DevTools' hook: React calls it on every commit, so it counts re-renders.
await page.addInitScript(() => {
  window.__commits = 0
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true,
    renderers: new Map(),
    inject: () => 1,
    onCommitFiberRoot: () => window.__commits++,
    onCommitFiberUnmount: () => {},
    onPostCommitFiberRoot: () => {},
    checkDCE: () => {},
  }
})
await page.goto(`${part}&seq=camera`)
await page.waitForSelector('svg[role=img]')
await page.waitForTimeout(800)

/** Over `ms`: animation frames, frames in which the faces' drawing changed, and React commits. */
const watch = (ms) =>
  page.evaluate(async (ms) => {
    let frames = 0
    let changed = 0
    let dirty = false
    const mo = new MutationObserver(() => (dirty = true))
    document.querySelectorAll('svg[role=img]').forEach((s) => mo.observe(s, { attributes: true, subtree: true }))
    const commits0 = window.__commits
    const end = performance.now() + ms
    await new Promise((done) => {
      const f = () => {
        frames++
        if (dirty) changed++
        dirty = false
        if (performance.now() < end) requestAnimationFrame(f)
        else done()
      }
      requestAnimationFrame(f)
    })
    mo.disconnect()
    return { frames, changed, commits: window.__commits - commits0 }
  }, ms)

const cdp = await page.context().newCDPSession(page)
await cdp.send('Performance.enable')
const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
const m0 = await metric()
const w = await watch(4000)
const m1 = await metric()
check(w.changed / w.frames > 0.9, 'the face redraws on (nearly) every frame while a camera feeds it', `${w.changed}/${w.frames} frames`)
check(w.commits <= 3, 'React commits only when a cue changes, not per frame', `${w.commits} commits in ${w.frames} frames`)
const perFrame = (k) => (((m1[k] ?? 0) - (m0[k] ?? 0)) * 1000) / w.frames
const script = perFrame('ScriptDuration')
const style = perFrame('RecalcStyleDuration')
const layout = perFrame('LayoutDuration')
console.log(`     main thread per frame, both faces: script ${script.toFixed(2)} ms, style ${style.toFixed(2)} ms, layout ${layout.toFixed(2)} ms`)
check(script + style + layout < 4, 'the two faces cost under 4 ms of main thread a frame')

// The controls.
const tag = async (part) => page.locator(`.av-big [data-part="${part}"]`).first().getAttribute(part === 'who' ? 'visibility' : 'transform')
await page.getByRole('button', { name: 'Stop' }).click()
await page.locator('.av-slider', { hasText: 'yaw' }).locator('input').fill('40')
await page.waitForTimeout(600)
const head = await page.locator('.av-big [data-part="head"]').getAttribute('transform')
check(/^translate\(3\.\d/.test(head), 'the yaw slider turns the head', head)

await page.getByRole('button', { name: 'Frustrated' }).click()
await page.waitForTimeout(1500)
const tint = Number(await page.locator('.av-big [data-part="tint"]').getAttribute('opacity'))
check(tint > 0.1, 'Frustrated warms the face', `tint ${tint}`)

// On a calm mood, so the frustrated idle's own rages cannot be mistaken for the button's.
await page.getByRole('button', { name: 'Neutral' }).click()
await page.getByRole('button', { name: 'Rage' }).click()
await page.waitForTimeout(1500)
const flush = Number(await page.locator('.av-big [data-part="flush"]').getAttribute('opacity'))
check(flush > 0.8, 'the Rage reaction turns the face red', `flush ${flush}`)
await page.waitForTimeout(2500)
const after = Number(await page.locator('.av-big [data-part="flush"]').getAttribute('opacity'))
check(after < 0.3, 'and it passes after three seconds', `flush ${after}`)

await page.getByLabel('Face in view').uncheck()
await page.waitForTimeout(3000)
check((await tag('who')) === 'hidden', 'unticking "Face in view" empties the chair')
await page.getByLabel('Face in view').check()
await page.waitForTimeout(3000)
check((await tag('who')) === 'visible', 'ticking it again brings him back')

await page.getByRole('button', { name: 'Play sequence' }).click()
const now = () => page.locator('.av-now').textContent()
await page.waitForTimeout(500)
const first = await now()
await page.waitForTimeout(6000)
const second = await now()
check(first === 'Playing: happy' && second === 'Playing: frustrated', 'Play sequence goes happy then frustrated', `${first} / ${second}`)

check(errors.length === 0, 'no page errors', errors.join(' | '))
check(foreign.length === 0, 'no request leaves the page origin', foreign.join(' '))
await browser.close()
process.exit(failures.length ? 1 : 0)
