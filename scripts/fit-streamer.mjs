// Does everything on Streamer Mode's live screen fit where it is drawn? In a real browser, on the live screen's part
// page with every pane a run can have, this walks the four layouts, a set of crowded desks, every pane kind at every
// size it may take, the frame at every size while it is empty, the top bar with its longest values, private toasts
// in each place they go, and the words a drag shows while a window is carried. It exits 1 if any text is cut, any
// window leaves its cells, a toast covers what it must not, the bar's meters run into each other, or a carried
// window hides the words that say where it will land.
//
//   npx vite --port 5421 &                                   (or: pnpm build && python3 -m http.server 5421 -d dist &)
//   node scripts/fit-streamer.mjs http://localhost:5421/
//
// States are set by hand through window.streamer (getState, act, refresh, toast). A log that is cut at its top on purpose,
// such as chat's, marks itself with data-nofit and is skipped.
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5421/'
const URL_PART = `${base}?game=streamer&only=ui-live&fixture=lateRun&panes=all&seed=7`
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []
const errors = []

// The desk's geometry (look.md section 2; sim/systems/desk/tuning.ts GRID_PX).
const COLS = 12
const ROWS = 8
const MIN = { chat: [2, 3], gacha: [3, 3], overlock: [4, 3], terminal: [3, 2], roblox: [4, 3], inbox: [5, 4], facecam: [2, 2] }
const PANE_OF = { chat: 'chat', gacha: 'gacha', overlock: 'overlock', terminal: 'term:1', roblox: 'roblox', inbox: 'inbox', facecam: 'facecam' }
const ALL_PANES = ['chat', 'gacha', 'overlock', 'roblox', 'inbox', 'facecam', 'term:1', 'term:2', 'term:3', 'term:4']

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(URL_PART)
await page.waitForFunction(() => window.streamer && document.querySelector('.sm-desk'), null, { timeout: 15000 })
// Windows glide into place; a check wants where they land, not the way there.
await page.addStyleTag({ content: '.sm-win-slot, .sm-interest-bar > i, .sm-say-air { transition: none !important } .sm-toast, .sm-alert { animation: none !important }' })
await page.evaluate(() => document.fonts.ready)

/** Re-render after a change by hand, and wait for the frame that shows it. */
const settle = () => page.evaluate(() => new Promise((r) => (window.streamer.refresh(), requestAnimationFrame(() => requestAnimationFrame(r)))))

/** Replace the desk: `layout` is [{ tabs, rect: [c, r, w, h], min? }], everything else minimized. */
function setDesk(frame, layout) {
  return page.evaluate(
    ({ frame, layout, all }) => {
      const s = window.streamer.getState()
      const d = s.desk
      const rect = ([c, r, w, h]) => ({ c, r, w, h })
      const placed = new Set(layout.flatMap((l) => l.tabs))
      const windows = layout.map((l, i) => ({ id: i + 1, rect: rect(l.rect), tabs: l.tabs, active: l.tabs[0], z: i + 1, minimized: !!l.min, home: null }))
      let id = windows.length
      for (const p of all) if (!placed.has(p)) windows.push({ id: ++id, rect: { c: 0, r: 0, w: 5, h: 4 }, tabs: [p], active: p, z: 0, minimized: true, home: null })
      d.frame = rect(frame)
      d.windows = windows
      d.nextId = id + 1
      d.nextZ = id + 1
      const up = windows.find((w) => !w.minimized && w.active !== 'facecam') ?? windows.find((w) => !w.minimized)
      d.focus = up.active
    },
    { frame, layout, all: ALL_PANES },
  )
}

/** Everything wrong on the screen now, as short lines. */
const look = () =>
  page.evaluate(() => {
    const out = []
    const box = (el) => el.getBoundingClientRect()
    const meets = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
    const name = (el) => {
      const w = el.closest('[data-pane]')
      const cell = el.closest('[data-cell]')
      return w ? `window ${w.dataset.pane}` : cell ? `bar ${cell.dataset.cell}` : el.className || el.tagName
    }
    const root = document.querySelector('.sm-root')

    // Text: inside every box that clips it, and inside its own window or bar cell.
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement
      if (!n.textContent.trim() || el.closest('[data-nofit]')) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      const rects = [...range.getClientRects()].filter((r) => r.width > 0)
      if (!rects.length) continue
      const t = { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) }
      for (let a = el; a && a !== root; a = a.parentElement) {
        const cs = getComputedStyle(a)
        const own = a.matches('.sm-win-slot, [data-cell], .sm-toast, .sm-frame-tag')
        if (!own && cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
        const r = box(a)
        const over = Math.max(r.left - t.left, t.right - r.right, r.top - t.top, t.bottom - r.bottom)
        if (over > 1) {
          out.push(`${name(el)}: "${n.textContent.trim().slice(0, 40)}" runs ${Math.round(over)} px out of .${String(a.className).split(' ')[0]}`)
          break
        }
      }
    }

    // Each window sits exactly on its cells.
    const s = window.streamer.getState()
    const px = (r) => ({ left: 16 + 118 * r.c, top: 60 + 104 * r.r, right: 16 + 118 * (r.c + r.w) - 8, bottom: 60 + 104 * (r.r + r.h) - 8 })
    for (const w of s.desk.windows) {
      const el = document.querySelector(`[data-window="${w.id}"]`)
      if (w.minimized !== !el) out.push(`window ${w.active}: ${w.minimized ? 'drawn while minimized' : 'not drawn'}`)
      if (!el) continue
      const b = box(el)
      const want = px(w.rect)
      if (['left', 'top', 'right', 'bottom'].some((k) => Math.abs(b[k] - want[k]) > 1)) out.push(`window ${w.active}: off its cells`)
    }

    // A title bar's parts never run into each other.
    for (const bar of root.querySelectorAll('.sm-win-bar')) {
      const parts = [...bar.children].filter((c) => !c.matches('.sm-win-gap') && box(c).width > 0)
      for (let i = 1; i < parts.length; i++) if (meets(box(parts[i - 1]), box(parts[i]))) out.push(`${name(bar)}: title bar parts overlap`)
      const last = parts[parts.length - 1]
      if (last && box(last).right > box(bar).right + 0.5) out.push(`${name(bar)}: title bar runs past the window`)
    }

    // The top bar: its meters in a row, none on another, all on the stage.
    const cells = [...root.querySelectorAll('.sm-bar > [data-cell]')]
    for (let i = 1; i < cells.length; i++) if (meets(box(cells[i - 1]), box(cells[i])) || box(cells[i]).left < box(cells[i - 1]).right - 0.5) out.push(`bar: ${cells[i - 1].dataset.cell} runs into ${cells[i].dataset.cell}`)
    for (const c of cells) if (box(c).left < 0 || box(c).right > 1440) out.push(`bar ${c.dataset.cell}: off the stage`)

    // The empty frame's words are not hidden behind the facecam in its corner (at its corner size: a facecam the
    // player made big is meant to cover the frame).
    const cam = document.querySelector('[data-pane="facecam"]')
    const corner = cam && box(cam).width < 240 && box(cam).height < 210
    for (const el of corner ? root.querySelectorAll('[data-frame-empty] h1, [data-frame-empty] p') : []) {
      const words = document.createRange()
      words.selectNodeContents(el)
      if ([...words.getClientRects()].some((line) => meets(line, box(cam)))) out.push(`empty frame: the facecam covers "${el.textContent.slice(0, 20)}"`)
    }

    // The facecam's tag and meter stay apart, inside it.
    for (const cam of root.querySelectorAll('.sm-facecam')) {
      const tag = cam.querySelector('.sm-face-tag')
      const meter = cam.querySelector('.sm-face-meter')
      if (tag && meter && meets(box(tag), box(meter))) out.push('facecam: its tag covers its meter')
    }

    // Private toasts: never in the frame, never over the Say box, always on the desk.
    const frame = document.querySelector('[data-frame]')
    const fr = frame && box(frame)
    const inner = fr && { left: fr.left + 4, top: fr.top + 4, right: fr.right - 4, bottom: fr.bottom - 4 }
    for (const t of root.querySelectorAll('.sm-toast')) {
      const b = box(t)
      // Only a frame that leaves no strip of desk wide enough beside it may take them in (desk/Toasts.tsx).
      if (inner && meets(b, inner) && !t.closest('[data-in-frame]')) out.push(`toast "${t.textContent.slice(0, 30)}": inside the frame, where viewers see it`)
      for (const say of root.querySelectorAll('[data-say]')) if (meets(b, box(say))) out.push(`toast "${t.textContent.slice(0, 30)}": covers the Say box`)
      if (b.left < 16 || b.right > 1424 || b.top < 60 || b.bottom > 884) out.push(`toast "${t.textContent.slice(0, 30)}": off the desk`)
    }

    // Each face the screen uses has loaded (a face nothing uses yet, like the mono before the terminals, loads later).
    const loaded = (family) => [...document.fonts].some((f) => f.family === family && f.status === 'loaded')
    const used = (family) => [...root.querySelectorAll('*')].some((el) => getComputedStyle(el).fontFamily.startsWith(`"${family}"`) && el.textContent.trim())
    for (const family of ['Archivo Variable', 'Martian Mono Variable']) if (used(family) && !loaded(family)) out.push(`fonts: ${family} is used but not loaded`)
    return out
  })

async function check(state) {
  await settle()
  for (const p of await look()) problems.push({ state, problem: p })
}

// ---------- the four layouts ----------
for (const slot of [0, 1, 2, 3]) {
  await page.evaluate((slot) => window.streamer.act({ type: 'desk/preset', slot }), slot)
  await check(`layout ${slot + 1}`)
}

// ---------- crowded desks, the whole frame on air so every window wears its pill ----------
const CROWDED = {
  'every pane at its smallest': [
    { tabs: ['term:1'], rect: [0, 0, 3, 2] },
    { tabs: ['term:2'], rect: [3, 0, 3, 2] },
    { tabs: ['term:3'], rect: [6, 0, 3, 2] },
    { tabs: ['term:4'], rect: [9, 0, 3, 2] },
    { tabs: ['gacha'], rect: [0, 2, 3, 3] },
    { tabs: ['overlock'], rect: [3, 2, 4, 3] },
    { tabs: ['roblox'], rect: [7, 2, 4, 3] },
    { tabs: ['chat'], rect: [0, 5, 2, 3] },
    { tabs: ['inbox'], rect: [4, 4, 5, 4] },
    { tabs: ['facecam'], rect: [2, 5, 2, 2] },
  ],
  'one stack of every pane': [
    { tabs: ['inbox', 'chat', 'gacha', 'overlock', 'roblox', 'term:1', 'term:2', 'term:3', 'term:4'], rect: [0, 0, 5, 4] },
    { tabs: ['facecam'], rect: [10, 0, 2, 2] },
  ],
  'terminals stacked in a 3x2, chat at 2 columns': [
    { tabs: ['term:1', 'term:2', 'term:3', 'term:4'], rect: [0, 0, 3, 2] },
    { tabs: ['chat', 'inbox'], rect: [3, 0, 5, 4] },
    { tabs: ['gacha'], rect: [0, 2, 3, 3] },
    { tabs: ['overlock', 'roblox'], rect: [8, 0, 4, 3] },
    { tabs: ['facecam'], rect: [10, 6, 2, 2] },
  ],
}
for (const [name, layout] of Object.entries(CROWDED)) {
  await setDesk([0, 0, 12, 8], layout)
  await check(`crowded: ${name}`)
}

// ---------- every pane kind at every size it may take, on air ----------
for (const [kind, [mw, mh]] of Object.entries(MIN)) {
  for (let w = mw; w <= COLS; w++)
    for (let h = mh; h <= ROWS; h++) {
      await setDesk([0, 0, 12, 8], [{ tabs: [PANE_OF[kind]], rect: [0, 0, w, h] }])
      await check(`${kind} at ${w}x${h}`)
    }
}

// ---------- the empty frame at every size, on day 1 (it says the most then) ----------
for (let w = 4; w <= COLS; w++)
  for (let h = 4; h <= ROWS; h++) {
    await setDesk([0, 0, w, h], [{ tabs: ['facecam'], rect: [w - 2, 0, 2, 2] }])
    await page.evaluate(() => (window.streamer.getState().clock.day = 1))
    await settle()
    const said = await page.evaluate(() => !!document.querySelector('[data-frame-empty] h1'))
    if (!said) problems.push({ state: `empty frame ${w}x${h}`, problem: 'does not say "This is streaming."' })
    await check(`empty frame ${w}x${h}`)
  }

// ---------- the top bar's longest values ----------
const BAR = {
  'the most viewers and money': { viewers: 374_999, balance: 9_999_999, rate: { in: 1999, out: 0 }, interest: 100, day: 20, sec: 359 },
  'broke soon, with gifted credit': { viewers: 99_999, balance: 20_000, rate: { in: 12, out: 420 }, credit: 250_000, interest: 64, day: 12, sec: 200 },
  'chat leaving': { viewers: 8_000, balance: 0, rate: { in: 0, out: 0 }, interest: 0, deadSec: 3, day: 9, sec: 61 },
}
await setDesk([0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }])
for (const [name, v] of Object.entries(BAR)) {
  await page.evaluate((v) => {
    const s = window.streamer.getState()
    Object.assign(s.audience, { viewers: v.viewers, interest: v.interest, deadSec: v.deadSec ?? 0 })
    Object.assign(s.money, { balance: v.balance, rate: v.rate, credit: v.credit ?? 0 })
    Object.assign(s.clock, { day: v.day, sec: v.sec })
    Object.assign(s.audience.inputs, { progress: 0.99, tier: 5 })
    s.senses.config = { mic: 'level', camera: true }
  }, v)
  await check(`top bar: ${name}, nine windows minimized`)
}

// ---------- private toasts, wherever chat is ----------
const TOASTS = [
  { title: 'That part of the frame is too small for overlock.', tone: 'bad' },
  { title: 'Sponsor offer: $25,000', detail: 'An energy drink wants one read-out on stream, before 9 PM.', tone: 'info' },
]
const WHERE = {
  'chat at 2 columns, off air': [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['chat'], rect: [10, 0, 2, 3] }, { tabs: ['term:1'], rect: [6, 0, 3, 4] }],
  'chat minimized': [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['term:1'], rect: [6, 0, 3, 4] }],
  'chat on air': [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['chat'], rect: [0, 0, 3, 8] }, { tabs: ['term:1'], rect: [9, 0, 3, 8] }],
}
for (const [name, layout] of Object.entries(WHERE))
  for (const frame of [[0, 0, 6, 8], [6, 0, 6, 8], [0, 0, 12, 8]]) {
    await setDesk(frame, layout)
    await page.evaluate((ts) => ts.forEach((t) => window.streamer.toast(t)), TOASTS)
    const shown = await page.evaluate(() => document.querySelectorAll('.sm-toast').length)
    if (!shown) problems.push({ state: `toasts, ${name}`, problem: 'no toast showed' })
    await check(`toasts, ${name}, frame at column ${frame[0]} ${frame[2]} wide`)
  }

// ---------- what a drag says, never under what it carries ----------
// The words and outlines that say where a drop lands sit where the pointer is, so the carried window must not cover
// them (verify-core-r1 found "Add claude 1 as a tab" wholly hidden). With the real mouse, the button held down.
const DRAGS = [
  { name: 'claude 1 onto chat\'s title bar', from: ['term:1', 'middle'], to: ['chat', 'bar'], marks: ['.sm-tab-target', '.sm-tab-target span'] },
  { name: 'Gacha Gamblor into the frame\'s top-left', from: ['gacha', 'left'], to: [76, 90], marks: ['.sm-landing', '[data-landing-say]'] },
  { name: 'Overlock refused in the top-left', from: ['overlock', 'left'], to: [76, 90], marks: ['[data-landing-say]'], restore: 'overlock' },
]
/** Where on a window's title bar a drag starts: its middle, or 40 px in from its left. */
const barPoint = (pane, where) =>
  page.evaluate(
    ({ pane, where }) => {
      const b = document.querySelector(`[data-pane="${pane}"] .sm-win-bar`).getBoundingClientRect()
      return [where === 'left' ? b.left + 40 : b.left + b.width / 2 - 60, b.top + b.height / 2]
    },
    { pane, where },
  )
for (const drag of DRAGS) {
  await page.evaluate(() => window.streamer.act({ type: 'desk/preset', slot: 0 }))
  if (drag.restore) await page.evaluate((pane) => window.streamer.act({ type: 'desk/restore', pane }), drag.restore)
  await settle()
  const [x0, y0] = await barPoint(...drag.from)
  const [x1, y1] = typeof drag.to[0] === 'number' ? drag.to : await barPoint(drag.to[0], 'middle')
  await page.mouse.move(x0, y0)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10)
  await settle()
  const covered = await page.evaluate((marks) => {
    const out = []
    for (const sel of marks) {
      const el = document.querySelector(sel)
      if (!el) {
        out.push(`${sel}: not shown`)
        continue
      }
      // Marks take no clicks, so hit-testing skips them: let one take them for the question, then put it back.
      const b = el.getBoundingClientRect()
      el.style.pointerEvents = 'auto'
      const tops = [0.2, 0.5, 0.8].map((f) => document.elementFromPoint(b.left + b.width * f, b.top + b.height / 2))
      el.style.pointerEvents = ''
      const over = tops.find((t) => !(t && (t === el || el.contains(t))))
      if (over !== undefined) out.push(`${sel}: under ${over?.closest('[data-pane]')?.dataset.pane ?? over?.className}`)
    }
    return out
  }, drag.marks)
  await page.mouse.up()
  for (const p of covered) problems.push({ state: `dragging ${drag.name}`, problem: p })
}

await browser.close()
for (const e of errors) problems.push({ state: 'page error', problem: e })
const seen = new Set()
for (const p of problems) {
  const line = JSON.stringify(p)
  if (!seen.has(line)) console.log(line)
  seen.add(line)
}
console.log(problems.length ? `${problems.length} problems` : 'everything fits')
process.exit(problems.length ? 1 : 0)
