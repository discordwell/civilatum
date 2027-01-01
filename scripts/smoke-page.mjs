// Does a built game open where it is released? Serves a dist folder under its game's subpath, the way the site does
// (discordwell.com/streamer/, discordwell.com/civilatum/), opens it in headless Chrome, and exits 1 on any failed
// request, any response of 400 or more, any console error and any page error. Run it by hand after a build:
//
//   pnpm build:streamer && node scripts/smoke-page.mjs dist streamer
//   pnpm build:civilatum && node scripts/smoke-page.mjs dist civilatum
//   pnpm build:cheese && node scripts/smoke-page.mjs dist cheese
//   node scripts/smoke-page.mjs dist island          the version before, which lies in the same dist, in island/
//
// For Streamer Mode it opens the page on its Streamr.tv login, presses Enter to log in under the default name and Go live to go
// live, then the dev pages ?only=deadwatch and ?fixture=midRun; every Streamer Mode address carries the senses' fakes,
// so no device is ever opened. The login asks the game's nickname server (nickname-server/), which a static host has
// not: that one request's failure is the game's to shrug off, and is no failure of the page. For Big Cheese, both of them,
// it takes him over with a key, rides, waits for the rest of the world, pauses, and opens the page again: he goes on where he was;
// then again with a gamepad, with a finger, and with two on an upright phone; two tabs of it have one run
// between them; and where its own script does not come, the page says so. For the finished one it also asks every program of
// the painter's whether the card takes it, and goes to the version before by `?island`. For the two big games it also
// opens ?game= naming the other one (a built page is one game and must still open its own), and for all of them it
// fetches the picture the page's link preview names. Chrome is muted.
// A third argument picks the port (default 5491), and a fourth one of Big Cheese's checks by its name (link, pause, pad, finger,
// phone, tabs, lost, older, programs): so they can run side by side, each with a port of its own.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'

const [distArg, game, portArg, only] = process.argv.slice(2)
const GAMES = {
  streamer: { title: 'Streamer Mode', at: '/streamer/', card: ['og.png', 'image/png'] },
  civilatum: { title: 'Civilatum', at: '/civilatum/', card: ['og.png', 'image/png'] },
  cheese: { title: 'Big Cheese', at: '/streamer/cheese/', card: ['og.jpg', 'image/jpeg'] },
  island: { title: 'Big Cheese', at: '/streamer/cheese/', folder: 'island/', card: ['og.jpg', 'image/jpeg'] },
}
if (!distArg || !(game in GAMES)) {
  console.error('usage: node scripts/smoke-page.mjs <dist folder> <streamer|civilatum|cheese|island> [port] [check]')
  process.exit(2)
}
const dist = resolve(distArg)
const port = Number(portArg ?? 5491)
const { title: name, at, card, folder = '' } = GAMES[game]
const base = `http://127.0.0.1:${port}${at}${folder}`
const other = game === 'streamer' ? 'civilatum' : 'streamer'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
}

// Only the game's subpath is served: a page that asks for a file at the site's root fails here as it would there.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', base).pathname)
  const inside = path.startsWith(at) ? normalize(path.slice(at.length)) : null
  let file = inside === null || inside.startsWith('..') ? null : join(dist, inside)
  if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!file || !existsSync(file)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise((ok) => server.listen(port, '127.0.0.1', ok))

const FAKES = 'voice=fake&speech=fake&camera=fake'
// Without a graphics card Mesa's own painter, where it is installed, is four times as quick as Chrome's.
const LAVA = '/usr/share/vulkan/icd.d/lvp_icd.json', lava = process.platform === 'linux' && existsSync(LAVA)
if (lava) process.env.VK_DRIVER_FILES = process.env.VK_ICD_FILENAMES = LAVA
const painter = process.platform === 'darwin' ? ['--use-angle=metal'] : lava ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist', '--enable-gpu'] : []
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio', ...painter] })
/** A machine without a graphics card draws a large picture in seconds: SMOKE_PATIENCE=4 there. Every wait is so many times as long, the window small, and Big Cheese's picture the quickest there is. */
const PATIENCE = Number(process.env.SMOKE_PATIENCE ?? 1)
const WINDOW = PATIENCE > 1 ? { width: 640, height: 400 } : { width: 1440, height: 900 }
const problems = []

/** Open one address, run `check` on the page, and keep every failure it meets. `before`: what is done to the page first; it takes files away, and that they are missed is no failure. */
async function visit(query, check, init, how, before) {
  const context = await browser.newContext({ viewport: WINDOW, ...how }), page = await context.newPage()
  await before?.(page)
  if (PATIENCE > 1) await page.addInitScript(() => localStorage.setItem('big-cheese/set', '{"picture":"faster"}'))
  if (init) await page.addInitScript(init)
  const had = problems.length
  const fail = (what) => problems.push(`${query || '(bare)'}: ${what}`)
  let title = ''
  const nicknames = (url) => /\/api\/nicknames$/.test(url ?? '')
  page.on('pageerror', (e) => fail(`page error: ${e.message}`))
  if (!before) {
    page.on('console', (m) => m.type() === 'error' && !nicknames(m.location().url) && fail(`console error: ${m.text()}`))
    // `?island` sends one on at once, and whatever the page one leaves had asked for is let go.
    const leaves = (r) => query === '?island' && r.failure()?.errorText === 'net::ERR_ABORTED'
    page.on('requestfailed', (r) => !nicknames(r.url()) && !leaves(r) && fail(`request failed: ${r.url()} (${r.failure()?.errorText})`))
    page.on('response', (r) => r.status() >= 400 && !nicknames(r.url()) && fail(`${r.status()}: ${r.url()}`))
  }
  try {
    await page.goto(base + query, { waitUntil: 'networkidle' })
    await page.waitForFunction(() => !document.querySelector('#root > .boot'), null, { timeout: 90000 * PATIENCE })
    title = await page.title()
    if (title !== name && !(query.includes('only=') && title)) fail(`title "${title}", not "${name}"`)
    await check?.(page, fail)
    await page.waitForTimeout(1500)
  } catch (e) {
    fail(String(e).split('\n')[0])
  } finally {
    page.removeAllListeners() // what closing the page aborts is no failure of the page
    await context.close()
    console.log(`${problems.length === had ? 'ok  ' : 'FAIL'}  ${base}${query}  "${title}"`)
    for (const what of problems.slice(had)) console.log(`      ${what.slice(0, 400)}`)
  }
}

const phase = (page) => page.evaluate(() => window.streamer?.getState().clock.phase ?? null)

try {
  // The link preview each page names: the game's own picture, beside its page.
  const og = await fetch(base + card[0])
  if (og.status !== 200 || og.headers.get('content-type') !== card[1]) problems.push(`${card[0]}: ${og.status}`)
  console.log(`${og.status === 200 ? 'ok  ' : 'FAIL'}  ${base}${card[0]}`)
  if (game === 'streamer') {
    await visit(`?${FAKES}`, async (page, fail) => {
      if (!(await page.locator('[data-login]').count())) return fail('opened without the login')
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => window.streamer?.channel?.get().loggedIn, null, { timeout: 5000 * PATIENCE })
        .catch(() => fail('Enter did not log in'))
      if ((await phase(page)) !== 'offline') return fail(`opened on ${await phase(page)}, not before the first stream`)
      await page.waitForTimeout(1000)
      await page.locator('[data-setup] button', { hasText: 'Go live' }).click({ timeout: 5000 * PATIENCE }).catch(() => fail('no Go live on the set-up screen'))
      await page.waitForFunction(() => window.streamer?.getState().clock.phase === 'live', null, { timeout: 5000 * PATIENCE })
        .catch(() => fail('Go live did not go live'))
      await page.waitForTimeout(3000) // a few seconds of the stream itself
    })
    await visit(`?only=deadwatch&${FAKES}`)
    await visit(`?fixture=midRun&${FAKES}`, async (page, fail) => {
      if ((await phase(page)) !== 'live') fail(`midRun opened on ${await phase(page)}, not live`)
    })
    // The painter makes a program when it is first needed: a mistake in the one for the arrow, or for 1985, breaks the picture only when that comes.
    await visit(`?only=world&play=bigCheese&still=1&mute=1&${FAKES}`, async (page, fail) => {
      await page.waitForFunction(() => window.world?.programs, null, { timeout: 30000 * PATIENCE })
      for (const wrong of await page.evaluate(() => window.world.programs())) fail(wrong.slice(0, 300))
    })
    await visit(`?game=${other}&${FAKES}`, async (page, fail) => {
      if (!(await page.evaluate(() => typeof window.streamer === 'object'))) fail('?game= started another game')
    })
  } else if (game === 'cheese' || game === 'island') {
    // What is not the same on the two: on the alp he sleeps until somebody touches a key, and the pause is four boards and no window.
    const alp = game === 'cheese', key = `big-cheese/${alp ? 'alp' : 'run'}`, [one, two, three] = alp ? ['acorn', 'walnut', 'egg'] : ['duck', 'party', 'crown']
    const whole = (page) => page.waitForFunction(() => !cheese.world.map.places.some((p) => p.later), null, { timeout: 60000 * PATIENCE })
    const drawn = (page) => page.waitForFunction(() => performance.getEntriesByName('cheese:first').length && window.cheese, null, { timeout: 45000 * PATIENCE })
    const at = (page) => page.evaluate(() => [...window.cheese.state().ride.at])
    // By the game's own clock and by pictures, never by seconds: on a machine that is busy with something else it goes slowly, and is as good.
    const rides = (page, ticks) => page.evaluate(() => cheese.state().tick).then((from) => page.waitForFunction((till) => cheese.state().tick >= till, from + ticks, { timeout: 60000 * PATIENCE }))
    const pictures = (page, n) => page.evaluate((n) => new Promise((done) => { const next = () => (n-- > 0 ? requestAnimationFrame(next) : done()); next() }), n)
    const metres = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
    const checks = {
      link: () => visit('', async (page, fail) => {
        await drawn(page)
        // What whoever comes by a link waits for. More than asked is no failure, but somebody ought to know: one import too many brings half of the game back (world/README.md, "In two parts").
        const files = await page.evaluate(() => { const till = performance.getEntriesByName('cheese:first')[0].startTime; return performance.getEntriesByType('resource').filter((r) => r.responseEnd <= till).map((r) => r.name) })
        const weighs = (how) => Math.round([base + 'index.html', ...files].filter((f) => f.startsWith(base)).reduce((n, f) => n + how(join(dist, folder, f.slice(base.length))), 0) / 1000)
        const zipped = weighs((f) => { const what = readFileSync(f); return /\.(html|js|css)$/.test(f) ? gzipSync(what).length : what.length }), packed = weighs((f) => statSync(existsSync(`${f}.br`) ? `${f}.br` : f).size)
        console.log(`${packed <= 450 ? 'ok  ' : 'NOTE'}  ${packed} kB until the first picture, 450 asked, from a server that hands out the packed files (vite.config.ts); ${zipped} kB from one that does not`)
        await page.keyboard.down('KeyW')
        if (alp) await page.waitForFunction(() => cheese.state().game.first?.is === 'rolls', null, { timeout: 60000 * PATIENCE }).catch(() => fail('a key does not wake him'))
        const from = await at(page)
        await rides(page, 180)
        await page.keyboard.up('KeyW')
        const rode = metres(from, await at(page))
        if (rode < 5) fail(`he rode ${rode.toFixed(1)} m in 180 ticks`)
        await whole(page).catch(() => fail('the rest of the world did not come'))
        await page.keyboard.press('Escape')
        await page.locator('[role=dialog]').waitFor({ timeout: 30000 * PATIENCE }).catch(() => fail('Esc opened no pause'))
        const here = await at(page)
        await page.reload()
        await drawn(page)
        if (await page.locator('[role=dialog]').count()) fail('opened again it was still paused')
        const off = metres(here, await at(page))
        if (off > 25) fail(`opened again he was ${off.toFixed(0)} m away`)
      }),
      // Stopped in the first moment he stands still, and in the window is the island as soon as that is built: it had not opened at all then, and later it was an empty sea for seconds (2026-12-30).
      pause: () => !alp && visit('', async (page, fail) => {
        await drawn(page)
        await page.keyboard.press('Escape')
        await page.locator('[role=dialog]').waitFor({ timeout: 15000 * PATIENCE }).catch(() => fail('Esc in the first moment opened no pause'))
        const here = await at(page)
        await whole(page).catch(() => fail('the rest of the island did not come into the pause'))
        await pictures(page, 40)
        const lacks = await page.evaluate(() => { const w = document.querySelector('[role=dialog]'); return w?.querySelector('canvas') ? [...w.querySelectorAll('.trash-hat img')].filter((i) => i.style.visibility === 'hidden').length : -1 })
        if (lacks) fail(lacks < 0 ? 'the pause is an empty sea' : `${lacks} hats are missing in the pause`)
        if (metres(here, await at(page)) > 0.1) fail('he rolls on behind the pause')
        await page.keyboard.press('Escape')
        await rides(page, 60)
        if (metres(here, await at(page)) < 3) fail('he does not go on after the pause')
      }),
      // Start with the stick still pushed forward, as one rides: the pause had taken that for a step to the next button, and A did nothing (2026-12-30).
      pad: () => visit('', async (page, fail) => {
        await drawn(page)
        const set = (what) => page.evaluate((what) => Object.assign(pad, what), what)
        const buttons = (on) => set({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === on, value: Number(i === on) })) })
        const press = async (i) => { await buttons(i); await pictures(page, 4); await buttons(-1); await pictures(page, 8) }
        await set({ axes: [0, -1, 0, 0] })
        await rides(page, 90)
        // The window comes with the rest of the game.
        await whole(page)
        await press(9)
        const on = await page.evaluate(() => (document.querySelector('[role=dialog]') ? document.activeElement?.textContent : 'no window'))
        if (on !== 'Go on') fail(`Start: the pad is on "${on}"`)
        await press(0)
        if (await page.locator('[role=dialog]').count()) fail('A on "Go on" left the pause open')
      }, () => {
        window.pad = { id: 'smoke', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
        navigator.getGamepads = () => [window.pad]
      }),
      // What fingers are to try next is shown by their own stick, and a finger on the side it points to leans him: it had been two pictures, and one of them lay where one jumps (2026-12-30).
      finger: () => visit('', async (page, fail) => {
        await drawn(page)
        const finger = (kind, x, y) => page.evaluate(([kind, x, y]) => document.querySelector('.cheese').dispatchEvent(new PointerEvent(kind, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })), [kind, x, y])
        const [across, down] = [WINDOW.width * 0.21, WINDOW.height * 0.67]
        await finger('pointerdown', across, down)
        await finger('pointermove', across, down - 60)
        await page.waitForFunction(() => document.querySelector('.thumb').dataset.asks === 'lean', null, { timeout: 60000 * PATIENCE })
        await finger('pointerup', across, down - 60)
        // It has grown to its size.
        await page.waitForTimeout(600)
        const { x, y, width, height } = await page.locator('.thumb').first().boundingBox()
        if (x + width > WINDOW.width / 2) fail('the stick is shown on the side where one jumps')
        await finger('pointerdown', x + width - 12, y + height / 2)
        // While he nearly falls the wrong side does nothing, for a second or two.
        const from = await page.evaluate(() => cheese.state().tick)
        const leans = await page.waitForFunction((from) => { const { input, tick } = cheese.state(); return input.lean > 0.3 ? 'yes' : tick > from + 900 && 'no' }, from, { timeout: 180000 * PATIENCE })
        if (await leans.jsonValue() !== 'yes') fail('a finger on the right of the stick it is shown does not lean him')
      }),
      // One thumb on the stick, as one rides, and the other one presses: a browser makes no click of a second finger, and the pause, the clapper and "clip that?" did nothing. And a folder that was tapped twice
      // did nothing either, for only a double click opened it (a stranger on a phone, 2026-12-31). These are the browser's own touches, and no events of ours.
      phone: () => visit('', async (page, fail) => {
        await drawn(page)
        await whole(page)
        const screen = await page.context().newCDPSession(page)
        const touch = (type, ...touchPoints) => screen.send('Input.dispatchTouchEvent', { type, touchPoints })
        const stick = { id: 1, x: 90, y: 585 }
        const second = async (what) => {
          // What is still flying in is pressed where it comes to rest: a finger that aimed at it on its way missed it, one time in four (2027-01-01).
          await page.locator(what).first().evaluate((it) => Promise.all(it.getAnimations().map((a) => a.finished.catch(() => {}))), null, { timeout: 30000 * PATIENCE })
          const box = await page.locator(what).first().boundingBox({ timeout: 30000 * PATIENCE })
          const at = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 }
          await touch('touchStart', stick, at)
          await touch('touchEnd', at)
          await pictures(page, 2)
        }
        const says = (f) => page.evaluate(f)
        await touch('touchStart', { ...stick, y: 640 })
        await touch('touchMove', stick)
        if (alp) await page.waitForFunction(() => cheese.state().game.first?.is === 'rolls', null, { timeout: 60000 * PATIENCE }).catch(() => fail('a thumb does not wake him'))
        await pictures(page, 2)
        // The X of the window lies where the pause was, and the second of two quick taps had shut it again (2026-12-31).
        const pause = await page.locator('[aria-label=Pause]').boundingBox(), there = { id: 2, x: pause.x + pause.width / 2, y: pause.y + pause.height / 2 }
        // All at once: whoever waits for a slow page's answer in between taps no longer quickly.
        await Promise.all([touch('touchStart', stick, there), touch('touchEnd', there), touch('touchStart', stick, there), touch('touchEnd', there)])
        await page.locator('[role=dialog]').waitFor({ timeout: 15000 * PATIENCE }).catch(() => fail('two quick taps on the pause open it and shut it again'))
        await page.waitForTimeout(700 * PATIENCE)
        await second(alp ? '[role=dialog] button:has-text("Go on")' : '[role=dialog] [aria-label=Close]')
        if (await page.locator('[role=dialog]').count()) fail(alp ? '"Go on" does not shut the pause' : 'the X does not shut the pause')
        await second('[aria-label=Pause]')
        if (!(await page.locator('[role=dialog]').count())) return fail('a second finger on the pause does nothing')
        const music = alp ? '[role=dialog] button:has-text("Sound")' : '.cheese-foot button:has-text("Music")', on = await page.locator(music).getAttribute('aria-pressed')
        await second(music)
        // On a busy machine the switch may say so a picture later than that; and a second click would come after the first.
        const pressed = () => page.locator(music).getAttribute('aria-pressed')
        for (let i = 0; i < 20 && (await pressed()) === on; i++) await page.waitForTimeout(100)
        await page.waitForTimeout(300)
        if ((await pressed()) === on) fail('a second finger on a switch does nothing, or switches it twice')
        if (!alp) {
          await second('[data-place=rally]')
          if (!(await says(() => document.querySelector('[data-place=rally]')?.textContent.includes('go there')))) fail('a folder that is picked does not say what the next tap does')
          await second('[data-place=rally]')
          if (!(await says(() => !document.querySelector('[role=dialog]') && cheese.state().held === 'sky'))) fail('the second tap on a folder does not take him there')
        }
        // He begins anew under a thumb that is down, and nobody lifts it for that: it was no stick any more, and for two seconds he did nothing.
        const was = await page.evaluateHandle(() => cheese.state())
        if (!alp) await second('[aria-label=Pause]')
        await second(alp ? '[role=dialog] button:has-text("From the beginning")' : '.cheese-foot button:has-text("Start again")')
        await second(alp ? '[role=dialog] button:has-text("Really?")' : '.cheese-foot button:has-text("Are you sure?")')
        await page.waitForFunction((was) => cheese.state() !== was && cheese.state().tick > 12, was, { timeout: 60000 * PATIENCE })
        // At first he rolls by himself, or sleeps: he is in one's hands when he has been woken.
        if (!(await says(() => document.querySelector('.thumb').dataset.on === 'true' && (cheese.state().game.film?.woke > 0 || /stands|rolls/.test(cheese.state().game.first?.is))))) fail('he began anew, and the thumb that is still down is no stick any more')
        await touch('touchEnd')
      }, undefined, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }),
      // Whoever taps the link twice has two. The old one wrote its hour-old run over the newer one as soon as it was looked at or shut (2026-12-31). A script's pages all think that they are in front, so they are told.
      tabs: () => visit('', async (page, fail) => {
        const told = (it, what) => it.evaluate((what) => void dispatchEvent(new Event(what)), what)
        // By their names: he finds one by himself on the way.
        const lacks = (it, ...all) => it.evaluate((all) => all.filter((hat) => !cheese.state().found.includes(hat)).join(' and '), all)
        const finds = async (it, hat) => {
          await it.keyboard.down('KeyW')
          await rides(it, 60)
          await it.evaluate((hat) => { const s = cheese.state(); s.found.push(hat); s.hats.push(hat); s.sway.push([0, 0]); s.swayV.push([0, 0]) }, hat)
          await it.keyboard.up('KeyW')
          // A real page writes him down as it goes behind; this one, which thinks it is in front, does it every few seconds.
          await it.waitForFunction(([key, hat]) => localStorage.getItem(key)?.includes(`"${hat}"`), [key, hat], { timeout: 20000 * PATIENCE }).catch(() => fail(`he has the ${hat}, and it is not written down`))
        }
        // Whoever is behind draws nothing.
        const behind = async (it) => { await told(it, 'blur'); await it.evaluate(() => { window.requestAnimationFrame = () => 0 }) }
        await drawn(page)
        await finds(page, one)
        // Opened while he is still played in the first one it is there after one loading: it had begun again for each step he took meanwhile, and never came (2026-12-31).
        const other = await page.context().newPage()
        let loads = 0
        other.on('load', () => loads++)
        await page.keyboard.down('KeyW')
        await other.goto(base)
        await drawn(other)
        await page.keyboard.up('KeyW')
        if (loads > 1) fail(`a second tab loaded itself ${loads} times while he was played in the first one`)
        await behind(page)
        if (await lacks(other, one)) fail('a second tab does not begin with the run of the first one')
        await finds(other, two)
        await behind(other)
        // Behind the other one it writes nothing, and looked at it goes on with him as he is now.
        await told(page, 'pagehide')
        const anew = page.waitForEvent('load', { timeout: 20000 * PATIENCE }).then(() => true, () => false)
        await told(page, 'focus')
        if (!(await anew)) return fail('the first tab, looked at again, goes on with the run it had, and writes that over the newer one')
        await drawn(page)
        if (await lacks(page, one, two)) fail(`the first tab, looked at again, lacks the ${await lacks(page, one, two)}`)
        await finds(page, three)
        await told(page, 'blur')
        await other.close()
        await page.reload()
        await drawn(page)
        if (await lacks(page, one, two, three)) fail(`the second tab was shut, and the ${await lacks(page, one, two, three)} is gone`)
      }),
      // He had rolled on the first picture for ever (2026-12-31). A page of yesterday that names what a newer version has taken away is fetched anew by itself; and where that does not help it says so.
      lost: () => {
        let [asked, gone] = [0, false]
        return visit('', async (page, fail) => {
          await drawn(page)
          if (asked !== 3) fail(`an old page was fetched ${asked} times, not once, once more to see whether it is there, and once anew`)
          gone = true
          await page.reload()
          await page.locator('.sorry button').waitFor({ timeout: 30000 * PATIENCE }).catch(() => fail('its own script does not come, and the page does not say so'))
          gone = false
          await page.locator('.sorry button').click().catch(() => {})
          await drawn(page)
        }, undefined, undefined, (page) => page.route((url) => url.href === base || /\/assets\/index-[^/]*\.js$/.test(url.pathname), async (route) => {
          if (route.request().url() !== base) return gone ? route.fulfill({ status: 404 }) : route.continue()
          const it = await route.fetch(), page = await it.text()
          return route.fulfill({ response: it, body: asked++ ? page : page.replace(/(assets\/index-)[^"]*\.js/, '$1yesterday.js') })
        }))
      },
      // The version before is where the address says, and both of them have a run of their own.
      older: () => alp && visit('?island', async (page, fail) => {
        await drawn(page)
        if (!/\/island\/$/.test(new URL(page.url()).pathname) || (await page.evaluate(() => cheese.world.map.id)) !== 'island') fail(`?island leads to ${page.url()}`)
      }),
      // These pages alone have things taken out of their shaders (vite.config.ts `bareShaders`, `oneStyle`), and a program is made when it is first needed: one that is broken would tear the picture in the third minute.
      programs: () => visit('', async (page, fail) => {
        await drawn(page)
        await whole(page)
        for (const wrong of await page.evaluate(() => cheese.programs())) fail(wrong.slice(0, 300))
      }),
    }
    for (const [name, check] of Object.entries(checks)) if (!only || only === name) await check()
  } else {
    await visit('', async (page, fail) => {
      if (!(await page.locator('.sc-wordmark').count())) fail('no Civilatum title screen')
    })
    await visit(`?game=${other}`, async (page, fail) => {
      if (await page.evaluate(() => typeof window.streamer === 'object')) fail('?game= started another game')
      if (!(await page.locator('.sc-wordmark').count())) fail('no Civilatum title screen')
    })
  }
} finally {
  await browser.close()
  server.close()
}

if (problems.length) {
  console.error(`FAILED: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`passed: ${name} from ${dist} at ${base}`)
