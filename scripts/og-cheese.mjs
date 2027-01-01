// Takes the picture one sees where a link to Big Cheese is posted, public/cheese/og.jpg (1200x630), and the one a phone puts on its home screen, icon.png (180x180), from the finished game itself: on the ox's
// shoulder in the last sun, with the peak behind him. Again after the look of the alp or of him has changed. It looks through the workbench of Streamer Mode's page, where one may stand where one likes:
//
//   VITE_GAME=streamer pnpm vite build --outDir /tmp/streamer && node scripts/og-cheese.mjs /tmp/streamer
//
// CHROME_BIN: which browser. Without a graphics card (Linux) Mesa's painter draws it, in some minutes.
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const [dist, out = fileURLToPath(new URL('../public/cheese/', import.meta.url))] = process.argv.slice(2)
if (!dist) { console.log('og-cheese.mjs <built page of Streamer Mode> [out folder]'); process.exit(2) }
/** The second of the show from which the picture is. */
const MOMENT = 25.2
/** Where he stands on the map, and which way he looks; and the eye, in metres from his foot: where it stands, what it looks at, how wide it is. */
const FACE = { he: { at: [8, 22.2, 76], yaw: -0.5 }, by: [-3.5, 2.95, 0.5], to: [0, 3.2, 0], wide: 0.6 }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }
const server = createServer((q, r) => {
  let path = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/streamer/, ''))
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html')
  if (!existsSync(path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' })
  createReadStream(path).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise((go) => server.once('listening', go))
const LAVA = '/usr/share/vulkan/icd.d/lvp_icd.json', lava = process.platform === 'linux' && existsSync(LAVA)
if (lava) process.env.VK_DRIVER_FILES = process.env.VK_ICD_FILENAMES = LAVA
const browser = await chromium.launch({ ...(process.env.CHROME_BIN && { executablePath: process.env.CHROME_BIN }), headless: true,
  args: lava ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 } })).newPage()
  page.setDefaultTimeout(15 * 60000)
  await page.goto(`http://127.0.0.1:${server.address().port}/streamer/?game=streamer&only=world&play=alp&at=yard.view&still=1&bare=1&mute=1&quality=0&voice=fake&speech=fake&camera=fake`)
  await page.waitForFunction(() => window.world?.cost().triangles > 0, null, { polling: 500 })
  const taken = async ({ he, by, to, wide }, options) => {
    // The same ticks each time: then the same bees fly through it.
    await page.evaluate((he) => {
      world.goto(he)
      world.run(40, '')
      const s = world.state()
      // He looks at whoever looks at him.
      s.act = { kind: 'look', tick: s.tick }
      world.run(30, '')
      world.light({ fine: true })
    }, he)
    // Twice: whoever was not in the picture before is in the next one.
    for (let i = 0; i < 2; i++) await page.evaluate(([by, to, wide]) => new Promise((ok) => {
      const at = world.state().ride.at, off = (d) => at.map((v, k) => v + d[k])
      world.look({ at: off(by), aim: off(to), up: [0, 1, 0], wide, on: off([0, 2, 0]) })
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 100)))
    }), [by, to, wide])
    return page.screenshot(options)
  }
  // The moment in which one sees the finished game for the first time (launch/steam/Reveal.tsx): he and the ox in the last sun. The face and the title that stand over it there are not in this one.
  const show = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })).newPage()
  show.setDefaultTimeout(15 * 60000)
  await show.goto(`http://127.0.0.1:${server.address().port}/streamer/?game=streamer&only=launch&scene=show&solo&at=${MOMENT}&quality=0`)
  await show.waitForSelector('.ln-face svg')
  await show.addStyleTag({ content: '.ln-face, .st-title { opacity: 0 !important }' })
  await show.waitForTimeout(3000)
  for (const t of [MOMENT - 0.1, MOMENT - 0.05, MOMENT, MOMENT]) await show.evaluate((t) => new Promise((ok) => { window.launchAt(t); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 150))) }), t)
  await show.waitForFunction(() => !document.querySelector('.st-picture:not([hidden]) [data-drawn]'), null, { polling: 50 })
  await show.screenshot({ path: join(out, 'og.jpg'), type: 'jpeg', quality: 90, scale: 'css' })
  // Made small in the page itself: a window of 180 by 180 gives the upper half of it, twice.
  const face = (await taken(FACE, { type: 'png' })).toString('base64')
  const icon = await page.evaluate(async (face) => {
    const from = new Image(), to = Object.assign(document.createElement('canvas'), { width: 180, height: 180 }), g = to.getContext('2d')
    from.src = `data:image/png;base64,${face}`
    await from.decode()
    g.imageSmoothingQuality = 'high'
    g.drawImage(from, (from.width - from.height) / 2, 0, from.height, from.height, 0, 0, 180, 180)
    return to.toDataURL('image/png').split(',')[1]
  }, face)
  writeFileSync(join(out, 'icon.png'), Buffer.from(icon, 'base64'))
} finally {
  await browser.close()
  server.close()
}
