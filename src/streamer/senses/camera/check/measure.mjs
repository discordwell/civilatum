// Drives the camera part page in headless Chrome with a fake webcam playing check/reel.mjs's footage, and measures it.
//   BASE=http://127.0.0.1:5433/ REELS=<reel folder> OUT=<results folder> node .../check/measure.mjs <what>
// what:
//   accuracy [big]  the 16 held-out actors, bored stills, an empty desk: mood per reading, scored per segment.
//                   big=0 reads with the fitted classifier alone; by default the owner's big-expression rule applies.
//   probe           winks and tilts: which side of the pose each lands on, and how fast "away" follows leaving.
//   load            click to first reading and bytes fetched, on a cold browser and again warm.
//   perf            the page's canvas animation with the camera off, on, on with the main thread slowed 4x, and on
//                   beside a game whose frames each take 30 ms (readings should fall to 15 a second).
//   origin          every request the page and its worker make, for 70 s with the camera on (MediaPipe sends its
//                   metrics after 60 s): all must be GETs of our own files under BASE.
//   refused         the camera refused, and the prompt never answered: status, and the animation keeps running.
//   shots           screenshots of the part page into OUT.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadavg } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5433/'
const REELS = process.env.REELS
const OUT = process.env.OUT ?? '.'
const PART = `${BASE}?game=streamer&only=senses-camera`
const [what = 'accuracy', arg] = process.argv.slice(2)
mkdirSync(OUT, { recursive: true })
const save = (name, data) => writeFileSync(join(OUT, name), JSON.stringify(data, null, 1))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pct = (v, p) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * p))] : NaN)

async function launch(reel, extra = []) {
  return chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    args: [
      ...(reel
        ? ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${join(REELS, `${reel}.mjpeg`)}`]
        : []),
      ...extra,
    ],
  })
}

async function open(browser, query = '', { grant = true, viewport = { width: 1440, height: 900 } } = {}) {
  const context = await browser.newContext({ viewport, permissions: grant ? ['camera'] : [] })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`${PART}${query}`)
  await page.waitForFunction(() => window.cameraPart)
  return { context, page, errors }
}

const start = (page) => page.getByRole('button', { name: /Turn the camera on|Try the camera again/ }).click()
const reading = (page) =>
  page.waitForFunction(() => window.cameraPart.sense.snapshot().readingsPerSecond > 0, null, { timeout: 60_000 })
/** The sense's snapshot without the camera stream, which cannot leave the page. */
const snapshot = (page) =>
  page.evaluate(() => {
    const { preview, ...s } = window.cameraPart.sense.snapshot()
    return s
  })

/**
 * Records every reading in the page with the reel segment its frame shows (read off the marker strip of the same
 * camera stream), and reads the resting face again whenever a calibration clip comes on, as a new player would.
 */
function installRecorder(calibIds) {
  const sense = window.cameraPart.sense
  const rec = { readings: [], moods: [], statuses: [], segStarts: {} }
  window.__rec = rec
  const ctx = new OffscreenCanvas(640, 16).getContext('2d', { willReadFrequently: true })
  let video = null
  let lastSeg = -1
  const marker = () => {
    const h = video.videoHeight
    ctx.drawImage(video, 0, h - 16 * (h / 480), video.videoWidth, 16 * (h / 480), 0, 0, 640, 16)
    const px = ctx.getImageData(0, 0, 640, 16).data
    const lum = (cell) => {
      let s = 0
      for (let y = 5; y < 11; y++)
        for (let x = cell * 40 + 14; x < cell * 40 + 26; x++) {
          const i = (y * 640 + x) * 4
          s += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11
        }
      return s / 72
    }
    const hi = lum(0), lo = lum(1)
    if (hi - lo <= 60) return -1
    let id = 0
    for (let c = 2; c < 14; c++) id = (id << 1) | (lum(c) > (hi + lo) / 2 ? 1 : 0)
    return id
  }
  sense.subscribe((e) => {
    if (e.type === 'status') rec.statuses.push({ at: e.at, status: e.status })
    const stream = sense.snapshot().preview
    if (!video && stream) {
      video = document.createElement('video')
      video.muted = true
      video.srcObject = stream
      video.play()
    }
    const seg = video && video.readyState >= 2 ? marker() : -1
    if (seg >= 0 && seg !== lastSeg) {
      rec.segStarts[seg] ??= e.at
      if (calibIds.includes(seg)) sense.recalibrate()
      lastSeg = seg
    }
    if (e.type === 'pose') {
      const s = sense.snapshot()
      const at = Math.round(e.at)
      rec.readings.push({ seg, at, mood: s.mood, strength: +s.strength.toFixed(2), pose: e.pose, cap: s.cap })
    }
    if (e.type === 'mood') rec.moods.push({ seg, at: Math.round(e.at), mood: e.mood, strength: +e.strength.toFixed(2) })
  })
}

/** Plays a whole reel through the page and returns what it recorded. */
async function playReel(reel, query = '') {
  const manifest = JSON.parse(readFileSync(join(REELS, `${reel}.json`), 'utf8'))
  const browser = await launch(reel)
  const { page, errors } = await open(browser, query)
  await page.evaluate(installRecorder, manifest.segments.filter((s) => s.kind === 'calib').map((s) => s.id))
  await start(page)
  const t0 = Date.now()
  const last = manifest.segments.at(-1).id
  let seen = -1
  // The fake camera loops: stop once the last segment has played, or the reel has come round again.
  while (Date.now() - t0 < (manifest.seconds + 40) * 1000) {
    await sleep(3000)
    seen = await page.evaluate(() => window.__rec.readings.at(-1)?.seg ?? -1)
    process.stdout.write(`\r${reel}: ${Math.round((Date.now() - t0) / 1000)} s, segment ${seen}   `)
    if (seen === last) await sleep(manifest.segments.at(-1).dur * 1000)
    if (seen === last || (seen >= 0 && seen < 3 && Date.now() - t0 > manifest.seconds * 600)) break
  }
  const rec = await page.evaluate(() => window.__rec)
  const snap = await snapshot(page)
  await browser.close()
  console.log()
  return { manifest, rec, snap, errors }
}

function scoreAccuracy({ manifest, rec }) {
  const segs = new Map(manifest.segments.map((s) => [s.id, s]))
  const settled = rec.readings.filter((r) => segs.get(r.seg)?.kind === 'test' && r.at - rec.segStarts[r.seg] >= 1000)
  const byClass = {}
  const confusion = {}
  for (const r of settled) {
    const s = segs.get(r.seg)
    if (s.set !== 'crema') continue
    const c = (byClass[s.truth] ??= [0, 0])
    c[0] += r.mood === s.truth ? 1 : 0
    c[1]++
    ;(confusion[s.truth] ??= {})[r.mood] = (confusion[s.truth][r.mood] ?? 0) + 1
  }
  const right = Object.values(byClass).reduce((a, c) => a + c[0], 0)
  const all = Object.values(byClass).reduce((a, c) => a + c[1], 0)
  // Stills held 12 s: how long until bored, and how much of the last 6 s reads bored.
  const stills = manifest.segments.filter((s) => s.set === 'stills' || s.set === 'control-stills').map((s) => {
    const rs = rec.readings.filter((r) => r.seg === s.id)
    const t0 = rec.segStarts[s.id]
    const firstBored = rs.find((r) => r.mood === 'bored')
    const late = rs.filter((r) => r.at - t0 >= 6000)
    return {
      clip: s.clip, truth: s.truth, readings: rs.length, faceSeen: rs.filter((r) => r.pose.present).length,
      secondsToBored: firstBored ? +((firstBored.at - t0) / 1000).toFixed(1) : null,
      boredShareLast6s: late.length ? +(late.filter((r) => r.mood === 'bored').length / late.length).toFixed(2) : null,
      moods: [...new Set(rs.map((r) => r.mood))],
    }
  })
  // From the first frame of a covered camera after a face, to the first reading that says away.
  const away = []
  for (const s of manifest.segments) {
    const prev = segs.get(s.id - 1)
    if (s.truth !== 'away' || !prev || prev.kind === 'gap' || rec.segStarts[s.id] === undefined) continue
    const first = rec.readings.find((r) => r.at >= rec.segStarts[s.id] && r.mood === 'away')
    if (first) away.push(first.at - rec.segStarts[s.id])
  }
  const span = (rec.readings.at(-1).at - rec.readings[0].at) / 1000
  return {
    settledAccuracy: +((100 * right) / all).toFixed(1), settledFrames: all,
    recall: Object.fromEntries(Object.entries(byClass).map(([k, [a, b]]) => [k, +((100 * a) / b).toFixed(1)])),
    confusion, stills,
    awayMs: { n: away.length, p50: pct(away, 0.5), max: Math.max(...away) },
    readingsPerSecond: +(rec.readings.length / span).toFixed(1),
    capAt15Share: +(rec.readings.filter((r) => r.cap === 15).length / rec.readings.length).toFixed(3),
  }
}

if (what === 'accuracy') {
  const query = arg === undefined ? '' : `&big=${arg}`
  const run = await playReel('accuracy', query)
  const score = scoreAccuracy(run)
  const name = `accuracy${arg === undefined ? '' : `-big${arg}`}.json`
  save(name, { query, loadAverage1m: loadavg()[0], score, snap: run.snap, errors: run.errors, rec: run.rec })
  console.log(JSON.stringify(score, null, 1))
}

if (what === 'probe') {
  const run = await playReel('probe')
  const mean = (rs, f) => +(rs.reduce((a, r) => a + f(r), 0) / rs.length).toFixed(2)
  const segments = run.manifest.segments.map((s) => {
    const rs = run.rec.readings.filter((r) => r.seg === s.id && r.at - run.rec.segStarts[s.id] >= 500)
    return {
      id: s.id, clip: s.clip ?? s.what, readings: rs.length,
      ...(rs.length && {
        eyeLeft: mean(rs, (r) => r.pose.eyeLeft), eyeRight: mean(rs, (r) => r.pose.eyeRight),
        tilt: mean(rs, (r) => r.pose.tilt), present: mean(rs, (r) => (r.pose.present ? 1 : 0)),
      }),
    }
  })
  const leave = run.manifest.segments.at(-1)
  const away = run.rec.readings.find((r) => r.at >= run.rec.segStarts[leave.id] && r.mood === 'away')
  const out = { segments, awayAfterLeavingMs: away ? away.at - run.rec.segStarts[leave.id] : null, errors: run.errors }
  save('probe.json', out)
  console.log(JSON.stringify(out, null, 1))
}

if (what === 'load') {
  const results = []
  const browser = await launch('face')
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['camera'] })
  for (const run of ['cold', 'warm']) {
    const page = await context.newPage()
    await page.goto(PART)
    await page.waitForFunction(() => window.cameraPart)
    await page.waitForLoadState('networkidle')
    const fetched = []
    page.on('requestfinished', async (req) => {
      const sizes = await req.sizes().catch(() => null)
      const res = await req.response()
      fetched.push({ url: req.url().replace(BASE, ''), bytes: sizes?.responseBodySize ?? 0, status: res?.status() })
    })
    await page.evaluate(() => {
      window.__first = {}
      window.cameraPart.sense.subscribe((e) => {
        if (e.type === 'pose') window.__first.reading ??= performance.now()
        if (e.type === 'pose' && e.pose.present) window.__first.face ??= performance.now()
        if (e.type === 'status') window.__first[e.status] ??= performance.now()
      })
    })
    const clickAt = await page.evaluate(() => performance.now())
    await start(page)
    await page.waitForFunction(() => window.__first.face, null, { timeout: 60_000 })
    await sleep(1000)
    const first = await page.evaluate(() => window.__first)
    const rel = Object.fromEntries(Object.entries(first).map(([k, v]) => [k, Math.round(v - clickAt)]))
    results.push({ run, msAfterClick: rel, bytes: fetched.reduce((a, f) => a + f.bytes, 0), fetched })
    const bytes = fetched.reduce((a, f) => a + f.bytes, 0)
    console.log(run, JSON.stringify(rel), 'bytes', bytes, fetched.map((f) => `${f.url}:${f.bytes}`).join(' '))
    await page.evaluate(() => window.cameraPart.sense.stop())
    await page.close()
  }
  await browser.close()
  save('load.json', results)
}

if (what === 'perf') {
  const configs = [
    { name: 'camera off', camera: false },
    { name: 'camera on (worker, GPU)', camera: true },
    { name: 'camera off, main thread slowed 4x', camera: false, throttle: 4 },
    { name: 'camera on, main thread slowed 4x', camera: true, throttle: 4 },
    // A game too heavy for this machine: every animation frame spends 30 ms of main-thread work.
    { name: 'camera on, each frame busy 30 ms', camera: true, busyMs: 30 },
  ]
  const results = []
  for (const c of configs) {
    const browser = await launch('face')
    const { page, errors } = await open(browser)
    if (c.throttle) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle })
    }
    if (c.camera) {
      await start(page)
      await reading(page)
    }
    if (c.busyMs)
      await page.evaluate((ms) => {
        const busy = () => {
          const until = performance.now() + ms
          while (performance.now() < until);
          requestAnimationFrame(busy)
        }
        requestAnimationFrame(busy)
      }, c.busyMs)
    await sleep(5000)
    await page.evaluate(() => window.cameraPart.frameTimes().splice(0))
    const samples = []
    for (let i = 0; i < 15; i++) {
      await sleep(1000)
      samples.push(await page.evaluate(() => {
        const s = window.cameraPart.sense.snapshot()
        return { rate: s.readingsPerSecond, cap: s.cap }
      }))
    }
    const ft = await page.evaluate(() => [...window.cameraPart.frameTimes()])
    const mean = ft.reduce((a, b) => a + b, 0) / ft.length
    const r = {
      ...c,
      loadAverage1m: +loadavg()[0].toFixed(1),
      frames: ft.length,
      fps: +(1000 / mean).toFixed(1),
      frameP50: +pct(ft, 0.5).toFixed(1),
      frameP95: +pct(ft, 0.95).toFixed(1),
      over25ms: +(ft.filter((x) => x > 25).length / ft.length).toFixed(3),
      readingsPerSecond: pct(samples.map((s) => s.rate), 0.5),
      cap15Seconds: samples.filter((s) => s.cap === 15).length,
      errors,
    }
    results.push(r)
    console.log(`${c.name}: ${r.fps} fps, p95 ${r.frameP95} ms, ${(r.over25ms * 100).toFixed(1)}% over 25 ms, ` +
      `readings ${r.readingsPerSecond}/s, cap 15 for ${r.cap15Seconds}/15 s, load ${r.loadAverage1m}`)
    await browser.close()
  }
  save('perf.json', results)
}

if (what === 'origin') {
  // Every host but 127.0.0.1 resolves to nothing: an attempt to send anything elsewhere is recorded and goes nowhere.
  const browser = await launch('face', ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'])
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['camera'] })
  const requests = []
  context.on('request', (req) => {
    requests.push({ method: req.method(), url: req.url(), type: req.resourceType(), post: req.postData()?.length ?? 0 })
  })
  const page = await context.newPage()
  page.on('worker', (w) => requests.push({ method: 'WORKER', url: w.url(), type: 'worker', post: 0 }))
  await page.goto(PART)
  await page.waitForFunction(() => window.cameraPart)
  await start(page)
  await reading(page)
  await sleep(70_000)
  const snap = await snapshot(page)
  await browser.close()
  const foreign = requests.filter((r) => !r.url.startsWith(BASE) && !/^(data|blob):/.test(r.url))
  const writes = requests.filter((r) => r.method !== 'GET' && r.method !== 'WORKER')
  const out = { base: BASE, requests, foreign, writes, refusedRequests: snap.refusedRequests, status: snap.status }
  save('origin.json', out)
  console.log(requests.map((r) => `${r.method} ${r.url.replace(BASE, '<base>/')}`).join('\n'))
  console.log(`\n${requests.length} requests, ${foreign.length} off our site, ${writes.length} not GET; ` +
    `tracker requests refused: ${snap.refusedRequests}; status ${snap.status}`)
}

if (what === 'refused') {
  const out = {}
  {
    // The player says no.
    const browser = await launch('face', ['--deny-permission-prompts'])
    const { page, errors } = await open(browser, '', { grant: false })
    await start(page)
    await sleep(1500)
    const { status, problem, message } = await snapshot(page)
    out.refused = { status, problem, message, errors }
    await page.screenshot({ path: join(OUT, 'refused.png') })
    await browser.close()
  }
  {
    // Permission given, but no camera device at all: headless Chrome then never settles getUserMedia.
    const browser = await launch(null)
    const { page, errors } = await open(browser)
    await start(page)
    await sleep(1500)
    const { status, problem, message } = await snapshot(page)
    out.noDevice = { status, problem, message, errors }
    await browser.close()
  }
  {
    // A prompt nobody answers: getUserMedia never settles. Chrome headless answers every prompt, so the page's
    // getUserMedia is swapped for one that never does, as a real browser's open prompt behaves.
    const browser = await launch('face')
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await context.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => new Promise(() => {})
    })
    const page = await context.newPage()
    await page.goto(PART)
    await page.waitForFunction(() => window.cameraPart)
    await start(page)
    await sleep(3000)
    await page.evaluate(() => window.cameraPart.frameTimes().splice(0))
    await sleep(3000)
    const ft = await page.evaluate(() => [...window.cameraPart.frameTimes()])
    const asking = (await snapshot(page)).status
    await page.screenshot({ path: join(OUT, 'asking.png') })
    await page.getByRole('button', { name: 'Turn it off' }).click()
    out.hang = {
      statusAfter6s: asking,
      fpsMeanWhileAsking: +(1000 / (ft.reduce((a, b) => a + b, 0) / ft.length)).toFixed(1),
      statusAfterStop: (await snapshot(page)).status,
    }
    await browser.close()
  }
  save('refused.json', out)
  console.log(JSON.stringify(out, null, 1))
}

if (what === 'shots') {
  const shots = [
    { name: 'before-start', query: '', reel: 'face' },
    { name: 'fake-happy', query: '&fake=swings&start=1', at: 2500 },
    { name: 'fake-frustrated', query: '&fake=swings&start=1', at: 5200 },
    { name: 'fake-bored', query: '&fake=cycle&start=1', at: 15500 },
    { name: 'fake-away', query: '&fake=cycle&start=1', at: 18200 },
    { name: 'fake-calibrating', query: '&fake=cycle&start=1', at: 2200 },
    { name: 'fake-unsupported', query: '&fake=unsupported&start=1', at: 500 },
    { name: 'real-tracking', query: '', reel: 'face', click: true, at: 9000 },
    { name: 'real-phone-width', query: '', reel: 'face', click: true, at: 9000, viewport: { width: 390, height: 844 } },
  ]
  for (const s of shots.filter((s) => !arg || s.name.includes(arg))) {
    const browser = await launch(s.reel ?? null)
    const { page } = await open(browser, s.query, { viewport: s.viewport })
    if (s.click) await start(page)
    await sleep(s.at ?? 800)
    await page.screenshot({ path: join(OUT, `${s.name}.png`), fullPage: true })
    console.log('shot', s.name)
    await browser.close()
  }
}
