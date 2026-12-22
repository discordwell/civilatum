// Plays the guest events and the mail clocks in the real game, by keys and clicks, and checks what the sim did after
// each step: the guest meter on the frame's edge, a guest's email arriving and accepted from the inbox, one event with
// that guest (one call tile, a line answered by a click, code on stream, the goodbye), a second event with the next
// guest on the roster, the inbox's "due today" and its last-minute countdown, a mail let lapse at midnight, and the
// summary that counts it. The script fills the meter and moves the clock by hand where the real wait would be days or
// minutes; everything the player does is a key, a click or window.streamer.act. Screenshots go to the out dir. Exits
// 1 on a failed check or a page error.
//
//   npx vite build --outDir <dir> && npx vite preview --outDir <dir> --port 5461 &
//   node scripts/drive-events.mjs http://localhost:5461/ <out dir>
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5461/'
const out = process.argv[3] ?? '.'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
const fails = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

const S = (fn, arg) => page.evaluate(fn, arg)
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) fails.push(what)
}
const shot = (name, clip) => page.screenshot({ path: `${out}/${name}.png`, ...(clip ? { clip } : {}) })
/** Let the game run this many real seconds. */
const run = (sec) => page.waitForTimeout(sec * 1000)
const state = (fn) => S(fn)
/** Wait for the next guest's email: it comes once the meter is full and the stream is 5 s in. */
const emailIn = () =>
  page
    .waitForFunction(() => window.streamer.getState().inbox.mail.some((m) => m.kind === 'invite' && m.state === 'unread'), null, {
      timeout: 15000,
    })
    .catch(() => null)

await page.goto(`${base}?game=streamer&seed=31`)
await page.waitForFunction(() => window.streamer, null, { timeout: 20000 })
await page.evaluate(() => document.fonts.ready)
await run(0.8)
check(await state(() => window.streamer.getState().clock.phase === 'offline'), 'the run opens before its first stream')
await page.keyboard.press('Enter')
await run(0.3)
check(await state(() => window.streamer.getState().clock.phase === 'live'), 'Enter goes live')

// Talk through the Say box so chat stays, and grin; Gacha Gamblor goes on air; no random mail from here on, so each
// step sees only what it set up.
await page.keyboard.press('Alt+Digit2')
const talk = async (n = 10) => {
  await page.keyboard.press('Alt+Digit1')
  for (let i = 0; i < n; i++) await page.keyboard.press('KeyA')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Equal')
}
await talk()
await S(() => {
  const s = window.streamer.getState()
  s.inbox.nextAt = 1e9
})

// ---------- the meter ----------
// (The real wait: day 3 for a player who never codes. The script fills it to 70 to show the tag on the frame.)
await S(() => {
  const s = window.streamer.getState()
  s.guests.meter = 70
  window.streamer.refresh()
})
await run(0.4)
const tag = await page.locator('.sm-edge-tag.buzz').textContent().catch(() => '')
check(/Guest.*Potoooooooo drops by when this fills/.test(tag ?? ''), `the meter's tag names the next guest ("${tag}")`)
await shot('01-meter-on-the-frame')

// ---------- the first guest's email ----------
await S(() => {
  const s = window.streamer.getState()
  s.guests.meter = 99.95
})
await emailIn()
await run(0.3)
const invite1 = await state(() => {
  const s = window.streamer.getState()
  return s.inbox.mail.find((m) => m.kind === 'invite' && m.state === 'unread')?.def ?? null
})
check(invite1 === 'invite-Potoooooooo', `the meter full brings Potoooooooo's email (${invite1})`)
const sentTag = await page.locator('.sm-edge-tag.buzz').textContent().catch(() => '')
check(/email is in/.test(sentTag ?? ''), `the tag counts down the email ("${sentTag}")`)
await page.keyboard.press('Alt+Digit9')
await S(() => {
  const s = window.streamer.getState()
  const m = s.inbox.mail.find((x) => x.kind === 'invite' && x.state === 'unread')
  window.streamer.act({ type: 'inbox/open', id: m.id })
})
await run(0.3)
await shot('02-guest-email')
await page.keyboard.press('Enter')
await run(0.3)
check(await state(() => window.streamer.getState().guests.visit?.guest === 'Potoooooooo'), 'Enter accepts: Potoooooooo is on call')
check(await state(() => window.streamer.getState().money.credit >= 14000), 'the token credit lands')

// Code on stream: the terminal fills the frame; one call tile; the guest's line answered by a click.
await page.keyboard.press('Alt+Digit4')
await page.keyboard.press('Alt+Enter')
await run(1)
check((await page.locator('.sm-call-tile').count()) === 1, 'one guest, one call tile')
await page.waitForSelector('.sm-call-line', { timeout: 8000 })
await shot('03-potoooooooo-on-call')
const answered = () => state(() => window.streamer.getState().guests.today.answered)
const a0 = await answered()
const right = await state(() => {
  const s = window.streamer.getState()
  return s.guests.visit.open ? 0 : -1
})
await page.click(`.sm-call-line .replies button >> nth=${right === 0 ? 1 : 0}`)
await run(0.3)
check((await state(() => window.streamer.getState().guests.today.answered + window.streamer.getState().guests.today.misread)) > a0, 'a click on a reply answers the line')
await page.waitForSelector('.sm-call-line', { timeout: 25000 })
await run(0.3)
await shot('04-potoooooooo-second-line')
const terminalBest = await state(() => {
  const s = window.streamer.getState()
  return s.audience.share.terminal
})
check(terminalBest > 0.5, `code fills the frame during the event (share ${terminalBest.toFixed(2)})`)
// The call's last seconds: the goodbye on the tile.
await S(() => {
  const s = window.streamer.getState()
  s.guests.visit.endsAt = s.clock.sec + 0.4
})
await run(0.8)
await shot('05-potoooooooo-goodbye')
const bye = await page.locator('[data-farewell] .said').textContent().catch(() => '')
check(/Potoooooooo/.test(bye ?? ''), `the goodbye shows ("${bye}")`)
await run(4)

// ---------- the second guest ----------
await S(() => {
  const s = window.streamer.getState()
  s.guests.meter = 99.95
})
await emailIn()
await run(0.3)
const invite2 = await state(() => {
  const s = window.streamer.getState()
  return s.inbox.mail.find((m) => m.kind === 'invite' && m.state === 'unread')?.def ?? null
})
check(invite2 === 'invite-trq212', `the next email is the next guest's (${invite2})`)
await page.keyboard.press('Alt+Digit9')
await S(() => {
  const s = window.streamer.getState()
  const m = s.inbox.mail.find((x) => x.kind === 'invite' && x.state === 'unread')
  window.streamer.act({ type: 'inbox/open', id: m.id })
})
await page.keyboard.press('Enter')
await S(() => window.streamer.act({ type: 'desk/air', pane: 'term:1', zone: 'fill' })) // code stays on stream
await run(1)
check(await state(() => window.streamer.getState().guests.visit?.guest === 'trq212'), 'trq212 is on call')
await page.waitForSelector('.sm-call-line', { timeout: 8000 })
await shot('06-trq212-on-call')
await page.click('.sm-call-line .replies button >> nth=0')
await run(0.3)
await S(() => {
  const s = window.streamer.getState()
  s.guests.visit.endsAt = s.clock.sec + 0.4
})
await run(5)

// ---------- every mail answered within a day ----------
// Two mails arrive now: one waits "due today"; near the end of the stream the inbox counts down its last minute.
await S(() => {
  const s = window.streamer.getState()
  s.inbox.nextAt = s.clock.sec + 0.2
})
await run(0.6)
await S(() => {
  const s = window.streamer.getState()
  s.inbox.nextAt = s.clock.sec + 0.2
})
await run(0.6)
await S(() => {
  const s = window.streamer.getState()
  s.inbox.nextAt = 1e9
})
if ((await page.locator('[data-inbox]').count()) === 0) await page.keyboard.press('Alt+Digit9') // bring the inbox up
await run(0.3)
const dueToday = await page.locator('.sm-mail-dueby.today').count()
check(dueToday > 0, `waiting mail says "due today" (${dueToday})`)
await shot('07-inbox-due-today')
await S(() => {
  const s = window.streamer.getState()
  s.clock.sec = 318
})
await talk()
await run(0.6)
const rings = await page.locator('.sm-mail-due').count()
check(rings > 0, `in the stream's last minute the inbox counts down (${rings})`)
await shot('08-inbox-last-minute')
// Let them lapse: the stream ends with mail unanswered.
await S(() => {
  const s = window.streamer.getState()
  s.clock.sec = 359.6
})
await run(1.2)
check(await state(() => window.streamer.getState().clock.phase === 'summary'), 'the stream ends at midnight')
const lapsed = await state(() => window.streamer.getState().inbox.today.lapsed)
check(lapsed > 0, `mail left unanswered lapsed (${lapsed})`)
const waiting = await state(() => {
  const s = window.streamer.getState()
  return s.inbox.mail.filter((m) => (m.state === 'unread' || m.state === 'read') && m.due.day <= s.clock.day).length
})
check(waiting === 0, 'no mail outlives its day')
await run(0.6)
const summary = await page.locator('.sm-sum').textContent()
check(/went unanswered/.test(summary ?? ''), 'the summary counts the mail that lapsed')
check(/trq212 on call/.test(summary ?? ''), 'the summary names the day\'s guest')
await shot('09-summary')

await browser.close()
if (errors.length) console.error(errors.join('\n'))
if (fails.length || errors.length) process.exit(1)
console.log('all checks passed')
