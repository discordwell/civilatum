// Screenshots of the cartoon face: every mood (calm and at its big reaction) and every scripted camera reaction, at
// both facecam sizes, plus the sheets and the part page with its controls. Exits 1 on a page error.
//
//   npx vite --port 5434 --host 127.0.0.1 &
//   node src/streamer/senses/avatar/shots.mjs [http://127.0.0.1:5434/] [out dir]
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5434/'
const out = process.argv[3] ?? '.drafts/streamer/shots/avatar'
mkdirSync(out, { recursive: true })
const part = `${base}?game=streamer&only=senses-avatar`
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true })
const errors = []
const open = async (query, viewport = { width: 1300, height: 900 }) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(`${query}: ${e}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`${query}: ${m.text()}`))
  await page.goto(`${part}${query}`)
  await page.waitForSelector('svg[role=img]')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  return page
}

for (const grid of ['moods', 'reactions']) {
  const page = await open(`&grid=${grid}`, { width: 1300, height: 700 })
  await page.screenshot({ path: join(out, `sheet-${grid}.png`), fullPage: true })
  for (const tile of await page.locator('.av-tile').all()) {
    const note = slug(await tile.getAttribute('data-note'))
    await tile.locator('.av-big .av-cam-body').screenshot({ path: join(out, `${grid}-${note}-228.png`) })
    await tile.locator('.av-small .av-cam-body').screenshot({ path: join(out, `${grid}-${note}-120.png`) })
  }
  await page.close()
}

{
  const page = await open('&mood=happy')
  await page.screenshot({ path: join(out, 'page.png') })
  await page.close()
}

await browser.close()
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`shots in ${out}`)
