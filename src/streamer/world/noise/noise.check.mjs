// How loud everything in the open world is, beside the desk's other games: renders the five minutes of the board and every sound
// that has a name through the desk's own graph, prints what can be said of them in numbers, and writes the chapters as 44.1 kHz
// files for somebody who can hear. Exits 1 when something is not as it should be.
//
//   npx vite --port 5482 &
//   node src/streamer/world/noise/noise.check.mjs http://127.0.0.1:5482/ <folder for the .wav files> [only names that match]
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5482/'
const folder = process.argv[3] ?? '.'
const only = process.argv[4] ?? ''
mkdirSync(folder, { recursive: true })
const cache = `${homedir()}/.cache/ms-playwright`
const found =
  process.platform === 'linux' &&
  readdirSync(cache)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort()
    .at(-1)
const browser = await chromium.launch({
  args: ['--mute-audio'],
  ...(found ? { executablePath: `${cache}/${found}/chrome-linux64/chrome` } : { executablePath: process.env.CHROME_BIN }),
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('page error', String(e)))
await page.goto(`${base}?game=streamer&only=world-noise`)
await page.waitForFunction(() => window.noiseJobs)

const names = await page.evaluate((only) => window.noiseJobs.map((j, i) => [i, j.name, j.group]).filter(([, n, g]) => new RegExp(only, 'i').test(`${g} ${n}`)), only)
let wrong = 0
let group = ''
for (const [i, name, of] of names) {
  const { row, wav } = await page.evaluate(async (i) => {
    const job = window.noiseJobs[i]
    let wav = ''
    const [row] = await window.noiseCheck(
      (_, __, buf) => {
        if (job.group !== 'tour' && job.group !== 'real') return
        // 16 bits a sample, two channels, as base64.
        const n = buf.length
        const v = new DataView(new ArrayBuffer(44 + n * 4))
        const text = (at, s) => [...s].forEach((c, k) => v.setUint8(at + k, c.charCodeAt(0)))
        text(0, 'RIFF')
        v.setUint32(4, 36 + n * 4, true)
        text(8, 'WAVEfmt ')
        v.setUint32(16, 16, true)
        v.setUint16(20, 1, true)
        v.setUint16(22, 2, true)
        v.setUint32(24, 44100, true)
        v.setUint32(28, 44100 * 4, true)
        v.setUint16(32, 4, true)
        v.setUint16(34, 16, true)
        text(36, 'data')
        v.setUint32(40, n * 4, true)
        for (const ch of [0, 1]) buf.getChannelData(ch).forEach((x, k) => v.setInt16(44 + k * 4 + ch * 2, Math.max(-1, Math.min(1, x)) * 32767, true))
        const bytes = new Uint8Array(v.buffer)
        for (let k = 0; k < bytes.length; k += 32768) wav += String.fromCharCode(...bytes.subarray(k, k + 32768))
        wav = btoa(wav)
      },
      (j) => j === job,
    )
    return { row, wav }
  }, i)
  if (of !== group) console.log(`\n${(group = of)}`)
  if (wav) writeFileSync(`${folder}/${String(i + 1).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.wav`, Buffer.from(wav, 'base64'))
  if (row.problems.length) wrong++
  console.log(
    `${row.problems.length ? 'FAIL' : 'ok  '} ${name.padEnd(36)} loudest ${row.loudDb.toFixed(1).padStart(6)} dB  all ${row.heardDb.toFixed(1).padStart(6)} dB  peak ${row.peak.toFixed(2)}  ${row.length.toFixed(1).padStart(5)} s${row.voices ? `  ${row.voices} voices` : ''}  ${row.problems.join(', ')}`,
  )
}
await browser.close()
console.log(wrong ? `\n${wrong} are not as they should be` : '\nall good')
process.exit(wrong ? 1 : 0)
