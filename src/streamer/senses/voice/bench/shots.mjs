// Screenshots of the voice meter's part page, on the fake and on Chrome's fake microphone fed from the bench clips.
//
//   node src/streamer/senses/voice/bench/shots.mjs <clips dir> <out dir>
//
// Needs the dev server: npx vite --port 5431 --host 127.0.0.1.
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5431/'
const [clipsArg, outArg] = process.argv.slice(2)
const CLIPS = resolve(clipsArg)
const OUT = resolve(outArg)
mkdirSync(OUT, { recursive: true })
const PART = `${BASE}?game=streamer&only=senses-voice`

async function withPage({ clip, width = 1440, height = 900, scale = 1 } = {}, fn) {
  const args = clip
    ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${join(CLIPS, clip)}.wav%noloop`]
    : []
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args })
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await fn(page)
    if (errors.length) console.log(`  page errors: ${errors.join(' | ')}`)
  } finally {
    await browser.close()
  }
}
const shot = async (page, name, opts = {}) => {
  await page.screenshot({ path: join(OUT, `${name}.png`), ...opts })
  console.log(`${name}.png`)
}
/** Waits until the live meter's big word reads `word`, up to `ms`. */
const waitWord = (page, word, ms = 60000) =>
  page.waitForFunction((w) => document.querySelector('.sv-word')?.textContent === w, word, { timeout: ms, polling: 50 })

// Before the microphone opens: the notice and the button, nothing else running.
await withPage({}, async (page) => {
  await page.goto(PART)
  await page.getByRole('button', { name: 'Start microphone' }).waitFor()
  await shot(page, '01-before-start')
})

// The real path, on Chrome's fake microphone: speech with the calibration, then a yell, then typing.
await withPage({ clip: 'yell' }, async (page) => {
  await page.goto(`${PART}&calibrate=1`)
  await page.getByRole('button', { name: 'Start microphone' }).click()
  await waitWord(page, 'Talking')
  await page.waitForTimeout(1200)
  await shot(page, '02-mic-calibrating')
  await waitWord(page, 'Yelling')
  await page.waitForTimeout(150)
  await shot(page, '03-mic-yelling')
  await page.waitForTimeout(9000)
  await shot(page, '04-mic-after-yells')
})
await withPage({ clip: 'typing' }, async (page) => {
  await page.goto(PART)
  await page.getByRole('button', { name: 'Start microphone' }).click()
  await page.waitForTimeout(12000)
  await shot(page, '05-mic-typing-not-talk')
})
await withPage({ clip: 'music' }, async (page) => {
  await page.goto(PART)
  await page.getByRole('button', { name: 'Start microphone' }).click()
  await page.waitForTimeout(13500)
  await shot(page, '06-mic-music-not-talk')
})

// The fake: the demo script, a refusal, and a phone-width page.
await withPage({}, async (page) => {
  await page.goto(`${PART}&voice=fake&autostart=1`)
  await page.waitForTimeout(4600)
  await shot(page, '07-fake-demo')
})
await withPage({}, async (page) => {
  await page.goto(`${PART}&voice=fake&outcome=denied&autostart=1`)
  await page.waitForTimeout(500)
  await shot(page, '08-fake-denied')
})
await withPage({ width: 390, height: 844, scale: 2 }, async (page) => {
  await page.goto(`${PART}&voice=fake&autostart=1&script=talk:1500,yell:2000,quiet:3000`)
  await page.waitForTimeout(1900)
  await shot(page, '09-phone-width', { fullPage: true })
})
// The facecam corner at twice its size: quiet, talking, yelling.
await withPage({ scale: 3 }, async (page) => {
  await page.goto(`${PART}&voice=fake&autostart=1&script=quiet:1500,talk:1500,yell:1500,quiet:5000`)
  const cam = page.locator('.sv-cam')
  for (const [at, name] of [[1000, 'quiet'], [2400, 'talking'], [3800, 'yelling']]) {
    await page.waitForTimeout(at - (name === 'quiet' ? 0 : name === 'talking' ? 1000 : 2400))
    await cam.screenshot({ path: join(OUT, `10-corner-${name}.png`) })
    console.log(`10-corner-${name}.png`)
  }
})
