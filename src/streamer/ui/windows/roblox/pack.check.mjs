// The Roblox window's Pack the car panel on the desk, checked in headless Chrome by real clicks and keys: Tab skips the
// thing in hand (and leaves the focus on the window), and after every packing key the held item's ghost stays in the
// trunk, every label stays in its item, and every text of the panel stays in the panel and above the window's own
// buttons. At 1440x900 and 1280x720. Exits 1 on a failure. Shots go to the folder given, if one is.
//
//   npx vite --port 5482 &
//   node src/streamer/ui/windows/roblox/pack.check.mjs http://127.0.0.1:5482/ [shots-folder]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5482/'
const shots = process.argv[3] ?? null
const failures = []
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}

/** Everything wrong with the packing panel now, in words. */
const audit = () => {
  const pack = document.querySelector('.rb-game:not(.idle) .bv-pack')
  if (!pack) return null
  const P = pack.getBoundingClientRect()
  const G = pack.querySelector('.bv-pack-grid').getBoundingClientRect()
  const C = document.querySelector('.rb-controls')?.getBoundingClientRect()
  const out = []
  const leaves = (b, R) => b.left < R.left - 1 || b.right > R.right + 1 || b.top < R.top - 1 || b.bottom > R.bottom + 1
  const walker = document.createTreeWalker(pack, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.trim()
    if (!text) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    const rects = [...range.getClientRects()].filter((b) => b.width > 0)
    for (const b of rects) {
      if (leaves(b, P)) out.push(`"${text}" leaves the panel`)
      if (C && b.bottom > C.top && b.right > C.left && b.left < C.right) out.push(`"${text}" runs under the buttons`)
      const item = n.parentElement.closest('.bv-pack-item')
      if (item && leaves(b, item.getBoundingClientRect())) out.push(`label "${text}" leaves its item`)
    }
    // A label broken inside a word: more lines than words (a line is a row, or a column for a label set along a tall
    // item).
    const lines = Math.max(new Set(rects.map((b) => Math.round(b.top))).size, new Set(rects.map((b) => Math.round(b.left))).size)
    if (n.parentElement.closest('.bv-pack-item') && lines > text.split(/\s+/).length)
      out.push(`label "${text}" breaks inside a word`)
  }
  const ghost = pack.querySelector('.bv-ghost')
  const g = ghost?.getBoundingClientRect()
  if (g && leaves(g, G)) out.push('the ghost leaves the trunk')
  // How near the ghost came to the trunk's right and bottom edges, so a game that never moved cannot pass.
  const edge = g ? { right: Math.round(G.right - g.right), bottom: Math.round(G.bottom - g.bottom) } : null
  // What is in hand and what comes next: the queue starts with two things both called "Gas can".
  const holding = `${pack.querySelector('.bv-pack-sub b')?.textContent ?? ''} / ${pack.querySelector('.bv-pack-queue')?.textContent ?? ''}`
  return { problems: out, holding, edge }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio'] })
for (const [w, h] of [
  [1440, 900],
  [1280, 720],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`${base}?game=streamer&fixture=midRun&voice=fake&speech=fake&camera=fake&seed=7`)
  await page.waitForFunction(() => window.streamer)
  await page.evaluate(() => window.streamer.act({ type: 'build/playtest' }))
  await page.evaluate(() => window.streamer.act({ type: 'desk/air', pane: 'roblox', zone: 'fill' }))
  await page.waitForSelector('.rb-game:not(.idle) .bv-pack')
  const box = await page.locator('.rb-game:not(.idle)').boundingBox()
  // A click on the game focuses the window (a click that only focuses is not a report).
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.4)
  await page.waitForTimeout(300)
  const at = `${w}x${h}`

  // The packing minute is running (its clock has ticked), so the window is taking keys.
  const clock = () => page.evaluate(() => document.querySelector('.rb-game:not(.idle) .bv-pack h3 span')?.textContent)
  const started = await clock()
  for (let i = 0; i < 40 && (await clock()) === started; i++) await page.waitForTimeout(100)
  const before = (await page.evaluate(audit)).holding
  await page.keyboard.press('Tab')
  let after = before
  for (let i = 0; i < 15 && after === before; i++) {
    await page.waitForTimeout(100)
    after = (await page.evaluate(audit)).holding
  }
  expect(after !== before, `${at}: Tab skips what is in hand (${before} -> ${after})`)
  // The desk moves to the next window on Tab, and Tab while packing is the game's: the window keeps the focus.
  expect(await page.locator('.sm-part.focus .rb-game:not(.idle)').count() === 1, `${at}: Tab leaves the focus on the Roblox window`)

  // Into every corner, turned and not, through the queue, packing as it goes.
  const keys = []
  for (let i = 0; i < 6; i++) keys.push('ArrowRight', 'ArrowDown')
  keys.push('q', 'Tab', 'q', 'Tab', 'q', 'Space', 'Space', 'ArrowLeft', 'q', 'Space', 'Tab', 'q', 'ArrowUp', 'Space')
  for (let i = 0; i < 6; i++) keys.push('ArrowLeft', 'ArrowUp')
  keys.push('Space', 'q', 'Space', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'q', 'Space', 'ArrowDown', 'ArrowDown', 'q', 'Space', 'Tab', 'Space')
  const seen = new Set()
  const reached = { right: Infinity, bottom: Infinity }
  for (const [i, k] of keys.entries()) {
    await page.keyboard.press(k)
    await page.waitForTimeout(80)
    const a = await page.evaluate(audit)
    if (!a) break
    if (a.edge) for (const side of ['right', 'bottom']) reached[side] = Math.min(reached[side], Math.abs(a.edge[side]))
    for (const p of a.problems) if (!seen.has(p)) seen.add(p) && console.log(`  after key ${i + 1} (${k}): ${p}`)
    if (shots && a.problems.length > 0 && seen.size <= 3) await page.screenshot({ path: `${shots}/pack-${at}-${i + 1}.png` })
  }
  expect(reached.right <= 4 && reached.bottom <= 4, `${at}: the arrows took the ghost to the trunk's right and bottom edges`)
  expect(seen.size === 0, `${at}: after ${keys.length} packing keys the ghost, the labels and the text stay where they belong`)
  if (shots) await page.locator('.rb-game:not(.idle)').screenshot({ path: `${shots}/pack-${at}-end.png` })
  expect(errors.length === 0, `${at}: no page errors${errors.length ? `: ${errors[0]}` : ''}`)
  await page.close()
}
await browser.close()
process.exit(failures.length > 0 ? 1 : 0)
