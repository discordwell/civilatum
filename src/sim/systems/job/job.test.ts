import { describe, expect, it } from 'vitest'
import { dispatch, step } from '../../core'
import { viewTripSec } from '../../world'
import { busyState } from '../../fixtures'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { GameEvent, GameState, View } from '../../types'
import { emit } from '../../util'
import { FIRED_ENDINGS } from '../../../content/endings'
import { HEADLINES } from '../../../content/feed'
import { JOB_TUNING as T, adjustHeat, adjustSecurity, recordWork } from '.'
import { newGame, sleepNow, startDay } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function run(s: GameState, sec: number) {
  const n = Math.round(sec / TICK_SEC)
  for (let i = 0; i < n; i++) step(s, TICK_SEC)
}
/** A day of the job on its own: no mail, pings, meetings or hackers (holdOthersStill). */
function day(seed = 1): GameState {
  const s = newGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  return s
}
/** The same on the morning of day 2. (user, 2026-11-29) Day 1 cannot fire you, so firings are tested on day 2. */
function day2(seed = 1): GameState {
  const s = newGame(seed)
  startDay(s, 2)
  return s
}
function look(s: GameState, view: View) {
  dispatch(s, { type: 'player/look', view })
  run(s, DESK_TO_BED + 0.1) // the walk
}
/** Another system raises `ev` during a tick. */
function raise(s: GameState, ev: GameEvent) {
  emit(s, ev)
  step(s, TICK_SEC)
}
function endDay(s: GameState) {
  sleepNow(s)
  return s.summary!
}
const headlineTexts = (trigger: string) => HEADLINES.filter((h) => h.trigger === trigger).map((h) => h.text)

describe('job security', () => {
  it(`starts at ${T.startSecurity}; draining to 0 on day 2 gets you fired with a fired ending`, () => {
    expect(day().job.security).toBe(T.startSecurity)
    const s = day2()
    s.job.heat = 85 // heat stage 4 drains 0.04 security per second in work hours
    s.job.security = 0.3
    run(s, 10)
    expect(s.clock.phase).toBe('lost')
    expect(s.ending?.kind).toBe('fired')
    expect(FIRED_ENDINGS.map((e) => e.title)).toContain(s.ending?.title)
    expect(s.outbox.some((e) => e.type === 'ended' && e.kind === 'fired')).toBe(true)
  })

  it('reports security changes another system makes, and keeps per-tick drains quiet', () => {
    const s = day()
    adjustSecurity(s, -2, 'Missed a ping')
    adjustSecurity(s, -0.004, 'Away')
    step(s, TICK_SEC)
    const events = s.outbox.filter((e) => e.type === 'security')
    expect(events).toEqual([{ type: 'security', delta: -2, reason: 'Missed a ping' }])
    expect(s.job.security).toBeCloseTo(T.startSecurity - 2.004, 3)
  })
})

describe('attention accounting', () => {
  it('counts seconds on each laptop during work hours only', () => {
    const s = day()
    run(s, 10)
    expect(s.job.today.secAtWork).toBeCloseTo(10, 5)
    look(s, 'home')
    run(s, 10)
    expect(s.job.today.secAtHome).toBeGreaterThan(9.9)
    expect(s.job.today.secAtHome).toBeLessThan(10.4)

    const before = { ...s.job.today }
    look(s, 'room')
    run(s, 5)
    expect(s.job.today.secAtWork).toBe(before.secAtWork)
    expect(s.job.today.secAtHome).toBe(before.secAtHome)

    look(s, 'home')
    s.clock.minute = WORK_END_MIN + 10
    const home = s.job.today.secAtHome
    run(s, 5)
    expect(s.job.today.secAtHome).toBe(home)
  })
})

describe('heat', () => {
  it('rises while you look at the home laptop more than twice as long as the work one', () => {
    const neglect = day()
    const dutiful = day()
    const balanced = day()
    run(neglect, 30)
    look(neglect, 'home')
    run(neglect, 90) // home passes twice the 30 work seconds at about 60 s in: ~30 s of neglect
    run(dutiful, 120.5)
    run(balanced, 60)
    look(balanced, 'home')
    run(balanced, 60)
    expect(neglect.job.today.secAtHome).toBeGreaterThan(2 * neglect.job.today.secAtWork)
    expect(neglect.job.heat - dutiful.job.heat).toBeGreaterThan(0.4)
    expect(neglect.job.heat - dutiful.job.heat).toBeLessThan(1)
    expect(balanced.job.heat).toBeCloseTo(dutiful.job.heat, 2)

    const glance = day() // the first few seconds at home are free
    look(glance, 'home')
    run(glance, 15)
    expect(glance.job.heat).toBe(0)
  })

  it('rises with public commits in work hours, faster while the breach is active, scaled by heatGain', () => {
    const s = day()
    raise(s, { type: 'output', units: 100, visible: true })
    expect(s.job.heat).toBeCloseTo(3.5, 1)
    expect(s.job.today.visibleCommits).toBe(100)
    raise(s, { type: 'output', units: 100, visible: false })
    expect(s.job.heat).toBeCloseTo(3.5, 1)
    expect(s.job.today.visibleCommits).toBe(100)

    const breach = busyState()
    expect(breach.incident.active).toBe(true)
    const h0 = breach.job.heat
    raise(breach, { type: 'output', units: 100, visible: true })
    expect(breach.job.heat - h0).toBeCloseTo(5.6, 0)

    const opsec = day()
    opsec.mods.heatGain = 0.5
    raise(opsec, { type: 'output', units: 100, visible: true })
    expect(opsec.job.heat).toBeCloseTo(1.75, 1)
  })

  it('climbs stages at 20/40/60/80, toasts the climb, and falls back only past the hysteresis', () => {
    const s = day()
    adjustHeat(s, 41, 'test')
    step(s, TICK_SEC)
    expect(s.job.heatStage).toBe(2)
    expect(s.outbox.some((e) => e.type === 'heatStage' && e.stage === 2)).toBe(true)
    expect(s.toasts.some((t) => t.side === 'home' && t.tone === 'bad')).toBe(true)

    adjustHeat(s, -3, 'test') // 38: still a thread
    expect(s.job.heatStage).toBe(2)
    adjustHeat(s, -2, 'test') // 36: back to stage 1
    expect(s.job.heatStage).toBe(1)
  })

  it('drains 0.01 security per second per stage in work hours', () => {
    const hot = day()
    const cold = day()
    adjustHeat(hot, 45, 'test') // stage 2
    run(hot, 20)
    run(cold, 20)
    expect(cold.job.security - hot.job.security).toBeCloseTo(0.4, 1)

    const night = day()
    night.clock.minute = WORK_END_MIN + 5
    adjustHeat(night, 45, 'test')
    const sec = night.job.security
    run(night, 20)
    expect(night.job.security).toBe(sec)
  })

  it('at 100 sends a congressional letter: security -25, heat back to 70, and the feed posts it', () => {
    const s = day()
    adjustHeat(s, 100, 'test')
    step(s, TICK_SEC)
    expect(s.job.security).toBeCloseTo(T.startSecurity + T.congressSecurity, 1)
    expect(s.job.heat).toBeCloseTo(T.congressHeatAfter, 1)
    expect(s.job.heatStage).toBe(3)
    expect(s.job.today.letters).toBe(1)
    expect(s.outbox.some((e) => e.type === 'congressLetter')).toBe(true)
    expect(s.feed.posts.some((p) => p.text.startsWith('LETTER TO THE CIO'))).toBe(true)
    expect(s.toasts.some((t) => t.side === 'work' && t.tone === 'bad')).toBe(true)
  })

  it('a letter can get you fired', () => {
    const s = day2()
    s.job.security = 20
    s.job.heat = 99.5
    raise(s, { type: 'output', units: 50, visible: true })
    expect(s.ending?.kind).toBe('fired')
  })

  it('decays a little every second and by 8 overnight', () => {
    const s = day()
    adjustHeat(s, 30, 'test')
    run(s, 10)
    expect(s.job.heat).toBeCloseTo(29.9, 2)
    endDay(s)
    const night = s.job.heat
    dispatch(s, { type: 'clock/nextDay' })
    expect(s.job.heat).toBeCloseTo(night - 8, 5)
  })
})

describe('day-end review', () => {
  const cases = [
    { handled: 20, fumbled: 0, missed: 0, band: 'A' },
    { handled: 16, fumbled: 2, missed: 1, band: 'B' },
    { handled: 12, fumbled: 4, missed: 2, band: 'C' },
    { handled: 9, fumbled: 4, missed: 3, band: 'D' },
    { handled: 2, fumbled: 5, missed: 5, band: 'F' },
  ].map((c) => ({ ...c, bonus: T.grade.bonus[c.band] ?? 0, security: T.grade.security[c.band] ?? 0 }))
  for (const c of cases) {
    it(`grades ${c.handled}/${c.fumbled}/${c.missed} handled/fumbled/missed as ${c.band} and pays for it`, () => {
      const s = day()
      for (let i = 0; i < c.handled; i++) recordWork(s, 'handled')
      for (let i = 0; i < c.fumbled; i++) recordWork(s, 'fumbled')
      for (let i = 0; i < c.missed; i++) recordWork(s, 'missed')
      const security = s.job.security
      const summary = endDay(s)
      expect(summary.grade[0]).toBe(c.band)
      expect(s.job.lastGrade).toBe(summary.grade)
      expect(summary.money).toContainEqual({ label: 'Salary', amount: T.salaryPerDay, tone: 'good' })
      expect(s.economy.ledger).toContainEqual({ label: 'Salary', amount: T.salaryPerDay })
      const bonus = summary.money.find((m) => m.label.startsWith('Bonus'))
      expect(bonus?.amount ?? 0).toBe(c.bonus)
      expect(s.job.security - security).toBeCloseTo(c.security, 5)
    })
  }

  it('counts the breach once, through the SOC: systems that fall grade as missed items, the meter alone does not', () => {
    const held = day()
    const grew = day()
    const fell = day()
    for (const s of [held, grew, fell]) for (let i = 0; i < 10; i++) recordWork(s, 'handled')
    grew.incident.breach = grew.job.today.start.breach + 30
    // Two probed systems with half a second left, on a board nobody is watching.
    fell.incident.active = true
    for (const n of fell.incident.nodes.slice(0, 2)) Object.assign(n, { state: 'probed', timer: 0.5 })
    run(fell, 1)
    expect(fell.incident.nodes.slice(0, 2).map((n) => n.state)).toEqual(['compromised', 'compromised'])
    expect(endDay(held).grade[0]).toBe('A')
    expect(endDay(grew).grade[0]).toBe('A')
    expect(endDay(fell).grade[0]).toBe('B') // 10 / (10 + 2 * 1.5)
  })

  it('scales salary by salaryMult', () => {
    const s = day()
    s.mods.salaryMult = 1.5
    expect(endDay(s).money).toContainEqual({ label: 'Salary', amount: Math.round(T.salaryPerDay * 1.5), tone: 'good' })
  })

  it('an F can fire you', () => {
    const s = day2()
    s.job.security = 5
    for (let i = 0; i < 6; i++) recordWork(s, 'missed')
    endDay(s)
    expect(s.clock.phase).toBe('lost')
    expect(s.ending?.kind).toBe('fired')
  })

  it('writes the report card notes and headlines that match the day', () => {
    const quiet = day()
    const q = endDay(quiet)
    expect(q.notes.map((n) => n.label)).toContainEqual(expect.stringMatching(/^Performance review: /))
    expect(q.headlines).toHaveLength(1)
    expect(headlineTexts('quiet-day')).toContain(q.headlines[0]!.text)

    const busy = day() // public commits make the news even when the heat is still low
    raise(busy, { type: 'output', units: 100, visible: true })
    const b = endDay(busy)
    expect(b.headlines.map((x) => x.text).some((t) => headlineTexts('heat-low').includes(t))).toBe(true)
    expect(b.headlines.map((x) => x.text).some((t) => headlineTexts('quiet-day').includes(t))).toBe(false)

    const hot = day()
    adjustHeat(hot, 45, 'test')
    hot.project.tier = 1
    hot.project.tierHistory.push({ tier: 1, day: 1, minute: 600 })
    run(hot, 5)
    const h = endDay(hot)
    const texts = h.headlines.map((x) => x.text)
    expect(texts.some((t) => headlineTexts('tier-up').includes(t))).toBe(true)
    expect(texts.some((t) => headlineTexts('heat-mid').includes(t))).toBe(true)
    expect(texts.every((t) => !t.includes('{'))).toBe(true)
    const labels = h.notes.map((n) => n.label)
    expect(labels).toContainEqual(expect.stringMatching(/^Heat 45 \(\+45 today\)/))
    expect(labels).toContainEqual(expect.stringMatching(/^Job security /))
  })
})

// Regression: fired endings named causes that never happened (an off-the-rails story with 0 off the rails, a
// hallway story for a player who never left the desk), and a firing by the nightly review skipped the summary
// without saying why.
describe('getting fired', () => {
  const holds: Record<string, (s: GameState) => boolean> = {
    offRails: (s) => s.stats.offRails > 0,
    hallway: (s) => s.neighbors.list.some((n) => n.status !== 'stranger'),
    highHeat: (s) => s.job.heat >= 60,
  }
  const storyFits = (s: GameState) => {
    const e = FIRED_ENDINGS.find((x) => x.title === s.ending?.title)
    return e !== undefined && (!e.when || holds[e.when]!(s))
  }

  it('tells a story that happened in this run', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = day2(seed)
      look(s, 'home')
      s.job.security = 0.01
      adjustSecurity(s, -1, 'Left a ping on read')
      expect(s.ending?.kind).toBe('fired')
      expect(s.stats.offRails).toBe(0)
      expect(storyFits(s)).toBe(true)
    }
    const railed = day2(3)
    railed.stats.offRails = 2
    adjustSecurity(railed, -100, 'Left a ping on read')
    expect(FIRED_ENDINGS.find((e) => e.title === railed.ending?.title)?.when).toBe('offRails')
  })

  it('says what got you fired: neglect while away, the nightly review, a congressional letter', () => {
    const away = day2()
    look(away, 'home')
    away.job.security = 0.5
    adjustSecurity(away, -1, 'Showing Away')
    expect(away.ending?.cause).toMatch(/^Job security ran out at 9:\d\d AM on day 2, while you were away from the work laptop\. The last of it went to: Showing Away\.$/)

    const review = day2()
    review.job.security = 5
    for (let i = 0; i < 6; i++) recordWork(review, 'missed')
    endDay(review)
    expect(review.clock.phase).toBe('lost')
    expect(review.ending?.cause).toBe('Fired by the nightly review: day 2 graded F, and the hit took the last of your job security.')

    const letter = day2()
    letter.job.security = 20
    letter.job.heat = 99.5
    raise(letter, { type: 'output', units: 50, visible: true })
    expect(letter.ending?.cause).toMatch(/^Fired over a congressional letter: it cost 25 job security/)
  })
})

// Regression: the summary marked 'Heat 0 (0 today)' with a red X (the mark compared raw heat, the label printed
// it rounded), and printed 'Work items: 20.5 handled'.
describe('report card numbers', () => {
  it('marks a change as printed, and counts whole items while grading the fractions', () => {
    const s = day()
    adjustHeat(s, 0.3, 'test')
    adjustSecurity(s, -0.2, 'test')
    recordWork(s, 'handled', 20.5)
    recordWork(s, 'fumbled', 0.4)
    const labels = endDay(s).notes
    expect(labels.find((n) => n.label.startsWith('Heat '))).toMatchObject({ label: 'Heat 0 (0 today)', tone: 'good' })
    expect(labels.find((n) => n.label.startsWith('Job security '))?.tone).toBe('good')
    expect(labels.find((n) => n.label.startsWith('Work items'))?.label).toBe('Work items: 21 handled, 0 fumbled, 0 missed')
    expect(s.summary?.grade).toBe('A+') // 20.5 / 20.9
  })
})
