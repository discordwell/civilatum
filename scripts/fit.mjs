// Does every word fit where it is drawn? Sweeps the HUD through every tier, word and number width it can show, and
// the work laptop's lock screen with a toast over it, in a real browser; exits 1 on any cut or covered text.
//
//   pnpm build && python3 -m http.server 5391 -d dist &   (plain `vite` answers 403 for fonts)
//   pnpm tsx scripts/fit.mjs http://127.0.0.1:5391/
//
// The states are set by hand through civ.getState(); the lock screen is reached with real keys.
import { chromium } from 'playwright-core'
import { BOSS_TEXTS } from '../src/content/boss'
import { CAUSES, GOALS, PLAN_GONE, PLAN_LOW, PROBATION_LOW } from '../src/content/hr'

const base = process.argv[2] ?? 'http://127.0.0.1:5391/'
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true })
const problems = []
const errors = []

async function start() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`${base}?seed=11&realism=standard`)
  await page.waitForTimeout(2500)
  await page.keyboard.press('m')
  await page.waitForTimeout(300)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2500)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  return page
}

/** Every piece of HUD text that runs past its cell's content box, or past a box that clips it. */
const cutText = (page) =>
  page.evaluate(() => {
    const out = []
    const walker = document.createTreeWalker(document.querySelector('.hud'), NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement
      if (!n.textContent.trim() || el.closest('.k-pop, .sec-changes, .bt, .hud-look')) continue
      const cell = el.closest('.hud-cell')
      if (!cell) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      const t = range.getBoundingClientRect()
      const c = cell.getBoundingClientRect()
      const cs = getComputedStyle(cell)
      const box = { left: c.left + parseFloat(cs.paddingLeft), right: c.right - parseFloat(cs.paddingRight), top: c.top, bottom: c.bottom }
      // The tightest box between the text and its cell that clips what overflows it.
      for (let a = el; a && a !== cell; a = a.parentElement) {
        if (getComputedStyle(a).overflowX === 'visible') continue
        const r = a.getBoundingClientRect()
        box.left = Math.max(box.left, r.left)
        box.right = Math.min(box.right, r.right)
      }
      if (t.left < box.left - 1 || t.right > box.right + 1 || t.top < box.top - 1 || t.bottom > box.bottom + 1)
        out.push({ cell: cell.className.split(' ').find((x) => x.startsWith('hud-') && x !== 'hud-cell'), text: n.textContent, over: Math.round(Math.max(box.left - t.left, t.right - box.right, box.top - t.top, t.bottom - box.bottom)) })
    }
    return out
  })

// The HUD: one state at a time, each a set of changes to the game state.
{
  const page = await start()
  const states = []
  // 0% and 99% of each tier's need (content/tiers.ts); the last tier needs nothing.
  const need = [35, 90, 230, 560, 1000, 1400, 0]
  for (let tier = 0; tier <= 6; tier++) for (const share of [0, 0.99]) states.push({ name: `tier ${tier} at ${share * 100}%`, tier, progress: need[tier] * share })
  // Before the internet notices you: no heat cell, and the tier spans its column too (the states above have heat).
  for (const tier of [0, 6]) states.push({ name: `tier ${tier}, no heat cell yet`, tier, progress: 0, heatKnown: false })
  for (const security of [90, 70, 50, 30, 10]) for (const awaySec of [0, 9999]) states.push({ name: `security ${security}${awaySec ? ', away' : ''}`, security, awaySec })
  // HR's file: the goals' lights and when she looks, on every day of the week.
  const went = [{ ok: 9, all: 9 }, { ok: 1, all: 9 }, { ok: 0, all: 0 }]
  for (const stage of ['called', 'on', 'probation'])
    for (let day = 1; day <= 7; day++)
      for (const awaySec of [0, 9999])
        states.push({
          name: `HR's file, ${stage}, day ${day}${awaySec ? ', away' : ''}`,
          security: 100,
          awaySec,
          plan: {
            nth: 1, stage, day: 1, since: { day, minute: 540 }, until: stage === 'probation' ? day : null, findings: [],
            goals: Object.keys(GOALS).slice(0, 3).map((kind, i) => ({ kind, before: 0.4, went: { ...went[i] }, early: i === 2, onTrack: i === 0, texted: ['on', 'off'] })),
          },
        })
  for (let heatStage = 0; heatStage <= 4; heatStage++) states.push({ name: `heat stage ${heatStage}`, heatStage, heat: [0, 30, 55, 75, 99][heatStage] })
  for (const hunger of [90, 50, 30, 20]) states.push({ name: `hunger ${hunger}`, hunger })
  states.push({ name: 'a delivery coming', delivery: 'coming' }, { name: 'a delivery at the door', delivery: 'door' })
  for (const money of [5, 99999, -2500]) states.push({ name: `money ${money}`, money })
  // The latest bedtime: 6 PM and the tiers' 300 minutes (content/tiers.ts).
  for (const day of [9, 12, 20]) states.push({ name: `day ${day}, in the evening, bed at 11 PM`, day, minute: 17 * 60 + 30, bedtime: 23 * 60 })

  for (const st of states) {
    await page.evaluate((st) => {
      const s = window.civ.getState()
      if (st.tier !== undefined) Object.assign(s.project, { tier: st.tier, progress: st.progress })
      s.job.heatKnown = st.heatKnown ?? true
      if (st.security !== undefined) s.job.security = st.security
      s.job.boss.lately = [] // set by hand it falls fast, and your boss would ring
      if (st.awaySec) Object.assign(s.work, { awaySec: st.awaySec }), (s.player.view = 'room') // at the work laptop you are never Away
      s.job.plan = st.plan ?? null
      if (st.heatStage !== undefined) Object.assign(s.job, { heatStage: st.heatStage, heat: st.heat })
      if (st.hunger !== undefined) s.economy.hunger = st.hunger
      if (st.delivery) s.economy.delivery = { foodId: 'burrito', eta: st.delivery === 'coming' ? 20 : 0, window: { from: 600, to: 630 } }
      if (st.money !== undefined) s.economy.money = st.money
      if (st.day !== undefined) Object.assign(s.clock, { day: st.day, minute: st.minute, bedtime: st.bedtime })
    }, st)
    await page.waitForTimeout(350)
    if (!(await page.$('.hud'))) throw new Error(`no HUD after "${st.name}"`)
    const heatCell = !!(await page.$('.hud-heat'))
    if (heatCell !== (st.heatKnown ?? true)) problems.push({ state: st.name, text: heatCell ? 'a heat cell before the internet noticed you' : 'no heat cell' })
    for (const cut of await cutText(page)) problems.push({ state: st.name, ...cut })
    // Put back what the next state does not set.
    await page.evaluate(() => {
      const s = window.civ.getState()
      Object.assign(s.economy, { hunger: 90, delivery: null, money: 300 })
      Object.assign(s.job, { security: 80, heatStage: 0, heat: 0 })
      Object.assign(s.project, { tier: 0, progress: 0 })
      s.work.awaySec = 0
      s.player.view = 'work'
    })
  }
  // Every text your boss and HR can send, in the banner over the heat and tier cells: two lines at most (BossText.css).
  const lines = [
    ...Object.values(BOSS_TEXTS).flatMap((t) => [t.first, t.again, t.third ?? []].flat()),
    ...Object.values(GOALS).flatMap((g) => [g.on, g.off]),
    ...Object.values(CAUSES).map((c) => c.tip),
    ...PLAN_GONE,
    ...PLAN_LOW,
    ...PROBATION_LOW,
  ]
  for (const text of lines) {
    await page.evaluate((text) => {
      const s = window.civ.getState()
      s.job.boss.texts.push({ id: s.nextId++, kind: 'noticed', text, day: s.clock.day, minute: s.clock.minute, sec: s.clock.elapsedSec })
    }, text)
    await page.waitForTimeout(150)
    const clamped = await page.evaluate(() => { const el = document.querySelector('.bt-text'); return el ? el.scrollHeight > el.clientHeight + 1 : null })
    if (clamped !== false) problems.push({ state: 'a text on your phone', text, why: clamped ? 'more than two lines' : 'no banner' })
  }
  await page.close()
}

// The work laptop's lock screen, in both input modes: a toast over it covers none of its words.
for (const mode of ['m', 't']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(`${base}?seed=11&realism=standard`)
  await page.waitForTimeout(2500)
  await page.keyboard.press(mode)
  await page.waitForTimeout(300)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2500)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  const view = () => page.evaluate(() => window.civ.getState().player.view)
  const walk = async (key, to) => {
    await page.keyboard.down(key)
    for (let i = 0; i < 300 && (await view()) !== to; i++) await page.waitForTimeout(50)
    await page.keyboard.up(key)
    await page.waitForTimeout(600)
  }
  // The day starts at the work laptop: stand up, show Away (its timer set by hand), sit back down at the lock.
  await walk('ArrowRight', 'room')
  await page.evaluate(() => { window.civ.getState().work.awaySec = 9999 })
  await page.waitForTimeout(400)
  await walk('ArrowLeft', 'work')
  // Turn hangry there: its toast is the one the lock screen shows (set by hand).
  await page.evaluate(() => { window.civ.getState().economy.hunger = 25.1 })
  await page.waitForTimeout(1500)
  const r = await page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
    const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    const words = [...document.querySelectorAll('.wl-clock, .wl-lock, .wl-boxes, .wl-keys, .wl-phone')]
    const toasts = [...document.querySelectorAll('.day-toasts .k-toast')]
    return {
      locked: !!window.civ.getState().work.signin,
      toasts: toasts.map((t) => t.textContent),
      covered: toasts.flatMap((t) => words.filter((w) => meets(box(t), box(w))).map((w) => `${t.textContent.slice(0, 30)} covers .${w.className.split(' ')[0]}`)),
    }
  })
  if (!r.locked) problems.push({ state: `lock screen (${mode})`, text: 'the laptop did not lock' })
  else if (!r.toasts.length) problems.push({ state: `lock screen (${mode})`, text: 'no toast showed' })
  for (const c of r.covered) problems.push({ state: `lock screen (${mode})`, text: c })
  await page.close()
}

await browser.close()
for (const e of errors) problems.push({ state: 'page error', text: e })
for (const p of problems) console.log(JSON.stringify(p))
console.log(problems.length ? `${problems.length} problems` : 'everything fits')
process.exit(problems.length ? 1 : 0)
