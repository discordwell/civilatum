// Gacha Gamblor and Deadwatch on the real desk, with a real mouse and keyboard: exits 1 on any failed check.
//
//   npx vite build && python3 -m http.server 5443 -d dist --bind 127.0.0.1 &   (plain `vite` answers 403 for fonts)
//   node src/streamer/ui/windows/gacha/desk.check.mjs http://127.0.0.1:5443/
import { chromium } from 'playwright-core'

const base = `${process.argv[2] ?? 'http://127.0.0.1:5443/'}index.html?game=streamer&only=ui-live&fixture=fresh&run=1&seed=7`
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
const body = (pane) => page.locator(`[data-pane="${pane}"] .sm-win-body`).boundingBox()

// Gacha Gamblor: a click that brings the window forward never spends (SPEC 10); a click on the focused board does.
const g = await body('gacha')
const at = { x: g.x + g.width / 2, y: g.y + g.height * 0.45 }
let n = await balls()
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
check('each ball was charged at the bet', (await sim(() => window.streamer.getState().money.today.spent.gacha)) === 12 * 20)
await page.waitForTimeout(4200)
check('balls bank their payouts as they land', (await sim(() => window.streamer.getState().money.today.income.gacha)) > 0)
await page.keyboard.press('Alt+1')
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
check('Alt+4 takes the keyboard back and Deadwatch reads idle', away.active !== 'Deadwatch' && away.inputs.idle, away)

// Minimised, the match pauses (no reports); restored, it carries on reporting.
const id = await sim(() => window.streamer.getState().desk.windows.find((w) => w.tabs.includes('deadwatch')).id)
await sim((w) => window.streamer.act({ type: 'desk/minimize', window: w }), id)
const before = await sim(() => window.streamer.getState().deadwatch.last.at)
await page.waitForTimeout(2000)
check('a minimised Deadwatch sends no reports', (await sim(() => window.streamer.getState().deadwatch.last.at)) === before)
await sim(() => window.streamer.act({ type: 'desk/focus', pane: 'deadwatch' }))
await page.waitForTimeout(1600)
check('restored, it reports again', (await sim(() => window.streamer.getState().deadwatch.last.at)) > before)

check('no page errors', errors.length === 0, errors)
await browser.close()
process.exit(failed ? 1 : 0)
