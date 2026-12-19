// A chat ask's reply answered with a held click while another window has the keys, in headless Chrome with a real
// mouse: press on reply 1, hold 90 ms, let go, and the ask is answered (verify-day1-w3h: the press gave chat the keys,
// the replies lost their "off" look and moved, and the release landed off the reply, so a held click answered nothing).
// In each of the four layouts, at 1440x900 and 1280x720. Exits 1 on a failure.
//
//   node node_modules/vite/bin/vite.js --port 5462 --strictPort &
//   node src/streamer/ui/windows/chat/reply.check.mjs http://127.0.0.1:5462/
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5462/'
const HOLD_MS = 90
const url = `${base}?game=streamer&only=ui-live&fixture=midRun&panes=all&run=1&seed=7&voice=fake&speech=fake&camera=fake`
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
  await page.waitForFunction(() => window.streamer?.getState()?.clock.phase === 'live')
  await page.waitForTimeout(500)
  const at = `${width}x${height}`
  const sim = (f, arg) => page.evaluate(f, arg)
  for (const slot of [0, 1, 2, 3]) {
    const where = `${at} layout ${slot + 1}`
    const laid = await sim((slot) => {
      const st = window.streamer
      if (!st.getState().desk.presets[slot]) return false
      st.act({ type: 'desk/preset', slot })
      return true
    }, slot)
    if (!laid) {
      console.log(`--   ${where}: no such layout`)
      continue
    }
    // Another window has the keys, and an ask opens now (the chat part page's "Ask now").
    const away = await sim(() => {
      const st = window.streamer
      const s = st.getState()
      const shown = s.desk.windows.filter((w) => !w.minimized).map((w) => w.active)
      const pane = ['term:1', 'term:2', 'gacha', 'roblox'].find((p) => shown.includes(p)) ?? 'term:1'
      st.act({ type: 'desk/focus', pane })
      const now = st.getState()
      now.chat.asks = []
      now.chat.nextAsk = now.clock.sec
      return now.desk.focus
    })
    await page.waitForFunction(() => window.streamer.getState().chat.asks.length > 0, null, { timeout: 15000 })
    await page.waitForTimeout(400)
    const target = await sim(() => {
      const li = document.querySelector('[data-pane="chat"] .sm-ask.front .sm-ask-replies li')
      const b = li?.getBoundingClientRect()
      const s = window.streamer.getState()
      const id = li?.closest('[data-ask]')?.getAttribute('data-ask') ?? null
      return b && b.width > 0 ? { x: b.x + b.width / 2, y: b.y + b.height / 2, id: Number(id), focus: s.desk.focus } : null
    })
    if (!target) {
      expect(false, `${where}: the front ask's reply 1 is drawn`)
      continue
    }
    expect(target.focus !== 'chat', `${where}: ${away} has the keys, not chat`)
    await page.mouse.move(target.x, target.y)
    await page.mouse.down()
    await page.waitForTimeout(HOLD_MS)
    await page.mouse.up()
    await page.waitForTimeout(250)
    const after = await sim((id) => {
      const s = window.streamer.getState()
      return { open: s.chat.asks.some((a) => a.id === id) }
    }, target.id)
    expect(!after.open, `${where}: mouse down, ${HOLD_MS} ms, mouse up on reply 1 answers the ask`)
    await page.mouse.move(width / 2, 4)
  }
  expect(errors.length === 0, `${at}: no page errors${errors.length ? ` (${errors.join('; ')})` : ''}`)
  await page.close()
}
await browser.close()
console.log(failures.length ? `${failures.length} failed` : 'all passed')
process.exit(failures.length ? 1 : 0)
