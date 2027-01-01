// The seven channels on the page after the show (AllPlaying.tsx), eight pictures of each, taken from the game itself: scenes.ts says
// what each of them does. Take them again when the island or the mouse looks different.
//
//   VITE_GAME=streamer npx vite build --outDir .shots/dist      (or any address where the streamer page is served)
//   node src/streamer/launch/strips/shoot.mjs http://localhost:5422/ [feed]
//
// Eight pictures stand in a row in one file, 400 by 294 each; of Greg, for the drawn pictures of the show, three without a background. Afterwards look at all of them.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5422/'
const FEEDS = ['gary', 'lagsalot', 'chum', 'slots', 'bigTony', 'code', 'telly', 'greg'].filter((f) => !process.argv[3] || f === process.argv[3])
const QUALITY = 0.55

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] })
for (const feed of FEEDS) {
  const cut = feed === 'greg'
  const [N, W, H] = cut ? [3, 380, 290] : [8, 400, 294]
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })
  page.on('pageerror', (e) => console.log(`page error in ${feed}: ${e}`))
  await page.goto(`${base}?game=streamer&only=launch&scene=strip&feed=${feed}`)
  const pics = []
  for (let i = 0; i < (cut ? 2 * N : N); i++) {
    await page.waitForFunction(() => window.strip, null, { timeout: 60_000 })
    await page.evaluate((k) => window.strip(k), i)
    await page.waitForTimeout(80)
    await page.waitForFunction(() => window.stripReady(), null, { timeout: 60_000, polling: 50 })
    pics.push((await page.screenshot({ type: 'png' })).toString('base64'))
  }
  const strip = await page.evaluate(async ([all, n, w, h, quality]) => {
    const sheet = () => {
      const c = Object.assign(document.createElement('canvas'), { width: w * n, height: h }).getContext('2d')
      c.imageSmoothingQuality = 'high'
      return c
    }
    const [c, dark] = [sheet(), sheet()]
    for (const [i, data] of all.entries()) {
      const img = new Image()
      img.src = `data:image/png;base64,${data}`
      await img.decode()
      ;(i < n ? c : dark).drawImage(img, (i % n) * w, 0, w, h)
    }
    if (all.length > n) {
      // Where white and black shine through alike there is nothing, and where neither does he is.
      const [a, b] = [c, dark].map((x) => x.getImageData(0, 0, w * n, h))
      const [white, black] = [a, b].map(({ data }) => (data[0] + data[1] + data[2]) / 3)
      for (let i = 0; i < a.data.length; i += 4) {
        const through = Math.min(1, Math.max(0, [0, 1, 2].reduce((sum, k) => sum + a.data[i + k] - b.data[i + k], 0) / 3 / (white - black)))
        const is = through > 0.97 ? 0 : 1 - through
        for (const k of [0, 1, 2]) a.data[i + k] = is ? (b.data[i + k] - through * black) / is : 0
        a.data[i + 3] = 255 * is
      }
      c.putImageData(a, 0, 0)
    }
    return c.canvas.toDataURL('image/webp', quality).split(',')[1]
  }, [pics, N, W, H, cut ? 0.8 : QUALITY])
  const bytes = Buffer.from(strip, 'base64')
  writeFileSync(new URL(`${feed}.webp`, import.meta.url), bytes)
  console.log(`${feed}: ${Math.round(bytes.length / 1024)} kB`)
  await page.close()
}
await browser.close()
