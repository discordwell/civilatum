// The films somebody posts, out of the game itself: src/streamer/world/film/reels. Again whenever the game looks better:
//
//   VITE_GAME=streamer pnpm vite build --outDir /tmp/streamer
//   node scripts/reel.mjs /tmp/streamer flamingos            1920 x 1080, 60 pictures a second, with its sound
//   node scripts/reel.mjs /tmp/streamer flamingos upright    1080 x 1350
//   node scripts/reel.mjs /tmp/streamer all                  every one of them, both ways
//
//   --out=<folder>  where to, else reels/ beside the build    --strip[=24]  so many pictures of it on a sheet in place of the film (--from= --to= seconds)
//   --big=2.5       one picture in full size                  --sound       what one hears, as a WAV
//   --rough         with --strip or --big: worse, and in a third of the time, where there is no graphics card
//   --try=2         the first two seconds, a third as large: whether all of it works here
//
// It opens the page by itself, without a window. CHROME_BIN: which browser; it needs one that writes H.264, and Chromium as playwright brings it does not. On a Mac it draws with the graphics
// card; without one (SOFT=1, and everywhere else) a picture takes seconds.
import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2), plain = args.filter((a) => !a.startsWith('--')), options = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
const [dist, name, way] = plain, only = Number(options.try) || undefined
const stop = (why) => { console.error(`reel.mjs: ${why}`); process.exit(1) }
if (!dist || !name) stop('node scripts/reel.mjs <built page> <film | all> [upright] [--out=folder] [--strip=24] [--big=2.5] [--sound] [--rough] [--try=2]')
// A word it does not know would else begin to make a whole film.
const KNOWN = { out: 'text', strip: 'number', from: 'number', to: 'number', big: 'number', try: 'number', sound: 'word', rough: 'word' }
for (const [key, value] of Object.entries(options)) {
  if (!KNOWN[key]) stop(`--${key}: there is --${Object.keys(KNOWN).join(', --')}.`)
  if (KNOWN[key] === 'number' && !(value === undefined && key === 'strip') && !(value !== '' && Number(value) >= 0)) stop(`--${key}=${value ?? ''}: that has to be a number.`)
  if (KNOWN[key] === 'word' && value !== undefined) stop(`--${key} is a word of its own, without =.`)
}
if (plain.length > 3) stop(`${plain.slice(3).join(' ')}: what is that?`)
const many = options.strip === undefined ? 24 : Number(options.strip)
if ('strip' in options && (!Number.isInteger(many) || many < 1 || many > 60)) stop(`--strip=${options.strip}: one picture to sixty.`)
if (options.to !== undefined && Number(options.to) <= Number(options.from ?? 0)) stop(`from ${options.from ?? 0} to ${options.to}: there is nothing in between.`)
if (options.try !== undefined && !(Number(options.try) > 0)) stop('--try=0: that is nothing.')
if (!existsSync(join(dist, 'index.html'))) stop(`there is no built page in ${dist}.`)
if (way && way !== 'upright') stop(`${way}: it is upright or nothing.`)
const out = resolve(options.out ?? join(dirname(resolve(dist)), 'reels'))
mkdirSync(out, { recursive: true })

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' }
const server = createServer((q, r) => {
  let path = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/streamer(?=\/|$)/, '') || '/')
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html')
  if (!existsSync(path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' })
  createReadStream(path).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise((go) => server.once('listening', go))
const soft = !!process.env.SOFT || process.platform !== 'darwin'
// Without a graphics card Mesa's own painter, where it is installed, is four times as quick as Chrome's (as in scripts/smoke-page.mjs).
const LAVA = '/usr/share/vulkan/icd.d/lvp_icd.json', lava = soft && process.platform === 'linux' && existsSync(LAVA)
if (lava) process.env.VK_DRIVER_FILES = process.env.VK_ICD_FILENAMES = LAVA
const chrome = process.env.CHROME_BIN ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((f) => existsSync(f))
const browser = await chromium.launch({
  ...(chrome && { executablePath: chrome }), headless: true,
  args: ['--mute-audio', ...(lava ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist', '--enable-gpu'] : soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])],
}).catch((e) => stop(`the browser did not start (CHROME_BIN=${chrome ?? 'not set'}): ${e.message.split('\n')[0]}`))

let failed = 0
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 }, acceptDownloads: true })
  page.setDefaultTimeout(0)
  const bad = []
  page.on('pageerror', (e) => bad.push(e.message))
  // What the card refuses to draw it only warns of, and the film is without it: bells and a wire had been missing (2027-01-01).
  page.on('console', (m) => (m.type() === 'error' ? !/404/.test(m.text()) : /INVALID_(?:OPERATION|VALUE|ENUM)/.test(m.text())) && bad.push(m.text()))
  await page.goto(`http://127.0.0.1:${server.address().port}/?game=streamer&only=world-film&reel=${name === 'all' ? 'any' : name}&ask=1&${'rough' in options ? 'fast=1&quality=2' : 'quality=0'}`)
  await page.waitForFunction(() => window.reels, null, { timeout: 60000 }).catch(() => { throw new Error(`the page did not open. ${bad.join(' | ').slice(0, 600)}`) })
  const names = name === 'all' ? await page.evaluate(() => reels.names) : [name]
  const picture = async (file) => {
    const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.92))
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
    console.log(file)
  }
  for (const film of names) for (const upright of name === 'all' ? [false, true] : [way === 'upright']) {
    const base = join(out, `${film}${upright ? '-upright' : ''}`)
    try {
      if ('strip' in options) {
        const how = { many, from: Number(options.from ?? 0), ...(options.to && { to: Number(options.to) }), upright }
        console.log(film, await page.evaluate(([n, h]) => reels.strip(n, h), [film, how]))
        await picture(`${base}-strip${options.from || options.to ? `-${options.from ?? 0}${options.to ? `-${options.to}` : ''}` : ''}.jpg`)
      } else if ('big' in options) {
        await page.evaluate(([n, s, u]) => reels.big(n, s, u), [film, Number(options.big), upright])
        await picture(`${base}-${options.big}.jpg`)
      } else if ('sound' in options) {
        writeFileSync(`${base}.wav`, Buffer.from(await page.evaluate((n) => reels.sound(n), film), 'base64'))
        console.log(`${base}.wav`)
      } else await file(page, film, upright, base)
    } catch (e) {
      failed++
      console.error(`${film}${upright ? ' upright' : ''}: ${String(e.message ?? e).split('\n')[0].replace(/^page\.evaluate: (?:Error: )?/, '')}`)
    }
  }
  if (bad.length) (failed++, console.error(`the page said: ${[...new Set(bad)].slice(0, 5).join(' | ').slice(0, 900)}`))
} catch (e) {
  failed++
  console.error(`reel.mjs: ${e.message}`)
} finally {
  await browser.close()
  server.close()
}
process.exitCode = failed ? 1 : 0

async function file(page, film, upright, base) {
  const can = await page.evaluate(() => reels.writes())
  if (!can.pictures) throw new Error('this browser writes no H.264. CHROME_BIN has to be Google Chrome.')
  const waits = page.waitForEvent('download')
  // Whatever goes wrong is said by the page and not by whoever waits for its file.
  waits.catch(() => {})
  const made = await page.evaluate(([n, u, s, o]) => reels.file(n, u, s, o), [film, upright, can.sound, only])
  const mp4 = `${base}.mp4`, half = can.sound ? mp4 : `${base}.silent.mp4`
  await (await waits).saveAs(half)
  if (!can.sound) {
    // No AAC here (Chrome on Linux): the sound apart, and ffmpeg puts them together.
    writeFileSync(`${base}.wav`, Buffer.from(await page.evaluate(([n, o]) => reels.sound(n, o), [film, only]), 'base64'))
    try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', half, '-i', `${base}.wav`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4]) } catch (e) {
      throw new Error(`the pictures are in ${half} and the sound in ${base}.wav, but ffmpeg did not join them: ${e.message.split('\n')[0]}`)
    }
    for (const f of [half, `${base}.wav`]) unlinkSync(f)
  }
  const mega = statSync(mp4).size / 1e6
  console.log(`${mp4}: ${made.seconds.toFixed(1)} s, ${mega.toFixed(1)} MB${mega > 15 ? ', MORE THAN 15' : ''}, made in ${made.took.toFixed(0)} s (${made.how})`)
}
