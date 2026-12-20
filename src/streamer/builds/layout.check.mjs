// The builds' HUD at the Roblox window's on-stream size, checked in headless Chrome: every run of text a player reads
// is set at the HUD's smallest size or more (12 px at 590x400, 3% of the window's height, BuildView.css --u), no two
// HUD blocks overlap, no text runs off the panel it is written on, nothing sits in the facecam's corner, past the window's edge or
// in the strip a window keeps for its own controls (floor=38, the Roblox window's Report a bug and Stop), and every panel
// the bug check counts as cover (data-cover) is opaque.
// Each case opens the part page, lets the bot play (or scripts a moment: packing, a pause just after a toast), and
// samples the HUD every 100 ms. Exits 1 on a failure.
//
//   npx vite --port 5446 &
//   node src/streamer/builds/layout.check.mjs http://localhost:5446/ [590x400] [case-filter]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5446/'
const [W, H] = (process.argv[3] ?? '590x400').split('x').map(Number)
const only = process.argv[4] ?? ''
/** The facecam may sit over the window's top-right corner (look.md, the cam corner). */
const CAM = { w: 228, h: 200 }
const MIN_PX = Math.min(18, Math.max(10, 0.03 * H))

// The HUD's blocks: each is one thing to read, and no two may overlap. A block may hold another (Last Exit's clock sits
// in its distance block). The HONK and WOOF bubble is not one: it rides on the car, which goes wherever it is driven,
// under the HUD; it is checked for size, the cam corner and the window's edge like all text.
const BLOCKS = [
  '.bv-debug',
  '.bv-rally',
  '.bv-stunt-score',
  '.bv-stunt-time',
  '.bv-stunt-combo',
  '.bv-trick',
  '.bv-trail',
  '.bv-trail-supplies',
  '.bv-faces',
  '.bv-exit-dist',
  '.bv-rearcam',
  '.bv-exit-gauges',
  '.bv-exit-family',
  '.bv-left',
  '.bv-toasts > div',
  '.bv-subtitle',
  '.bv-card',
  '.bv-pause h2',
  '.bv-pause p',
  '.bv-stuck',
  '.bv-title h1',
  '.bv-title p',
  '.bv-title-go',
  '.bv-pack',
  '.bv-over',
]

/** The blocks drawn as a panel with its own backing, whose text must stay on the panel. */
const PANELS = ['.bv-trail', '.bv-trail-supplies', '.bv-exit-gauges', '.bv-card', '.bv-pack', '.bv-over', '.bv-left']

/** Each case: a query, how long to sample, and what to do first. */
const CASES = [
  { name: 'car game, all bugs', q: 'tier=1&bugs=all&bot=1', secs: 20 },
  { name: 'cone rally, all bugs', q: 'tier=2&bugs=all&bot=1', secs: 25 },
  { name: 'cone rally, clean', q: 'tier=2&bot=1', secs: 25 },
  { name: 'flip lot, all bugs', q: 'tier=3&bugs=all&bot=1', secs: 40 },
  { name: 'flip lot, score bugs', q: 'tier=3&bugs=scoreNegative,everythingKickflip&bot=1', secs: 40 },
  { name: 'flip lot, clean', q: 'tier=3&bot=1', secs: 30 },
  { name: 'trail west, all bugs', q: 'tier=4&bugs=all&bot=1', secs: 40 },
  { name: 'trail west, cards and dog', q: 'tier=4&bugs=stopEverySecond,dogDriving,grandmaRoof&bot=1', secs: 40 },
  { name: 'trail west, clean', q: 'tier=4&bot=1', secs: 40 },
  // The bot files the stop card that keeps coming back, and the playtest's clock says the test is done.
  { name: 'trail west, a filed stop card holds the car', q: 'tier=4&bugs=stopEverySecond&bot=1', secs: 40 },
  { name: 'last exit beta, packing', q: 'tier=5', secs: 4 },
  // The Roblox window during a playtest keeps 38 px along its bottom for its buttons (roblox.css).
  { name: 'last exit beta, packing over the window buttons', q: 'tier=5&floor=38', secs: 4 },
  { name: 'last exit beta, driving over the window buttons', q: 'tier=5&bot=1&floor=38', secs: 20 },
  { name: 'trail west, over the window buttons', q: 'tier=4&bot=1&floor=38', secs: 20 },
  { name: 'last exit beta, all bugs', q: 'tier=5&bugs=all&bot=1', secs: 40 },
  { name: 'last exit, title', q: 'tier=6', secs: 3 },
  { name: 'last exit, all bugs', q: 'tier=6&bugs=all&bot=1', secs: 40 },
  // On past the safe zone, where the playtest's clock says the stamps are kept and when the test ends.
  { name: 'last exit, clean', q: 'tier=6&bot=1', secs: 100 },
  { name: 'last exit, cards and voices', q: 'tier=6&bugs=voiceLoop,stopEverySecond,grandmaRoof&bot=1', secs: 50 },
  { name: 'last exit, paused after a toast', q: 'tier=6', secs: 3, pause: true },
  { name: 'last exit, softlocked', q: 'tier=6&bugs=pauseSoftlock', secs: 3, pause: 'twice' },
]

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const failures = []
const errors = []

async function runCase(c) {
  const page = await browser.newPage({ viewport: { width: Math.max(1100, W + 400), height: Math.max(700, H + 200) } })
  page.on('pageerror', (e) => errors.push(`${c.name}: ${e}`))
  await page.goto(`${base}?game=streamer&only=builds&seed=7&w=${W}&h=${H}&${c.q}`)
  await page.waitForFunction(() => window.__builds?.state())
  if (c.pause) {
    // By keys: past the title, pack nothing, and pause while the drive's first toast ("No gas cans packed. Bold.") is
    // up.
    await page.evaluate(() => document.activeElement?.blur())
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => window.__builds.state().phase === 'pack')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => {
      const s = window.__builds.state()
      return s.phase === 'drive' && s.t - s.driveStart > 0.3
    })
    await page.keyboard.press('p')
    if (c.pause === 'twice') {
      await page.waitForTimeout(500)
      await page.keyboard.press('p')
    }
  }
  const seen = new Map()
  const t0 = Date.now()
  while (Date.now() - t0 < c.secs * 1000) {
    const r = await page.evaluate(
      ({ BLOCKS, PANELS, CAM, MIN_PX }) => {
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
          if (x + b.width > win.width - CAM.w && y < CAM.h) problems.push(`cam corner: "${text}"`)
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
      { BLOCKS, PANELS, CAM, MIN_PX },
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
