// The part page's keyboard, checked in headless Chrome: after any side-panel control the game's keys still drive the
// build, and Enter while packing starts the drive instead of pressing the tier button again. Exits 1 on a failure.
//
//   npx vite --port 5422 &
//   node src/streamer/builds/keys.check.mjs http://localhost:5422/
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5422/'
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true })
const page = await browser.newPage({ viewport: { width: 1400, height: 800 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const failures = []
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}

const open = async (query) => {
  await page.goto(`${base}?game=streamer&only=builds&${query}`)
  await page.waitForFunction(() => window.__builds?.state())
}
const state = () => page.evaluate(() => window.__builds.state())
/** Metres the car covers while W is held for a second. */
const driveW = async () => {
  const a = (await state()).car.pos
  await page.keyboard.down('w')
  await page.waitForTimeout(1000)
  await page.keyboard.up('w')
  const b = (await state()).car.pos
  return Math.hypot(b[0] - a[0], b[2] - a[2])
}

// Each panel control, then W.
const controls = [
  ['a bug checkbox', () => page.getByText('The horn never stops').click()],
  ['the bug list\'s "none"', () => page.getByRole('button', { name: 'none' }).click()],
  ['the Report bug button', () => page.getByRole('button', { name: 'Report bug' }).click()],
  ['the seed box and Enter', async () => {
    await page.getByRole('spinbutton').fill('9')
    await page.keyboard.press('Enter')
  }],
]
for (const [name, use] of controls) {
  await open('tier=carGame')
  await use()
  await page.waitForTimeout(300)
  const d = await driveW()
  expect(d > 3, `W drives after ${name} (${d.toFixed(1)} m in 1 s)`)
}

// The words box: a report by words, then the keys go back to the game.
await open('tier=carGame&bugs=hornStuck')
await page.waitForTimeout(400)
await page.getByLabel('Say or type what broke').fill('the horn')
await page.keyboard.press('Enter')
await page.waitForTimeout(200)
expect((await state()).found.includes('hornStuck'), 'typed words file the bug they name')
const d = await driveW()
expect(d > 3, `W drives after the words box (${d.toFixed(1)} m in 1 s)`)
await page.keyboard.press('Escape')
await page.waitForTimeout(200)
expect((await state()).phase === 'over', 'Esc ends the playtest after the words box')

// A tier button, then Enter as the packing panel says.
await open('tier=carGame')
await page.getByRole('radio', { name: /Last Exit/ }).click()
await page.waitForTimeout(800)
const before = await state()
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
const after = await state()
expect(before.phase === 'pack' && after.phase === 'drive' && after.t > before.t, `Enter ends the packing (${before.phase} -> ${after.phase})`)

expect(errors.length === 0, `no page errors ${errors.join('; ')}`)
await browser.close()
process.exit(failures.length > 0 ? 1 : 0)
