// Plays a stream through the senses bridge in Chrome and reports what reached the game (SPEC 11).
//
//   BASE=http://127.0.0.1:5451/ OUT=<dir> node src/streamer/ui/senses/bench/stream.mjs fakes
//       ?voice=fake&speech=fake&camera=fake: the libraries' fakes behind the bridge, no device at all. The script
//       turns the senses on with the sim's own action and says each rainbow name that shows.
//   node src/streamer/ui/senses/bench/stream.mjs audio <crema dir> <out.wav>
//       a microphone recording: CREMA-D actors' own lines (real voices) with a rainbow name said between them
//   PROFILE=<profile with the speech model> BASE=... OUT=<dir> node .../stream.mjs devices <wav> <mjpeg>
//       the recording as the microphone (see fakeMicrophone) and Chrome's fake camera fed the footage, the senses
//       switched on by clicking the top bar's gear check, as a player would. Every rainbow that shows is renamed
//       quietwaffle, the name the recording says.
//   ... stream.mjs refused     every sense refused by the browser: the stream goes on with keys
//   ... stream.mjs point       no speech model: the pointer on a rainbow name and 0.6 s of talk shout it out
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5451/'
const OUT = process.env.OUT ?? '.'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Everything the game shows of the senses, read from its state and the bridge. */
const probe = () => {
  const s = window.streamer.getState()
  const v = s.senses
  return {
    clock: +s.clock.sec.toFixed(1),
    config: v.config,
    status: Object.fromEntries(Object.entries(window.streamer.senses.status()).map(([k, x]) => [k, `${x.phase}: ${x.says}`])),
    expr: v.expr,
    camera: v.camera && { expr: v.camera.expr, strength: +v.camera.strength.toFixed(2), shown: v.camera.shown },
    talking: v.talking,
    level: v.voice.level,
    heard: v.heard.map((h) => h.words.join(' ')),
    rainbow: s.chat.rainbow?.name ?? null,
    shoutouts: s.chat.today.shoutouts,
    rainbows: s.chat.today.rainbows,
    faceLog: v.faceLog.map((x) => `${x.v}:${x.sec.toFixed(1)}`).join(' '),
  }
}

async function watch(page, sec, each) {
  const seen = []
  for (let t = 0; t < sec; t += 1) {
    await sleep(1000)
    if (each) await each(page)
    seen.push(await page.evaluate(probe))
  }
  return seen
}

/** Brings the next rainbow viewer now, as the chat part page does. */
const bringRainbow = (page) =>
  page.evaluate(() => {
    const s = window.streamer.getState()
    if (!s.chat.rainbow) s.chat.nextRainbow = s.clock.sec
  })

async function fakes() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`${BASE}?game=streamer&seed=7&voice=fake&speech=fake&camera=fake`)
  await page.waitForFunction(() => window.streamer?.senses)
  await page.evaluate(() => {
    window.streamer.act({ type: 'stream/senses', mic: 'speech', camera: true })
    window.streamer.act({ type: 'clock/goLive' })
  })
  let said = null
  const fps = await framesPerSecond(page)
  const seen = await watch(page, Number(process.env.STREAM_SEC ?? 45), async (p) => {
    await bringRainbow(p)
    const r = await p.evaluate(() => window.streamer.getState().chat.rainbow)
    // Say each name once it shows: the fake hears it a word at a time, as the on-device engine would.
    if (r && said !== r.id) {
      said = r.id
      await p.evaluate((say) => window.streamer.senses.say(`yo ${say}`), r.say)
    }
  })
  await page.screenshot({ path: join(OUT, 'stream-fakes.png') })
  await browser.close()
  report('fakes', seen, errors)
  console.log(`  frames a second with every sense on: ${fps.fps} (longest frame ${fps.worst} ms)`)
}

/** The page's frame rate over 3 s, and its longest frame: the senses' actions re-render the desk. */
const framesPerSecond = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        const t0 = performance.now()
        let n = 0
        let last = t0
        let worst = 0
        const f = (t) => {
          n++
          worst = Math.max(worst, t - last)
          last = t
          if (t - t0 < 3000) requestAnimationFrame(f)
          else done({ fps: Math.round((n * 1000) / (t - t0)), worst: Math.round(worst) })
        }
        requestAnimationFrame(f)
      }),
  )

/** Real voices from CREMA-D, a rainbow name said by macOS between them, as one microphone recording. */
function audio(crema, out) {
  const tmp = `${out}.parts`
  rmSync(tmp, { recursive: true, force: true })
  mkdirSync(tmp, { recursive: true })
  const lines = readdirSync(crema).filter((f) => f.endsWith('.flv') && /_(HAP|ANG)_HI/.test(f)).slice(0, 8)
  const parts = []
  lines.forEach((f, i) => {
    const voice = join(tmp, `v${i}.wav`)
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', join(crema, f), '-ac', '1', '-ar', '48000', voice])
    parts.push(voice)
    const name = join(tmp, `n${i}.wav`)
    const aiff = `${name}.aiff`
    execFileSync('say', ['-v', ['Samantha', 'Daniel', 'Karen'][i % 3], '-o', aiff, 'quiet waffle'])
    execFileSync('sox', [aiff, '-r', '48000', '-c', '1', '-b', '16', name, 'pad', '1.2', '1.5'])
    parts.push(name)
  })
  execFileSync('sox', [...parts, out])
  rmSync(tmp, { recursive: true, force: true })
}

/**
 * The microphone, in the page: getUserMedia for audio hands back the recording, looping, as a live track. Chrome's
 * own fake microphone file is silent with Chrome's sandbox on (measured: the voice meter read level 0 for 8 s, and
 * read the same file with the sandbox off), and the on-device recognizer returns nothing with the sandbox off, so the
 * recording comes in here instead. Video still comes from Chrome's fake camera file.
 */
function fakeMicrophone(url) {
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  navigator.mediaDevices.getUserMedia = async (c) => {
    if (!c || !c.audio || c.video) return real(c)
    const ctx = new AudioContext({ sampleRate: 48000 })
    const buf = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
    const dest = ctx.createMediaStreamDestination()
    dest.channelCount = 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    src.connect(dest)
    src.start()
    return dest.stream
  }
}

async function devices(wav, mjpeg) {
  const ctx = await chromium.launchPersistentContext(process.env.PROFILE, {
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    ignoreDefaultArgs: ['--disable-component-update'],
    viewport: { width: 1440, height: 900 },
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-video-capture=${mjpeg}`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  })
  const origin = new URL(BASE).origin
  await ctx.grantPermissions(['microphone', 'camera'], { origin })
  await ctx.route('**/bench-audio/mic.wav', (r) => r.fulfill({ path: wav, contentType: 'audio/wav' }))
  await ctx.addInitScript(fakeMicrophone, '/bench-audio/mic.wav')
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const offsite = []
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) offsite.push(r.url())
  })
  await page.goto(`${BASE}?game=streamer&seed=7`)
  await page.waitForFunction(() => window.streamer?.senses)
  await page.evaluate(() => window.streamer.act({ type: 'clock/goLive' }))
  await sleep(500)
  // As a player: the top bar's microphone opens the gear check; its switches turn the senses on.
  await page.click('button[aria-label=Microphone]')
  await page.screenshot({ path: join(OUT, 'devices-gear-before.png') })
  await page.click('[data-switch="Names by voice"]')
  await page.click('[data-switch="Camera"]')
  await sleep(6000)
  await page.screenshot({ path: join(OUT, 'devices-gear-on.png') })
  await page.keyboard.press('Escape')
  const seen = await watch(page, 50, async (p) => {
    await bringRainbow(p)
    // Whoever arrives is renamed to the name the recording says.
    await p.evaluate(() => {
      const r = window.streamer.getState().chat.rainbow
      if (r && r.say !== 'quiet waffle') Object.assign(r, { viewer: 'quietWaffle', name: 'quietwaffle', say: 'quiet waffle' })
    })
  })
  await page.screenshot({ path: join(OUT, 'devices-live.png') })
  await ctx.close()
  report('devices', seen, errors, offsite)
}

/** No speech model: the microphone as a meter only, the pointer on the rainbow name, and talk. */
async function point() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`${BASE}?game=streamer&seed=7&voice=fake`)
  await page.waitForFunction(() => window.streamer?.senses)
  await page.evaluate(() => {
    window.streamer.act({ type: 'stream/senses', mic: 'level', camera: false })
    window.streamer.act({ type: 'clock/goLive' })
  })
  const seen = await watch(page, 40, async (p) => {
    await bringRainbow(p)
    const r = await p.evaluate(() => window.streamer.getState().chat.rainbow)
    if (!r) return
    // The pointer on the name, as hovering it in chat does.
    const box = await p.locator(`[data-rainbow], .sm-chat-rainbow`).first().boundingBox().catch(() => null)
    if (box) await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    else await p.evaluate((id) => window.streamer.act({ type: 'chat/point', id }), r.id)
  })
  await page.screenshot({ path: join(OUT, 'point-and-talk.png') })
  await browser.close()
  report('point', seen, errors)
}

async function refused() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    args: ['--use-fake-device-for-media-stream', '--deny-permission-prompts'],
  })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: [] })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`${BASE}?game=streamer&seed=7`)
  await page.waitForFunction(() => window.streamer?.senses)
  await page.evaluate(() => window.streamer.act({ type: 'clock/goLive' }))
  await sleep(500)
  await page.click('button[aria-label=Camera]')
  await page.click('[data-switch="Names by voice"]')
  await page.click('[data-switch="Camera"]')
  await sleep(4000)
  await page.screenshot({ path: join(OUT, 'refused-gear.png') })
  await page.keyboard.press('Escape')
  await page.keyboard.press('Equal')
  const seen = await watch(page, 4)
  await page.screenshot({ path: join(OUT, 'refused-live.png') })
  await browser.close()
  report('refused', seen, errors)
}

function report(name, seen, errors, offsite = []) {
  writeFileSync(join(OUT, `stream-${name}.json`), JSON.stringify({ seen, errors, offsite }, null, 1))
  const last = seen.at(-1)
  const exprs = [...new Set(seen.map((x) => x.expr))]
  console.log(`${name}: ${seen.length} s watched; config ${JSON.stringify(last.config)}`)
  console.log(`  status ${JSON.stringify(last.status)}`)
  console.log(`  faces shown ${exprs.join(', ')}; talking in ${seen.filter((x) => x.talking).length} of ${seen.length} s`)
  console.log(`  rainbows ${last.rainbows}, shout-outs ${last.shoutouts}; words heard ${[...new Set(seen.flatMap((x) => x.heard))].slice(0, 8).join(' | ')}`)
  console.log(`  page errors ${errors.length}${offsite.length ? `; off-site requests ${offsite.length}: ${offsite.slice(0, 5).join(' ')}` : '; no off-site request'}`)
}

const [cmd, a, b] = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })
if (cmd === 'fakes') await fakes()
else if (cmd === 'audio') audio(a, b)
else if (cmd === 'devices') await devices(a, b)
else if (cmd === 'refused') await refused()
else if (cmd === 'point') await point()
else console.log('usage: stream.mjs fakes | audio <crema dir> <out.wav> | devices <wav> <mjpeg> | refused')
