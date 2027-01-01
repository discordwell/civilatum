// The show after Publish as a film with its sound: every sixtieth of a second a picture, however long each of them takes, so that it runs smoothly wherever it was made. The page is ../part.tsx.
//
//   VITE_GAME=streamer npx vite build --outDir .shots/dist      (or any address where the streamer page is served)
//   node src/streamer/launch/strips/film.mjs http://localhost:5422/ show.mp4 [1280x720] [quality, 0 the best]
//
// The pictures stay in show.mp4.d: started again it goes on where it stopped, and what has changed is thrown out of there by hand. It wants ffmpeg, and a graphics card, or it takes hours.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const [base = 'http://localhost:5422/', out = 'show.mp4', size = '1280x720', quality = '1'] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
/** `launch.end` in ../timing.ts: without the two waits, for nobody presses. */
const FPS = 60, SECONDS = 56.7
const dir = `${out}.d`, file = (n) => `${dir}/${String(n).padStart(5, '0')}.jpg`
mkdirSync(dir, { recursive: true })

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'])] })
const page = await browser.newPage({ viewport: { width, height } })
page.on('pageerror', (e) => console.log(`page error: ${e}`))
await page.goto(`${base}?game=streamer&only=launch&scene=show&solo&at=0&quality=${quality}`)
await page.waitForSelector('.ln-face svg', { timeout: 300_000 })
/** Not one of the drawn pictures: those are for where there is no graphics card. */
const live = () => page.waitForFunction(() => !document.querySelector('.st-picture:not([hidden]) [data-drawn]'), null, { timeout: 300_000, polling: 20 })
for (let n = 0; n < Math.round(SECONDS * FPS); n++) {
  if (existsSync(file(n))) continue
  await page.evaluate((t) => new Promise((go) => {
    window.launchAt(t)
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(go)))
  }), n / FPS)
  await live()
  writeFileSync(file(n), await page.screenshot({ type: 'jpeg', quality: 93 }))
  if (n % 300 === 0) console.log(`second ${n / FPS}`)
}
writeFileSync(`${dir}/show.wav`, Buffer.from(await page.evaluate(() => window.launchSound()), 'base64'))
await browser.close()
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', `${FPS}`, '-i', `${dir}/%05d.jpg`, '-i', `${dir}/show.wav`, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', out])
console.log(out)
