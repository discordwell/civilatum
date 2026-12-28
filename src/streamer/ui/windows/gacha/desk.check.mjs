// Gacha Gamblor and Deadwatch on the real desk, with a real mouse and keyboard: exits 1 on any failed check.
//
//   npx vite --port 5421 &
//   node src/streamer/ui/windows/gacha/desk.check.mjs http://localhost:5421/
import { chromium } from 'playwright-core'

const base = `${process.argv[2] ?? 'http://localhost:5421/'}?game=streamer&fixture=midRun&voice=fake&speech=fake&camera=fake`
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(base)
await page.waitForFunction(() => window.streamer?.getState())
await page.waitForTimeout(800)

let failed = 0
const check = (name, ok, seen) => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(seen)}`}`)
}
const sim = (f, arg) => page.evaluate(f, arg)
const balls = () => sim(() => window.streamer.getState().gacha.machine.nextId)
const body = (pane) => page.locator(`[data-air="${pane}"] .sm-part-body`).boundingBox()

// Gacha Gamblor beside the code, the keys on the code: a click that brings the window forward never spends (SPEC 10); a
// click on the focused board does.
await sim(() => {
  const { act } = window.streamer
  act({ type: 'desk/air', pane: 'term:1', zone: 'fill' })
  act({ type: 'desk/air', pane: 'gacha', zone: 'left' })
  act({ type: 'desk/focus', pane: 'term:1' })
})
await page.waitForTimeout(600)
const g = await body('gacha')
const at = { x: g.x + g.width / 2, y: g.y + g.height * 0.45 }
let n = await balls()
const spent = () => sim(() => window.streamer.getState().money.today.spent.gacha)
const before = await spent()
await page.mouse.click(at.x, at.y)
await page.waitForTimeout(150)
check('a click that focuses Gacha drops no ball', (await balls()) === n && (await sim(() => window.streamer.getState().desk.focus)) === 'gacha', await balls())
await page.mouse.click(at.x, at.y)
await page.waitForTimeout(150)
check('a click on the focused board drops a ball', (await balls()) === n + 1, await balls())
await page.keyboard.press('Space')
await page.keyboard.press('x')
await page.waitForTimeout(150)
check('Space drops one and X drops ten', (await balls()) === n + 12, await balls())
check('each ball was charged at the bet', (await spent()) - before === 12 * (await sim(() => window.streamer.getState().gacha.bet)), await spent())
await page.waitForTimeout(4200)
check('balls bank their payouts as they land', (await sim(() => window.streamer.getState().money.today.income.gacha)) > 0)
await page.keyboard.press('Alt+4')
n = await balls()
await page.locator('[data-pane="gacha"] .gg-spin').click()
await page.waitForTimeout(150)
check('the Spin button spins from another pane', (await balls()) === n + 1)

// Deadwatch: Alt+3 puts it on air with the keyboard; it reports play; Alt+4 takes the keyboard back and it reads idle.
await page.keyboard.press('Alt+3')
await page.waitForTimeout(400)
const o = await sim(() => ({ focus: window.streamer.getState().desk.focus, active: document.activeElement?.getAttribute('aria-label') }))
check('Alt+3 gives Deadwatch the desk focus and the keyboard', o.focus === 'deadwatch' && o.active === 'Deadwatch', o)
const ob = await body('deadwatch')
for (let i = 0; i < 30; i++) {
  await page.mouse.move(ob.x + ob.width * (0.3 + 0.4 * Math.sin(i / 3)), ob.y + ob.height * 0.45)
  if (i % 5 === 0) await page.mouse.down(), await page.mouse.up()
  await page.waitForTimeout(100)
}
const played = await sim(() => window.streamer.getState().deadwatch.last)
check('the match reports to the sim, read as someone playing', played?.status.kind !== 'idle', played)
await page.keyboard.press('Alt+4')
await page.waitForTimeout(3500)
const away = await sim(() => ({ active: document.activeElement?.getAttribute('aria-label'), inputs: window.streamer.getState().audience.inputs.deadwatch }))
check('Alt+4 takes the keyboard back and Deadwatch reads as left alone', away.active !== 'Deadwatch' && (away.inputs.idle || away.inputs.away), away)

// Off the stream, the match pauses (no reports); back on, it carries on reporting.
await sim(() => window.streamer.act({ type: 'desk/air', pane: 'deadwatch', zone: 'off' }))
const lastAt = await sim(() => window.streamer.getState().deadwatch.last.at)
await page.waitForTimeout(2000)
check('off the stream Deadwatch sends no reports', (await sim(() => window.streamer.getState().deadwatch.last.at)) === lastAt)
await sim(() => window.streamer.act({ type: 'desk/focus', pane: 'deadwatch' }))
await page.waitForTimeout(4000)
check('back on, it reports again', (await sim(() => window.streamer.getState().deadwatch.last.at)) > lastAt)

check('no page errors', errors.length === 0, errors)
await browser.close()
process.exit(failed ? 1 : 0)
