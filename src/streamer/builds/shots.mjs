// Screenshots of every build at a chosen moment, and of every bug while it is on screen, taken in headless Chrome from
// the part page.
//
//   npx vite --port 5422 &
//   node src/streamer/builds/shots.mjs http://localhost:5422/ .drafts/streamer/shots/builds [name-filter] [590x400]
//
// Each shot opens ?game=streamer&only=builds with its tier and bugs, lets the bot drive, waits until a predicate on
// window.__builds.state() holds, and saves the Roblox window (and one of the whole page). A size draws the window at
// that size; 590x400 is the Roblox window on stream. Shots named bug-* catch each bug half a second into showing.
// Page errors fail the run.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5422/'
const dir = process.argv[3] ?? '.drafts/streamer/shots/builds'
const only = process.argv[4] ?? ''
const size = (process.argv[5] ?? '').match(/^(\d+)x(\d+)$/)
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

/** Each bug in the tier where it first appears. Two need a setup the bot never drives into: a tree, and a repair. */
const BUG_TIERS = {
  1: 'fallThrough wheelsOff hornStuck steerInverted cameraStuck reverseOnly hugeCar',
  2: 'gatesShuffled iceRoad timerHours treeTrampoline cloudsFall',
  3: 'bounceDoubles gravityQuits spinForever scoreNegative everythingKickflip landingExplodes',
  4: 'familyCubes grandmaRoof fuelBackwards dogDriving stopEverySecond riverFloor',
  5: 'cargoYeet fogWall familyInTrunk stormAhead rainUp tapeBall',
  6: 'headlightsOff voiceLoop pauseSoftlock nightNeverEnds',
}
const SETUPS = {
  treeTrampoline: {
    bot: false,
    hold: 'w',
    when: 's.phase === "drive"',
    setup: `const tr = s.props.filter((p) => p.kind === 'tree').sort((a, b) => Math.hypot(a.pos[0] + 40, a.pos[2] + 40) - Math.hypot(b.pos[0] + 40, b.pos[2] + 40))[0]
      s.car.pos = [tr.pos[0], 0.95, tr.pos[2] - 14]; s.car.yaw = 0; s.car.rot = [0, 0, 0, 1]`,
  },
  tapeBall: { when: 's.phase === "drive"', setup: 's.car.partsLost = 2; s.repairs = 4' },
}
for (const [tier, ids] of Object.entries(BUG_TIERS)) {
  for (const bug of ids.split(' ')) {
    SHOTS.push({
      name: `bug-${tier}-${bug}`,
      tier: Number(tier),
      bugs: bug,
      until: `window.__builds.onScreen().includes('${bug}') && s.t - s.seen.${bug}.first > 0.5`,
      ...SETUPS[bug],
    })
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
const shoot = async (shot) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(`${shot.name}: ${e}`))
  const bot = shot.bot === false ? '' : '&bot=1'
  const wh = size ? `&w=${size[1]}&h=${size[2]}` : ''
  await page.goto(`${base}?game=streamer&only=builds&tier=${shot.tier}&bugs=${shot.bugs}&seed=7${bot}${wh}`)
  await page.waitForFunction(() => window.__builds?.state(), null, { timeout: 15000 })
  if (shot.setup) {
    await page.waitForFunction(`(() => { const s = window.__builds.state(); return ${shot.when} })()`, null, { timeout: 30000 })
    await page.evaluate(`(() => { const s = window.__builds.state(); ${shot.setup} })()`)
  }
  if (shot.hold) await page.keyboard.down(shot.hold)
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
// Six pages at a time: the late bugs need a minute of play each.
const queue = SHOTS.filter((x) => x.name.includes(only))
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length > 0) await shoot(queue.shift())
}))
await browser.close()
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
