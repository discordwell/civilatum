// Plays the bench clips into the voice meter's part page through Chrome's fake microphone, in real time, and scores
// what the page reported: the share of each kind of sound read as talking and as yelling, and how long after speech
// starts the talk-start event comes. It also lists every network request made after the microphone opened.
//
//   node src/streamer/senses/voice/bench/measure.mjs <clips dir> <out.json> [clip ...]
//
// Needs the dev server: npx vite --port 5431 --host 127.0.0.1. Chrome is driven as scripts/fit.mjs drives it.
// Each clip runs once per processing setting (the browser's echo cancellation, noise suppression, auto gain), four
// Chromes at a time. Clips whose name is in CALIBRATE also run with the "say hi to chat" calibration.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { score, table } from './score.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5431/'
const [dirArg, outArg, ...only] = process.argv.slice(2)
const DIR = resolve(dirArg)
const CLIPS = only.length ? only : ['speech', 'yell', 'typing', 'music', 'silence', 'quiet-normal', 'quiet-normal-low', 'talk-over']
const CALIBRATE = new Set(['speech', 'yell'])
const SETTINGS = {
  raw: { ec: 0, ns: 0, agc: 0 },
  ec: { ec: 1, ns: 0, agc: 0 },
  'ec+ns': { ec: 1, ns: 1, agc: 0 },
  'ec+ns+agc': { ec: 1, ns: 1, agc: 1 },
}

async function runOne(clip, setting, calibrate) {
  const manifest = JSON.parse(readFileSync(join(DIR, `${clip}.json`), 'utf8'))
  const wav = join(DIR, `${clip}.wav`)
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}%noloop`],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    const p = SETTINGS[setting]
    await page.goto(`${BASE}?game=streamer&only=senses-voice&debug=1&ec=${p.ec}&ns=${p.ns}&agc=${p.agc}${calibrate ? '&calibrate=1' : ''}`)
    await page.getByRole('button', { name: 'Start microphone' }).waitFor()
    const requests = []
    page.on('request', (r) => requests.push(`${r.method()} ${r.url()}`))
    await page.getByRole('button', { name: 'Start microphone' }).click()
    await page.waitForTimeout((manifest.seconds + 1.5) * 1000)
    const rec = await page.evaluate(() => window.__voice)
    // The beep's first loud hop lines the meter's clock up with the clip's.
    const beepHop = rec.hops.find(([, db]) => db > -40)
    if (!beepHop) throw new Error(`${clip} ${setting}: no beep heard (${rec.hops.length} hops)`)
    const offsetMs = manifest.beepAt * 1000 - (beepHop[0] - 10)
    const sec = (ms) => (ms + offsetMs) / 1000
    const events = rec.events.map((e) => e.event)
    const readings = events.filter((e) => e.type === 'reading').map((e) => ({ t: sec(e.reading.atMs), talking: e.reading.talking, yelling: e.reading.yelling }))
    const starts = events.filter((e) => e.type === 'talk-start').map((e) => sec(e.atMs))
    const yells = events.filter((e) => e.type === 'yell').map((e) => sec(e.atMs))
    const status = events.filter((e) => e.type === 'status').map((e) => e.status)
    const cal = events.filter((e) => e.type === 'calibration' && e.calibration.phase !== 'listening').map((e) => e.calibration)
    // Delivery: from a reading's audio time to its arrival on the page, relative to the earliest one (the audio
    // clock and the page clock start apart; what varies is the batching and the main thread).
    const arrivals = rec.events.filter((e) => e.event.type === 'reading').map((e) => e.at - e.event.reading.atMs)
    const base = Math.min(...arrivals)
    const jitter = arrivals.map((a) => a - base).sort((a, b) => a - b)
    return {
      clip,
      setting,
      calibrate,
      processing: status.find((s) => s.kind === 'running')?.processing ?? null,
      beepAtMeterMs: beepHop[0],
      calibration: cal,
      errors,
      requestsAfterStart: requests,
      deliveryJitterMs: { p50: Math.round(jitter[Math.floor(jitter.length / 2)]), p95: Math.round(jitter[Math.floor(jitter.length * 0.95)]) },
      ...score(manifest, { readings, starts, yells }),
    }
  } finally {
    await browser.close()
  }
}

const results = []
for (const clip of CLIPS) {
  const runs = Object.keys(SETTINGS).flatMap((s) => [[s, false], ...(CALIBRATE.has(clip) ? [[s, true]] : [])])
  for (let i = 0; i < runs.length; i += 4) {
    const batch = await Promise.all(runs.slice(i, i + 4).map(([s, c]) => runOne(clip, s, c).catch((e) => ({ clip, setting: s, calibrate: c, failed: String(e) }))))
    for (const r of batch) {
      results.push(r)
      if (r.failed) console.log(`${clip} ${r.setting}${r.calibrate ? ' calibrated' : ''}: FAILED ${r.failed}`)
      else {
        console.log(table(`${clip} [${r.setting}${r.calibrate ? ', calibrated' : ''}]`, r))
        if (r.calibration.length) console.log(`  calibration ${JSON.stringify(r.calibration.at(-1))}`)
        console.log(`  applied ${JSON.stringify(r.processing)}; requests after start ${r.requestsAfterStart.length}; errors ${r.errors.length}; delivery jitter p50 ${r.deliveryJitterMs.p50} p95 ${r.deliveryJitterMs.p95} ms`)
      }
    }
  }
  writeFileSync(outArg, JSON.stringify(results, null, 1))
}
