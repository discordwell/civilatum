// What a game lays over its picture, in the Roblox window as it stands on the stream, checked in headless Chrome: nothing of it stays
// behind the window's own buttons along the foot (floor=72, Report a bug and Stop: BuildView.css), under your face in the bottom right
// corner (the left one where two things share the stream), or past the window's edge. What rides on somebody (a word beside his head, a horn) goes where he goes.
// Each game is looked at three ways: nobody touches a key, somebody only holds W, and the autopilot plays it to its last picture.
// Samples every 100 ms. Exits 1 on a failure.
//
//   npx vite --port 5446 &
//   node src/streamer/builds/layout.check.mjs http://localhost:5446/ [1054x593] [case-filter] [left]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5446/'
const [W, H] = (process.argv[3] ?? '1054x593').split('x').map(Number)
const only = process.argv[4] ?? ''
const left = process.argv[5] === 'left'
const FLOOR = 72
/** So high the buttons really are; the rest of it is air. */
const BUTTONS = 64
/** What your face has of the bottom right corner, in a window as tall as the stream (ui/desk/stream.ts roomIn). */
const FACE = { w: Math.round(0.378 * H), h: Math.round(0.467 * H), left }
const RIDES = '.flip-honk, .cg-said, .plate-any'

const GAMES = ['trailWest', 'carGame', 'coneRally', 'flipLot', 'lastExit', 'mouseGame', 'bigCheeseBeta', 'bigCheese']
const CASES = GAMES.flatMap((game) => [
  { name: `${game}, hands off`, q: `tier=${game}`, secs: 14 },
  { name: `${game}, only W`, q: `tier=${game}`, secs: 14, hold: 'w' },
  // The island's autopilot goes round and round.
  { name: `${game}, to its end`, q: `tier=${game}&bot=1`, secs: game.startsWith('big') ? 30 : 200 },
])

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] })
const failures = []
const errors = []

/** In the page: what is wrong now. */
function look({ FACE, BUTTONS, RIDES }) {
  const s = window.__builds.state()
  const view = document.querySelector('.world-view')
  // Over: the words are gone and the picture is the window's to write on.
  if (!s || !view || s.phase === 'over') return { problems: [], t: s?.t ?? 0, over: s?.phase === 'over' }
  const win = view.getBoundingClientRect()
  const problems = []
  for (const e of view.querySelectorAll('kbd, button, svg, p, li, b, h2, span, small, pre')) {
    const b = e.getBoundingClientRect()
    // Not a sheet over the whole picture.
    if (!b.width || !b.height || b.height > win.height * 0.6 || e.closest(RIDES) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const [x, y] = [b.left - win.left, b.top - win.top]
    if (y > win.height || y + b.height < 0) continue // on its way in or out
    const what = `<${e.tagName.toLowerCase()} ${e.closest('[class]').getAttribute('class')}> "${e.textContent.trim().slice(0, 24)}"`
    if (y + b.height > win.height - BUTTONS) problems.push(`behind the buttons: ${what}`)
    else if ((FACE.left ? x < FACE.w : x + b.width > win.width - FACE.w) && y + b.height > win.height - FACE.h) problems.push(`under your face: ${what}`)
    if (x < -1 || x + b.width > win.width + 1) problems.push(`past the edge: ${what}`)
  }
  return { problems, t: s.t, over: false }
}

async function runCase(c) {
  const page = await browser.newPage({ viewport: { width: Math.max(1100, W + 400), height: Math.max(700, H + 200) } })
  page.on('pageerror', (e) => errors.push(`${c.name}: ${e}`))
  await page.goto(`${base}?game=streamer&only=builds&seed=7&w=${W}&h=${H}&floor=${FLOOR}&cover=${left ? 0 : W - FACE.w},${H - FACE.h},${FACE.w},${FACE.h}&${c.q}`)
  await page.addStyleTag({ content: `.bp-window { --face-${left ? 'l' : 'r'}: ${FACE.w}px }` })
  await page.waitForFunction(() => window.__builds?.state(), null, { timeout: 60_000 })
  if (c.hold) await page.keyboard.down(c.hold)
  const seen = new Map()
  // What only passes by, on its way in or out, stays for less than three pictures.
  let was = new Map()
  const t0 = Date.now()
  while (Date.now() - t0 < c.secs * 1000) {
    const r = await page.evaluate(look, { FACE, BUTTONS, RIDES })
    was = new Map(r.problems.map((p) => [p, (was.get(p) ?? 0) + 1]))
    for (const [p, n] of was) if (n === 3 && !seen.has(p)) seen.set(p, r.t.toFixed(1))
    if (r.over) break
    await page.waitForTimeout(100)
  }
  await page.close()
  const lines = [...seen].map(([p, t]) => `${t}s ${p}`)
  console.log(`${lines.length === 0 ? 'ok  ' : 'FAIL'} ${c.name}${lines.length ? `\n       ${lines.slice(0, 12).join('\n       ')}` : ''}`)
  if (lines.length > 0) failures.push(c.name)
}

const cases = CASES.filter((c) => c.name.includes(only))
// Four pages at a time: each runs the game at 60 ticks a second.
for (let i = 0; i < cases.length; i += 4) await Promise.all(cases.slice(i, i + 4).map(runCase))
await browser.close()
for (const e of errors) console.log(`page error: ${e}`)
console.log(`${W}x${H}${left ? ', your face on the left' : ''}: ${cases.length - failures.length}/${cases.length} cases clean`)
process.exit(failures.length > 0 || errors.length > 0 ? 1 : 0)
