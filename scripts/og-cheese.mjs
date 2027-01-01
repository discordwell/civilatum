// Takes the picture one sees where a link to Big Cheese is posted, public/cheese/og.jpg (1200x630), and the one a phone puts on its home screen, icon.png (180x180), from the finished game itself: the yard at sunrise, and
// he in it. Again after the look of the alp or of him has changed. It looks through the workbench of Streamer Mode's page, where one may stand where one likes:
//
//   VITE_GAME=streamer pnpm vite build --outDir /tmp/streamer && node scripts/og-cheese.mjs /tmp/streamer
//
// CHROME_BIN: which browser. Without a graphics card (Linux) Mesa's painter draws it, in some minutes.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const [dist, out = fileURLToPath(new URL('../public/cheese/', import.meta.url))] = process.argv.slice(2)
if (!dist) { console.log('og-cheese.mjs <built page of Streamer Mode> [out folder]'); process.exit(2) }
/** Where he stands on the map, and which way he looks; and the two eyes, in metres from his foot: where each stands, what it looks at, how wide it is. */
const HE = { at: [8, 22.2, 76], yaw: -0.5 }
const PICTURE = { by: [-7.5, 1.5, 2.5], to: [3, 3.4, -0.6], wide: 0.8 }, FACE = { by: [3.4, 3.1, 2.6], to: [0, 3.35, 0], wide: 0.62 }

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
  const taken = async ({ by, to, wide }, options) => {
    await page.evaluate(([he, by, to, wide]) => {
      world.goto(he)
      world.run(40, '')
      const s = world.state()
      // He looks at whoever looks at him.
      s.act = { kind: 'look', tick: s.tick }
      world.run(30, '')
      const at = s.ride.at, off = (d) => at.map((v, i) => v + d[i])
      world.light({ fine: true })
      world.look({ at: off(by), aim: off(to), up: [0, 1, 0], wide, on: off([0, 2, 0]), soft: 1 })
    }, [HE, by, to, wide])
    // Twice: whoever was not in the picture before is in the next one.
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => world.look('behind'))
      await page.evaluate(([at, aim, wide, on]) => { const o = world.state().ride.at, off = (d) => o.map((v, i) => v + d[i]); world.look({ at: off(at), aim: off(aim), up: [0, 1, 0], wide, on: off(on), soft: 1 }) }, [by, to, wide, [0, 2, 0]])
      await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 100)))))
    }
    return page.screenshot(options)
  }
  await taken(PICTURE, { path: join(out, 'og.jpg'), type: 'jpeg', quality: 90 })
  const face = await taken(FACE, { type: 'png', clip: { x: 285, y: 0, width: 630, height: 630 } })
  const small = await browser.newPage({ viewport: { width: 180, height: 180 } })
  await small.setContent(`<body style="margin:0"><img width="180" height="180" style="display:block" src="data:image/png;base64,${face.toString('base64')}">`)
  await small.screenshot({ path: join(out, 'icon.png') })
} finally {
  await browser.close()
  server.close()
}
