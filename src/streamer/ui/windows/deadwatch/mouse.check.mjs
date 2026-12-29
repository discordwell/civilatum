// Whoever aims with the mouse in Deadwatch keeps it: a lesson of day 1 or the desk takes the match off the stream, and the
// match has the mouse again as soon as it is back, till the player gives it back himself. Regression (day 1's check,
// 2026-12-28): after the lesson about his face the mouse was free, the ghouls came and the view did not turn, because the
// view asked whether it had the mouse when it was already gone; and a click during the count-in did nothing. Exits 1 on a
// failed check.
//
//   npx vite --port 5421 &
//   node src/streamer/ui/windows/deadwatch/mouse.check.mjs http://localhost:5421/
import { chromium } from 'playwright-core'

const base = `${process.argv[2] ?? 'http://localhost:5421/'}?game=streamer&fixture=fresh&voice=fake&speech=fake&camera=fake`
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))

let failed = 0
const check = (name, ok, seen) => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(seen)}`}`)
}
const sim = (f, arg) => page.evaluate(f, arg)
const until = (f) => page.waitForFunction(f, null, { timeout: 30_000 })
const taken = () => sim(() => document.pointerLockElement?.getAttribute('aria-label') === 'Deadwatch')
const act = (a) => sim((a) => window.streamer.act(a), a)
const shots = () => sim(() => window.__deadwatchMatch().totals.shots)
const click = async () => {
  await page.mouse.click(420, 260)
  await page.waitForTimeout(300)
}

/** Day 1 up to the count-in after the lesson about his face, the mouse taken before it or not. */
async function faceLesson(withMouse) {
  await page.goto(base)
  await until(() => window.streamer?.getState())
  await act({ type: 'clock/goLive' })
  await act({ type: 'desk/show', pane: 'deadwatch' })
  await until(() => document.activeElement?.getAttribute('aria-label') === 'Deadwatch')
  if (withMouse) await click()
  check(withMouse ? 'a click takes the mouse' : 'without a click it is free', (await taken()) === withMouse)
  await sim(() => void (window.streamer.getState().intro.play.waves = 1))
  await until(() => window.streamer.getState().desk.faceFills)
  check('the lesson about his face frees it', !(await taken()))
  await page.keyboard.press('Enter')
  for (const [key, step] of [['=', 'happy'], ['-', 'angry']]) {
    await page.waitForFunction((step) => window.streamer.getState().intro.face.step === step, step)
    await page.keyboard.down(key)
    await until(step === 'happy' ? () => window.streamer.getState().intro.face.step === 'angry' : () => window.streamer.getState().intro.learned.length === 2)
    await page.keyboard.up(key)
  }
  await page.waitForTimeout(300)
}

await faceLesson(false)
check('whoever plays on keys is given no mouse', !(await taken()))
await click()
check('a click during the count-in takes it, and fires no shot', (await taken()) && (await shots()) === 0, { taken: await taken(), shots: await shots() })

await faceLesson(true)
check('whoever aimed with it has it again during the count-in', await taken())
await act({ type: 'desk/air', pane: 'deadwatch', zone: 'off' })
await page.waitForTimeout(300)
check('off the stream it is free', !(await taken()))
await act({ type: 'desk/show', pane: 'deadwatch' })
await page.waitForTimeout(500)
check('back on, the match has it again', await taken())
await page.keyboard.press('KeyT')
await page.waitForTimeout(300)
check('T opens his line and frees it', !(await taken()) && (await sim(() => window.streamer.getState().senses.line.open !== null)))
const before = await sim(() => window.__deadwatchMatch().t)
await page.keyboard.type('reload is a word', { delay: 40 })
check('and the match waits, with a full gun', (await sim(() => window.__deadwatchMatch().t)) === before && (await sim(() => window.__deadwatchMatch().player.reloadUntil)) === null)
await page.keyboard.press('Enter')
await page.waitForTimeout(400)
check('said, the match has the mouse again', await taken())
await page.keyboard.press('Escape')
await page.waitForTimeout(300)
check('Esc gives it back and pauses nothing', !(await taken()) && !(await sim(() => window.streamer.getState().clock.paused)))
await act({ type: 'desk/air', pane: 'deadwatch', zone: 'off' })
await page.waitForTimeout(300)
await act({ type: 'desk/show', pane: 'deadwatch' })
await page.waitForTimeout(500)
check('and it stays free from then on', !(await taken()))


// Regression (2026-12-29): the pause card took the keyboard with it, and after Esc and Esc again the match ran while W did nothing.
const where = () => sim(() => [window.__deadwatchMatch().player.x, window.__deadwatchMatch().player.z ?? window.__deadwatchMatch().player.y].join())
await act({ type: 'clock/pause', paused: true })
await page.waitForTimeout(300)
await act({ type: 'clock/pause', paused: false })
await page.waitForTimeout(300)
const stood = await where()
await page.keyboard.down('KeyW')
await page.waitForTimeout(700)
await page.keyboard.up('KeyW')
check('after a pause W walks without a click', (await where()) !== stood, { stood, now: await where() })
check('no page error', errors.length === 0, errors)
await browser.close()
process.exit(failed ? 1 : 0)
