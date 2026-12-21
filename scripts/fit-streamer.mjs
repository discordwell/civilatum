// Does everything on Streamer Mode's live screen fit where it is drawn, at the window sizes players have? In a real
// browser, on the live screen's part page with every pane a run can have, at 1280x720, 1440x900 and 1920x1080 (the
// Stage scales the 1440x900 board to each), this walks the four layouts, crowded and expert desks, every pane kind at
// every size it may take, the frame at every size while it is empty, the top bar with its longest values, private
// toasts in each of the six places they go (over the top bar with its longest values too), day 1's keys hint, the words a drag shows while a window is carried, a
// carry along the top row (it must not tab), and a press beside each corner (it must resize that window). It exits 1
// if any text is cut, any window leaves its cells, a toast or the hint covers what it must not, the bar's meters run
// into each other, or a gesture lands on the wrong thing.
//
//   npx vite --port 5421 &                          (or: pnpm build:streamer && python3 -m http.server 5421 -d dist &)
//   node scripts/fit-streamer.mjs http://localhost:5421/ [1440x900,1280x720]
//
// States are set by hand through window.streamer (getState, act, refresh, toast). A log or a ticker that is cut on
// purpose, such as chat's log or the pinned stream title, marks itself with data-nofit and is skipped. Every position
// below is in stage pixels (the 1440x900 board): the checks map the page's boxes onto the board first.
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5421/'
const SIZES = (process.argv[3] ?? '1280x720,1440x900,1920x1080').split(',').map((s) => s.split('x').map(Number))
// FIT_SKIP=sizes leaves out the two longest walks (every pane kind at every size, the empty frame at every size), for a
// quick look while building; a full run checks everything.
const SKIP = new Set((process.env.FIT_SKIP ?? '').split(','))
const URL_PART = `${base}?game=streamer&only=ui-live&fixture=lateRun&panes=all&seed=7`
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
const problems = []
const errors = []

// The desk's geometry (look.md section 2; sim/systems/desk/tuning.ts GRID_PX).
const COLS = 12
const ROWS = 8
const MIN = { chat: [2, 3], gacha: [3, 3], deadwatch: [4, 3], terminal: [3, 2], roblox: [4, 3], inbox: [4, 4], facecam: [2, 2] }
const PANE_OF = { chat: 'chat', gacha: 'gacha', deadwatch: 'deadwatch', terminal: 'term:1', roblox: 'roblox', inbox: 'inbox', facecam: 'facecam' }
const ALL_PANES = ['chat', 'gacha', 'deadwatch', 'roblox', 'inbox', 'facecam', 'term:1', 'term:2', 'term:3', 'term:4']

for (const [W, H] of SIZES) {
  const at = `${W}x${H}`
  const page = await browser.newPage({ viewport: { width: W, height: H } })
  // A page error names the last state checked before it, so it can be found again.
  let lastState = 'loading'
  page.on('pageerror', (e) => errors.push(`${at} after "${lastState}": ${e}`))
  await page.goto(URL_PART)
  // The late-run fixture plays nine days before it draws: slow on a busy machine.
  await page.waitForFunction(() => window.streamer && document.querySelector('.sm-desk'), null, { timeout: 90000 })
  // Windows glide into place; a check wants where they land, not the way there.
  await page.addStyleTag({ content: '.sm-win-slot, .sm-win-slot > .sm-win, .sm-interest-bar > i, .sm-say-air { transition: none !important } .sm-toast, .sm-alert, .sm-hint { animation: none !important }' })
  await page.evaluate(() => document.fonts.ready)

  /** Re-render after a change by hand, and wait for the frame that shows it. */
  const settle = () => page.evaluate(() => new Promise((r) => (window.streamer.refresh(), requestAnimationFrame(() => requestAnimationFrame(r)))))

  /** A point on the board, in the page's pixels: where the mouse must go. */
  const toPage = (x, y) =>
    page.evaluate(([x, y]) => {
      const R = document.querySelector('.sm-root').getBoundingClientRect()
      const k = R.width / 1440
      return [R.left + x * k, R.top + y * k]
    }, [x, y])

  /** Replace the desk: `layout` is [{ tabs, rect: [c, r, w, h], min? }], everything else minimized. */
  function setDesk(frame, layout, day) {
    return page.evaluate(
      ({ frame, layout, all, day }) => {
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
        const up =
          windows.find((w, i) => layout[i]?.focus) ?? windows.find((w) => !w.minimized && w.active !== 'facecam') ?? windows.find((w) => !w.minimized)
        d.focus = up.active
        s.clock.day = day ?? 9
      },
      { frame, layout, all: ALL_PANES, day },
    )
  }

  /** Everything wrong on the screen now, as short lines. Boxes are mapped onto the 1440x900 board first. */
  const look = () =>
    page.evaluate(() => {
      const out = []
      const root = document.querySelector('.sm-root')
      const R = root.getBoundingClientRect()
      const k = R.width / 1440
      const board = (r) => ({ left: (r.left - R.left) / k, right: (r.right - R.left) / k, top: (r.top - R.top) / k, bottom: (r.bottom - R.top) / k, width: r.width / k, height: r.height / k })
      const box = (el) => board(el.getBoundingClientRect())
      const meets = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
      const name = (el) => {
        const w = el.closest('[data-pane]')
        const cell = el.closest('[data-cell]')
        return w ? `window ${w.dataset.pane}` : cell ? `bar ${cell.dataset.cell}` : el.className || el.tagName
      }

      // Text: inside every box that clips it, and inside its own window, bar cell, toast, tag or hint.
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement
        if (!n.textContent.trim() || el.closest('[data-nofit]')) continue
        const range = document.createRange()
        range.selectNodeContents(n)
        const rects = [...range.getClientRects()].filter((r) => r.width > 0).map(board)
        if (!rects.length) continue
        const t = { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) }
        for (let a = el; a && a !== root; a = a.parentElement) {
          const cs = getComputedStyle(a)
          const own = a.matches('.sm-win-slot, [data-cell], .sm-toast, .sm-frame-tag, [data-hint]')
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
        // The facecam is drawn below a title bar along its top (play-w3d), by at most the bar and a gap. Below a
        // terminal's bar it starts under the header row too and keeps its height, its bottom moving down into the log
        // as far as the terminal's foot (verify-tidyui-w3f); the fit, older than that, called it off its cells. Over a
        // game's play it is drawn smaller, in a corner of that box (play3, desk/camFit.ts).
        let face = want
        if (w.active === 'facecam' && b.top > want.top + 1) {
          const terms = s.desk.windows
            .filter((o) => !o.minimized && o.active.startsWith('term:'))
            .map((o) => px(o.rect))
            .filter((t) => t.top >= want.top && t.top < want.top + 32 && t.left < want.right && want.left < t.right)
          const head = terms.length ? 28 : 0
          const bottom = head ? Math.min(want.bottom + head, ...terms.map((t) => t.bottom)) : want.bottom
          if (b.top <= want.top + 37 + head) face = { ...want, top: b.top, bottom }
        }
        const corner = w.active === 'facecam' && b.left >= face.left - 1 && b.right <= face.right + 1 && b.bottom <= face.bottom + 1 && Math.abs(b.top - face.top) <= 1 && (Math.abs(b.left - face.left) <= 1 || Math.abs(b.right - face.right) <= 1)
        // When no box in its corner leaves the game clear, it slides off the play, still inside the frame on air
        // (camFit slide, verify-desk-w3k-r1); whether that spot is clear the cam states below check.
        const fr = px(s.desk.frame)
        const slid = w.active === 'facecam' && !corner && b.left >= fr.left - 1 && b.right <= fr.right + 1 && b.top >= fr.top - 1 && b.bottom <= fr.bottom + 1
        if (!corner && !slid && ['left', 'top', 'right', 'bottom'].some((k) => Math.abs(b[k] - face[k]) > 1)) out.push(`window ${w.active}: off its cells`)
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
      // The waiting chip gives way before the build meter's name, by a single pixel too (verify-day1-w3h-r1: "Basepl…").
      const stage = root.querySelector('.sm-build .sm-bar-stage')
      if (root.querySelector('[data-cell="waits"]') && stage && stage.scrollWidth > stage.clientWidth)
        out.push(`bar: the waiting chip cuts the build meter's name "${stage.textContent}"`)
      // The meter's bar gives way before its stamp count (project.css), and the chip before the bar.
      const meter = root.querySelector('.sm-build .sm-build-bar')
      if (root.querySelector('[data-cell="waits"]') && meter && meter.offsetWidth < parseFloat(getComputedStyle(meter).maxWidth))
        out.push(`bar: the waiting chip squeezes the build meter's bar to ${meter.offsetWidth} px`)

      // The empty frame's words are not hidden behind the facecam in its corner (at its corner size: a facecam the
      // player made big is meant to cover the frame).
      const cam = document.querySelector('[data-pane="facecam"]')
      const corner = cam && box(cam).width < 240 && box(cam).height < 210
      for (const el of corner ? root.querySelectorAll('[data-frame-empty] h1, [data-frame-empty] p') : []) {
        const words = document.createRange()
        words.selectNodeContents(el)
        if ([...words.getClientRects()].map(board).some((line) => meets(line, box(cam)))) out.push(`empty frame: the facecam covers "${el.textContent.slice(0, 20)}"`)
      }

      // A terminal's prompt shows its tail cut at its last line on purpose (data-nofit), but the next letter to type is
      // always above the cut.
      for (const w of root.querySelectorAll('[data-window]')) {
        const text = w.querySelector('.tm-text')
        const next = text?.querySelector('.tm-next')
        if (next && box(next).bottom > box(text).bottom + 0.5) out.push(`window ${w.dataset.pane}: the next letter of the prompt is cut off`)
      }

      // The facecam's tag and meter stay apart, inside it.
      for (const cam of root.querySelectorAll('.sm-facecam')) {
        const tag = cam.querySelector('.sm-face-tag')
        const meter = cam.querySelector('.sm-face-meter')
        if (tag && meter && meets(box(tag), box(meter))) out.push('facecam: its tag covers its meter')
      }

      // Private toasts and the keys hint: never in the frame, where viewers see them. Toasts never over the Say box,
      // and on the desk, or over the top bar when the frame leaves no room; in the bar they leave interest, money, the
      // Fast chip, the build's meter and the clock readable (verify-polish-w3e-r3).
      const frame = document.querySelector('[data-frame]')
      const fr = frame && box(frame)
      const inner = fr && { left: fr.left + 4, top: fr.top + 4, right: fr.right - 4, bottom: fr.bottom - 4 }
      const offDesk = (b) => b.left < 15.5 || b.right > 1424.5 || b.top < 59.5 || b.bottom > 884.5
      for (const t of root.querySelectorAll('.sm-toast')) {
        const b = box(t)
        const label = `toast "${t.textContent.slice(0, 30)}"`
        if (inner && meets(b, inner)) out.push(`${label}: inside the frame, where viewers see it`)
        for (const say of root.querySelectorAll('[data-say]')) if (meets(b, box(say))) out.push(`${label}: covers the Say box`)
        if (t.closest('[data-toasts="bar"]')) {
          if (b.top < 0 || b.bottom > 44) out.push(`${label}: leaves the top bar`)
          for (const c of root.querySelectorAll('[data-cell="interest"], [data-cell="money"], [data-cell="fast"], [data-cell="build"], [data-cell="clock"]')) if (meets(b, box(c))) out.push(`${label}: covers the bar's ${c.dataset.cell}`)
        } else if (offDesk(b)) out.push(`${label}: off the desk`)
        // On the desk outside a pane's own flow they lie where no window is (verify-polish-w3e-r2).
        if (!t.closest('[data-toasts="bar"], .in-pane'))
          for (const w of root.querySelectorAll('[data-window]')) if (meets(b, box(w))) out.push(`${label}: covers ${w.dataset.pane}`)
      }
      // The hint may sit in the empty frame under its words (play-w3d: beside the frame it hid the terminal's log), and
      // nowhere else in the frame; it never lies over a window.
      for (const h of root.querySelectorAll('[data-hint]')) {
        const b = box(h)
        const inWords = h.closest('[data-frame-empty]')
        if (!inWords && inner && meets(b, { ...inner, left: inner.left - 4, right: inner.right + 4 })) out.push('keys hint: inside the frame, where viewers see it')
        if (offDesk(b)) out.push('keys hint: off the desk')
        for (const w of root.querySelectorAll('[data-window]')) if (!inWords && meets(b, box(w))) out.push(`keys hint: over ${w.dataset.pane}`)
        // Each key cap clears its line's words and the other caps (verify-teach-w3g-r3b: "Alt ←" ran over "Code"), and a
        // card that touches no side of the frame draws no notch (play-first10: a dark wedge over the first cap).
        for (const line of h.querySelectorAll('.sm-hint-line')) {
          const caps = [...line.querySelectorAll('kbd')]
          const words = line.querySelector('.w')
          for (const [i, k] of caps.entries()) {
            if (words && meets(box(k), box(words))) out.push(`keys hint: cap "${k.textContent}" over "${words.textContent}"`)
            for (const o of caps.slice(i + 1)) if (meets(box(k), box(o))) out.push(`keys hint: cap "${k.textContent}" over "${o.textContent}"`)
          }
        }
        const notch = getComputedStyle(h, '::before')
        if (!h.matches('.left, .right') && notch.content !== 'none' && notch.display !== 'none') out.push('keys hint: a notch with no side to point at')
      }

      // play3: the frame's top-edge hint lay over the facecam's title bar. It goes beside the cam, or below it; over the
      // cam's picture only when the cam is as tall as the frame and leaves no room below.
      const airHint = root.querySelector('[data-air-hint]')
      const camWin = root.querySelector('[data-pane="facecam"]')
      if (airHint && camWin) {
        const hint = box(airHint)
        const cam = box(camWin)
        if (meets(hint, box(camWin.querySelector('.sm-win-bar')))) out.push('the frame\'s hint lies over the facecam\'s title bar')
        else if (meets(hint, cam) && cam.bottom + 34 < box(root.querySelector('[data-frame]')).bottom)
          out.push('the frame\'s hint lies over the facecam, with room below it')
      }
      // play3: a wrong turn's card and a red $0.00 lay over a terminal's log lines.
      for (const w of root.querySelectorAll('[data-window]'))
        for (const c of w.querySelectorAll('.tm-card, .tm-flash'))
          for (const l of w.querySelectorAll('.tm-l'))
            if (box(l).bottom > box(l.closest('.tm-log')).top + 0.5 && meets(box(c), box(l))) out.push(`window ${w.dataset.pane}: "${c.textContent.slice(0, 20)}" lies over a log line`)
      // play3: the face key's word ("WE ARE SO BACK") lay over the Say line's typed words.
      for (const sh of root.querySelectorAll('[data-say-shout]')) {
        const words = document.createRange()
        words.selectNodeContents(sh.closest('[data-say]').querySelector('.sm-say-line'))
        if ([...words.getClientRects()].map(board).some((r) => r.width > 0 && meets(r, box(sh)))) out.push(`the Say box's "${sh.textContent}" lies over its line`)
      }

      // Each face the screen uses has loaded (a face nothing uses yet, like the mono before the terminals, loads later).
      const loaded = (family) => [...document.fonts].some((f) => f.family === family && f.status === 'loaded')
      const used = (family) => [...root.querySelectorAll('*')].some((el) => getComputedStyle(el).fontFamily.startsWith(`"${family}"`) && el.textContent.trim())
      for (const family of ['Archivo Variable', 'Martian Mono Variable']) if (used(family) && !loaded(family)) out.push(`fonts: ${family} is used but not loaded`)
      return out
    })

  async function check(state) {
    lastState = state
    await settle()
    for (const p of await look()) problems.push({ at, state, problem: p })
  }

  // ---------- the four layouts, on day 1 (the keys hint is up) and later ----------
  for (const day of [1, 9])
    for (const slot of [0, 1, 2, 3]) {
      await page.evaluate(({ slot, day }) => {
        window.streamer.getState().clock.day = day
        window.streamer.act({ type: 'desk/preset', slot })
      }, { slot, day })
      await check(`layout ${slot + 1}, day ${day}`)
      // The hint is there in day 1's empty frame, looked for before a layout puts a game and a terminal on air: with
      // both lines ticked it goes for good 2.6 s later (KeysHint DONE_MS), so a look after the other layouts found it
      // or not by how long they took (verify-day1-w3h-r2: missing on a busy machine).
      if (day === 1 && slot === 0 && !(await page.evaluate(() => !!document.querySelector('[data-hint]'))))
        problems.push({ at, state: 'layout 1, day 1', problem: 'no keys hint in the empty frame' })
    }
  // ---------- the facecam never over the play ----------
  // play3: it lay over Deadwatch's gang and HUD, a playtest's course, Gacha Gamblor's banner and a full-frame
  // terminal's log. Every layout key, and Alt+Enter on each window (Deadwatch in every zone too), then the window under
  // the cam.
  /** What of the play under the cam it hides, as short lines (desk/camFit.ts has the games' play). */
  const underCamProblems = () =>
    page.evaluate(async () => {
      const fit = await import('/src/streamer/ui/desk/camFit.ts')
      const out = []
      const R = document.querySelector('.sm-root').getBoundingClientRect()
      const k = R.width / 1440
      const board = (r) => ({ x: (r.left - R.left) / k, y: (r.top - R.top) / k, width: r.width / k, height: r.height / k })
      const meets = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5
      const camEl = document.querySelector('[data-pane="facecam"]')
      if (!camEl) return out
      const cam = board(camEl.getBoundingClientRect())
      const s = window.streamer.getState()
      const face = s.desk.windows.find((w) => w.tabs[0] === 'facecam')
      if (face.rect.w === s.desk.frame.w && face.rect.h === s.desk.frame.h) return out // filling the frame is the point
      const under = fit.underCam(s.desk, face)
      if (!under) return out
      const body = board(document.querySelector(`[data-window="${under.id}"] .sm-win-body`).getBoundingClientRect())
      if (!meets(cam, body)) return out
      const local = { ...cam, x: cam.x - body.x, y: cam.y - body.y }
      const kind = under.active.startsWith('term:') ? 'terminal' : under.active
      if (kind === 'deadwatch' && fit.deadwatchKeep(body.width, body.height).some((b) => meets(b, local))) out.push('the facecam hides Deadwatch\'s gang or HUD')
      if (kind === 'roblox' && local.y + local.height > body.height * fit.ROBLOX_SKY + 0.5) out.push(`the facecam reaches ${Math.round(((local.y + local.height) / body.height) * 100)}% down the playtest, below its sky`)
      if (kind === 'gacha') {
        for (const el of document.querySelectorAll(`[data-window="${under.id}"] .gg-head *`)) {
          const words = document.createRange()
          words.selectNodeContents(el)
          if (el.childElementCount === 0 && [...words.getClientRects()].map(board).some((r) => r.width > 0 && meets(r, cam))) out.push(`the facecam hides Gacha Gamblor's banner "${el.textContent.slice(0, 20)}"`)
        }
        const mid = body.x + body.width / 2
        if (meets(cam, { x: mid - body.width * fit.GACHA_DROP, y: body.y, width: 2 * body.width * fit.GACHA_DROP, height: body.height })) out.push("the facecam hides Gacha Gamblor's drop")
      }
      if (kind === 'terminal') {
        for (const l of document.querySelectorAll(`[data-window="${under.id}"] .tm-l`)) {
          const b = board(l.getBoundingClientRect())
          const log = board(l.closest('.tm-log').getBoundingClientRect())
          if (b.y >= log.y - 0.5 && meets(b, cam)) out.push(`the facecam hides a log line: "${l.textContent.slice(0, 30)}"`)
        }
        // verify-desk-w3k-r1: the log started under the cam across its whole width, the room beside the cam empty. It
        // flows around the cam now (terminal body.tsx useUnderCam).
        const log = board(document.querySelector(`[data-window="${under.id}"] .tm-log`).getBoundingClientRect())
        if (log.width > cam.width + 120 && log.y >= cam.y + cam.height - 1) out.push('the log starts under the facecam, the room beside it empty')
      }
      return out
    })
  const CAM_STATES = [
    ...[0, 1, 2, 3].map((slot) => ({ name: `layout ${slot + 1}`, acts: [{ type: 'desk/preset', slot }] })),
    ...['deadwatch', 'roblox', 'gacha', 'term:1', 'chat', 'inbox'].map((pane) => ({ name: `Alt+Enter on ${pane}`, acts: [{ type: 'desk/preset', slot: 0 }, { type: 'desk/air', pane, zone: 'fill' }] })),
    ...['left', 'right', 'top', 'bottom', 'tl', 'tr', 'bl', 'br'].map((zone) => ({ name: `Deadwatch at ${zone}`, acts: [{ type: 'desk/preset', slot: 0 }, { type: 'desk/air', pane: 'term:1', zone: 'fill' }, { type: 'desk/air', pane: 'deadwatch', zone }] })),
    ...['top', 'left', 'tr'].map((zone) => ({ name: `the playtest at ${zone}`, acts: [{ type: 'desk/preset', slot: 0 }, { type: 'desk/air', pane: 'term:1', zone: 'fill' }, { type: 'desk/air', pane: 'roblox', zone }] })),
    ...['top', 'right'].map((zone) => ({ name: `claude 1 at ${zone}`, acts: [{ type: 'desk/preset', slot: 0 }, { type: 'desk/air', pane: 'gacha', zone: 'fill' }, { type: 'desk/air', pane: 'term:1', zone }] })),
    // verify-desk-w3k-r1: moved by the player over a full-frame Deadwatch, the cam lay over the score, the health, the
    // cylinder or the gang. Window -1 is the facecam's.
    ...[[0, 0], [0, 6], [4, 6], [2, 3]].map(([c, r]) => ({ name: `the facecam moved to ${c},${r} over Deadwatch filling the frame`, acts: [{ type: 'desk/preset', slot: 0 }, { type: 'desk/air', pane: 'deadwatch', zone: 'fill' }, { type: 'desk/place', window: -1, rect: { c, r, w: 2, h: 2 } }] })),
  ]
  await page.evaluate(() => (window.streamer.getState().clock.day = 9))
  // A call-out in the facecam's bubble all along, its longest line (verify-desk-w3k-r1: in the cam shrunk beside Gacha
  // Gamblor's drop the bubble took four lines and hid the face). It keeps above the eyes, 40% down the picture.
  await page.evaluate(() => {
    const s = window.streamer.getState()
    for (let i = 0; i < 4; i++) s.outbox.push({ type: 'stream/calledOut', game: 'gacha', until: s.clock.sec + 1e6 })
  })
  const bubbleProblems = () =>
    page.evaluate(() => {
      const out = []
      for (const cam of document.querySelectorAll('.sm-facecam')) {
        const says = cam.querySelector('[data-callout]')
        if (!says) continue
        const c = cam.getBoundingClientRect()
        const b = says.getBoundingClientRect()
        const down = (b.bottom - c.top) / c.height
        if (down > 0.4) out.push(`the facecam's bubble "${says.textContent.slice(0, 20)}" reaches ${Math.round(down * 100)}% down its ${Math.round(c.width)}x${Math.round(c.height)} picture, over the face`)
      }
      return out
    })
  for (const st of CAM_STATES) {
    await page.evaluate((acts) => {
      const face = () => window.streamer.getState().desk.windows.find((w) => w.tabs[0] === 'facecam').id
      for (const a of acts) window.streamer.act(a.window === -1 ? { ...a, window: face() } : a)
    }, st.acts)
    await settle()
    for (const p of await underCamProblems()) problems.push({ at, state: `the facecam over the play: ${st.name}`, problem: p })
    for (const p of await bubbleProblems()) problems.push({ at, state: `the facecam over the play: ${st.name}`, problem: p })
    await check(`the facecam over the play: ${st.name}`)
  }
  if (!(await page.evaluate(() => !!document.querySelector('[data-callout]'))))
    problems.push({ at, state: 'the facecam over the play', problem: 'no call-out bubble shown' })
  await page.evaluate(() => {
    const s = window.streamer.getState()
    s.outbox.push({ type: 'stream/calledOut', game: 'gacha', until: -1 })
  })

  // ---------- what pops up over the play: a terminal's flash, the face key's word, day 1's lesson ----------
  // play3: a red $0.00 over a terminal's log; "WE ARE SO BACK" over the Say line's typed words; the day-1 checklist
  // floating between the windows all day.
  await page.evaluate(() => {
    const s = window.streamer.getState()
    window.streamer.act({ type: 'desk/preset', slot: 0 })
    window.streamer.act({ type: 'desk/air', pane: 'term:1', zone: 'fill' })
    s.outbox.push({ type: 'agents/moment', kind: 'broke', term: 1 })
  })
  await check('a moment flashed in a terminal filling the frame')
  if (!(await page.evaluate(() => !!document.querySelector('.tm-flash')))) problems.push({ at, state: 'a moment flashed', problem: 'no flash shown' })
  await page.evaluate(() => {
    const s = window.streamer.getState()
    window.streamer.act({ type: 'desk/focus', pane: 'chat' })
    s.senses.say.chars = 24
    s.outbox.push({ type: 'stream/gesture', via: 'keys', valence: 1 })
  })
  await check("the face key's word, a Say line half typed")
  if (!(await page.evaluate(() => !!document.querySelector('[data-say-shout]')))) problems.push({ at, state: "the face key's word", problem: 'no word shown' })
  await page.evaluate(() => {
    const s = window.streamer.getState()
    s.senses.say.chars = 0
    s.clock.day = 1
    window.streamer.act({ type: 'desk/preset', slot: 0 })
    window.streamer.act({ type: 'desk/air', pane: 'gacha', zone: 'fill' })
  })
  await settle()
  await page.evaluate(() => (window.streamer.getState().clock.sec += 120))
  await settle()
  if (await page.evaluate(() => !!document.querySelector('[data-hint]:not(.in-frame)')))
    problems.push({ at, state: 'day 1, Gacha Gamblor on air for two minutes', problem: 'the keys hint still floats beside the frame' })

  await page.evaluate(() => (window.streamer.getState().clock.day = 1))
  await page.evaluate(() => window.streamer.act({ type: 'desk/preset', slot: 0 }))
  await settle()

  // ---------- a layout picked on a run without every pane it names ----------
  // verify-desk-w3k-r1: layout 3 on a new run (no game window before the first build, one terminal) went live with the
  // frame's top five rows empty and a 350 px band between the frame and chat. The layout's key, pressed as a player
  // presses it, on a desk without those panes.
  const MISSING = [
    ['layout 3 before the first build, one terminal', ['roblox', 'term:2', 'term:3', 'term:4'], 3],
    ['layout 3 with the game window, one terminal', ['term:2', 'term:3', 'term:4'], 3],
    ['layout 3 with the game window, two terminals', ['term:3', 'term:4'], 3],
    ['layout 4, one terminal', ['term:2', 'term:3', 'term:4'], 4],
  ]
  for (const [name, gone, n] of MISSING) {
    // The Start layout's desk, then the panes this run does not have taken off it.
    await setDesk([0, 0, 6, 8], [
      { tabs: ['term:1'], rect: [6, 0, 3, 4], focus: true },
      { tabs: ['gacha'], rect: [6, 4, 3, 4] },
      { tabs: ['chat'], rect: [9, 0, 3, 8] },
      { tabs: ['facecam'], rect: [4, 0, 2, 2] },
    ])
    await page.evaluate((gone) => {
      const d = window.streamer.getState().desk
      d.windows = d.windows.filter((w) => !w.tabs.some((p) => gone.includes(p)))
    }, gone)
    await settle()
    await page.keyboard.down('Alt')
    await page.keyboard.down('Shift')
    await page.keyboard.press(`Digit${n}`)
    await page.keyboard.up('Shift')
    await page.keyboard.up('Alt')
    await settle()
    const holes = await page.evaluate(() => {
      const d = window.streamer.getState().desk
      const shown = d.windows.filter((w) => !w.minimized)
      const at = (w, c, r) => c >= w.rect.c && c < w.rect.c + w.rect.w && r >= w.rect.r && r < w.rect.r + w.rect.h
      let empty = 0
      for (let r = d.frame.r; r < d.frame.r + d.frame.h; r++)
        for (let c = d.frame.c; c < d.frame.c + d.frame.w; c++) if (!shown.some((w) => w.tabs[0] !== 'facecam' && at(w, c, r))) empty++
      const cols = [...Array(12).keys()].filter((c) => !shown.some((w) => c >= w.rect.c && c < w.rect.c + w.rect.w))
      return { empty, cols, frame: d.frame.w }
    })
    if (holes.empty > 0) problems.push({ at, state: name, problem: `${holes.empty} cells of the ${holes.frame}-column frame show nothing` })
    if (holes.cols.length > 0) problems.push({ at, state: name, problem: `desk columns ${holes.cols.join(', ')} are empty` })
    await check(name)
  }

  // ---------- crowded and expert desks, the whole frame or most of it on air ----------
  const CROWDED = {
    'every pane at its smallest': [[0, 0, 12, 8], [
      { tabs: ['term:1'], rect: [0, 0, 3, 2] },
      { tabs: ['term:2'], rect: [3, 0, 3, 2] },
      { tabs: ['term:3'], rect: [6, 0, 3, 2] },
      { tabs: ['term:4'], rect: [9, 0, 3, 2] },
      { tabs: ['gacha'], rect: [0, 2, 3, 3] },
      { tabs: ['deadwatch'], rect: [3, 2, 4, 3] },
      { tabs: ['roblox'], rect: [7, 2, 4, 3] },
      { tabs: ['chat'], rect: [0, 5, 2, 3] },
      { tabs: ['inbox'], rect: [4, 4, 5, 4] },
      { tabs: ['facecam'], rect: [2, 5, 2, 2] },
    ]],
    'one stack of every pane': [[0, 0, 12, 8], [
      { tabs: ['inbox', 'chat', 'gacha', 'deadwatch', 'roblox', 'term:1', 'term:2', 'term:3', 'term:4'], rect: [0, 0, 5, 4] },
      { tabs: ['facecam'], rect: [10, 0, 2, 2] },
    ]],
    'terminals stacked in a 3x2, chat at 2 columns': [[0, 0, 12, 8], [
      { tabs: ['term:1', 'term:2', 'term:3', 'term:4'], rect: [0, 0, 3, 2] },
      { tabs: ['chat', 'inbox'], rect: [3, 0, 5, 4] },
      { tabs: ['gacha'], rect: [0, 2, 3, 3] },
      { tabs: ['deadwatch', 'roblox'], rect: [8, 0, 4, 3] },
      { tabs: ['facecam'], rect: [10, 6, 2, 2] },
    ]],
    // look.md's day 9: a 7-column frame with three sources and the facecam, four terminals in view, narrow chat.
    'expert: three sources on air, four terminals, chat at 2 columns': [[0, 0, 7, 8], [
      { tabs: ['roblox'], rect: [0, 0, 7, 5] },
      { tabs: ['gacha'], rect: [0, 5, 3, 3] },
      { tabs: ['term:1'], rect: [3, 5, 4, 3] },
      { tabs: ['term:2'], rect: [7, 0, 3, 3] },
      { tabs: ['term:3'], rect: [7, 3, 3, 3] },
      { tabs: ['term:4'], rect: [7, 6, 3, 2] },
      { tabs: ['chat'], rect: [10, 0, 2, 8] },
      { tabs: ['facecam'], rect: [5, 0, 2, 2] },
    ]],
    'expert: the inbox open over the terminals, Deadwatch and chat on air': [[0, 0, 6, 8], [
      { tabs: ['deadwatch'], rect: [0, 0, 6, 5] },
      { tabs: ['chat'], rect: [0, 5, 3, 3] },
      { tabs: ['gacha'], rect: [3, 5, 3, 3] },
      { tabs: ['term:1', 'term:2'], rect: [6, 0, 3, 4] },
      { tabs: ['term:3', 'term:4'], rect: [9, 0, 3, 4] },
      { tabs: ['inbox'], rect: [6, 1, 6, 7] },
      { tabs: ['facecam'], rect: [4, 0, 2, 2] },
    ]],
  }
  for (const [name, [frame, layout]] of Object.entries(CROWDED)) {
    await setDesk(frame, layout)
    await check(`crowded: ${name}`)
  }
  // Each terminal at its smallest with most of a long prompt typed: the next letter stays above the prompt's cut.
  await setDesk(...CROWDED['every pane at its smallest'])
  await page.evaluate(() => {
    for (const t of window.streamer.getState().agents.terminals) t.prompt.at = Math.max(0, Math.min(t.prompt.text.length - 1, 70))
  })
  await check('crowded: every pane at its smallest, prompts typed deep')

  // ---------- every pane kind at every size it may take, on air ----------
  for (const [kind, [mw, mh]] of SKIP.has('sizes') ? [] : Object.entries(MIN)) {
    for (let w = mw; w <= COLS; w++)
      for (let h = mh; h <= ROWS; h++) {
        await setDesk([0, 0, 12, 8], [{ tabs: [PANE_OF[kind]], rect: [0, 0, w, h] }])
        await check(`${kind} at ${w}x${h}`)
      }
  }

  // ---------- the empty frame at every size, on day 1 (it says the most then) ----------
  for (let w = 4; w <= (SKIP.has('sizes') ? 0 : COLS); w++)
    for (let h = 4; h <= ROWS; h++) {
      await setDesk([0, 0, w, h], [{ tabs: ['facecam'], rect: [w - 2, 0, 2, 2] }], 1)
      await settle()
      const said = await page.evaluate(() => !!document.querySelector('[data-frame-empty] h1'))
      if (!said) problems.push({ at, state: `empty frame ${w}x${h}`, problem: 'does not say "This is streaming."' })
      await check(`empty frame ${w}x${h}`)
    }

  // ---------- the top bar's longest values ----------
  const BAR = {
    // Days run on past the old season's 20 (user, 2026-12-19: "let's not have a time limit or fail state"): the bar holds
    // a three-digit day.
    'the most viewers and money': { viewers: 374_999, balance: 9_999_999, rate: { in: 1999, out: 0 }, interest: 100, day: 120, sec: 359 },
    'broke soon, with gifted credit': { viewers: 99_999, balance: 20_000, rate: { in: 12, out: 420 }, credit: 250_000, interest: 64, day: 12, sec: 200 },
    // Every terminal waiting on you too: the bar's waiting chip shows where there is room, and on the fullest bar gives
    // way before the build meter (build-day1-w3h).
    // Day 1's bar, a terminal asking: its key and as many of its words as fit, the build's name whole (verify-day1-w3h-r1).
    'day 1, a terminal asking': { viewers: 60, balance: 3_010, rate: { in: 14, out: 0 }, interest: 34, day: 1, sec: 120, waits: 'shown' },
    'chat leaving': { viewers: 8_000, balance: 0, rate: { in: 0, out: 0 }, interest: 0, deadSec: 3, day: 9, sec: 61, waits: 'shown' },
    // play3: on the fullest bar the chip went, Allow and all; the layouts step aside for it instead.
    'the most of everything at once': { viewers: 374_999, balance: 9_999_999, rate: { in: 1999, out: 1998 }, credit: 999_999, interest: 0, deadSec: 1, silenceLoss: 99_999, day: 120, sec: 359, waits: 'shown' },
    // A long silence late in a run, with a guest's gifted credit: the fans figure must leave the project meter's stamp
    // count whole, not "✓…" (verify-silence-w3c-r1).
    'fans leaving late in a run, with gifted credit': { viewers: 88_400, balance: 31_250, rate: { in: 260, out: 900 }, credit: 15_000, interest: 30, silenceLoss: 10_640, day: 45, sec: 180 },
  }
  await setDesk([0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }])
  for (const [name, v] of Object.entries(BAR)) {
    await page.evaluate((v) => {
      const s = window.streamer.getState()
      Object.assign(s.audience, { viewers: v.viewers, interest: v.interest, deadSec: v.deadSec ?? 0, silenceLoss: v.silenceLoss ?? 0 })
      Object.assign(s.money, { balance: v.balance, rate: v.rate, credit: v.credit ?? 0 })
      Object.assign(s.clock, { day: v.day, sec: v.sec })
      Object.assign(s.audience.inputs, { progress: 0.99, tier: 5 })
      s.senses.config = { mic: 'level', camera: true }
      // An idle terminal that asked its question waits on you (ui/live/Waiting.tsx).
      for (const t of v.waits ? s.agents.terminals : [])
        if (!t.job) Object.assign(t, { auto: false, idleSec: 60, prompt: { ...t.prompt, at: 0 }, lines: [...t.lines, { text: 'Should I proceed?', kind: 'ask' }] })
    }, v)
    await check(`top bar: ${name}, nine windows minimized`)
    if (v.waits === 'shown' && !(await page.evaluate(() => !!document.querySelector('[data-cell="waits"]'))))
      problems.push({ at, state: `top bar: ${name}`, problem: 'no waiting chip for terminals that asked' })
    // verify-day1-w3h-r3: a bare "Alt 4" with no word said nothing of what waited.
    if (await page.evaluate(() => [...document.querySelectorAll('[data-cell="waits"] [data-wait]')].some((c) => !c.querySelector('[data-words]'))))
      problems.push({ at, state: `top bar: ${name}`, problem: 'a waiting chip shows its key with no word' })
    // verify-desk-w3k-r1: a second and third terminal waiting read "+2", their keys and seconds only in its title.
    for (const p of await page.evaluate(() => {
      const s = window.streamer.getState()
      const asked = s.agents.terminals.filter((t) => !t.job && t.lines.at(-1)?.kind === 'ask' && t.prompt.at === 0).length
      const chips = [...document.querySelectorAll('[data-cell="waits"] .sm-wait')]
      const out = chips.filter((c) => !c.dataset.wait || !c.querySelector('kbd, .sm-key')).map((c) => `"${c.textContent.trim()}" on the bar waits with no key of its own`)
      const terms = chips.filter((c) => c.dataset.wait === 'question').reduce((n, c) => n + c.querySelectorAll('kbd').length, 0)
      if (terms < asked) out.push(`${asked} terminals ask, ${terms} have a key on the bar`)
      return out
    }))
      problems.push({ at, state: `top bar: ${name}`, problem: p })
    // The why line under the needle (WhyLine.tsx), its two longest: the bar must not move when it shows, and the line
    // must stop before what follows the cell (verify-day1-w3h-r2: the bar shifted 6-7 px each time it showed).
    for (const p of await page.evaluate(() => {
      const cell = document.querySelector('[data-cell="interest"]')
      const out = []
      // A line the game shows now steps aside while the drawn ones are measured, then comes back as it was.
      const had = cell.classList.contains('why')
      const real = [...cell.querySelectorAll('.sm-why')]
      for (const r of real) r.style.display = 'none'
      cell.classList.remove('why')
      for (const [words, keys, fix] of [
        ['Gacha Gamblor idle while you type', ['Alt ↵'], 'code on stream'],
        ['Last Exit (beta) would hold chat better', ['Alt 8'], 'on stream'],
        // Broke or near 0, the line names Deadwatch (WhyLine.tsx wayBack).
        ['Chat is nearly gone', ['Alt 3'], 'Deadwatch is free'],
      ]) {
        const plain = cell.getBoundingClientRect().right
        cell.classList.add('why')
        const el = document.createElement('span')
        el.className = 'sm-why'
        el.innerHTML = `<span class="w">${words}</span>${keys.map((k) => `<kbd class="sm-key">${k}</kbd>`).join('')}<span class="f">${fix}</span>`
        cell.appendChild(el)
        const range = document.createRange()
        range.selectNodeContents(el)
        const end = range.getBoundingClientRect().right
        const next = cell.nextElementSibling?.getBoundingClientRect().left ?? Infinity
        if (Math.abs(cell.getBoundingClientRect().right - plain) > 0.5) out.push(`why line "${words}": the interest cell grows`)
        if (end > next) out.push(`why line "${words}": runs ${Math.round(end - next)} px over what follows the cell`)
        el.remove()
        cell.classList.remove('why')
      }
      for (const r of real) r.style.display = ''
      if (had) cell.classList.add('why')
      return out
    }))
      problems.push({ at, state: `top bar: ${name}`, problem: p })
  }

  // ---------- the frame's bottom-edge tags: one row, over no window ----------
  // verify-desk-w3e-r1: a sponsor's deal and the guest meter wrapped into two rows, and the upper one lay over the
  // terminal's footer and Gacha Gamblor's Spin row, though the windows along that edge make room for one row only.
  const DEALS = [
    { kind: 'onAir', mail: 991, def: 'hypergrip', pays: 4500, source: 'deadwatch', share: 0.5, seconds: 60, betLevel: 0, startBy: 9999, run: 0 },
    { kind: 'adRead', mail: 992, def: 'juicer-energy', pays: 6000, due: 9999, reading: false, progress: 0, interestOnRead: 0, mustLookHappy: false },
  ]
  // The four layouts, and frames of four and five columns with code filling them (play3: a deal's price cut to "$5…"),
  // with one deal, two, and an ad read being talked beside another deal.
  const READING = [DEALS[0], { ...DEALS[1], reading: true, progress: 0.3 }]
  for (const [deals, dealSet] of [[1, DEALS.slice(0, 1)], [2, DEALS], ['a read talked and 1', READING]])
    for (const slot of [0, 1, 2, 3, 4, 5]) {
      await page.evaluate(({ slot, deals }) => {
        const s = window.streamer.getState()
        Object.assign(s.clock, { day: 9, sec: 60 })
        window.streamer.act({ type: 'desk/preset', slot: Math.min(slot, 0) })
        // Something on air in the first layout too, so a window lies along the frame's bottom edge.
        if (slot === 0 || slot > 3) window.streamer.act({ type: 'desk/air', pane: 'term:1', zone: 'fill' })
        if (slot > 0 && slot <= 3) window.streamer.act({ type: 'desk/preset', slot })
        s.inbox.deals = deals
        Object.assign(s.guests, { visit: null, meter: 60 })
      }, { slot, deals: dealSet })
      // Layouts 5 and 6 here: code filling a frame four and five columns wide.
      if (slot > 3) await setDesk([0, 0, slot, 8], [{ tabs: ['facecam'], rect: [slot - 2, 0, 2, 2] }, { tabs: ['term:1'], rect: [0, 0, slot, 8] }], 9)
      await settle()
      const found = await page.evaluate(() => {
        const R = document.querySelector('.sm-root').getBoundingClientRect()
        const out = []
        const tags = [...document.querySelectorAll('.sm-edge-tag')].map((t) => t.getBoundingClientRect())
        if (new Set(tags.map((t) => Math.round(t.top))).size > 1) out.push(`the tags wrap into ${new Set(tags.map((t) => Math.round(t.top))).size} rows`)
        // Every tag whole: a row too narrow folds (CallLayer useFold), and none is cut to a letter.
        for (const el of document.querySelectorAll('.sm-edge-tags .sm-edge-tag, .sm-edge-tags .sm-edge-tag *'))
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') out.push(`a tag's words are cut: "${el.textContent.slice(0, 30)}"`)
        const frame = document.querySelector('[data-frame]').getBoundingClientRect()
        for (const t of tags) {
          if (t.left < frame.left - 0.5 || t.right > frame.right + 0.5) out.push('a tag runs out of the frame')
          for (const w of document.querySelectorAll('[data-window]')) {
            const b = w.querySelector('.sm-win').getBoundingClientRect()
            if (w.dataset.pane !== 'facecam' && t.left < b.right && b.left < t.right && t.top < b.bottom - 0.5 && b.top < t.bottom) out.push(`a tag lies over ${w.dataset.pane}`)
          }
        }
        return tags.length ? out : [`no tags shown (${R.width})`]
      })
      for (const p of found) problems.push({ at, state: `bottom-edge tags: ${deals} deals and the guest meter, layout ${slot + 1}`, problem: p })
      await check(`bottom-edge tags: ${deals} deals and the guest meter, layout ${slot + 1}`)
      // verify-desk-w3e-r2: a row too narrow for its tags cut them to "P"; it folds into one tag instead, whose list
      // opens above the edge with every tag whole, inside the frame.
      const fold = await page.$('[data-tags-fold]')
      if (!fold) continue
      await fold.click()
      await settle()
      const list = await page.evaluate(() => {
        const l = document.querySelector('[data-tags-list]')
        const frame = document.querySelector('[data-frame]').getBoundingClientRect()
        if (!l) return ['the folded tag opens no list']
        const b = l.getBoundingClientRect()
        const out = b.left < frame.left - 0.5 || b.right > frame.right + 0.5 || b.top < frame.top ? ['the open list runs out of the frame'] : []
        // play3: the open list lay over claude 1's prompt line and its Working and Shout row.
        for (const w of document.querySelectorAll('[data-window]')) {
          const r = w.querySelector('.sm-win').getBoundingClientRect()
          if (w.dataset.pane !== 'facecam' && b.left < r.right && r.left < b.right && b.top < r.bottom - 0.5 && r.top < b.bottom - 0.5) out.push(`the open list lies over ${w.dataset.pane}`)
        }
        return out
      })
      for (const p of list) problems.push({ at, state: `bottom-edge tags folded and open: ${deals} deals, layout ${slot + 1}`, problem: p })
      await check(`bottom-edge tags folded and open: ${deals} deals, layout ${slot + 1}`)
      await page.keyboard.press('Escape')
    }
  await page.evaluate(() => {
    const s = window.streamer.getState()
    s.inbox.deals = []
    s.guests.meter = 0
  })

  // ---------- nothing the player must act on hides behind a window ----------
  // play3: "Read the ad" loaded its slogan into a Say box under the open inbox, and the strip folded the read away; an
  // ask that came while the inbox lay over chat came and went unseen.
  const OVER_CHAT = [[0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['term:1'], rect: [0, 4, 6, 4] }, { tabs: ['gacha'], rect: [6, 4, 3, 4] }, { tabs: ['chat'], rect: [9, 0, 3, 8] }, { tabs: ['inbox'], rect: [6, 1, 6, 7], focus: true }]]
  await setDesk(...OVER_CHAT)
  await page.evaluate((deal) => {
    const s = window.streamer.getState()
    Object.assign(s.clock, { day: 9, sec: 60 })
    s.inbox.deals = [deal]
    Object.assign(s.guests, { visit: null, meter: 60 })
  }, DEALS[1])
  await settle()
  const go = await page.evaluate(() => {
    const b = document.querySelector('.sm-edge-tags .sm-deal-go')?.getBoundingClientRect()
    return b ? [b.left + b.width / 2, b.top + b.height / 2] : null
  })
  if (!go) problems.push({ at, state: 'read the ad', problem: "no Read the ad on the frame's edge" })
  else {
    await page.mouse.click(...go)
    await settle()
    for (const p of await page.evaluate(() => {
      const out = []
      const say = document.querySelector('[data-pane="chat"] [data-say]')
      if (!say) return ['no Say box in chat']
      const b = say.getBoundingClientRect()
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
      if (hit?.closest('[data-pane]')?.dataset.pane !== 'chat') out.push(`the Say box is under ${hit?.closest('[data-pane]')?.dataset.pane ?? hit?.className}`)
      if (!say.textContent.includes('JUICER')) out.push(`the Say box does not show the slogan: "${say.textContent.slice(0, 40)}"`)
      const read = document.querySelector('[data-edge-read]')
      if (!read) out.push("the frame's edge does not show the read")
      else if (!/\d:\d\d/.test(read.querySelector('.left')?.textContent ?? '')) out.push("the read on the frame's edge shows no clock")
      return out
    }))
      problems.push({ at, state: 'read the ad, the inbox over chat', problem: p })
    await check('read the ad, the inbox over chat')
  }
  // An ask and a rainbow name in chat with the inbox over it: on the top bar with their keys.
  await setDesk(...OVER_CHAT)
  await page.evaluate(() => {
    const s = window.streamer.getState()
    Object.assign(s.clock, { day: 9, sec: 60 })
    s.inbox.deals = []
    s.chat.asks = [{ id: 99001, kind: 'question', from: 'quietwaffle', hue: 2, text: 'what are you building', keywords: ['build'], replies: ['A game', 'Nothing', 'Ask later'], wrong: null, wants: null, betAt: 0, at: 50, until: 80, talk: 0, answer: 1, miss: 1 }]
    s.chat.rainbow = { id: 99002, viewer: 'v', name: 'neonbagel', say: 'neon bagel', text: 'first time here', at: 50, until: 90, talk: 0 }
  })
  await settle()
  for (const p of await page.evaluate(() => {
    const out = []
    const chip = (kind) => document.querySelector(`[data-cell="waits"] [data-wait="${kind}"]`)
    if (!chip('chat')?.querySelector('kbd')) out.push('no chip with its key for the ask under the inbox')
    if (!chip('rainbow')?.querySelector('kbd')) out.push('no chip with its key for the rainbow name under the inbox')
    return out
  }))
    problems.push({ at, state: 'an ask and a rainbow name under the inbox', problem: p })
  await check('an ask and a rainbow name under the inbox')
  await page.evaluate(() => {
    const s = window.streamer.getState()
    s.chat.asks = []
    s.chat.rainbow = null
  })
  // play3: a click on an ask's reply gave chat the keys, and Deadwatch read idle until Alt 3. The click answers it and
  // the game being played keeps them.
  await setDesk([0, 0, 9, 8], [{ tabs: ['facecam'], rect: [7, 0, 2, 2] }, { tabs: ['deadwatch'], rect: [0, 0, 9, 8], focus: true }, { tabs: ['chat'], rect: [9, 0, 3, 8] }])
  await page.evaluate(() => {
    const s = window.streamer.getState()
    Object.assign(s.clock, { day: 9, sec: 60 })
    s.chat.asks = [{ id: 99003, kind: 'question', from: 'quietwaffle', hue: 2, text: 'what are you building', keywords: ['build'], replies: ['A game', 'Nothing', 'Ask later'], wrong: null, wants: null, betAt: 0, at: 50, until: 80, talk: 0, answer: 1, miss: 1 }]
  })
  await settle()
  {
    const reply = await page.$('.sm-ask-replies li')
    const out = []
    if (!reply) out.push('no reply to click on the ask')
    else {
      await reply.click()
      await settle()
      const after = await page.evaluate(() => {
        const s = window.streamer.getState()
        return { focus: s.desk.focus, open: s.chat.asks.some((a) => a.id === 99003) }
      })
      if (after.open) out.push('the click on a reply did not answer the ask')
      if (after.focus !== 'deadwatch') out.push(`the click on a reply gave the keys to ${after.focus}, not Deadwatch being played`)
    }
    for (const p of out) problems.push({ at, state: 'a click on an ask\'s reply while Deadwatch is played', problem: p })
  }
  // play3: new mail at the top of the list moved the row under the arrows. It waits above the list instead, in the
  // header, while the inbox has the keys; at the inbox's narrowest width with the folders' column too.
  for (const w of [8, 5]) {
    await setDesk([0, 0, 12 - w, 8], [{ tabs: ['facecam'], rect: [10 - w, 0, 2, 2] }, { tabs: ['chat'], rect: [0, 0, 12 - w, 8] }, { tabs: ['inbox'], rect: [12 - w, 0, w, 8], focus: true }])
    const before = await page.evaluate(() => {
      const s = window.streamer.getState()
      const waiting = s.inbox.mail.filter((m) => m.state === 'unread' || m.state === 'read').sort((a, b) => b.id - a.id)
      if (waiting.length < 2) return null
      window.streamer.act({ type: 'inbox/open', id: waiting[1].id })
      return waiting[1].def
    })
    await settle()
    if (!before) {
      problems.push({ at, state: `new mail under the arrows, inbox ${w} wide`, problem: 'fewer than two mails wait' })
      continue
    }
    const rowY = () => page.evaluate(() => document.querySelector('.sm-mail-row.sel')?.getBoundingClientRect().top ?? null)
    const y0 = await rowY()
    await page.evaluate(() => {
      const s = window.streamer.getState()
      const m = s.inbox.mail.find((x) => x.state === 'unread' || x.state === 'read')
      s.inbox.mail.push({ ...structuredClone(m), id: Math.max(...s.inbox.mail.map((x) => x.id)) + 1, state: 'unread' })
    })
    await settle()
    const y1 = await rowY()
    const out = []
    if (y0 === null || y1 === null) out.push('no open row in the list')
    else if (Math.abs(y1 - y0) > 0.5) out.push(`the open row moved ${Math.round(y1 - y0)} px when mail came`)
    if (!(await page.$('[data-held]'))) out.push('nothing says new mail waits above the list')
    for (const p of out) problems.push({ at, state: `new mail under the arrows, inbox ${w} wide`, problem: p })
    await check(`new mail under the arrows, inbox ${w} wide`)
    await page.evaluate(() => window.streamer.getState().inbox.mail.pop())
  }

  // ---------- private toasts, in each of the six places they go, and lower in a strip ----------
  const TOASTS = [
    { title: 'That part of the frame is too small for Gacha Gamblor.', tone: 'bad' },
    { title: 'Sponsor offer: $25,000', detail: 'An energy drink wants one read-out on stream, before 9 PM.', tone: 'info' },
  ]
  const WHERE = {
    chat: [[0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['chat'], rect: [10, 0, 2, 3] }, { tabs: ['term:1'], rect: [6, 0, 3, 4] }]],
    right: [[0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['term:1'], rect: [6, 0, 3, 4] }]],
    // claude 1 low in the left strip: toasts go only where no window is (b78259a), here the strip's top.
    left: [[6, 0, 6, 8], [{ tabs: ['facecam'], rect: [10, 0, 2, 2] }, { tabs: ['chat'], rect: [6, 0, 3, 8] }, { tabs: ['term:1'], rect: [0, 3, 3, 5] }]],
    below: [[0, 0, 12, 5], [{ tabs: ['facecam'], rect: [10, 0, 2, 2] }, { tabs: ['chat'], rect: [0, 0, 3, 5] }, { tabs: ['term:1'], rect: [0, 5, 3, 3] }]],
    // The inbox opened over chat, as Alt+9 opens it on the first layout: in the inbox's own flow. With the keys, as
    // Alt+9 leaves it: without them, over chat, it steps aside (9becb63), and the fit, older than that, saw toasts in chat.
    inbox: [[0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['term:1'], rect: [6, 0, 3, 4] }, { tabs: ['gacha'], rect: [6, 4, 3, 4] }, { tabs: ['chat'], rect: [9, 0, 3, 8] }, { tabs: ['inbox'], rect: [6, 0, 6, 7], focus: true }]],
    bar: [[0, 0, 12, 8], [{ tabs: ['facecam'], rect: [10, 0, 2, 2] }, { tabs: ['chat'], rect: [9, 0, 3, 8] }, { tabs: ['gacha'], rect: [0, 0, 9, 8] }]],
    // verify-tidyui-w3f-r1: the Wide layout with chat filling the frame, two terminals in the top of the strip beside
    // it: under them, not over the top bar. And the strip's two free columns beside three stacked terminals.
    'right, low': [[0, 0, 8, 8], [{ tabs: ['facecam'], rect: [6, 0, 2, 2] }, { tabs: ['chat'], rect: [0, 0, 8, 8] }, { tabs: ['term:1'], rect: [8, 0, 4, 2] }, { tabs: ['term:2'], rect: [8, 2, 4, 2] }]],
    'right, narrow': [[0, 0, 6, 8], [{ tabs: ['facecam'], rect: [4, 0, 2, 2] }, { tabs: ['chat'], rect: [0, 0, 6, 8] }, { tabs: ['term:1'], rect: [6, 0, 4, 3] }, { tabs: ['term:2'], rect: [6, 3, 4, 3] }, { tabs: ['term:3'], rect: [6, 6, 4, 2] }]],
  }
  // The bar's longest values first, so the toast over the bar is checked where the bar has the least room.
  await page.evaluate(() => {
    const s = window.streamer.getState()
    Object.assign(s.money, { balance: 9_999_999, rate: { in: 1999, out: 1998 }, credit: 999_999 })
  })
  for (const [where, [frame, layout]] of Object.entries(WHERE)) {
    await setDesk(frame, layout)
    await page.evaluate((ts) => ts.forEach((t) => window.streamer.toast(t)), TOASTS)
    await settle()
    const shown = await page.evaluate(() => [document.querySelectorAll('.sm-toast').length, document.querySelector('[data-toasts]')?.dataset.toasts])
    // Over the top bar only the newest shows; the older waits under it.
    const want = where === 'bar' ? 1 : 2
    if (shown[0] !== want) problems.push({ at, state: `toasts ${where}`, problem: `${shown[0]} toasts showed, not ${want}` })
    if (shown[1] !== where.split(',')[0]) problems.push({ at, state: `toasts ${where}`, problem: `they went ${shown[1]}` })
    await check(`toasts ${where}`)
  }

  // ---------- what a drag says, never under what it carries ----------
  // The words and outlines that say where a drop lands sit where the pointer is, so the carried window must not cover
  // them (verify-core-r1 found "Add claude 1 as a tab" wholly hidden). With the real mouse, the button held down.
  const DRAGS = [
    { name: 'claude 1 onto chat\'s title', from: ['term:1', 'middle'], to: ['chat', 'tabs'], marks: ['.sm-tab-target', '.sm-tab-target span'] },
    { name: 'Gacha Gamblor into the frame\'s top-left', from: ['gacha', 'left'], to: [76, 90], marks: ['.sm-landing', '[data-landing-say]'] },
    { name: 'Deadwatch refused in the top-left', from: ['deadwatch', 'left'], to: [76, 90], marks: ['[data-landing-say]'], restore: 'deadwatch' },
    // Carried along the top row past chat's title, over the rest of its title bar: placed, never tabbed by accident.
    { name: 'claude 1 along the top row over chat\'s bar', from: ['term:1', 'middle'], to: ['chat', 'right'], marks: ['.sm-ghost'], absent: ['.sm-tab-target'] },
  ]
  /** Where on a window's title bar a drag starts or ends, in the page's pixels. */
  const barPoint = (pane, where) =>
    page.evaluate(
      ({ pane, where }) => {
        const b = document.querySelector(`[data-pane="${pane}"] .sm-win-bar`).getBoundingClientRect()
        const x = { left: b.left + 40, tabs: b.left + 30, right: b.right - 50 }[where] ?? b.left + b.width / 2 - 60
        return [x, b.top + b.height / 2]
      },
      { pane, where },
    )
  await page.evaluate(() => (window.streamer.getState().clock.day = 9))
  for (const drag of DRAGS) {
    await page.evaluate(() => window.streamer.act({ type: 'desk/preset', slot: 0 }))
    if (drag.restore) await page.evaluate((pane) => window.streamer.act({ type: 'desk/restore', pane }), drag.restore)
    await settle()
    const [x0, y0] = await barPoint(...drag.from)
    const [x1, y1] = typeof drag.to[0] === 'number' ? await toPage(...drag.to) : await barPoint(...drag.to)
    await page.mouse.move(x0, y0)
    await page.mouse.down()
    for (let i = 1; i <= 10; i++) await page.mouse.move(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10)
    await settle()
    const found = await page.evaluate(({ marks, absent }) => {
      const out = []
      for (const sel of absent ?? []) if (document.querySelector(sel)) out.push(`${sel}: shown, and must not be`)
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
    }, drag)
    await page.mouse.up()
    for (const p of found) problems.push({ at, state: `dragging ${drag.name}`, problem: p })
  }

  // ---------- a press just beside a corner resizes that window, not its neighbour across the gutter ----------
  // verify-core-r2: corners reached 8 px out, so 3 px outside Gacha's corner took chat's.
  await page.evaluate(() => window.streamer.act({ type: 'desk/preset', slot: 0 }))
  await settle()
  const corners = await page.evaluate(() => {
    const R = document.querySelector('.sm-root').getBoundingClientRect()
    const out = []
    for (const slot of document.querySelectorAll('[data-window]')) {
      const b = slot.getBoundingClientRect()
      for (const [cx, cy, dx, dy] of [[b.left, b.top, -1, -1], [b.right, b.top, 1, -1], [b.left, b.bottom, -1, 1], [b.right, b.bottom, 1, 1]]) {
        // 2 screen pixels out, where the player sees the corner (the handles meet at the gutter's middle, 4 board
        // pixels out: 3.2 screen pixels at 1280x720), on the bar's own row for the top corners, whose handles are short
        // so the bar can be grabbed.
        const x = cx + dx * 2
        const y = cy + (dy < 0 ? 1 : dy * 2)
        if (x < R.left || x > R.right || y < R.top || y > R.bottom) continue
        const hit = document.elementFromPoint(x, y)
        const owner = hit?.closest('[data-window]')
        if (hit?.classList.contains('sm-edge') && owner !== slot) out.push(`${slot.dataset.pane}: beside its ${dy < 0 ? 'top' : 'bottom'}-${dx < 0 ? 'left' : 'right'} corner is ${owner?.dataset.pane}'s handle`)
      }
    }
    return out
  })
  for (const p of corners) problems.push({ at, state: 'corner presses, layout 1', problem: p })
  await page.close()
}

await browser.close()
for (const e of errors) problems.push({ state: 'page error', problem: e })
const seen = new Set()
for (const p of problems) {
  const line = JSON.stringify(p)
  if (!seen.has(line)) console.log(line)
  seen.add(line)
}
console.log(problems.length ? `${problems.length} problems` : `everything fits at ${SIZES.map((s) => s.join('x')).join(', ')}`)
process.exit(problems.length ? 1 : 0)
