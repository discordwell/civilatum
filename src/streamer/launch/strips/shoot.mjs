// The seven channels on the page after the show (AllPlaying.tsx), eight pictures of each, taken from the game itself: scenes.ts says
// what each of them does. Take them again when the island or the mouse looks different.
//
//   VITE_GAME=streamer npx vite build --outDir .shots/dist      (or any address where the streamer page is served)
//   node src/streamer/launch/strips/shoot.mjs http://localhost:5422/ [feed]
//
// Eight pictures stand in a row in one file, 400 by 294 each. Afterwards look at all of them.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5422/'
const FEEDS = ['gary', 'lagsalot', 'chum', 'slots', 'bigTony', 'code', 'telly'].filter((f) => !process.argv[3] || f === process.argv[3])
const [N, W, H, QUALITY] = [8, 400, 294, 0.55]

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] })
for (const feed of FEEDS) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })
  page.on('pageerror', (e) => console.log(`page error in ${feed}: ${e}`))
  await page.goto(`${base}?game=streamer&only=launch&scene=strip&feed=${feed}`)
  const pics = []
  for (let i = 0; i < N; i++) {
    await page.waitForFunction(() => window.strip, null, { timeout: 60_000 })
    await page.evaluate((k) => window.strip(k), i)
    await page.waitForTimeout(80)
    await page.waitForFunction(() => window.stripReady(), null, { timeout: 60_000, polling: 50 })
    pics.push((await page.screenshot({ type: 'png' })).toString('base64'))
  }
  const strip = await page.evaluate(async ([all, w, h, quality]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w * all.length, height: h })
    const c = canvas.getContext('2d')
    c.imageSmoothingQuality = 'high'
    for (const [i, data] of all.entries()) {
      const img = new Image()
      img.src = `data:image/png;base64,${data}`
      await img.decode()
      c.drawImage(img, i * w, 0, w, h)
    }
    return canvas.toDataURL('image/webp', quality).split(',')[1]
  }, [pics, W, H, QUALITY])
  const bytes = Buffer.from(strip, 'base64')
  writeFileSync(new URL(`${feed}.webp`, import.meta.url), bytes)
  console.log(`${feed}: ${Math.round(bytes.length / 1024)} kB`)
  await page.close()
}
await browser.close()
