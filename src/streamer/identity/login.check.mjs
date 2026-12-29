// A first visit and a returning player, using real keys, a pointer and the game's fake devices.
//   node src/streamer/identity/login.check.mjs http://localhost:5482/ [screenshot folder]
// Use a fresh context so the check never clears an existing player's browser data.
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5482/'
const shots = process.argv[4] ?? process.argv[3]
const url = `${base}?game=streamer&seed=7&voice=fake&speech=fake&camera=fake`
const NAME = 'xX_Dark_Slayer_69_Xx'
const DEFAULT = 'Claudeus Maximus' // (user, 2026-12-21) "No password. Empty name should be Claudeus Maximus."
const TOKEN = /\{(ch|Ch|CH|chtag|chemote)\}/
const failures = []
const check = (ok, what, seen) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(seen)}`}`)
  if (!ok) failures.push(what)
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  headless: true,
  args: ['--mute-audio'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(6000)
const errors = []
const asks = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
page.on('request', (r) => r.url().includes('api/nicknames') && asks.push({ method: r.method(), body: r.postData() }))

const loginShows = () => page.evaluate(() => !!document.querySelector('[data-login]'))
const channel = () => page.evaluate(() => window.streamer.channel.get())
const phase = () => page.evaluate(() => window.streamer.getState().clock.phase)
const tokenOnScreen = () => page.evaluate((re) => new RegExp(re).test(document.body.innerText), TOKEN.source)

try {
  await page.route('**/api/nicknames', (route) => route.fulfill({ json: { nicknames: [] } }))
  await page.goto(url)
  await page.waitForSelector('[data-login]', { timeout: 20000 })
  check(await loginShows(), 'a browser that never chose a name opens on the login')
  check(!(await page.locator('[data-setup], .sm-bar').count()), 'nothing of the game shows behind it')
  const focus = await page.evaluate(() => document.activeElement?.id)
  check(focus === 'lg-channel', 'the channel name field has the keys', focus)
  const fields = await page.evaluate(() =>
    [...document.querySelectorAll('[data-login] input, [data-login] textarea, [data-login] [contenteditable]')].map(
      (e) => e.getAttribute('type') ?? e.tagName,
    ),
  )
  check(fields.length === 1 && fields[0] === 'text', 'one field, the channel name: no password field at all', fields)
  check((await page.getAttribute('#lg-channel', 'placeholder')) === DEFAULT, `the field suggests ${DEFAULT}`)
  check(!/password|•/i.test(await page.locator('[data-login]').innerText()), 'no password prompt')
  const privacy = await page.locator('.lg-privacy').innerText()
  check(/sent to the game's server to pick nicknames/.test(privacy), 'the field explains where the name goes', privacy)

  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction((w) => document.querySelector('[data-login]').clientWidth === w, width)
    const titles = await page.locator('.lg-caption strong').evaluateAll((els) =>
      els.map((el) => {
        const line = parseFloat(getComputedStyle(el).lineHeight)
        return el.scrollWidth <= el.clientWidth && el.clientHeight <= 2 * line + 1
      }),
    )
    check(titles.length === 8 && titles.every(Boolean), `all titles fit at ${width}×${height}`, titles)
    if (shots) await page.screenshot({ path: `${shots}/login-${width}x${height}.png` })
  }
  await page.setViewportSize({ width: 1440, height: 900 })

  const audience = page.locator('.lg-mine .lg-lines')
  const count = async () => parseInt((await page.locator('.lg-mine .lg-caption div').innerText()).replaceAll(',', ''))
  const idle = await count()
  await page.keyboard.type('Benno')
  await audience.getByText('HES TYPING').waitFor()
  check((await count()) > idle && await audience.getByText('nobody move').isVisible(), 'chat sees the first keystrokes')
  check(!(await page.locator('.lg-feed[data-on]').count()), 'the other channels make room for the reaction')
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.press('Backspace')
  await audience.getByText('he deleted it').waitFor()
  check(await audience.getByText('NOOO').isVisible(), 'emptying the field gets a different reaction')
  check(!asks.length, 'previewing names makes no requests')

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
  await page.waitForSelector('[data-setup]:not(.lg-arriving)')
  check((await page.locator('.d1-name').innerText()) === NAME, 'setup names the channel')
  check((await page.locator('.lg-root, .lg-studio').count()) === 0, 'the chair has given way to setup')
  check(asks.length === 1 && asks[0].method === 'POST' && JSON.parse(asks[0].body).name === NAME,
    'the page asked the server once, by POST', asks)

  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.streamer.getState().clock.phase === 'live', null, { timeout: 5000 })
  const bar = await page.locator('[data-cell="live"]').getAttribute('title')
  check(bar.startsWith(NAME + ', '), 'the live badge names the channel', bar)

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
  }, { times: 1 })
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
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await newRun()
  const still = await page.locator('.lg-page').innerText()
  await page.waitForTimeout(1100)
  check(still === await page.locator('.lg-page').innerText(), 'the directory stays still with reduced motion')
  await page.keyboard.press('Backspace') // the name is selected, so one key empties the field
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !document.querySelector('[data-login]'), null, { timeout: 5000 })
  check(!(await page.locator('.lg-arriving, .lg-root').count()), 'reduced motion skips the flight')
  check((await channel()).name === DEFAULT, `an empty field logs in as ${DEFAULT}`, await channel())
  check(asks.length === 3, 'each new name is asked for once, and the first never again', asks.length)
  check(errors.length === 0, 'no page error', errors)
} catch (e) {
  failures.push(String(e).split('\n')[0])
  console.log(e.stack)
} finally {
  await browser.close()
}
if (failures.length) {
  console.error(`FAILED: ${failures.length}`)
  process.exit(1)
}
console.log('passed')
