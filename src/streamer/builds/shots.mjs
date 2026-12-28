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
  { name: '0-baseplate', tier: 'baseplate', bugs: '', until: 's.phase === "over"' },
  { name: '1-trailWest', tier: 'trailWest', bugs: '', until: 's.t > 6' },
  { name: '1b-trailWest-card', tier: 'trailWest', bugs: '', until: 's.card !== null' },
  { name: '1c-trailWest-river', tier: 'trailWest', bugs: 'riverFloor', until: 's.car.pos[1] < -4.5 && Math.abs(s.car.pos[2] - 560) < 3' },
  { name: '2-carGame', tier: 'carGame', bugs: 'wheelsOff,hornStuck', until: '!s.car.wheelsOn && s.t > 2.2' },
  { name: '2b-carGame-huge', tier: 'carGame', bugs: 'hugeCar', until: 's.t > 2.5' },
  { name: '2c-carGame-fall', tier: 'carGame', bugs: 'fallThrough', until: 's.car.pos[1] < -4' },
  { name: '3-coneRally', tier: 'coneRally', bugs: '', until: 's.lap.passed >= 1 && s.t > 6' },
  { name: '3b-coneRally-finish', tier: 'coneRally', bugs: '', until: 's.lap.passed >= 3' },
  { name: '4-flipLot', tier: 'flipLot', bugs: '', until: '!s.car.grounded && Math.abs(s.car.air.pitch) > 2.5' },
  { name: '4b-flipLot-trick', tier: 'flipLot', bugs: '', until: 's.moments.some((m) => m.kind === "trick" && s.t - m.t < 0.4)' },
  { name: '4c-flipLot-burst', tier: 'flipLot', bugs: 'landingExplodes', until: 's.car.burst > 0.4 && s.car.burst < 0.6' },
  { name: '5-lastExit-pack', tier: 'lastExit', bugs: '', bot: false, until: 's.t > 1', keys: ['Space', 'Space', 'Space', 'Tab'] },
  { name: '5b-lastExit-drive', tier: 'lastExit', bugs: '', until: 's.phase === "drive" && s.t - s.driveStart > 9' },
  { name: '5c-lastExit-grandma', tier: 'lastExit', bugs: 'grandmaRoof,dogDriving', until: 's.phase === "drive" && s.t - s.driveStart > 4' },
  { name: '5d-lastExit-card', tier: 'lastExit', bugs: '', until: 's.card !== null' },
  { name: '6-mouseGame', tier: 'mouseGame', bugs: '', until: 's.t > 9' },
  { name: '7-bigCheeseBeta', tier: 'bigCheeseBeta', bugs: '', until: 's.t > 20' },
  { name: '8-bigCheese-top', tier: 'bigCheese', bugs: '', until: 's.goalReached' },
]

/** Each bug in the tier where it first appears. Two need a setup the bot never drives into: a tree, and a repair. */
const BUG_TIERS = {
  trailWest: 'fuelBackwards stopEverySecond riverFloor',
  carGame: 'fallThrough wheelsOff hornStuck steerInverted cameraStuck reverseOnly hugeCar',
  coneRally: 'gatesShuffled iceRoad timerHours treeTrampoline cloudsFall',
  flipLot: 'bounceDoubles gravityQuits spinForever scoreNegative everythingKickflip landingExplodes',
  lastExit: 'familyCubes grandmaRoof dogDriving cargoYeet fogWall familyInTrunk stormAhead rainUp tapeBall',
  mouseGame: 'cubeWheel mouseMissing mouseWalks',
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
      tier,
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
  if (shot.name === '3-coneRally') await page.screenshot({ path: `${dir}/page.png` })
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
