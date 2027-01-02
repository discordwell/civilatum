// The seven channels on the page after the show (AllPlaying.tsx), up to sixteen pictures of each, and the picture of the finished game that stands wherever that stands still (builds/titles/Alp.tsx), all taken from the games
// themselves: scenes.ts says what is in each of them. Take them again when the alp, the island or the mouse looks different.
//
//   VITE_GAME=streamer npx vite build --outDir .shots/dist      (or any address where the streamer page is served)
//   node src/streamer/launch/strips/shoot.mjs http://localhost:5422/ [feed ...]
//
// The pictures of a channel stand in a row in one file, 400 by 294 each, and that is never larger than MOST; of Greg, for the drawn pictures of the show, three without a background. Afterwards look at all of them.
// Without a graphics card it takes ten seconds a picture.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const [base = 'http://localhost:5422/', ...only] = process.argv.slice(2)
const WHAT = ['gary', 'lagsalot', 'chum', 'slots', 'bigTony', 'code', 'telly', 'greg', 'card'].filter((f) => !only.length || only.includes(f))
/** Bytes, and the best a picture may be if there is room for that. */
const MOST = { strip: 148_000, card: 195_000 }, BEST = { strip: 0.8, card: 0.92 }

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'])] })
for (const feed of WHAT) {
  const cut = feed === 'greg', one = feed === 'card'
  const [W, H, sharp] = cut ? [380, 290, 2] : one ? [1600, 900, 1] : [400, 294, 2]
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: sharp })
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log(`page error in ${feed}: ${e}`))
  await page.goto(`${base}?game=streamer&only=launch&scene=strip&feed=${feed}&quality=0`)
  await page.waitForFunction(() => window.strip, null)
  const pics = [], many = await page.evaluate(() => window.stripMany), N = cut ? many / 2 : many
  const comes = async (i, quick) => {
    await page.evaluate(([k, q]) => window.strip(k, q), [i, quick])
    await page.waitForFunction(() => window.stripReady(), null, { polling: 50 })
  }
  // Once round quickly, for nobody, and then on without a break: shadows and light settle from picture to picture, and after a new beginning the first one of each round had flashed (2027-01-01).
  const first = feed === 'greg' || one ? 0 : many
  for (let i = 0; i < first; i++) await comes(i, true)
  for (let i = first; i < first + many; i++) {
    await comes(i, false)
    pics.push((await page.screenshot({ type: 'png' })).toString('base64'))
  }
  const { data, quality } = await page.evaluate(async ([all, n, w, h, best, most]) => {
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
    // As good as there is room for.
    for (let quality = best; ; quality -= 0.02) {
      const data = c.canvas.toDataURL('image/webp', quality).split(',')[1]
      if (data.length * 0.75 < most || quality < 0.1) return { data, quality }
    }
  }, [pics, N, W, H, one ? BEST.card : BEST.strip, one ? MOST.card : MOST.strip])
  const bytes = Buffer.from(data, 'base64')
  writeFileSync(new URL(one ? '../../builds/titles/alp.webp' : `${feed}.webp`, import.meta.url), bytes)
  console.log(`${feed}: ${Math.round(bytes.length / 1024)} kB, quality ${quality.toFixed(2)}`)
  await page.close()
}
await browser.close()
