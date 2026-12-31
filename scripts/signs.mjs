// Can one read what is written on the island? Opens the open world of a built Streamer Mode, stands before every sign, takes two pictures, one as it is and one with nothing written on anything, and lays them on each
// other: what differs is ink, and what lies beside it is its board. For each sign that is one number (as WCAG counts it, 21 is black on white): how much lighter the one is than the other, as the colours
// come out of the shader; by day as it stands there, in the shade, and at night. The worst first; exit 1 if one is under 4.5 by day or under 3 at night.
//
//   VITE_GAME=streamer node node_modules/vite/bin/vite.js build --outDir .shots/dist --emptyOutDir && node scripts/signs.mjs .shots/dist [words] [--all] [--light=day,shade,night,sun] [--pictures=.shots/signs] [--style=trash]
//
// `words`: only those that say this (a regular expression). The same words on the same thing are looked at once, unless `--all`. `--pictures`: a picture of each that fails, in each light. It is drawn small and at the lowest quality: that is a quarter
// of a second a picture without a graphics card, and the colours are the same.
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { deflateSync } from 'node:zlib'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2), opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const [distArg, words] = args.filter((a) => !a.startsWith('--'))
if (!distArg) {
  console.error('usage: node scripts/signs.mjs <dist folder of Streamer Mode> [words] [--all] [--pictures=<folder>] [--style=trash]')
  process.exit(2)
}
const dist = resolve(distArg), all = args.includes('--all'), pictures = opt('pictures'), style = opt('style') ?? 'trash'
const [W, H] = [160, 90], lights = opt('light')?.split(',') ?? ['day', 'shade', 'night']
/** Where it is enough, by day and at night. */
const ENOUGH = { day: 4.5, sun: 4.5, shade: 4.5, night: 3 }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' }
const server = createServer((req, res) => {
  let file = join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/streamer/, ''))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))

const LAVA = '/usr/share/vulkan/icd.d/lvp_icd.json', lava = process.platform === 'linux' && existsSync(LAVA)
if (lava) process.env.VK_DRIVER_FILES = process.env.VK_ICD_FILENAMES = LAVA
const painter = process.platform === 'darwin' ? ['--use-angle=metal'] : lava ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist', '--enable-gpu'] : []
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', ...painter] })

async function page() {
  const p = await browser.newPage({ viewport: { width: W, height: H } })
  p.setDefaultTimeout(300000)
  p.on('pageerror', (e) => console.error('page error', e.message))
  await p.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window), q = new Map()
    let n = 1e6, hold = false
    window.requestAnimationFrame = (f) => { const id = ++n; q.set(id, f); if (!hold) real((t) => { const g = q.get(id); if (g) { q.delete(id); g(t) } }); return id }
    window.cancelAnimationFrame = (id) => q.delete(id)
    window.holds = () => { hold = true }
    const flat = document.createElement('canvas')
    /** One picture, and its colours before the browser has thrown them away. */
    window.taken = () => {
      const all = [...q.values()]
      q.clear()
      for (const f of all) f(performance.now())
      const c = document.querySelector('.world-stage canvas')
      ;[flat.width, flat.height] = [c.width, c.height]
      const g = flat.getContext('2d', { willReadFrequently: true })
      g.drawImage(c, 0, 0)
      return g.getImageData(0, 0, c.width, c.height)
    }
  })
  await p.goto(`http://127.0.0.1:${server.address().port}/streamer/?only=world&play=bigCheese&still=1&mute=1&bare=1&quality=3&style=${style}&signs=1`)
  await p.waitForFunction(() => window.world?.state?.(), null)
  console.log(`the island is built (${since()})`)
  await p.waitForFunction(() => { world.run(1, ''); return world.cost().triangles > 0 }, null, { polling: 500 })
  await p.evaluate(() => window.holds())
  return p
}

/** The picture of one sign in one light, as text: red, green and blue of each point. */
const take = (p, sign, light, blank, whole) => p.evaluate(([w, light, blank, whole]) => {
  const [x, y, z] = w.out, flat = Math.hypot(x, z), s = world.state(), V = 0.5, wide = Math.tan(V / 2)
  // From so near that its letters are as high as the picture, or from so far that all of it is in it.
  const shape = innerWidth / innerHeight, d = Math.max(whole ? (w.half * 1.12) / wide : 0, (Math.max(w.high, flat < 0.5 ? w.r : 0) * 0.62) / (wide / shape), 0.9)
  const up = y > 0.7 ? [-1, 0, 0] : [0, 1, 0]
  const n = flat > 0.01 ? [x / flat, z / flat] : [1, 0]
  if (!blank) s.tick += 60 // so long that the light is another one at once (draw/dusk.ts)
  s.night = light === 'night' ? 1 : 0
  world.blank(blank)
  // By day as the hour has it there; in the shade what comes from the sun is gone (that is quicker than to turn the sun, whose shadows are drawn anew then); `sun`: it stands right before the sign.
  world.light(light === 'shade' ? { weather: { glow: [0, 0, 0] } } : light === 'sun' ? { weather: { sun: [n[0] * 0.8, 0.9 + y, n[1] * 0.8] } } : {})
  world.look({ at: [w.mid[0] + x * d, w.mid[1] + y * d, w.mid[2] + z * d], aim: w.mid, up, wide: V })
  const { data, width, height } = window.taken()
  let out = ''
  for (let i = 0; i < data.length; i += 4) out += String.fromCharCode(data[i], data[i + 1], data[i + 2])
  return { width, height, dots: btoa(out) }
}, [sign, light, blank, whole]).then(({ width, height, dots }) => ({ width, height, dots: Buffer.from(dots, 'base64') }))

const linear = Float64Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4))
const bright = (d, i) => 0.2126 * linear[d[i]] + 0.7152 * linear[d[i + 1]] + 0.0722 * linear[d[i + 2]]
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]

/** Which points are ink, by the same picture without it. */
function inkOf({ dots: a, width, height }, { dots: b }) {
  const ink = new Uint8Array(width * height)
  for (let i = 0; i < ink.length; i++) ink[i] = +(Math.max(Math.abs(a[i * 3] - b[i * 3]), Math.abs(a[i * 3 + 1] - b[i * 3 + 1]), Math.abs(a[i * 3 + 2] - b[i * 3 + 2])) > 5)
  return ink
}
/** How much the ink and its board are apart: the middle of the strokes, for their edges are half board, and what lies three points beside them. Null where there is no ink to be seen. */
function apart({ dots, width, height }, ink, whole) {
  const on = [], under = []
  for (let y = 3; y < height - 3; y++) for (let x = 3; x < width - 3; x++) {
    const i = y * width + x, near = (d) => ink[i - d] + ink[i + d] + ink[i - d * width] + ink[i + d * width]
    if (ink[i]) { if (near(1) === 4) on.push(i) } else if (near(3) && !near(1) && !near(2)) under.push(i)
  }
  // Far fewer than its letters would cover: something stands before it, or it is not there now, and what one sees is another sign far off.
  if (on.length < width * height * (whole ? 0.004 : 0.01) || under.length < 12) return null
  // Of the ink the quarter that is farthest from the board: thin strokes are half board in every point.
  const [all, j] = [on.map((k) => bright(dots, k * 3)).sort((a, b) => a - b), middle(under.map((k) => bright(dots, k * 3)))], i = all[Math.floor(all.length * (middle([...all]) < j ? 0.25 : 0.75))]
  const colour = (all) => '#' + [0, 1, 2].map((c) => Math.round(middle(all.map((k) => dots[k * 3 + c]))).toString(16).padStart(2, '0')).join('')
  return { ratio: (Math.max(i, j) + 0.05) / (Math.min(i, j) + 0.05), ink: colour(on), board: colour(under) }
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
function png({ width, height, dots }) {
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) dots.copy(rows, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3)
  const chunk = (type, data) => {
    const all = Buffer.concat([Buffer.alloc(4), Buffer.from(type), data, Buffer.alloc(4)])
    all.writeUInt32BE(data.length, 0)
    let c = 0xffffffff
    for (let i = 4; i < all.length - 4; i++) c = CRC[(c ^ all[i]) & 255] ^ (c >>> 8)
    all.writeUInt32BE((c ^ 0xffffffff) >>> 0, all.length - 4)
    return all
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

const began = Date.now(), since = () => `${((Date.now() - began) / 1000).toFixed(0)} s`
let bad = 0
try {
  const p = await page()
  const found = await p.evaluate(() => world.signs().map((w) => {
    const place = world.world.map.places.filter((q) => Math.abs(w.mid[0] - q.x) < q.rx && Math.abs(w.mid[2] - q.z) < q.rz).sort((a, b) => a.rx * a.rz - b.rx * b.rz)[0]
    // Of several lines on one board the one with the largest letters.
    return { ...w, ...w.line, line: undefined, says: w.says ?? '?', place: place?.id ?? 'ring' }
  }))
  const once = new Set()
  const signs = found.filter((w) => !words || new RegExp(words, 'i').test(w.says)).filter((w) => {
    // (What it says nobody knows of a few that lie across the edge of a block: those are all looked at.)
    const key = `${w.says.includes('?') ? w.mid.map(Math.round) : w.says} ${w.high.toFixed(1)} ${w.out[1] > 0.7}`
    return all || (!once.has(key) && !!once.add(key))
  })
  console.log(`${found.length} writings, ${signs.length} of them to be looked at (${since()} to load)`)
  if (pictures) mkdirSync(pictures, { recursive: true })
  const list = [], say = (v) => (v ? `${v.ratio.toFixed(1).padStart(4)} ${v.ink} on ${v.board}` : '   -                   ')
  const told = ({ sign, by, i }) => `${Object.entries(by).some(([k, v]) => v && v.ratio < ENOUGH[k]) ? 'UNDER' : '     '} ${String(i).padStart(3)} ${lights.map((l) => say(by[l])).join('  ')}  ${sign.place.padEnd(6)} ${JSON.stringify(sign.says).slice(0, 60)} at ${sign.mid.map((v) => v.toFixed(0)).join()}, ${sign.high.toFixed(1)} m high`
  for (const [i, sign] of signs.entries()) {
    const row = { sign, i, by: {} }
    // Where its ink is one picture without it says, in the first light.
    let whole = false, ink = null
    for (const light of lights) {
      let a = await take(p, sign, light, false, whole)
      if (!ink) {
        ink = inkOf(a, await take(p, sign, light, true, whole))
        if (!apart(a, ink, whole)) {
          whole = true
          a = await take(p, sign, light, false, whole)
          ink = inkOf(a, await take(p, sign, light, true, whole))
        }
      }
      row.by[light] = apart(a, ink, whole)
      const fails = row.by[light] && row.by[light].ratio < ENOUGH[light]
      if (pictures && (fails || args.includes('--each'))) writeFileSync(join(pictures, `${String(i).padStart(3, '0')}-${sign.place}-${sign.says.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 24)}-${light}.png`), png(a))
    }
    list.push(row)
    // Some minutes for all of them: whoever waits sees those that are under it as they come.
    if (told(row).startsWith('UNDER')) console.log(told(row))
    if (args.includes('--slow')) console.log(since(), sign.says, JSON.stringify(await p.evaluate(() => { const { triangles, calls, ms, parts } = world.cost(); return { triangles, calls, ms, parts } })))
  }
  // How far it is from what is enough, in the light in which it is farthest from it.
  const worst = ({ by }) => Math.min(...Object.entries(by).map(([k, v]) => (v ? v.ratio / ENOUGH[k] : 9)))
  list.sort((a, b) => worst(a) - worst(b))
  console.log(`\n          ${lights.map((l) => l.padEnd(24)).join('  ')}  place  what`)
  for (const row of list) {
    bad += +told(row).startsWith('UNDER')
    console.log(told(row))
  }
  const unseen = list.filter(({ by }) => !Object.values(by).some(Boolean))
  console.log(`${bad} of ${list.length} are under it; ${unseen.length} could not be seen from before them; ${since()}`)
} finally {
  await browser.close()
  server.close()
}
process.exit(bad ? 1 : 0)
