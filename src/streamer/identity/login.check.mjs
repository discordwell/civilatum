// The first visit, played by real keys in headless Chrome (build-name-w3r): the Streamr.tv login comes before
// anything else, with the channel name field holding the keys and no password field; a refused name is said beside
// the field; a typed name and Enter log in, and within the stream's first minute chat, the top bar and the inbox call
// the channel by it, with no token ever on screen; a reload does not ask again; New run and Log out on the pause card bring
// the login back with the last name in the field, and the mouse logs in as well as the keys. The page asks the game's server once for nicknames; the dev server has none, so that answer fails and
// the game says nothing. Screenshots of the login at three sizes go to the folder given. Exits 1 on a failure.
//
//   node node_modules/vite/bin/vite.js --port 5482 --strictPort &
//   node src/streamer/identity/login.check.mjs http://localhost:5482/ <profile folder> [screenshot folder]
import { rmSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5482/'
const profile = process.argv[3]
const shots = process.argv[4] ?? null
if (!profile) {
  console.error('usage: node login.check.mjs <base url> <profile folder> [screenshot folder]')
  process.exit(2)
}
const url = `${base}?game=streamer&seed=7&voice=fake&speech=fake&camera=fake`
const NAME = 'xX_Dark_Slayer_69_Xx'
const DEFAULT = 'Claudeus Maximus' // (user, 2026-12-21) "No password. Empty name should be Claudeus Maximus."
const TOKEN = /\{(ch|Ch|CH|chtag|chemote)\}/
const failures = []
const check = (ok, what, seen) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(seen)}`}`)
  if (!ok) failures.push(what)
}

rmSync(profile, { recursive: true, force: true }) // a browser that has never chosen a name
const ctx = await chromium.launchPersistentContext(profile, {
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio'],
  viewport: { width: 1440, height: 900 },
})
const page = ctx.pages()[0] ?? (await ctx.newPage())
const errors = []
const asks = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
page.on('request', (r) => r.url().includes('api/nicknames') && asks.push({ method: r.method(), body: r.postData() }))

const loginShows = () => page.evaluate(() => !!document.querySelector('[data-login]'))
const channel = () => page.evaluate(() => window.streamer.channel.get())
const phase = () => page.evaluate(() => window.streamer.getState().clock.phase)
const tokenOnScreen = () => page.evaluate((re) => new RegExp(re).test(document.body.innerText), TOKEN.source)

try {
  await page.goto(url)
  await page.waitForSelector('[data-login]', { timeout: 20000 })
  check(await loginShows(), 'a browser that never chose a name opens on the login')
  check(!(await page.evaluate(() => !!document.querySelector('[data-setup], .sm-bar'))), 'nothing of the game shows behind it')
  const focus = await page.evaluate(() => document.activeElement?.id)
  check(focus === 'lg-channel', 'the channel name field has the keys', focus)
  const fields = await page.evaluate(() =>
    [...document.querySelectorAll('[data-login] input, [data-login] textarea, [data-login] [contenteditable]')].map(
      (e) => e.getAttribute('type') ?? e.tagName,
    ),
  )
  check(fields.length === 1 && fields[0] === 'text', 'one field, the channel name: no password field at all', fields)
  check((await page.getAttribute('#lg-channel', 'placeholder')) === DEFAULT, `the field suggests ${DEFAULT}`)
  check(!/password|•/i.test(await page.locator('[data-login]').innerText()), 'nothing on the login speaks of a password')
  const privacy = await page.locator('.lg-privacy').innerText()
  check(/sent to the game's server to pick nicknames/.test(privacy), 'one line says the name goes to the server', privacy)

  if (shots)
    for (const [w, h] of [[1280, 720], [1600, 900], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h })
      await page.waitForTimeout(200)
      await page.screenshot({ path: `${shots}/login-${w}x${h}.png` })
    }
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.keyboard.type('{x}')
  await page.waitForTimeout(100)
  let why = await page.locator('.lg-why').innerText()
  check(why === 'No { or } in a name', 'a brace is refused beside the field', why)
  await page.keyboard.press('Enter')
  check(await loginShows(), 'Enter on a refused name stays on the login')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')
  await page.keyboard.type('a'.repeat(26))
  why = await page.locator('.lg-why').innerText()
  check(why === '25 characters at most (this has 26)', 'a name too long is refused, with its length', why)
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type(NAME, { delay: 15 })
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !document.querySelector('[data-login]'), null, { timeout: 5000 })
  const c = await channel()
  check(c.loggedIn && c.name === NAME, 'Enter logs in as the typed name', c)
  check((await phase()) === 'offline', 'the run opens before its first stream', await phase())
  await page.waitForTimeout(1500)
  check(asks.length === 1 && JSON.parse(asks[0].body).name === NAME, 'the page asked the server once, by POST', asks)

  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.streamer.getState().clock.phase === 'live', null, { timeout: 5000 })
  const bar = await page.locator('[data-channel]').innerText()
  check(bar === NAME, 'the top bar names the channel', bar)
  await page.keyboard.press('Alt+Digit9')
  await page.waitForTimeout(600)
  const inbox = await page.evaluate(() => document.querySelector('[data-inbox] .addr')?.textContent ?? null)
  check(inbox === 'xx_dark_slayer_69_xx@gmail.com', 'the inbox is the channel\'s address', inbox)
  await page.keyboard.press('Alt+Digit9')

  // The stream's first minute: chat calls the channel by its name or a nickname, never by a token or by xqc.
  const nicks = (await channel()).nicks
  let named = null
  let token = false
  for (let t = 0; t < 60 && !named; t += 2) {
    await page.waitForTimeout(2000)
    token ||= await tokenOnScreen()
    named = await page.evaluate(
      ([name, nicks]) => {
        const lines = [...document.querySelectorAll('.sm-chat-msg, .sm-ask-text')].map((e) => e.textContent ?? '')
        const ci = (s) => s.toLowerCase()
        return lines.find((l) => [name, ...nicks].some((n) => ci(l).includes(ci(n)))) ?? null
      },
      [NAME, nicks],
    )
  }
  check(named !== null, 'chat calls the channel by its name or a nickname within the first minute', named)
  check(!token, 'no token ever reached the screen')
  const xqc = await page.evaluate(() => /xqc/i.test(document.querySelector('[data-chat]')?.textContent ?? ''))
  check(!xqc, 'chat never says xqc to this channel')

  await page.reload()
  await page.waitForFunction(() => window.streamer?.getState(), null, { timeout: 20000 })
  await page.waitForTimeout(800)
  check(!(await loginShows()), 'a reload does not ask again')
  check((await channel()).name === NAME, 'and keeps the name', await channel())
  check((await phase()) === 'live', 'the stream is back where it was', await phase())

  await page.getByRole('button', { name: 'End the stream' }).click()
  await page.waitForFunction(() => window.streamer.getState().clock.phase === 'summary', null, { timeout: 5000 })
  await page.waitForTimeout(1500)
  const sum = await page.locator('.sm-slip p').first().innerText()
  check(sum === NAME, 'the night names the channel', sum)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.streamer.getState().clock.day === 2, null, { timeout: 5000 })
  await page.evaluate(() => window.streamer.act({ type: 'clock/goLive' }))
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: `Log out of ${NAME}` }).click()
  await page.waitForSelector('[data-login]', { timeout: 5000 })
  check(await loginShows(), 'Log out on the pause card brings the login back')
  check((await page.inputValue('#lg-channel')) === NAME, 'with the last name in the field')
  check((await phase()) === 'live' && (await page.evaluate(() => window.streamer.getState().clock.day)) === 2,
    'and the run waits behind it as it was')
  // By mouse: a click in the field, a name, a click on Log In. This time a server answers, two seconds late, with a
  // list the browser must check again: the game goes on at once on its own nicknames and takes the checked ones after.
  await page.route('**/api/nicknames', async (route) => {
    await new Promise((ok) => setTimeout(ok, 2000))
    await route.fulfill({ json: { nicknames: ['Poki', 'poki', 'Pokimane', '<b>x</b>', 'see evil.com', 'Pokii'] } })
  })
  await page.locator('#lg-channel').click({ clickCount: 3 })
  await page.keyboard.type('Pokimane')
  const t0 = Date.now()
  await page.locator('.lg-submit').click()
  await page.waitForFunction(() => !document.querySelector('[data-login]'), null, { timeout: 5000 })
  check(Date.now() - t0 < 1000, 'the run does not wait for the server', Date.now() - t0)
  check((await channel()).name === 'Pokimane', 'the mouse logs in too', await channel())
  check((await channel()).from === 'local', 'it plays on its own nicknames until the answer comes', await channel())
  await page.waitForFunction(() => window.streamer.channel.get().from === 'server', null, { timeout: 6000 })
    .catch(() => {})
  const got = await channel()
  check(got.from === 'server' && got.nicks.join() === 'Poki,Pokii', "then takes the server's, checked again", got)
  await page.unroute('**/api/nicknames')
  // A new run logs in again: Enter keeps the last name, and an emptied field is the default.
  const newRun = async () => {
    await page.evaluate(() => window.streamer.act({ type: 'clock/goLive' }))
    if (!(await page.locator('.sm-paused').count())) await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'New run' }).click()
    await page.keyboard.press('Enter')
    await page.waitForSelector('[data-login]', { timeout: 5000 })
  }
  await newRun()
  check((await page.inputValue('#lg-channel')) === 'Pokimane', 'a new run opens on the login with the last name in it')
  await page.waitForTimeout(300)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !document.querySelector('[data-login]'), null, { timeout: 5000 })
  check((await channel()).name === 'Pokimane', 'Enter keeps it', await channel())
  check((await page.evaluate(() => window.streamer.getState().clock.day)) === 1, 'and the run is a new one, on day 1')
  await newRun()
  await page.keyboard.press('Backspace') // the name is selected, so one key empties the field
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !document.querySelector('[data-login]'), null, { timeout: 5000 })
  check((await channel()).name === DEFAULT, `an empty field logs in as ${DEFAULT}`, await channel())
  check(asks.length === 3, 'each new name is asked for once, and the first never again', asks.length)
  check(errors.length === 0, 'no page error', errors)
} catch (e) {
  failures.push(String(e).split('\n')[0])
  console.log(`FAIL ${String(e).split('\n')[0]}`)
} finally {
  await ctx.close()
}
if (failures.length) {
  console.error(`FAILED: ${failures.length}`)
  process.exit(1)
}
console.log('passed')
