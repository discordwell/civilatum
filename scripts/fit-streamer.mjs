// Does everything on Streamer Mode's live screen fit where it is drawn, at the window sizes players have? In a real
// browser, at eight sizes, over the desks a run passes through and every pair the stream can show, it says which text is
// under 12 pixels or cut, what leaves the window, what lies over chat and what is loud at once; then whether a game goes
// blank while it changes size, and whether a key gets past the card of a window too small. It exits 1 if it finds any.
//
//   npx vite --port 5421 &
//   node scripts/fit-streamer.mjs http://localhost:5421/ [1440x900,1280x720] [words of a look's name]
//
// States are set by hand through window.streamer. What is cut on purpose (chat's feed, the title) is marked data-nofit.
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5421/'
const SIZES = (process.argv[3] ?? '1000x600,1100x650,1280x720,1440x900,1920x1080,2560x1080,1180x980,1000x1300').split(',').map((s) => s.split('x').map(Number))
const ONLY = process.argv[4] ?? ''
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
  const call = () => { const at = s.clock.sec; s.guests.visit = { guest: s.guests.next, startedAt: at, endsAt: at + 180, hello: false, nextAt: at + 2, open: null, answered: 0, missed: 0 } }
  const build = (points, tested) => { s.build.playtest = null; s.build.points = points; s.build.tier = s.build.opened = points >= 10000 ? 8 : 7; for (const f of Object.values(s.build.features)) f.stamped = false; for (const f of tested) s.build.features[f].stamped = true }
  const title = (tier) => { calm(); s.build.tier = tier; s.build.arrival = { tier, from: tier - 1, closed: 30, at: s.clock.sec - 2 } }
  const stamps = (stamped, found) => { s.build.playtest = null; for (const f of stamped) s.build.features[f].stamped = true; s.build.lastTest = { tier: 7, ended: 'goal', heldBy: null, goalReached: true, goalSec: 41, seconds: 44, progress: { have: 28, need: 28 }, distance: 28, falls: 1, longestFall: 4, missed: ['cubeWheel'], back: found.slice(0, 1), stamped, found, ships: found.length === 0, day: s.clock.day, at: s.clock.sec - 5.4 } }
  const letter = (def) => { const m = { ...s.inbox.mail.at(-1), id: s.nextId++, def, kind: 'sponsor', state: 'read', due: { day: s.clock.day, sec: 360 }, chose: null, typed: 0 }; s.inbox.mail.push(m); act({ type: 'inbox/open', id: m.id }) }
  const says = { honest: 'high enough to think on the way down', bluff: 'then I owe 126k people a spin, chat', misheard: "how long does cake take? forty minutes. don't open the oven" }
  const asked = (from = 'sundaypizza_ghost') => { s.guests.visit = null; s.chat.rainbow = null; const at = s.clock.sec; s.chat.ask = { id: s.nextId++, from, hue: 3, text: '@{ch} how many prompts deep are we', keys: [], replies: Object.entries(says).map(([how, say]) => ({ how, say, back: 'SHOTGUN. the one with the bullets' })), quote: 'the oven', wants: null, betAt: 0, at, until: at + 15, stood: 0, talk: 0 } }
  const answered = (from) => { asked(from); act({ type: 'chat/reply', option: 2 }) }
  const leave = (n = 8) => { s.audience.interest = -1e3; s.audience.deadSec = 1; if (n > 0) setTimeout(leave, 100, n - 1) } // an answer would hold them
  const press = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key, code: key === 'p' ? 'KeyP' : key }))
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
  ['midRun', 'the longest letter', "letter('washed-shoot')"],
  ['midRun', 'mail on the stream', "act({ type: 'desk/air', pane: 'inbox', zone: 'fill' })"],
  ['midRun', 'mail beside Gacha', "layout(1, 'gacha'); act({ type: 'desk/air', pane: 'inbox', zone: 'right' })"],
  ['midRun', 'mail on a third', "act({ type: 'desk/cut', pane: 'inbox', by: -1 })"],
  ['midRun', 'the longest word on a third', "letter('hate-real-dev')"],
  ['midRun', 'chat leaves', "leave()"],
  ['agents', 'three terminals', "act({ type: 'desk/show', pane: 'deadwatch' }); act({ type: 'desk/air', pane: 'deadwatch', zone: 'fill' })"],
  ['agents', 'the envelope under two games', "act({ type: 'desk/layout', slot: 1 }); act({ type: 'desk/focus', pane: 'term:1' })"],
  ['agents', 'the envelope among three games', "act({ type: 'desk/air', pane: 'term:1', zone: 'fill' })"],
  ['agents', 'four terminals and mail', "act({ type: 'agents/open' }); act({ type: 'desk/layout', slot: 3 }); act({ type: 'desk/focus', pane: 'inbox' })"],
  ['agents', 'a terminal typed into', "act({ type: 'desk/show', pane: 'gacha' }); act({ type: 'desk/focus', pane: 'term:2' }); for (let i = 0; i < 9; i++) act({ type: 'agents/mash', term: 2, keys: 1 })"],
  ['agents', 'a permission prompt', "act({ type: 'desk/show', pane: 'gacha' }); act({ type: 'desk/air', pane: 'gacha', zone: 'fill' }); const j = s.agents.terminals.find((t) => t.job); for (const t of s.agents.terminals) { t.job = structuredClone(j.job); t.job.pass.turn = null; t.job.pass.ask = { at: 0, command: ['Restart Studio (not responding)', 'Import 41 meshes from Downloads', 'Delete the old road and everything on it'][t.id % 3], risky: false, state: 'asking', waited: 0 } }"],
  ['agents', 'one of three terminals fills it', "calm(); term('term:1')"],
  ['agents', 'three terminals and mail', "calm(); show('deadwatch'); act({ type: 'desk/focus', pane: 'inbox' })"],
  ['agents', 'a question beside the mail', "calm(); show('deadwatch'); act({ type: 'desk/focus', pane: 'inbox' }); ask(T[1])"],
  ['agents', 'a question beside the longest letter', "letter('washed-shoot')"],
  ['agents', 'a wrong turn beside the mail', "calm(); show('deadwatch'); act({ type: 'desk/focus', pane: 'inbox' }); turn(T[1])"],
  ['agents', 'questions and turns in the row', "calm(); show('gacha'); ask(T[0]); turn(T[1]); ask(T[2])"],
  ['agents', 'a question on half the stream', "calm(); layout(1, 'term:1'); ask(T[0])"],
  ['agents', 'a wrong turn on half the stream', "calm(); layout(1, 'term:1'); turn(T[0])"],
  ['agents', 'a question beside the mail on the stream', "calm(); pair('term:1', 'inbox'); ask(T[0])"],
  ['agents', 'a wrong turn beside the mail on the stream', "calm(); pair('inbox', 'term:1'); act({ type: 'desk/focus', pane: 'term:1' }); turn(T[0])"],
  ['agents', 'a light over a question', "calm(); layout(1, 'term:1'); ask(T[0]); light('angry')"],
  ['agents', 'a light over a prompt', "calm(); term('term:1'); light('happy')"],
  // (claudecheck2) The line being typed lay behind your grown face.
  ['agents', 'typing under a light on half the stream', "calm(); layout(1, 'term:1'); act({ type: 'agents/mash', term: 1, keys: 20 }); light('happy')"],
  ['agents', 'typing under a light on a third', "calm(); layout(2, 'term:1'); light('happy')"],
  ['agents', 'typing beside ONESHOT', "calm(); layout(2, 'term:1'); T[0].scene = { kind: 'oneshot', pick: 0, left: 8 }; light('happy')"],
  ['agents', 'a light over a terminal nobody types in', "calm(); layout(1, 'gacha'); light('happy')"],
  ['agents', 'a crash', "calm(); layout(1, 'term:1'); T[0].scene = { kind: 'crash', pick: 1, left: 1 }"],
  ['agents', 'a crash on a third', "calm(); layout(2, 'gacha'); T[0].scene = { kind: 'crash', pick: 3, left: 6 }"],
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
  // (moneycheck3) Your silence, "...", lay over why Enter did nothing.
  ['midRun', 'Enter does nothing on a third beside Gacha', "pair('gacha', 'term:1'); act({ type: 'desk/cut', pane: 'term:1', by: -1 }); act({ type: 'desk/focus', pane: 'term:1' }); act({ type: 'stream/senses', mic: 'off', camera: false }); s.chat.ask = null; s.senses.silentSec = 99; T[0].prompt.at = 1; act({ type: 'agents/send', term: 1 })"],
  ['midRun', 'a playtest beside Gacha at the right', "pair('roblox', 'gacha'); act({ type: 'build/playtest' })"],
  ['lateRun', 'a question over your face', "layout(2, 'term:1'); ask(T[0])"],
  ['lateRun', 'a wrong turn over your face', "layout(2, 'term:1'); turn(T[0])"],
  ['lateRun', 'a light over a narrow terminal', "layout(2, 'term:1'); ask(T[0]); light('happy')"],
  ['lateRun', 'a light with both sides wanted', "layout(2, 'roblox'); ask(T[0]); light('angry')"],
  ['midRun', 'somebody asks in a fight', "show('deadwatch'); asked()"],
  ['midRun', 'an answer in a fight', "answered()"],
  ['midRun', 'an answer beside the code', "layout(1, 'chat'); answered('claudeus_maximuswatcher_2019')"],
  ['midRun', 'an answer beside Gacha at the right', "pair('roblox', 'gacha'); answered()"],
  ['midRun', 'an answer over a narrow terminal', "layout(2, 'term:1'); answered()"],
  ['midRun', 'an answer over a narrow terminal beside Gacha', "pair('gacha', 'term:1'); act({ type: 'desk/cut', pane: 'term:1', by: -1 }); act({ type: 'desk/focus', pane: 'term:1' }); answered()"],
  ['midRun', 'an answer from your whole face', "act({ type: 'desk/layout', slot: 3 }); answered()"],
  ['midRun', 'an answer under a light from half the stream', "pair('gacha', 'facecam'); light('angry'); answered()"],
  ['midRun', 'an answer under a light', "show('deadwatch'); light('angry'); answered()"],
  ['midRun', 'an answer to the side of a fight', "s.lights.on = null; layout(2, 'term:1'); act({ type: 'desk/show', pane: 'deadwatch' }); answered()"],
  ['midRun', 'chat leaves in the middle of an answer', "show('gacha'); answered(); leave()"],
  ['midRun', 'chat leaves in the middle of an answer, your face at the left', "pair('roblox', 'gacha'); answered(); leave()"],
  ['midRun', 'chat leaves in the middle of an answer over a narrow terminal', "layout(2, 'term:1'); answered(); leave()"],
  ['midRun', 'chat leaves in the middle of an answer in a fight', "show('deadwatch'); answered(); leave()"],
  ['midRun', 'chat leaves in the middle of an answer in a fight on half the stream', "pair('deadwatch', 'term:1'); answered(); leave()"],
  ['midRun', 'chat leaves in the middle of an answer from your whole face', "act({ type: 'desk/layout', slot: 3 }); answered(); leave()"],
  ['midRun', 'an answer to a guest', "s.lights.on = null; layout(1, 'chat'); call(); s.guests.visit.open = { id: 9, line: 'Potoooooooo-debug', guest: 'Potoooooooo', at: s.clock.sec, until: s.clock.sec + 20 }; act({ type: 'guests/answer', id: 9, option: 1 })"],
  ['jackpot', 'the jackpot', ''],
  ['playtest', 'a playtest', ''],
  ['playtest', 'a playtest fills', "act({ type: 'desk/air', pane: 'roblox', zone: 'fill' })"],
  ['playtest', 'its stamps', "s.lights.on = null; stamps(['balance', 'jump', 'heap', 'wheel'], ['mouseWalks', 'cubeWheel', 'mouseMissing'])"],
  ['playtest', 'the last stamp', "stamps(['wheel', 'mouse', 'balance', 'jump', 'heap'], [])"],
  ['playtest', 'a light over its stamps', "light('happy'); stamps(['balance', 'jump'], ['mouseWalks'])"],
  ['playtest', 'a playtest beside Gacha', "s.lights.on = null; act({ type: 'build/playtest' }); act({ type: 'desk/air', pane: 'roblox', zone: 'left' }); act({ type: 'desk/air', pane: 'gacha', zone: 'right' })"],
  ['lateRun', 'autopilot beside Gacha', "act({ type: 'desk/air', pane: 'roblox', zone: 'left' }); act({ type: 'desk/air', pane: 'gacha', zone: 'right' })"],
  ['midRun', 'a guest at the door', "act({ type: 'desk/show', pane: 'deadwatch' }); act({ type: 'desk/air', pane: 'deadwatch', zone: 'fill' }); s.clock.sec = 60; s.guests.meter = 100"],
  ['midRun', 'a guest on call', "s.guests.visit = { guest: 'Potoooooooo', startedAt: s.clock.sec - 30, endsAt: s.clock.sec + 150, hello: true, nextAt: s.clock.sec + 90, open: { id: 1, line: 'Potoooooooo-debug', guest: 'Potoooooooo', at: s.clock.sec, until: s.clock.sec + 20 }, answered: 0, missed: 0 }"],
  ['defeat', 'a light', "act({ type: 'desk/show', pane: 'deadwatch' }); s.lights.on = { feeling: 'angry', cue: 'defeat', at: s.clock.sec, until: s.clock.sec + 15, face: 'none', rightSec: 0, judgedSec: 0 }"],
  ['lateRun', 'what is left to test', "calm(); build(10000, ['balance']); show('roblox')"],
  ['lateRun', 'what is left to test, on half the stream', "layout(1, 'roblox'); pair('roblox', 'gacha')"],
  ['lateRun', 'what is left to test, off the stream', "show('gacha')"],
  ['ready', 'Publish', "show('roblox')"],
  ['ready', 'Publish asks', "press('p')"],
  ['ready', 'Publish on half the stream', "s.guests.visit = null; pair('roblox', 'gacha')"], // the question stands for five seconds
  ['ready', 'Publish beside a guest', "show('roblox'); call()"],
  ['ready', 'his game comes out', "s.guests.visit = null; act({ type: 'build/publish' }); s.clock.sec += 11"],
  ['agents', 'a new build off the stream', "calm(); show('gacha'); s.build.tier = 6; s.build.opened = 5"],
  ['agents', "a new build's title", "show('gacha'); title(6)"],
  ['fresh', 'setting up', ''],
  ['fresh', 'day 1, which game', "act({ type: 'clock/goLive' }); s.clock.sec = 3"],
  ['fresh', 'day 1, what the faces are for', "show('gacha'); s.intro.learned = ['game']; s.intro.nextAt = 0"],
  ['fresh', 'day 1, a green light', "act({ type: 'intro/read' })"],
  ['fresh', 'day 1, a name', "s.lights.on = null; show('deadwatch'); s.intro.learned = ['game', 'face']; s.intro.nextAt = 0"],
  ['fresh', 'day 1, the longest name', "s.chat.rainbow.name = 'sundaypizza_ghost'"],
  ['fresh', 'day 1, the longest name for five years', "s.intro.learned = ['game', 'face', 'superchat']"],
  ['fresh', 'day 1, learned', "s.intro.holds = false; s.intro.learned.push('subscriber'); s.intro.nextAt = s.clock.sec + 9"],
  ['fresh', 'day 1, the game alone', "s.intro.nextAt = 0"],
  ['summary', 'the night', ''],
  ['won', 'everybody plays it', ''],
  ['won', 'the picture he posts', "press('Enter')"],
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
    if (px < least - 0.3 && !el.closest('.sm-slip, .sm-stamp')) say(el, `${px.toFixed(1)} px`)
    // What asks on the stream is whole in its place, and clear of your face (a check found the question cut away).
    const asks = el.closest('.tm-card, .tm-whole')
    if (asks) {
      const place = (asks.closest('.tm-log') ?? asks.closest('.sm-part')).getBoundingClientRect()
      if (r.top < place.top - 1 || r.bottom > place.bottom + 1) say(el, 'cut away')
      const face = window.streamer.getState().senses.expr !== 'away' && document.querySelector('.sm-you')?.getBoundingClientRect()
      if (face && r.right > face.left + 0.2 * face.width && r.left < face.right - 0.2 * face.width && r.bottom > face.top + 0.1 * face.height) say(el, 'under your face')
    } else if (el.closest('[data-nofit], .tmx-crash-tear')) continue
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
  for (const el of document.querySelectorAll('.sm-yesno button, .gg-ctl button')) if (el.scrollWidth > el.clientWidth + 1) say(el, 'words out of their button')
  // Everything in the work row is there to be read and pressed.
  const row = document.querySelector('.sm-row-work')?.getBoundingClientRect()
  for (const el of document.querySelectorAll('[data-row]')) {
    const r = el.getBoundingClientRect()
    if (r.height < 36 || r.height > r.width * 1.7) out.push(`a strip in the row, ${Math.round(r.width)}x${Math.round(r.height)}: ${el.dataset.row}`)
  }
  const state = window.streamer.getState()
  const drawn = new Set([...document.querySelectorAll('[data-row], .sm-part, .sm-place, .sm-letter')].map((x) => x.dataset.pane))
  if (row && state.clock.day > 1 && !state.build.launch) for (const p of state.desk.panes) if (!['chat', 'facecam'].includes(p) && !drawn.has(p)) out.push(`nowhere on the desk: ${p}`)
  const loud = document.querySelectorAll('.sm-place.loud, .tm-card.loud, .sm-tile.loud, .sm-mood')
  if (loud.length > 1) out.push(`loud at once: ${[...loud].map((x) => x.className).join(' and ')}`)
  // A letter is whole.
  for (const el of document.querySelectorAll('.sm-sheet .words')) if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) say(el, 'a letter cut')
  // A tile's words stand inside it.
  for (const el of document.querySelectorAll('.sm-tile .in > *')) {
    const r = el.getBoundingClientRect()
    const tile = el.closest('.sm-tile').getBoundingClientRect()
    if (r.height > 0 && (r.top < tile.top || r.bottom > tile.bottom)) say(el, 'cut by its tile')
    const words = document.createRange()
    words.selectNodeContents(el)
    const w = words.getBoundingClientRect()
    const stamp = el.closest('.sm-tile').querySelector('.sm-stamp')?.getBoundingClientRect()
    if (r.height > 0 && stamp && Math.min(w.right, r.right) > stamp.left + 2 && r.bottom > stamp.top + 2 && r.top < stamp.bottom - 2) say(el, 'under its stamp')
  }
  // What a guest and a terminal ask is whole.
  for (const el of document.querySelectorAll('.sm-place.ask .big, .tm-big')) if (el.scrollHeight > el.clientHeight + 2) say(el, 'a question cut')
  // Your face, but for the air beside its shoulders, lies over nothing the hands are at, and over no button of a build.
  // An empty chair covers nothing.
  const you = document.querySelector('.sm-stream > .sm-you')?.getBoundingClientRect()
  if (you && state.senses.expr !== 'away')
    for (const el of document.querySelectorAll('.sm-part.focus :is(.tm-card, .tm-foot, .tm-job, .tm-tools button, .gg-ctl), .sm-part .tmx-crash-safe > *, .rb-foot > *, .rb-result, .rb-controls button, .sm-mood.worn')) {
      const r = el.getBoundingClientRect()
      const air = you.width * 0.14
      if (el.matches('.sm-mood') ? r.left < you.left - 2 || r.right > you.right + 2 : r.right > you.left + air && r.left < you.right - air && r.bottom > you.top + 8 && r.top < you.bottom) say(el, 'your face over')
    }
  const s = document.querySelector('.sm-stream')?.getBoundingClientRect()
  for (const el of document.querySelectorAll('.sm-stream > .sm-mood')) {
    const r = el.getBoundingClientRect()
    if (r.left < s.left || r.right > s.right) say(el, 'off the stream')
  }
  // What somebody asks you and what you say stand whole on the stream, under a light's word and off what a guest says.
  for (const el of document.querySelectorAll('.sm-qa > *, .sm-face-beside > *')) {
    const r = el.getBoundingClientRect()
    if (r.top < s.top || r.left < s.left || r.right > s.right) say(el, 'off the stream')
    for (const x of document.querySelectorAll('.sm-mood:not(.worn), .sm-guest p')) {
      const o = x.getBoundingClientRect()
      if (o.height > 0 && r.top < o.bottom - 1 && r.bottom > o.top && r.left < o.right && r.right > o.left) say(el, 'over what is said')
    }
    // And off all words that are to be read there: the terminal's, and while chat leaves what the number says.
    const under = state.audience.deadSec > 0 ? '.sm-last p, .sm-last span' : '.tm-job, .tm-l, .tm-says, .tm-flash, .tm-card, .tm-why, .tm-type, .tm-tools button, .gg-ctl'
    for (const x of document.querySelectorAll(under)) {
      const log = x.closest('.tm-log')?.getBoundingClientRect()
      const words = document.createRange()
      words.selectNodeContents(x)
      for (const w of words.getClientRects())
        if (shown(x) && w.width > 0 && !(log && w.top < log.top) && Math.min(r.right, w.right) - Math.max(r.left, w.left) > 2 && Math.min(r.bottom, w.bottom) - Math.max(r.top, w.top) > 4) {
          say(x, 'under what you say')
          break
        }
    }
  }
  // On day 1, once its lessons have gone, the stream has the row's room as well.
  const under = document.querySelector('.sm-row-work, .d1-lesson, .su')
  if (s && under && Math.abs(s.width / s.height - 16 / 9) > 0.01) out.push(`the stream is ${s.width}x${s.height}`)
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

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio'] })
let bad = 0
for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => (bad++, console.log(`${width}x${height}: ${e}`)))
  let open = ''
  for (const [fixture, name, set] of DESKS.filter((d) => d[1].includes(ONLY))) {
    if (open !== fixture) {
      await page.goto(`${base}?game=streamer&fixture=${fixture}&seed=7&voice=fake&speech=fake&camera=fake`)
      await page.waitForFunction(() => window.streamer && document.querySelector('.sm-stream, .ln-site'), null, { timeout: 90000 })
      await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important }' })
      await page.evaluate(() => document.fonts.ready)
      open = fixture
    }
    if (name === 'the picture he posts') await page.waitForTimeout(1600) // the page takes no key at first
    await page.evaluate(`(() => { const { act, getState, refresh } = window.streamer; const s = getState(); ${HAND}; ${set}; refresh() })()`)
    await page.waitForTimeout(700)
    const found = await page.evaluate(look, LEAST)
    if (name.startsWith('chat leaves') && !(await page.$('.sm-last'))) found.push('chat did not leave')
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
