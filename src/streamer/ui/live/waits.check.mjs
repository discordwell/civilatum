// The top bar's waiting chip on a bar of every width, in headless Chrome: a live playtest with terminals waiting on the
// player, the bar's right padding walked a pixel at a time from a full bar to an empty one, so the room left for the
// chip passes through every width. At each width the chip must show, and settle (over several frames it changes its
// room once at most, as the bar's numbers tick, and never goes back) and the page must not throw. fix-screens-w3i-r2: the chip
// counted 8 px for its margin and the bar's gap where they take 14, and on a bar whose gap held 9 to 14 px more than
// the chip it came back and went in the same frame until React stopped the page (error #185, verify-screens-w3i-r2).
// At 1440x900 and 1280x720; a few minutes, since the playtest draws slowly without a GPU. Exits 1 on a failure.
//
//   node node_modules/vite/bin/vite.js --port 5462 --strictPort &
//   node src/streamer/ui/live/waits.check.mjs http://127.0.0.1:5462/
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5462/'
const url = `${base}?game=streamer&fixture=playtest&voice=fake&speech=fake&camera=fake`
const failures = []
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
]) {
  const at = `${width}x${height}`
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  await page.goto(url)
  await page.waitForFunction(() => window.streamer?.getState()?.clock.phase === 'live')
  // The fixture's terminals ask for permission within seconds of the load.
  const waiting = await page
    .waitForFunction(() => !!document.querySelector('.sm-waits'), null, { timeout: 30000 })
    .then(() => true, () => false)
  expect(waiting, `${at}: a terminal waits, and the bar has its chip`)
  // One chip, as the walk was made for: every terminal waits on the bar with its own chip now (verify-desk-w3k-r1), and
  // more come as the walk goes, so the other terminals' asks are answered, their wrong turns steered and their idle
  // questions kept from coming. The fit script and fix-desk-w3k-r1's chipwalk.mjs walk the bar with several chips.
  await page.evaluate(() => {
    const s = window.streamer.getState()
    // The first chip's terminal (Alt 4 to Alt 7 are claude 1 to 4) keeps waiting: a wrong turn's seconds held.
    const keep = Number(/\d/.exec(document.querySelector('.sm-waits [data-wait] kbd').textContent)[0]) - 3
    const hold = () => {
      for (const t of s.agents.terminals) {
        if (t.id === keep) {
          for (const turn of t.job?.pass?.turns ?? []) if (turn.state === 'showing') turn.left = 9
          continue
        }
        if (t.job?.pass?.ask?.state === 'asking') window.streamer.act({ type: 'agents/answer', term: t.id, allow: !t.job.pass.ask.risky })
        for (const turn of t.job?.pass?.turns ?? []) if (turn.state === 'showing') turn.state = 'steered'
        t.idleSec = 0
      }
      requestAnimationFrame(hold)
    }
    hold()
  })
  await page.evaluate(() => {
    const st = document.createElement('style')
    st.id = 'waits-check'
    document.head.appendChild(st)
  })
  const roomAt = (pad) =>
    page.evaluate(async (pad) => {
      document.getElementById('waits-check').textContent = `.sm-bar { padding-right: ${pad}px !important; }`
      const room = () => {
        const n = document.querySelector('.sm-waits')
        if (!document.querySelector('.sm-bar')) return 'gone'
        return !n ? 'none' : n.dataset.room
      }
      const frame = () => new Promise((r) => requestAnimationFrame(() => r()))
      const seen = []
      for (let i = 0; i < 6; i++) {
        await frame()
        seen.push(room())
      }
      return seen.slice(2) // the first frames take the new width
    }, pad)
  // The padding that steps the layouts aside, then from there to an empty bar: they come back as the room grows. The
  // chip never goes (play3: on a full bar an Allow and a wrong turn's seconds went from the bar).
  let full = 0
  while (full < 600 && (await roomAt(full)).at(-1) !== 'tight') full += 20
  const none = []
  const pads = [...Array(full + 1).keys()]
  let flips = 0
  let first = null
  let shown = 0
  for (const pad of pads.reverse()) {
    const seen = await roomAt(pad)
    if (errors.length || seen.includes('gone')) break
    if (seen.some((r) => r !== 'tight')) shown++
    if (seen.includes('none')) none.push(pad)
    if (seen.filter((r, i) => i > 0 && r !== seen[i - 1]).length > 1) {
      flips++
      first ??= `padding ${pad}: ${seen.join(' ')}`
    }
  }
  const chips = await page.evaluate(() => document.querySelector('.sm-waits')?.textContent.replace(/\s+/g, ' ').trim())
  expect(full > 0 && full < 600, `${at}: the layouts give way on a full bar (from padding ${full}; on the bar: ${chips})`)
  expect(shown > full / 4, `${at}: the layouts showed on ${shown} of ${full + 1} widths`)
  expect(none.length === 0, `${at}: the chip shows at every width${none.length ? ` (gone at padding ${none[0]})` : ''}`)
  expect(flips === 0, `${at}: the chip settles at every width${first ? ` (first flip at ${first})` : ''}`)
  expect(errors.length === 0, `${at}: no page error${errors.length ? `: ${errors[0]}` : ''}`)
  await page.close()
}
await browser.close()
if (failures.length) {
  console.log(`${failures.length} failed`)
  process.exit(1)
}
console.log('all passed')
