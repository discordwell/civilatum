// Takes the picture one sees where a link to the version before the finished one is posted, public/cheese/island/og.jpg (1200x630), and the one a phone puts on its home screen, icon.png (180x180), from the
// game itself: he has just looked round, and the title stands behind him. It needs a graphics card. Again after the look of the island or of him has changed (the finished game's: og-cheese.mjs):
//
//   VITE_GAME=cheese pnpm vite build --outDir /tmp/cheese && node scripts/og-island.mjs /tmp/cheese/island
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const [dist, out = fileURLToPath(new URL('../public/cheese/island/', import.meta.url)), only] = process.argv.slice(2)
if (!dist) { console.log('og-island.mjs <built page> [out folder]'); process.exit(2) }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }
const server = createServer((q, r) => {
  const path = join(dist, new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html'))
  if (!existsSync(path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' })
  createReadStream(path).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise((go) => server.once('listening', go))
const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}), headless: true, args: process.env.GPU_ARGS?.split(' ') ?? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
/** Without a graphics card: PATIENCE=8, and every wait is so many times as long. */
const PATIENCE = Number(process.env.PATIENCE ?? 1)
/** The page's clock goes by our hand, so that it is the same picture every time. */
const byHand = () => {
  let [t, waits] = [0, []]
  window.requestAnimationFrame = (f) => waits.push(f)
  window.cancelAnimationFrame = () => {}
  window.pictures = (n) => {
    for (let i = 0; i < n; i++) {
      t += 1000 / 60
      const now = waits
      waits = []
      for (const f of now) f(t)
    }
  }
}
const taken = async (width, height, scale, at, options) => {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale })).newPage()
  page.setDefaultTimeout(30000 * PATIENCE)
  await page.addInitScript(byHand)
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.addStyleTag({ content: '#boot, .cheese-buttons, .cheese-hint, .isle-goal { display: none !important }' })
  await page.waitForFunction(() => { pictures(1); return performance.getEntriesByName('cheese:first').length }, null, { polling: 20 })
  // The first seconds of whoever comes by a link have only half of the island. Here all of it is waited for, and then he begins again: a rainbow stands behind the title.
  await page.waitForFunction(() => { pictures(2); return !cheese.world.map.places.some((p) => p.later) }, null, { polling: 20, timeout: 120000 * PATIENCE })
  await page.keyboard.press('p')
  await page.evaluate(() => pictures(12))
  await page.getByRole('button', { name: 'Start again' }).click()
  await page.getByRole('button', { name: 'Are you sure?' }).click()
  await page.waitForFunction(() => { pictures(1); return cheese.state().tick < 40 && !document.querySelector('[role=dialog]') }, null, { polling: 20, timeout: 60000 * PATIENCE })
  // So many ticks of the run: the warming up takes as many pictures as it takes.
  await page.evaluate((till) => { while (cheese.state().tick < till) pictures(1) }, at)
  const picture = await page.screenshot(options)
  await page.close()
  return picture
}
try {
  const [from, till, step] = only ? only.split(',').map(Number) : [84, 84, 1]
  for (let at = from; at <= till; at += step) await taken(1200, 630, 1, at, { path: join(out, only ? `og-${at}.jpg` : 'og.jpg'), type: 'jpeg', quality: 90 })
  // He alone, twice as fine, and made small.
  const him = await taken(1200, 630, 2, from, { type: 'png', clip: { x: 128, y: 106, width: 306, height: 306 } })
  const small = await browser.newPage({ viewport: { width: 180, height: 180 } })
  await small.setContent(`<body style="margin:0"><img width="180" height="180" style="display:block" src="data:image/png;base64,${him.toString('base64')}">`)
  await small.screenshot({ path: join(out, 'icon.png') })
} finally {
  await browser.close()
  server.close()
}
