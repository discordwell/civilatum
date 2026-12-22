// A click on the facecam leaves the keyboard where it was, in headless Chrome with a real mouse: Deadwatch on air with
// the keys, the facecam over its top-right corner, a click on the facecam's picture and a press on its title bar.
// Deadwatch takes its keys only while it has the browser's focus; verify-screens-w3i-r3: a click on the facecam took
// it, and Deadwatch read idle while the desk still said it had the keys. Exits 1 on a failure.
//
//   node node_modules/vite/bin/vite.js --port 5462 --strictPort &
//   node src/streamer/ui/desk/face.check.mjs http://localhost:5462/
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5462/'
const url = `${base}?game=streamer&only=ui-live&fixture=fresh&run=1&seed=7&voice=fake&speech=fake&camera=fake`
const failures = []
const check = (ok, what, seen) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(seen)}`}`)
  if (!ok) failures.push(what)
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
await page.goto(url)
await page.waitForFunction(() => window.streamer?.getState())
await page.waitForSelector('[data-pane="facecam"] .sm-win-body')
await page.waitForTimeout(800)

const keys = () =>
  page.evaluate(() => ({
    desk: window.streamer.getState().desk.focus,
    browser: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName,
  }))
const box = (sel) => page.locator(sel).boundingBox()

await page.keyboard.press('Alt+3')
await page.waitForTimeout(400)
let k = await keys()
check(k.desk === 'deadwatch' && k.browser === 'Deadwatch', 'Alt+3 gives Deadwatch the desk focus and the keyboard', k)

const game = await box('[data-pane="deadwatch"] .sm-win-body')
const face = await box('[data-pane="facecam"] .sm-win-body')
const over = face && game && face.x < game.x + game.width && game.x < face.x + face.width && face.y < game.y + game.height
check(!!over, 'the facecam lies over Deadwatch', { game, face })

await page.mouse.click(face.x + face.width / 2, face.y + face.height / 2)
await page.waitForTimeout(300)
k = await keys()
check(k.desk === 'deadwatch' && k.browser === 'Deadwatch', 'a click on the facecam leaves Deadwatch the keys', k)

const bar = await box('[data-pane="facecam"] .sm-win-bar')
await page.mouse.move(bar.x + 20, bar.y + bar.height / 2)
await page.mouse.down()
await page.mouse.up()
await page.waitForTimeout(300)
k = await keys()
check(k.desk === 'deadwatch' && k.browser === 'Deadwatch', 'a press on its title bar leaves Deadwatch the keys', k)

await page.mouse.click(game.x + game.width * 0.3, game.y + game.height * 0.6)
await page.waitForTimeout(300)
k = await keys()
check(k.desk === 'deadwatch' && k.browser === 'Deadwatch', 'a click on Deadwatch itself keeps them', k)

// That click gave Deadwatch the mouse as well: Esc gives it back to the desk.
await page.keyboard.press('Escape')
await page.waitForTimeout(300)

// The press that keeps the keyboard still carries the facecam by its title bar.
const from = await box('[data-pane="facecam"] .sm-win-bar')
await page.mouse.move(from.x + 20, from.y + from.height / 2)
await page.mouse.down()
for (let i = 1; i <= 10; i++) await page.mouse.move(from.x + 20 - 30 * i, from.y + from.height / 2 + 25 * i)
await page.mouse.up()
await page.waitForTimeout(400)
const to = await box('[data-pane="facecam"] .sm-win-bar')
check(Math.abs(to.x - from.x) + Math.abs(to.y - from.y) > 50, 'its title bar still carries the facecam', { from, to })

check(errors.length === 0, 'no page errors', errors)
await browser.close()
process.exit(failures.length ? 1 : 0)
