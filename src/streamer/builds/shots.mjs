// Screenshots of every build at a chosen moment, taken in headless Chrome from the part page.
//
//   npx vite --port 5422 &
//   node src/streamer/builds/shots.mjs http://localhost:5422/ .drafts/streamer/shots/builds [name-filter]
//
// Each shot opens ?game=streamer&only=builds with its tier and bugs, lets the bot drive, waits until a predicate on
// window.__builds.state() holds, and saves the Roblox window (and one of the whole page). Page errors fail the run.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5422/'
const dir = process.argv[3] ?? '.drafts/streamer/shots/builds'
const only = process.argv[4] ?? ''
mkdirSync(dir, { recursive: true })

const SHOTS = [
  { name: '0-baseplate', tier: 0, bugs: '', until: 's.phase === "over"' },
  { name: '1-carGame', tier: 1, bugs: 'wheelsOff,hornStuck', until: '!s.car.wheelsOn && s.t > 2.2' },
  { name: '1b-carGame-huge', tier: 1, bugs: 'hugeCar', until: 's.t > 2.5' },
  { name: '1c-carGame-fall', tier: 1, bugs: 'fallThrough', until: 's.car.pos[1] < -4' },
  { name: '2-coneRally', tier: 2, bugs: '', until: 's.lap.passed >= 1 && s.t > 6' },
  { name: '2b-coneRally-clouds', tier: 2, bugs: 'cloudsFall,timerHours', until: 's.clouds.filter((c) => c.state !== "sky").length >= 2' },
  { name: '3-flipLot', tier: 3, bugs: '', until: '!s.car.grounded && Math.abs(s.car.air.pitch) > 2.5' },
  { name: '3b-flipLot-trick', tier: 3, bugs: '', until: 's.moments.some((m) => m.kind === "trick" && s.t - m.t < 0.4)' },
  { name: '3c-flipLot-burst', tier: 3, bugs: 'landingExplodes', until: 's.car.burst > 0.4 && s.car.burst < 0.6' },
  { name: '4-trailWest', tier: 4, bugs: '', until: 's.t > 6' },
  { name: '4b-trailWest-card', tier: 4, bugs: '', until: 's.card !== null' },
  { name: '4c-trailWest-river', tier: 4, bugs: 'riverFloor', until: 's.car.pos[1] < -4.5 && Math.abs(s.car.pos[2] - 560) < 3' },
  { name: '4d-trailWest-grandma', tier: 4, bugs: 'grandmaRoof,dogDriving', until: 's.t > 4' },
  { name: '5-lastExitBeta-pack', tier: 5, bugs: '', bot: false, until: 's.t > 1', keys: ['ArrowRight', 'Space', 'ArrowDown', 'Space', 'Space'] },
  { name: '5b-lastExitBeta-drive', tier: 5, bugs: '', until: 's.phase === "drive" && s.t - s.driveStart > 9' },
  { name: '5c-lastExitBeta-cubes', tier: 5, bugs: 'familyCubes,tapeBall', until: 's.phase === "drive" && s.t - s.driveStart > 5' },
  { name: '6-lastExit-title', tier: 6, bugs: '', bot: false, until: 's.t > 1.5' },
  { name: '6b-lastExit-night', tier: 6, bugs: '', until: 's.phase === "drive" && s.night >= 1 && s.t - s.driveStart > 45' },
  { name: '6c-lastExit-dark', tier: 6, bugs: 'headlightsOff', until: 's.phase === "drive" && s.night >= 1 && s.t - s.driveStart > 45' },
  { name: '6d-lastExit-card', tier: 6, bugs: '', until: 's.card !== null' },
]

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
for (const shot of SHOTS.filter((x) => x.name.includes(only))) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(`${shot.name}: ${e}`))
  const bot = shot.bot === false ? '' : '&bot=1'
  await page.goto(`${base}?game=streamer&only=builds&tier=${shot.tier}&bugs=${shot.bugs}&seed=7${bot}`)
  await page.waitForFunction(() => window.__builds?.state(), null, { timeout: 15000 })
  for (const k of shot.keys ?? []) {
    await page.keyboard.press(k)
    await page.waitForTimeout(120)
  }
  try {
    await page.waitForFunction(`(() => { const s = window.__builds.state(); return ${shot.until} })()`, null, { timeout: 120000, polling: 16 })
  } catch {
    errors.push(`${shot.name}: never reached ${shot.until}`)
  }
  await page.locator('.bp-window').screenshot({ path: `${dir}/${shot.name}.png` })
  if (shot.name === '2-coneRally') await page.screenshot({ path: `${dir}/page.png` })
  await page.close()
  console.log('shot', shot.name)
}
await browser.close()
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
