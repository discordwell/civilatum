// Plays the mail unit's part of a Streamer Mode day in the real game, by keys and clicks, and checks what the sim
// did after each step: mail arrives with a toast, Alt+9 opens the inbox, Up and Down and Enter answer mail, mashing
// types a sponsor's reply, a deal's tag sits on the frame's edge, a guest's email starts their event, a line is
// answered by a click and by the Say box, the day ends into the summary, and Enter goes to the next day.
// Screenshots go to the out dir. Exits 1 on a failed check or a page error.
//
//   npx vite --port 5444 &
//   node scripts/drive-mail.mjs http://localhost:5444/ <out dir>
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5444/'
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
const shot = (name) => page.screenshot({ path: `${out}/${name}.png` })
/** Let the game run this many real seconds. */
const run = (sec) => page.waitForTimeout(sec * 1000)

await page.goto(`${base}?game=streamer&seed=31`)
await page.waitForFunction(() => window.streamer, null, { timeout: 15000 })
await page.evaluate(() => document.fonts.ready)
await run(0.8)
check(await S(() => window.streamer.getState().clock.phase === 'offline'), 'the run opens before its first stream')
check(await S(() => window.streamer.getState().inbox.mail.length >= 2), 'mail waits from the morning')
await page.keyboard.press('Enter')
await run(0.3)
check(await S(() => window.streamer.getState().clock.phase === 'live'), 'Enter goes live')

// Talk through the Say box so chat stays, and grin; Gacha Gamblor goes on air.
await page.keyboard.press('Alt+Digit2')
const talk = async (n = 10) => {
  await page.keyboard.press('Alt+Digit1')
  for (let i = 0; i < n; i++) await page.keyboard.press('KeyA')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Equal')
}
await talk()

// A mail arrives during the stream: the envelope in the work row says what it is.
await S(() => {
  const s = window.streamer.getState()
  s.inbox.nextAt = s.clock.sec + 0.3
})
await run(0.8)
const envelope = await page.locator('.sm-tile.mail .in').textContent().catch(() => '')
check(Boolean(envelope), `a mail arriving live is on the envelope ("${envelope}")`)
await shot('01-mail-arrived')

// Alt+9 opens the inbox; Down opens the newest mail.
await page.keyboard.press('Alt+Digit9')
await run(0.3)
check(await S(() => window.streamer.getState().desk.focus === 'inbox'), 'Alt+9 focuses the inbox')
await page.keyboard.press('ArrowDown')
await run(0.2)
const opened = await S(() => window.streamer.getState().inbox.open)
check(opened !== null, 'Down opens a mail')
await shot('02-inbox-open')

// A sponsor offer: mash the reply out and accept with Enter. Its deal shows on the frame's edge. (No more random mail
// for now, so the steps below see only what they set up.)
await S(() => {
  const s = window.streamer.getState()
  s.inbox.nextAt = s.clock.sec + 999
})
const sponsorId = await S(() => {
  const s = window.streamer.getState()
  const m = s.inbox.mail.find((x) => x.def === 'juicer-energy') ?? null
  return m?.id ?? null
})
if (sponsorId === null) {
  // Not in this run's mail yet: put it in the list by hand, as the inbox's deliver() would.
  await S(() => {
    const s = window.streamer.getState()
    const id = s.nextId++
    const vars = { day: s.clock.day, tier: 0, viewers: 0, spentYesterday: 0, deadAirYesterday: 0, inboxSec: 0 }
    const at = s.clock.sec
    const due = { day: s.clock.day, sec: 360 }
    const mail = { id, def: 'juicer-energy', kind: 'sponsor', day: s.clock.day, at, state: 'unread', due }
    s.inbox.mail.push({ ...mail, vars, chose: null, typed: 0 })
    window.streamer.act({ type: 'inbox/open', id })
  })
} else await S((id) => window.streamer.act({ type: 'inbox/open', id }), sponsorId)
await page.keyboard.press('Enter') // refused: the reply is not typed yet
const deals = () => S(() => window.streamer.getState().inbox.deals)
check((await deals()).length === 0, 'Enter before the reply is typed takes nothing')
for (let i = 0; i < 6; i++) await page.keyboard.press('KeyK')
await shot('03-inbox-reply-typing')
for (let i = 0; i < 8; i++) await page.keyboard.press('KeyK')
await page.keyboard.press('Enter')
await run(0.2)
check((await deals()).some((d) => d.kind === 'adRead'), 'the typed reply accepts the ad read')
check((await page.locator('.sm-deals .sm-deal').count()) > 0, 'the deal has a line at the foot of chat')
await shot('04-deal-tag')

// Read the ad: click its button, then talk it through.
const before = await S(() => window.streamer.getState().money.today.income.sponsors)
await page.click('.sm-deals .sm-deal-go')
await run(0.2)
check((await deals()).some((d) => d.kind === 'adRead' && d.reading), 'the button starts the read')
await page.keyboard.press('Alt+Digit1') // the Say box shows its line while chat has focus
await run(0.1)
const sayText = await page.evaluate(() => document.querySelector('[data-say]')?.textContent ?? '')
check(sayText.includes('JUICER'), 'the Say box holds the sponsor line')
await shot('05-ad-read')
for (let i = 0; i < 3; i++) await talk(10)
await run(4)
await talk(10)
await run(1.5)
const after = await S(() => window.streamer.getState().money.today.income.sponsors)
check(after - before === 6000, `the read pays $6,000 (paid ${after - before})`)

// A guest's email: the guest meter fills (by hand here; it fills with time live); the email comes, Enter accepts it.
await S(() => {
  const s = window.streamer.getState()
  s.guests.meter = 99.95
})
await run(1)
const invite = await S(() => window.streamer.getState().inbox.mail.find((m) => m.kind === 'invite')?.id ?? null)
check(invite !== null, "the next guest's email arrives when the meter is full")
await page.keyboard.press('Alt+Digit9') // chat had focus: this brings the inbox up
await S((id) => window.streamer.act({ type: 'inbox/open', id }), invite)
check(await S(() => window.streamer.getState().desk.focus === 'inbox'), 'the inbox has focus again')
await run(0.2)
await shot('06-invite')
await page.keyboard.press('Enter')
await run(0.3)
check(await S(() => window.streamer.getState().guests.visit !== null), 'accepting starts the visit at once')
check(await S(() => window.streamer.getState().money.credit >= 14000), 'the token credit lands')
// Code on stream: the terminal fills the frame.
await page.keyboard.press('Alt+Digit4')
await page.keyboard.press('Alt+Enter')
await run(1)
await shot('07-guests-arrive')
await page.waitForSelector('.sm-ask.guest', { timeout: 8000 })
await shot('08-guest-line')
const replies = () => S(() => window.streamer.getState().guests.today).then((g) => g.answered + g.misread)
const answered0 = await replies()
await page.click('.sm-ask.guest li >> nth=0')
await run(0.3)
const answered1 = await replies()
check(answered1 === answered0 + 1, 'a click on a reply answers the line')
// The next line: answer it from the Say box (Alt+1, mash, Enter), which holds a reply to the guest.
await page.waitForSelector('.sm-ask.guest', { timeout: 25000 })
await run(0.3)
await page.keyboard.press('Alt+Digit1')
for (let i = 0; i < 30; i++) await page.keyboard.press('KeyA')
await page.keyboard.press('Enter')
await run(0.3)
const answered2 = await S(() => window.streamer.getState().guests.today.answered)
const lineGone = (await page.locator('.sm-ask.guest').count()) === 0
check(answered2 >= 1 && lineGone, 'the Say line sent to the guest answers them')
await shot('09-answered')

// End the stream: Escape, then the button; the summary shows the day.
await page.keyboard.press('Escape')
await page.click('text=End the stream')
await run(0.6)
check(await S(() => window.streamer.getState().clock.phase === 'summary'), 'ending the stream opens the summary')
check(/GUEST ANSWERED\d+ OF \d+/.test(await page.locator('.sm-night').textContent()), 'the receipt has the guest')
await shot('10-summary')
await run(1.8)
await page.keyboard.press('Enter')
await run(0.5)
check(await S(() => window.streamer.getState().clock.phase === 'offline'), 'Enter goes to the next day')

// The ending, from the fixture the shell offers: publishing is the only one (user, 2026-12-19: "let's not have a time
// limit or fail state").
await page.goto(`${base}?game=streamer&fixture=won`)
await page.waitForFunction(() => window.streamer, null, { timeout: 15000 })
await page.evaluate(() => document.fonts.ready)
await run(0.6)
await shot('11-end-won')

await browser.close()
if (errors.length) console.error(errors.join('\n'))
if (fails.length || errors.length) process.exit(1)
console.log('all checks passed')
