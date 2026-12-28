// Does everything on Streamer Mode's live screen fit where it is drawn, at the window sizes players have? In a real
// browser, at five sizes, over the desks a run passes through and every pair the stream can show, it says which text is
// under 12 pixels or cut, what leaves the window, and what lies over chat. It exits 1 if it finds any.
//
//   npx vite --port 5421 &
//   node scripts/fit-streamer.mjs http://localhost:5421/ [1440x900,1280x720]
//
// States are set by hand through window.streamer. What is cut on purpose (chat's feed, the title) is marked data-nofit.
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5421/'
const SIZES = (process.argv[3] ?? '1100x650,1280x720,1440x900,1920x1080,2560x1080').split(',').map((s) => s.split('x').map(Number))
const LEAST = 12

/** `t`: a terminal at work on the stream, `slot` 1 for a half of it and 2 for a third, and your face large with a `light`. */
const CODE = (slot, light) =>
  `act({ type: 'desk/layout', slot: ${slot} }); const t = s.agents.terminals[0]; act({ type: 'desk/focus', pane: 'term:1' }); t.scene = null; t.job = structuredClone(s.agents.terminals.find((x) => x.job).job); Object.assign(t.job.pass, { ask: null, turn: null }); s.lights.on = ${light ? "{ feeling: 'happy', cue: 'oneshot', at: s.clock.sec, until: s.clock.sec + 15, face: 'none', rightSec: 0, judgedSec: 0 }" : 'null'};`
const ASK = `t.job.pass.ask = { at: 0, command: 'Overwrite CarDrive.server.luau (somebody edited it)', risky: false, state: 'asking', waited: 0 }`
const TURN = `t.job.pass.turn = { id: 'car-amphibious', at: 0, state: 'showing', left: 9 }; t.prompt = { ...t.prompt, text: 'NIGHT ONLY. NO SEASONS', kind: 'steer', at: 3 }`

/** Each desk: a fixture, and what is done to its state before a look. */
const DESKS = [
  ['midRun', 'half and half', "act({ type: 'desk/layout', slot: 1 })"],
  ['midRun', 'one thing', "act({ type: 'desk/show', pane: 'deadwatch' }); act({ type: 'desk/air', pane: 'deadwatch', zone: 'fill' })"],
  ['midRun', 'Gacha fills', "act({ type: 'desk/show', pane: 'gacha' }); act({ type: 'desk/air', pane: 'gacha', zone: 'fill' })"],
  ['midRun', 'game and code', "act({ type: 'desk/layout', slot: 2 })"],
  ['midRun', 'Gacha at the right', "act({ type: 'desk/layout', slot: 1 }); act({ type: 'desk/air', pane: 'gacha', zone: 'right' })"],
  ['midRun', 'code alone', "act({ type: 'desk/focus', pane: 'term:1' }); act({ type: 'desk/air', pane: 'term:1', zone: 'fill' })"],
  ['midRun', 'your face', "act({ type: 'desk/layout', slot: 3 })"],
  ['midRun', 'nothing on', "act({ type: 'desk/layout', slot: 0 }); s.desk.air = []; s.desk.faceFills = false"],
  ['midRun', 'mail open', "act({ type: 'desk/layout', slot: 1 }); act({ type: 'desk/focus', pane: 'inbox' })"],
  ['midRun', 'mail on the stream', "act({ type: 'desk/air', pane: 'inbox', zone: 'fill' })"],
  ['midRun', 'chat leaves', "s.audience.interest = 0; s.audience.deadSec = 8"],
  ['agents', 'three terminals', "act({ type: 'desk/show', pane: 'deadwatch' }); act({ type: 'desk/air', pane: 'deadwatch', zone: 'fill' })"],
  ['agents', 'four terminals and mail', "act({ type: 'agents/open' }); act({ type: 'desk/layout', slot: 3 }); act({ type: 'desk/focus', pane: 'inbox' })"],
  ['agents', 'a terminal typed into', "act({ type: 'desk/show', pane: 'gacha' }); act({ type: 'desk/focus', pane: 'term:2' }); for (let i = 0; i < 9; i++) act({ type: 'agents/mash', term: 2, keys: 1 })"],
  ['agents', 'a permission prompt', "act({ type: 'desk/show', pane: 'gacha' }); act({ type: 'desk/air', pane: 'gacha', zone: 'fill' }); const j = s.agents.terminals.find((t) => t.job); for (const t of s.agents.terminals) { t.job = structuredClone(j.job); t.job.pass.turn = null; t.job.pass.ask = { at: 0, command: ['Restart Studio (not responding)', 'Import 41 meshes from Downloads', 'Delete the old road and everything on it'][t.id % 3], risky: false, state: 'asking', waited: 0 } }"],
  ...[[1, 'half'], [2, 'third']].flatMap(([slot, name]) =>
    ['', ' under a light'].flatMap((light) => [
      ['agents', `a permission prompt on a ${name}${light}`, `${CODE(slot, light)} ${ASK}`],
      ['agents', `a wrong turn on a ${name}${light}`, `${CODE(slot, light)} ${TURN}`],
    ]),
  ),
  // The crash with the longest headline, late enough that most of its taunts are said (a tester read them through each other).
  ['crash', 'a crash on the stream', "s.agents.terminals[0].scene = { kind: 'crash', pick: 3, left: 6 }"],
  ['crash', 'a crash on a card', "act({ type: 'desk/show', pane: 'deadwatch' }); act({ type: 'desk/air', pane: 'deadwatch', zone: 'fill' }); s.agents.terminals[0].scene = { kind: 'crash', pick: 3, left: 6 }"],
  ['playtest', 'a playtest', ''],
  ['defeat', 'a light', "act({ type: 'desk/show', pane: 'deadwatch' }); s.lights.on = { feeling: 'angry', cue: 'defeat', at: s.clock.sec, until: s.clock.sec + 15, face: 'none', rightSec: 0, judgedSec: 0 }"],
  ['fresh', 'setting up', ''],
  ['summary', 'the night', ''],
]

/** Run in the page: every visible text that is small or cut, and every part of the desk out of its place. */
function look(least) {
  const out = []
  const W = innerWidth
  const H = innerHeight
  const shown = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const c = getComputedStyle(n)
      if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.1) return false
    }
    return true
  }
  const say = (el, what) => out.push(`${what}: "${el.textContent.trim().slice(0, 40)}" <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}">`)
  const walk = document.createTreeWalker(document.querySelector('.sm-root'), NodeFilter.SHOW_TEXT)
  const seen = new Set()
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement
    if (!walk.currentNode.data.trim() || seen.has(el) || !shown(el)) continue
    seen.add(el)
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    // Transforms count: a pixel is a pixel.
    const px = parseFloat(getComputedStyle(el).fontSize) * (el.offsetWidth > 20 ? r.width / el.offsetWidth : 1)
    if (px < least - 0.3 && !el.closest('.sm-slip')) say(el, `${px.toFixed(1)} px`)
    // What asks on the stream is whole in its place, and clear of your face (a check found the question cut away).
    const asks = el.closest('.tm-card, .tm-whole')
    if (asks) {
      const place = (asks.closest('.tm-log') ?? asks.closest('.sm-part')).getBoundingClientRect()
      if (r.top < place.top - 1 || r.bottom > place.bottom + 1) say(el, 'cut away')
      const face = document.querySelector('.sm-you')?.getBoundingClientRect()
      if (face && r.right > face.left + 0.2 * face.width && r.left < face.right - 0.2 * face.width && r.bottom > face.top + 0.1 * face.height) say(el, 'under your face')
    } else if (el.closest('[data-nofit]')) continue
    if (r.left < -1 || r.right > W + 1 || r.bottom > H + 1) say(el, 'out of the window')
    const clips = getComputedStyle(el)
    if (clips.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1 && clips.textOverflow !== 'ellipsis') say(el, 'cut across')
    if (clips.overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 3) {
      // A text cut to so many lines on purpose shows whole ones.
      const lines = el.clientHeight / parseFloat(clips.lineHeight)
      if (clips.webkitLineClamp === 'none' || Math.abs(lines - Math.round(lines)) > 0.2) say(el, 'cut below')
    }
  }
  const chat = document.querySelector('.sm-chat-col')?.getBoundingClientRect()
  for (const el of document.querySelectorAll('.sm-stream, .sm-row-work, .sm-row-work > *, .sm-place, .sm-tile, .sm-letter, .d1-lesson, .su')) {
    const r = el.getBoundingClientRect()
    if (r.right > W + 1 || r.bottom > H + 1 || r.left < -1) out.push(`out of the window: ${el.className}`)
    if (chat && r.right > chat.left + 1 && r.bottom > chat.top) out.push(`over chat: ${el.className}`)
  }
  // In a card each part ends before the next begins.
  for (const card of document.querySelectorAll('.sm-place, .sm-letter, .tmx-crash-safe')) {
    const boxes = [...card.children].filter((x) => getComputedStyle(x).position === 'static').map((x) => [x, x.getBoundingClientRect()])
    boxes.forEach(([x, r], i) => {
      const next = boxes[i + 1]
      if (next && r.height > 0 && next[1].height > 0 && next[1].top < r.bottom - 2) say(x, 'under what follows it')
      const c = card.getBoundingClientRect()
      if (r.bottom > c.bottom + 1 || r.right > c.right + 1) say(x, 'out of its card')
    })
  }
  const s = document.querySelector('.sm-stream')?.getBoundingClientRect()
  if (s && Math.abs(s.width / s.height - 16 / 9) > 0.01) out.push(`the stream is ${s.width}x${s.height}`)
  // Whole and never a hole: the parts on the stream meet, and end where it ends.
  const parts = [...document.querySelectorAll('.sm-part, .sm-guest')].map((x) => x.getBoundingClientRect()).sort((a, b) => a.left - b.left)
  if (s && parts.length > 0) {
    let x = s.left
    for (const p of parts) {
      if (Math.abs(p.left - x) > 2) out.push(`a hole on the stream at ${Math.round(x - s.left)}`)
      x = p.right
    }
    if (Math.abs(x - s.right) > 2) out.push('a hole at the right of the stream')
  }
  return [...new Set(out)]
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
let bad = 0
for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => (bad++, console.log(`${width}x${height}: ${e}`)))
  let open = ''
  for (const [fixture, name, set] of DESKS) {
    if (open !== fixture) {
      await page.goto(`${base}?game=streamer&fixture=${fixture}&seed=7&voice=fake&speech=fake&camera=fake`)
      await page.waitForFunction(() => window.streamer && document.querySelector('.sm-stream'), null, { timeout: 90000 })
      await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation-duration: 0s !important }' })
      await page.evaluate(() => document.fonts.ready)
      open = fixture
    }
    await page.evaluate(`(() => { const { act, getState, refresh } = window.streamer; const s = getState(); ${set}; refresh() })()`)
    await page.waitForTimeout(700)
    const found = await page.evaluate(look, LEAST)
    bad += found.length
    for (const f of found) console.log(`${width}x${height} ${name}: ${f}`)
  }
  await page.close()
}
await browser.close()
console.log(bad ? `${bad} found` : 'everything fits')
process.exit(bad ? 1 : 0)
