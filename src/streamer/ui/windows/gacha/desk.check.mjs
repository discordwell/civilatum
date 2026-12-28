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
// A match still in its opening reads as played until that is over.
await page.waitForFunction(() => Object.values(window.streamer.getState().audience.inputs.deadwatch).includes(true), null, { timeout: 20_000 }).catch(() => {})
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

// The machine's buttons, whatever share of the stream it has, with a guest on the call or without: no word is cut, and both
// arrows of the bet can be pressed. Regression (gamblorcheck1): at 1440x900, half the stream and a guest on, the bet shrank
// to 83 px and its arrows lay outside it.
// Things at their places, not on their way there: a slow machine is still gliding when it is measured.
await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important }' })
const cut = []
for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]]) {
  await page.setViewportSize({ width, height })
  for (const guest of [false, true])
    for (const share of [1 / 3, 1 / 2, 2 / 3])
      for (const own of ['for sale', 'refused']) {
        await sim(
          ({ guest, share, own }) => {
            const s = window.streamer.getState()
            const at = s.clock.sec
            s.guests.visit = guest ? { guest: 'roon', startedAt: at, endsAt: at + 400, hello: true, nextAt: at + 300, open: null, answered: 0, misread: 0, missed: 0 } : null
            s.guests.bye = s.lights.on = s.gacha.bigWin = null
            Object.assign(s.desk, { air: ['gacha', 'term:1'], cut: share, focus: 'gacha' })
            Object.assign(s.gacha, { open: 4, bet: own === 'for sale' ? 20 : 2500, autoOwned: own !== 'for sale', auto: false }) // 20 has the longest words
            s.money.balance = own === 'for sale' ? 100_000 : 1000
            window.streamer.refresh()
          },
          { guest, share, own },
        )
        await page.waitForTimeout(500)
        if (own === 'refused') await page.keyboard.press('Space')
        await page.waitForTimeout(50)
        const bad = await sim(() => {
          const root = document.querySelector('.gg').getBoundingClientRect()
          const range = document.createRange()
          const within = (a, b) => a.left > b.left - 1 && a.right < b.right + 1
          const words = [...document.querySelectorAll('.gg-ctl :is(b, em, .gg-bet span)')].filter((w) => {
            range.selectNodeContents(w)
            const box = w.closest('button, .gg-bet').getBoundingClientRect()
            return !within(range.getBoundingClientRect(), box) || !within(box, root)
          })
          const arrows = [...document.querySelectorAll('.gg-step b')].filter((b) => {
            const { left, top, width, height } = b.getBoundingClientRect()
            return !b.parentElement.contains(document.elementFromPoint(left + width / 2, top + height / 2))
          })
          return [...words, ...arrows].map((e) => e.textContent)
        })
        if (bad.length) cut.push([`${width}x${height}${guest ? ' guest' : ''} ${share.toFixed(2)} ${own}`, ...bad])
      }
}
check('every word on the machine is whole, and both arrows can be pressed', cut.length === 0, cut)

// A light's sign stays on the stream, and with a guest on, in the column they share with you. Regression (gamblorcheck2): it
// hung over the stream's edge onto chat for as long as the light was on.
const out = []
for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]]) {
  await page.setViewportSize({ width, height })
  for (const guest of [false, true])
    for (const feeling of ['happy', 'angry'])
      for (const air of [['gacha'], ['term:1', 'gacha']]) {
        await sim(
          ({ guest, feeling, air }) => {
            const s = window.streamer.getState()
            const at = s.clock.sec
            s.guests.visit = guest ? { guest: 'roon', startedAt: at, endsAt: at + 400, hello: true, nextAt: at + 300, open: null, answered: 0, misread: 0, missed: 0 } : null
            s.guests.bye = s.gacha.bigWin = null
            Object.assign(s.audience, { interest: 70, deadSec: 0 }) // no sign while chat walks out
            s.lights.on = { feeling, cue: 'deadwatch', at, until: at + 15, face: 'none', rightSec: 0, judgedSec: 0 }
            Object.assign(s.desk, { air, cut: 0.5, focus: 'gacha' })
            window.streamer.refresh()
          },
          { guest, feeling, air },
        )
        await page.waitForTimeout(400)
        const at = await sim((guest) => {
          const box = (q) => document.querySelector(q)?.getBoundingClientRect()
          const sign = box('.sm-stream > .sm-mood')
          const room = box(guest ? '.sm-guest' : '.sm-stream')
          return !sign || !room || sign.left < room.left || sign.right > room.right ? [sign?.left, sign?.right, room?.left, room?.right] : null
        }, guest)
        if (at) out.push([`${width}x${height}${guest ? ' guest' : ''} ${feeling} ${air}`, ...at])
      }
}
check("a light's sign stays on the stream, over you", out.length === 0, out)

await sim(() => {
  const s = window.streamer.getState()
  Object.assign(s.gacha, { autoOwned: false, auto: true })
  s.money.balance = 100_000
  window.streamer.refresh()
})
// Regression (the coordinator, 2026-12-28): one A, typed into a window that did not have the keys, spent $40,000.
const owned = () => sim(() => window.streamer.getState().gacha.autoOwned)
const type = async (keys) => {
  for (const k of keys) await page.keyboard.press(k)
  await page.waitForTimeout(150)
}
await type('aha')
check('typing buys nothing, and the last A asks', !(await owned()) && (await page.locator('.gg-auto.gg-on').count()) === 1)
await type('h')
check('any other key takes the question back', (await page.locator('.gg-auto.gg-on').count()) === 0)
await type('aa')
check('A twice buys Claude Auto-Spin', await owned())

check('no page errors', errors.length === 0, errors)
await browser.close()
process.exit(failed ? 1 : 0)
