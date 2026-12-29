// Does the browser's echo cancellation take the game's own sound out of the microphone? The page plays a clip while
// Chrome's fake microphone plays the same clip, as a speaker next to a microphone would, and the meter's level and
// talk are compared with echo cancellation on and off. Chrome's output goes to its fake output device
// (--disable-audio-output), so nothing plays from the speakers of the machine running this.
//
//   node src/streamer/senses/voice/bench/echo.mjs <clips dir> [mic clip] [played clip]
//
// With one clip (default: music) the page plays the microphone's own clip. `echo-mic echo-play` is the player talking
// over the game's music: the microphone hears both, the page plays the music alone.
//
// Needs the site on BASE (default http://127.0.0.1:5431/).
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { score } from './score.mjs'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5431/'
const DIR = resolve(process.argv[2])
const CLIP = process.argv[3] ?? 'music'
const PLAY = process.argv[4] ?? CLIP
const manifest = JSON.parse(readFileSync(join(DIR, `${CLIP}.json`), 'utf8'))
const wav = join(DIR, `${CLIP}.wav`)
const played = join(DIR, `${PLAY}.wav`)

async function run(ec, play) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    ignoreDefaultArgs: ['--mute-audio'],
    args: ['--disable-audio-output', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}%noloop`],
  })
  try {
    const page = await browser.newPage()
    await page.route('**/bench-echo.wav', (route) => route.fulfill({ body: readFileSync(played), contentType: 'audio/wav' }))
    await page.goto(`${BASE}?game=streamer&only=senses-voice&debug=1&ec=${ec}&ns=0&agc=0`)
    await page.getByRole('button', { name: 'Start microphone' }).click()
    if (play) await page.evaluate(() => void new Audio('bench-echo.wav').play())
    await page.waitForTimeout((manifest.seconds + 1.5) * 1000)
    const rec = await page.evaluate(() => window.__voice)
    const beep = rec.hops.find(([, db]) => db > -40)
    const offset = beep ? manifest.beepAt * 1000 - (beep[0] - 10) : 0
    const sec = (ms) => (ms + offset) / 1000
    // Mean level over each kind of segment, past its first half second (an echo canceller needs a moment to adapt).
    const levels = {}
    for (const s of manifest.segments.filter((x) => x.kind !== 'pause' && x.kind !== 'beep')) {
      const key = s.kind + (s.what ? `:${s.what}` : '')
      const dbs = rec.hops.filter(([ms]) => sec(ms) >= s.start + 0.5 && sec(ms) < s.end).map(([, db]) => 10 ** (db / 10))
      levels[key] = dbs.length ? +(10 * Math.log10(dbs.reduce((a, b) => a + b, 0) / dbs.length)).toFixed(1) : null
    }
    const events = rec.events.map((e) => e.event)
    const scored = score(manifest, {
      readings: events.filter((e) => e.type === 'reading').map((e) => ({ t: sec(e.reading.atMs), talking: e.reading.talking, yelling: e.reading.yelling })),
      starts: events.filter((e) => e.type === 'talk-start').map((e) => sec(e.atMs)),
      yells: events.filter((e) => e.type === 'yell').map((e) => sec(e.atMs)),
    })
    const talking = Object.fromEntries(Object.entries(scored.kinds).map(([k, v]) => [k, v.talkingShare]))
    return { ec, play, beepFound: !!beep, levels, talking, onset: scored.onset, hops: process.env.HOPS ? rec.hops : undefined }
  } finally {
    await browser.close()
  }
}

const runs = await Promise.all([run(0, true), run(1, true), run(1, false)])
for (const r of runs) console.log(JSON.stringify({ ...r, hops: undefined }))
if (process.env.HOPS) (await import('node:fs')).writeFileSync(process.env.HOPS, JSON.stringify({ manifest, runs }))
