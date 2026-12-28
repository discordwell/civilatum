// The builds' HUD at the Roblox window's on-stream size, checked in headless Chrome: every run of text a player reads
// is set at the HUD's smallest size or more (12 px at 590x400, 3% of the window's height, BuildView.css --u), no two
// HUD blocks overlap, no text runs off the panel it is written on, nothing sits under your face in the bottom right corner, past
// the window's edge or in the strip a window keeps for its own controls (floor=66, the Roblox window's Report a bug), and every
// panel the bug check counts as cover (data-cover) is opaque.
// Each case opens the part page, lets the bot play (but for the packing), and samples the HUD every 100 ms. Exits 1 on a failure.
//
//   npx vite --port 5446 &
//   node src/streamer/builds/layout.check.mjs http://localhost:5446/ [1054x593] [case-filter]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5446/'
const [W, H] = (process.argv[3] ?? '1054x593').split('x').map(Number)
const only = process.argv[4] ?? ''
/** What your face has of the bottom right corner, in a window as tall as the stream (ui/desk/stream.ts underFace). */
const FACE = { w: Math.round(0.378 * H), h: Math.round(0.467 * H) }
const MIN_PX = Math.min(18, Math.max(10, 0.03 * H))

// The HUD's blocks: each is one thing to read, and no two may overlap. The HONK and WOOF bubble is not one: it rides on the car, which goes wherever it is driven,
// under the HUD and your face; it is checked for size and the window's edge like all text.
const BLOCKS = [
  '.bv-debug',
  '.bv-rally',
  '.bv-stunt-score',
  '.bv-stunt-combo',
  '.bv-trick',
  '.bv-trail',
  '.bv-trail-supplies',
  '.bv-climb',
  '.bv-exit-dist',
  '.bv-rearcam',
  '.bv-exit-gauges',
  '.bv-exit-family',
  '.bv-left',
  '.bv-toasts > div',
  '.bv-card',
  '.bv-pack',
  '.bv-over',
]

/** The blocks drawn as a panel with its own backing, whose text must stay on the panel. */
const PANELS = ['.bv-trail', '.bv-trail-supplies', '.bv-exit-gauges', '.bv-card', '.bv-pack', '.bv-over', '.bv-left']

/** Each case: a query, and how long to sample. */
const CASES = [
  { name: 'trail west, all bugs', q: 'tier=trailWest&bugs=all&bot=1', secs: 40 },
  { name: 'trail west, clean', q: 'tier=trailWest&bot=1', secs: 40 },
  // The bot files the stop card that keeps coming back, and the playtest's clock says the test is done.
  { name: 'trail west, a filed stop card holds the car', q: 'tier=trailWest&bugs=stopEverySecond&bot=1', secs: 40 },
  // The Roblox window during a playtest keeps 66 px along its bottom for its buttons (roblox.css).
  { name: 'trail west, over the window buttons', q: 'tier=trailWest&bot=1&floor=66', secs: 20 },
  { name: 'car game, all bugs', q: 'tier=carGame&bugs=all&bot=1', secs: 20 },
  { name: 'cone rally, all bugs', q: 'tier=coneRally&bugs=all&bot=1', secs: 25 },
  { name: 'cone rally, clean', q: 'tier=coneRally&bot=1', secs: 25 },
  { name: 'flip lot, all bugs', q: 'tier=flipLot&bugs=all&bot=1', secs: 40 },
  { name: 'flip lot, score bugs', q: 'tier=flipLot&bugs=scoreNegative,everythingKickflip&bot=1', secs: 40 },
  { name: 'flip lot, clean', q: 'tier=flipLot&bot=1', secs: 30 },
  { name: 'last exit, packing', q: 'tier=lastExit', secs: 4 },
  { name: 'last exit, packing over the window buttons', q: 'tier=lastExit&floor=66', secs: 4 },
  { name: 'last exit, driving over the window buttons', q: 'tier=lastExit&bot=1&floor=66', secs: 20 },
  { name: 'last exit, all bugs', q: 'tier=lastExit&bugs=all&bot=1', secs: 40 },
  { name: 'last exit, cards and dog', q: 'tier=lastExit&bugs=stopEverySecond,dogDriving,grandmaRoof&bot=1', secs: 40 },
  // On past the safe zone, where the playtest's clock says the stamps are kept and when the test ends.
  { name: 'last exit, clean', q: 'tier=lastExit&bot=1', secs: 100 },
  { name: 'big cheese, all bugs', q: 'tier=bigCheeseBeta&bugs=all&bot=1&floor=66', secs: 40 },
  { name: 'big cheese, clean', q: 'tier=bigCheese&bot=1', secs: 100 },
]

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const failures = []
const errors = []

async function runCase(c) {
  const page = await browser.newPage({ viewport: { width: Math.max(1100, W + 400), height: Math.max(700, H + 200) } })
  page.on('pageerror', (e) => errors.push(`${c.name}: ${e}`))
  await page.goto(`${base}?game=streamer&only=builds&seed=7&w=${W}&h=${H}&${c.q}`)
  await page.addStyleTag({ content: `.bv { --face-r: ${FACE.w}px; --face-rh: ${FACE.h}px }` })
  await page.waitForFunction(() => window.__builds?.state())
  const seen = new Map()
  const t0 = Date.now()
  while (Date.now() - t0 < c.secs * 1000) {
    const r = await page.evaluate(
      ({ BLOCKS, PANELS, FACE, MIN_PX }) => {
        const win = document.querySelector('.bv').getBoundingClientRect()
        const floor = parseFloat(getComputedStyle(document.querySelector('.bv')).getPropertyValue('--floor')) || 0
        const problems = []
        const visible = (el) => {
          for (let e = el; e && e !== document.body; e = e.parentElement) {
            const cs = getComputedStyle(e)
            if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false
          }
          return true
        }
        // Every run of text: its size, and where it is.
        const walk = document.createTreeWalker(document.querySelector('.bv-hud'), NodeFilter.SHOW_TEXT)
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const el = n.parentElement
          if (!n.textContent.trim() || el.closest('.bv-over-type') || !visible(el)) continue
          const range = document.createRange()
          range.selectNodeContents(n)
          const b = range.getBoundingClientRect()
          if (b.width === 0) continue
          const text = n.textContent.trim().slice(0, 24)
          const px = parseFloat(getComputedStyle(el).fontSize)
          if (px < MIN_PX - 0.05) problems.push(`small: "${text}" ${px.toFixed(1)} px`)
          const x = b.left - win.left
          const y = b.top - win.top
          if (x + b.width > win.width - FACE.w && y + b.height > win.height - FACE.h && !el.closest('.bv-honk')) problems.push(`under your face: "${text}"`)
          if (x < -1 || y < -1 || x + b.width > win.width + 1 || y + b.height > win.height + 1) problems.push(`clipped: "${text}"`)
          if (floor > 0 && y + b.height > win.height - floor + 1) problems.push(`in the floor: "${text}"`)
          // Across, inside the panel it is written on: the packing panel's key hints ran past its right edge
          // (builds-open-defects). Big type may stand above or below its line box; that is the font, not a spill.
          const panel = PANELS.map((sel) => el.closest(`.bv-hud ${sel}`)).find((e) => e)
          if (panel) {
            const k = panel.getBoundingClientRect()
            const lines = [...range.getClientRects()].filter((x) => x.width > 2)
            if (lines.some((x) => x.left < k.left - 1 || x.right > k.right + 1)) problems.push(`spills: "${text}"`)
          }
        }
        // Blocks that overlap.
        const boxes = []
        for (const sel of BLOCKS) {
          for (const e of document.querySelectorAll(`.bv-hud ${sel}`)) {
            if (e.closest('.bv-over-type') || !visible(e)) continue
            const b = e.getBoundingClientRect()
            if (b.width && b.height) boxes.push({ sel, e, text: e.textContent.trim().slice(0, 20), b })
          }
        }
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i]
            const c = boxes[j]
            if (a.sel === c.sel || a.e.contains(c.e) || c.e.contains(a.e)) continue
            const ox = Math.min(a.b.right, c.b.right) - Math.max(a.b.left, c.b.left)
            const oy = Math.min(a.b.bottom, c.b.bottom) - Math.max(a.b.top, c.b.top)
            if (ox > 1 && oy > 1) problems.push(`overlap: ${a.sel} "${a.text}" x ${c.sel} "${c.text}"`)
          }
        }
        // A panel the bug check counts as cover hides what is under it (verify-builds2-w3e-r2: a fallen cloud showed
        // through the gauges' 90% panel while the check said nothing was broken there).
        for (const e of document.querySelectorAll('.bv-hud [data-cover]')) {
          if (!visible(e) || e.getBoundingClientRect().width === 0) continue
          const a = /rgba\(([^)]+)\)/.exec(getComputedStyle(e).backgroundColor)?.[1].split(',').map(Number)
          if (a && a[3] < 1) problems.push(`see-through cover: ${e.className || e.tagName.toLowerCase()} (alpha ${a[3]})`)
        }
        const s = window.__builds.state()
        // The end card is the playtest's summary, over a finished game.
        if (s.phase === 'over') return { problems: [], t: s.t, over: true }
        return { problems, t: s.t, over: false }
      },
      { BLOCKS, PANELS, FACE, MIN_PX },
    )
    for (const p of r.problems) if (!seen.has(p)) seen.set(p, r.t.toFixed(1))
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
console.log(`${W}x${H}: ${cases.length - failures.length}/${cases.length} cases clean`)
process.exit(failures.length > 0 || errors.length > 0 ? 1 : 0)
