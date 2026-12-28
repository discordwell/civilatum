// Does everything on Streamer Mode's live screen fit where it is drawn, at the window sizes players have? In a real
// browser, at eight sizes, over the desks a run passes through and every pair the stream can show, it says which text is
// under 12 pixels or cut, what leaves the window, what lies over chat and what is loud at once; then whether a game goes
// blank while it changes size, and whether a key gets past the card of a window too small. It exits 1 if it finds any.
//
//   npx vite --port 5421 &
//   node scripts/fit-streamer.mjs http://localhost:5421/ [1440x900,1280x720]
//
// States are set by hand through window.streamer. What is cut on purpose (chat's feed, the title) is marked data-nofit.
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5421/'
const SIZES = (process.argv[3] ?? '1000x600,1100x650,1280x720,1440x900,1920x1080,2560x1080,1180x980,1000x1300').split(',').map((s) => s.split('x').map(Number))
const LEAST = 12

/** What a terminal shows, by hand: its longest question, its longest wrong turn, a crash; and the lights. */
const HAND = `
  const T = s.agents.terminals
  const job = T.find((t) => t.job)?.job ?? JSON.parse(sessionStorage.job ?? 'null') // a fixture with nobody at work borrows one
  sessionStorage.job = JSON.stringify(job)
  const calm = () => { s.lights.on = null; for (const t of T) { t.scene = null; if (t.job) t.job.pass.ask = t.job.pass.turn = null } }
  const work = (t) => (t.job ??= structuredClone(job))
  const ask = (t, command = 'Overwrite CarDrive.server.luau (somebody edited it)') => { work(t).pass.turn = null; t.job.pass.ask = { at: 0, command, risky: false, state: 'asking', waited: 0 } }
  const turn = (t) => { work(t).pass.ask = null; t.job.pass.turn = { id: 'packing-inventory', at: 0, state: 'showing', left: 9 }; t.prompt = { text: 'NO SINGING. TEN LINES. TALKING.', kind: 'steer', rung: 'caps', feature: t.feature, at: 0 } }
  const light = (feeling) => { s.lights.on = { feeling, cue: 'defeat', at: s.clock.sec, until: s.clock.sec + 15, face: 'none', rightSec: 0, judgedSec: 0 } }
  const show = (pane) => { act({ type: 'desk/show', pane }); act({ type: 'desk/air', pane, zone: 'fill' }) }
  const term = (pane) => { act({ type: 'desk/focus', pane }); act({ type: 'desk/air', pane, zone: 'fill' }) }
  const pair = (a, b) => { show(b); show(a); act({ type: 'desk/air', pane: a, zone: 'left' }); act({ type: 'desk/air', pane: b, zone: 'right' }); act({ type: 'desk/focus', pane: a }) }
  const call = () => { const at = s.clock.sec; s.guests.visit = { guest: s.guests.next, startedAt: at, endsAt: at + 180, hello: false, nextAt: at + 2, open: null, answered: 0, misread: 0, missed: 0 } }
  const layout = (slot, focus) => { act({ type: 'desk/layout', slot }); act({ type: 'desk/focus', pane: focus }) }
`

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
  ['agents', 'one of three terminals fills it', "calm(); term('term:1')"],
  ['agents', 'three terminals and mail', "calm(); show('deadwatch'); act({ type: 'desk/focus', pane: 'inbox' })"],
  ['agents', 'a question beside the mail', "calm(); show('deadwatch'); act({ type: 'desk/focus', pane: 'inbox' }); ask(T[1])"],
  ['agents', 'a wrong turn beside the mail', "calm(); show('deadwatch'); act({ type: 'desk/focus', pane: 'inbox' }); turn(T[1])"],
  ['agents', 'questions and turns in the row', "calm(); show('gacha'); ask(T[0]); turn(T[1]); ask(T[2])"],
  ['agents', 'a question on half the stream', "calm(); layout(1, 'term:1'); ask(T[0])"],
  ['agents', 'a wrong turn on half the stream', "calm(); layout(1, 'term:1'); turn(T[0])"],
  ['agents', 'a question beside the mail on the stream', "calm(); pair('term:1', 'inbox'); ask(T[0])"],
  ['agents', 'a wrong turn beside the mail on the stream', "calm(); pair('inbox', 'term:1'); act({ type: 'desk/focus', pane: 'term:1' }); turn(T[0])"],
  ['agents', 'a light over a question', "calm(); layout(1, 'term:1'); ask(T[0]); light('angry')"],
  ['agents', 'a light over a prompt', "calm(); term('term:1'); light('happy')"],
  ['agents', 'a crash', "calm(); layout(1, 'term:1'); T[0].scene = { kind: 'crash', pick: 1, left: 1 }"],
  ['agents', 'a crash in the row', "calm(); show('gacha'); T[0].scene = { kind: 'crash', pick: 1, left: 1 }"],
  ['agents', 'a guest at the door', "calm(); show('deadwatch'); s.guests.meter = 100"],
  ['agents', 'a guest at the door, four terminals', "calm(); act({ type: 'agents/open' }); show('deadwatch'); s.guests.meter = 100"],
  ['midRun', 'a guest on call', "layout(1, 'gacha'); call()"],
  ['midRun', 'Flip Lot beside Gacha at the right', "s.guests.visit = null; pair('roblox', 'gacha')"],
  ['midRun', 'Deadwatch beside Gacha at the right', "pair('deadwatch', 'gacha')"],
  ['midRun', 'Flip Lot on a third beside Gacha', "pair('roblox', 'gacha'); act({ type: 'desk/cut', pane: 'roblox', by: -1 })"],
  ['midRun', 'an empty inbox', "layout(1, 'inbox'); s.inbox.mail = []; s.inbox.open = null"],
  ['midRun', 'Auto-Spin for sale on half the stream', "s.money.balance = 124000; layout(1, 'gacha')"],
  ['midRun', 'Auto-Spin on half the stream', "s.gacha.autoOwned = true; s.gacha.auto = false; layout(1, 'gacha')"],
  ['midRun', 'a playtest beside Gacha at the right', "pair('roblox', 'gacha'); act({ type: 'build/playtest' })"],
  ['lateRun', 'a question over your face', "layout(2, 'term:1'); ask(T[0])"],
  ['lateRun', 'a wrong turn over your face', "layout(2, 'term:1'); turn(T[0])"],
  ['lateRun', 'a light over a narrow terminal', "layout(2, 'term:1'); ask(T[0]); light('happy')"],
  ['lateRun', 'a light with both sides wanted', "layout(2, 'roblox'); ask(T[0]); light('angry')"],
  ['jackpot', 'the jackpot', ''],
  ['playtest', 'a playtest', ''],
  ['playtest', 'a playtest fills', "act({ type: 'desk/air', pane: 'roblox', zone: 'fill' })"],
  ['playtest', 'a playtest beside Gacha', "act({ type: 'desk/air', pane: 'roblox', zone: 'left' }); act({ type: 'desk/air', pane: 'gacha', zone: 'right' })"],
  ['lateRun', 'autopilot beside Gacha', "act({ type: 'desk/air', pane: 'roblox', zone: 'left' }); act({ type: 'desk/air', pane: 'gacha', zone: 'right' })"],
  ['midRun', 'a guest at the door', "act({ type: 'desk/show', pane: 'deadwatch' }); act({ type: 'desk/air', pane: 'deadwatch', zone: 'fill' }); s.clock.sec = 60; s.guests.meter = 100"],
  ['midRun', 'a guest on call', "s.guests.visit = { guest: 'Potoooooooo', startedAt: s.clock.sec - 30, endsAt: s.clock.sec + 150, hello: true, nextAt: s.clock.sec + 90, open: { id: 1, line: 'Potoooooooo-debug', guest: 'Potoooooooo', at: s.clock.sec, until: s.clock.sec + 20 }, answered: 0, misread: 0, missed: 0 }"],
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
    if (el.closest('[data-nofit]')) continue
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
  for (const card of document.querySelectorAll('.sm-place, .sm-letter')) {
    const boxes = [...card.children].filter((x) => getComputedStyle(x).position === 'static').map((x) => [x, x.getBoundingClientRect()])
    boxes.forEach(([x, r], i) => {
      const next = boxes[i + 1]
      if (next && r.height > 0 && next[1].height > 0 && next[1].top < r.bottom - 2) say(x, 'under what follows it')
      if (r.bottom > card.getBoundingClientRect().bottom + 1) say(x, 'out of its card')
    })
  }
  for (const el of document.querySelectorAll('.sm-yesno button, .gg-ctl button')) if (el.scrollWidth > el.clientWidth + 1) say(el, 'words out of their button')
  // Everything in the work row is there to be read and pressed.
  const row = document.querySelector('.sm-row-work')?.getBoundingClientRect()
  for (const el of document.querySelectorAll('[data-row]')) {
    const r = el.getBoundingClientRect()
    if (r.height < 36 || r.height > r.width * 1.7) out.push(`a strip in the row, ${Math.round(r.width)}x${Math.round(r.height)}: ${el.dataset.row}`)
  }
  const state = window.streamer.getState()
  const drawn = new Set([...document.querySelectorAll('[data-row], .sm-part, .sm-place, .sm-letter')].map((x) => x.dataset.pane))
  if (row && state.clock.day > 1) for (const p of state.desk.panes) if (!['chat', 'facecam'].includes(p) && !drawn.has(p)) out.push(`nowhere on the desk: ${p}`)
  const loud = document.querySelectorAll('.sm-place.loud, .tm-card.loud, .sm-mood')
  if (loud.length > 1) out.push(`loud at once: ${[...loud].map((x) => x.className).join(' and ')}`)
  // What a terminal asks is whole.
  for (const el of document.querySelectorAll('.sm-place.ask .big, .tm-big')) if (el.scrollHeight > el.clientHeight + 2) say(el, 'a question cut')
  for (const el of document.querySelectorAll('.tm-card')) {
    const over = el.closest('.tm-log').getBoundingClientRect().top - el.getBoundingClientRect().top
    if (over > 2) say(el, `a question cut by ${Math.round(over)} px`)
  }
  // Your face, but for the air beside its shoulders, lies over nothing the hands are at, and over no button of a build.
  // An empty chair covers nothing.
  const you = document.querySelector('.sm-stream > .sm-you')?.getBoundingClientRect()
  if (you && state.senses.expr !== 'away')
    for (const el of document.querySelectorAll('.sm-part.focus :is(.tm-card, .tm-foot, .tm-job, .gg-ctl), .rb-dock, .rb-controls button, .sm-mood.worn')) {
      const r = el.getBoundingClientRect()
      const air = you.width * 0.14
      if (el.matches('.sm-mood') ? r.left < you.left - 2 || r.right > you.right + 2 : r.right > you.left + air && r.left < you.right - air && r.bottom > you.top + 8 && r.top < you.bottom) say(el, 'your face over')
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

/** Run in the page: the pictures of a game that were blank as they were about to be shown, while a terminal came and went beside it. */
async function blanks(game) {
  const { act, refresh } = window.streamer
  const wait = (ms) => new Promise((done) => setTimeout(done, ms))
  act({ type: 'desk/show', pane: game })
  act({ type: 'desk/air', pane: game, zone: 'fill' })
  refresh()
  await wait(1500)
  const canvas = document.querySelector(`.sm-part[data-pane="${game}"] canvas`)
  const small = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d', { willReadFrequently: true })
  let seen = 0
  let blank = 0
  const watch = new ResizeObserver(() => {
    small.clearRect(0, 0, 24, 24)
    small.drawImage(canvas, 0, 0, 24, 24)
    seen++
    if (small.getImageData(0, 0, 24, 24).data.every((x, i) => i % 4 === 3 || x === 0)) blank++
  })
  watch.observe(canvas)
  for (const zone of ['right', 'off', 'right', 'off']) {
    act({ type: 'desk/air', pane: 'term:1', zone })
    refresh()
    await wait(500)
  }
  watch.disconnect()
  return { seen, blank }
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
    await page.evaluate(`(() => { const { act, getState, refresh } = window.streamer; const s = getState(); ${HAND}; ${set}; refresh() })()`)
    await page.waitForTimeout(700)
    const found = await page.evaluate(look, LEAST)
    bad += found.length
    for (const f of found) console.log(`${width}x${height} ${name}: ${f}`)
  }
  await page.close()
}
// In a small window: without a graphics card a big picture takes longer to draw than the window takes to change.
const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
for (const game of ['gacha', 'roblox', 'deadwatch']) {
  await page.goto(`${base}?game=streamer&fixture=midRun&seed=7&voice=fake&speech=fake&camera=fake`)
  await page.waitForFunction(() => window.streamer && document.querySelector('.sm-stream'), null, { timeout: 90000 })
  const { seen, blank } = await page.evaluate(blanks, game)
  if (blank > 0) (bad++, console.log(`${game}: ${blank} of ${seen} pictures blank while it changed size`))
  else if (seen < 3) console.log(`${game}: too slow here to see it change size`)
}
// Regression (deskcheck4): behind the card of a window too small, Esc started the stream again, and Tab and Enter ended the day.
await page.goto(`${base}?game=streamer&fixture=midRun&seed=7&voice=fake&speech=fake&camera=fake`)
await page.waitForFunction(() => window.streamer && document.querySelector('.sm-stream'), null, { timeout: 90000 })
await page.setViewportSize({ width: 900, height: 560 })
await page.waitForSelector('text=Too small')
const clock = () => page.evaluate(() => { const { phase, paused, sec } = window.streamer.getState().clock; return `${phase} ${paused} ${sec}` })
const waits = await clock()
for (const key of ['Escape', 'Alt+KeyG', 'Alt+Digit1', 'a', 'Tab', 'Tab', 'Tab']) await page.keyboard.press(key)
await page.waitForTimeout(400)
if ((await clock()) !== waits) (bad++, console.log(`behind the card of a window too small the stream went from ${waits} to ${await clock()}`))
await page.focus('text=Play anyway')
await page.keyboard.press('Enter')
await page.waitForTimeout(400)
if (!(await clock()).startsWith('live false')) (bad++, console.log(`Play anyway left the stream ${await clock()}`))
await browser.close()
console.log(bad ? `${bad} found` : 'everything fits')
process.exit(bad ? 1 : 0)
