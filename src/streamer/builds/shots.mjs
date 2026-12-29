// The still pictures of your games, for the work row and the night's clip (ui/desk/stills.ts): each game is played by the autopilot on the
// part page to a tick that shows what is funny about it, and photographed without its words. Take them again when a game looks different.
//
//   npx vite --port 5422 &
//   node src/streamer/builds/shots.mjs http://localhost:5422/ [game]
//
// The same seed and tick give the same picture, as long as the game's rules stay as they are. Afterwards look at all of them.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5422/'
const only = process.argv[3]
const dir = 'src/streamer/ui/desk/stills'
const BIG = [1600, 900]
const SMALL = [1024, 576]

const SHOTS = [
  { file: 'trail-west', tier: 'trailWest', seed: 7, tick: 2760 }, // the fourth ox is on its way down
  { file: 'car-game-1', tier: 'carGame', seed: 7, tick: 440 }, // through BRICK
  { file: 'cone-rally', tier: 'coneRally', seed: 7, tick: 640 },
  { file: 'flip-lot', tier: 'flipLot', seed: 7, tick: 1820 },
  { file: 'last-exit', tier: 'lastExit', seed: 7, tick: 2940, from: [0.1, 0.18] }, // the storm looks over the filling station
  { file: 'mouse-game-1', tier: 'mouseGame', seed: 7, tick: 960 }, // Delete "mouse"?
  { file: 'big-cheese-beta', tier: 'bigCheeseBeta', seed: 3, tick: 1160 },
  // big-cheese-1-0 was taken by hand: ?game=streamer&only=world&play=bigCheese&seed=3&hats=cone,goggles,dad,cube,cake,fish,pancakes, W held up the Heap to tick 3040.
]
/** What is no picture: the words over it. What CAR GAME (1) says with his mouth is one. */
const BARE = `.world-view > :not(canvas, .cg), .world-view > canvas ~ canvas, .cg > :not(.cg-said) { display: none !important }
  .bp-window { border-radius: 0 !important }`

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const { file, tier, seed, tick, from: [x, y] = [0, 0] } of SHOTS.filter((s) => !only || s.tier === only)) {
  // Cut from a bigger one where a corner is in the way (the mirror of Last Exit).
  const [w, h] = BIG.map((v) => Math.round(v / (1 - y)))
  const page = await browser.newPage({ viewport: { width: w + 460, height: h + 160 } })
  page.on('pageerror', (e) => console.log(`page error in ${tier}: ${e}`))
  // Not one frame more after that tick.
  await page.addInitScript((last) => {
    const next = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => ((window.__builds?.state()?.tick ?? 0) >= last ? 0 : next(f))
  }, tick)
  await page.goto(`${base}?game=streamer&only=builds&tier=${tier}&bot=1&seed=${seed}&w=${w}&h=${h}`)
  await page.addStyleTag({ content: BARE })
  await page.waitForFunction((last) => (window.__builds?.state()?.tick ?? 0) >= last, tick, { timeout: 300_000, polling: 100 })
  const at = await page.locator('.world-view').boundingBox()
  const big = { path: `${dir}/big/${file}.jpg`, type: 'jpeg', quality: 84 }
  await page.screenshot({ ...big, clip: { x: at.x + x * w, y: at.y + y * h, width: BIG[0], height: BIG[1] } })
  await page.close()
  const small = await browser.newPage({ viewport: { width: SMALL[0], height: SMALL[1] } })
  await small.setContent(`<body style="margin:0"><img style="display:block;width:100%" src="data:image/jpeg;base64,${readFileSync(big.path, 'base64')}">`)
  await small.locator('img').evaluate((img) => img.decode())
  await small.screenshot({ path: `${dir}/${file}.jpg`, type: 'jpeg', quality: 80 })
  await small.close()
  console.log(`${file}: tick ${tick}`)
}
await browser.close()
