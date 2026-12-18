// The guest's call docked in the strip along the frame's bottom edge (code on both sides of the frame), checked in
// headless Chrome with a real mouse: a pointer on the folded line opens its replies, and they stay open while the
// pointer travels, a step at a time as a hand moves, from the left end, the middle or the right end of the fold row to
// each reply; a click there answers the line (verify-playfix-w3g-r2: the replies opened above the guest's words, which
// took no pointer, so the first step off the fold row closed them and only a one-step jump reached a reply). At
// 1440x900 and 1280x720. Exits 1 on a failure. Shots go to the folder given, if one is.
//
//   npx vite --port 5482 &
//   node src/streamer/ui/windows/call/strip.check.mjs http://127.0.0.1:5482/ [shots-folder]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5482/'
const shots = process.argv[3] ?? null
// The call part page: a guest on call with a line open and one terminal filling the frame, so the call is in the strip.
const url = `${base}?game=streamer&only=ui-windows-call&stage=call`
const STEPS = 12
const failures = []
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
]) {
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(url)
  await page.waitForSelector('[data-call-strip] .sm-call-line.folded .sm-call-fold', { timeout: 30000 })
  await page.waitForTimeout(500)
  const at = `${width}x${height}`
  const box = (sel) => page.evaluate((sel) => {
    const b = document.querySelector(sel)?.getBoundingClientRect()
    return b ? { x: b.x, y: b.y, width: b.width, height: b.height } : null
  }, sel)
  const fold = await box('[data-call-strip] .sm-call-fold')
  /** Whether the replies show, and whether what the pointer is on is the line or its replies. */
  const state = (x, y) => page.evaluate(([x, y]) => {
    const e = document.querySelector('[data-call-strip] .sm-call-line .replies')
    const open = !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0
    const hit = document.elementFromPoint(x, y)
    return { open, on: !!hit?.closest('[data-call-strip] .sm-call-line'), hit: hit ? String(hit.className || hit.tagName) : '-' }
  }, [x, y])
  const away = async () => {
    await page.mouse.move(width / 2, 4)
    await page.waitForTimeout(120)
  }
  const reply = (i) => page.evaluate((i) => {
    const b = document.querySelectorAll('[data-call-strip] .sm-call-line .replies button')[i]?.getBoundingClientRect()
    return b && b.width > 0 ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null
  }, i)
  /** From a point on the fold row to reply `i` in STEPS moves; what went wrong on the way, if anything. */
  const travel = async (from, i) => {
    await away()
    await page.mouse.move(from.x, from.y)
    await page.waitForTimeout(150)
    if (!(await state(from.x, from.y)).open) return 'the replies did not open on the fold row'
    const to = await reply(i)
    if (!to) return `reply ${i} is not drawn`
    for (let k = 1; k <= STEPS; k++) {
      const x = from.x + ((to.x - from.x) * k) / STEPS
      const y = from.y + ((to.y - from.y) * k) / STEPS
      await page.mouse.move(x, y)
      await page.waitForTimeout(16)
      const st = await state(x, y)
      if (!st.open || !st.on) return `step ${k} of ${STEPS} at (${Math.round(x)}, ${Math.round(y)}): ${st.open ? 'open' : 'shut'}, on ${st.hit}`
    }
    return null
  }
  const ends = { left: fold.x + 12, middle: fold.x + fold.width / 2, right: fold.x + fold.width - 12 }
  for (const [end, x] of Object.entries(ends))
    for (let i = 0; i < 3; i++) {
      const wrong = await travel({ x, y: fold.y + fold.height / 2 }, i)
      expect(wrong === null, `${at}: from the fold row's ${end} to reply ${i + 1} the replies stay open${wrong ? ` (${wrong})` : ''}`)
    }
  // A click-only reply, reached the way a hand moves, answers the line.
  const keyed = await page.evaluate(() =>
    [...document.querySelectorAll('[data-call-strip] .replies button')].findIndex((b) => b.querySelector('kbd')),
  )
  const pick = keyed === 1 ? 2 : 1
  const before = await page.evaluate(() => window.streamer.getState().guests.visit?.answered ?? -1)
  const wrong = await travel({ x: ends.left, y: fold.y + fold.height / 2 }, pick)
  if (shots) await page.screenshot({ path: `${shots}/strip-${at}-reply-${pick + 1}.png` })
  if (wrong === null) await page.mouse.down(), await page.mouse.up()
  await page.waitForTimeout(300)
  const after = await page.evaluate(() => window.streamer.getState().guests.visit?.answered ?? -1)
  expect(after === before + 1, `${at}: a click on reply ${pick + 1}, reached in ${STEPS} steps, answers the line (${before} -> ${after})`)
  expect(errors.length === 0, `${at}: no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`)
  await page.close()
}
await browser.close()
if (failures.length) console.log(`${failures.length} failed`)
process.exit(failures.length ? 1 : 0)
