// Scenarios for the job: whole in-game days played through createGame / dispatch / step with a scripted player,
// asserting what the design promises the player (docs/DESIGN.md, "Job security, heat and snark").
import { describe, expect, it } from 'vitest'
import { dispatch, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { GameEvent, GameState, Realism, View } from '../../types'
import { emit, isWorkHours } from '../../util'
import { HEADLINES, HEAT_STAGES } from '../../../content/feed'
import { adjustHeat, adjustSecurity, JOB_TUNING as T, recordWork } from '.'
import {
  MAX_TOASTS,
  agentsCommitting,
  all,
  newGame,
  nextDay,
  nonFinite,
  onTheSecond,
  playDay,
  playUntil,
  routine,
  scriptRng,
  type Script,
  settled,
  sleepNow,
} from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit
const GRADES = T.grade.bands.map((b) => b.letter)
const HEADLINE_TEXTS = new Set(HEADLINES.map((h) => h.text))

/** The work unit's stand-in: one work item every `everySec` seconds of work hours, results taken in turn. */
function workItems(everySec: number, results: ('handled' | 'fumbled' | 'missed')[]): Script {
  let n = 0
  return (s) => {
    const sec = Math.round(s.clock.elapsedSec)
    if (isWorkHours(s) && onTheSecond(s) && sec > 0 && sec % everySec === 0) recordWork(s, results[n++ % results.length]!)
  }
}

/** The incident's stand-in: the breach goes active on day 2 at 10:00, as the design schedules it. */
const breachFromDay2: Script = (s) => {
  if (s.clock.day >= 2 && s.clock.minute >= 600) s.incident.active = true
}

/** What must hold after every tick, whatever happened. */
function jobProblems(s: GameState): string[] {
  const j = s.job
  const out = nonFinite(j).map((p) => `job.${p}`)
  if (j.security < 0 || j.security > 100) out.push(`security ${j.security}`)
  if (j.heat < 0 || j.heat >= T.congressAt) out.push(`heat ${j.heat} (a letter resets 100 at once)`)
  if (!Number.isInteger(j.heatStage) || j.heatStage < 0 || j.heatStage > 4) out.push(`heatStage ${j.heatStage}`)
  else {
    if (j.heatStage > 0 && j.heat < T.stageAt[j.heatStage - 1]! - T.stageHysteresis) out.push(`stage ${j.heatStage} at heat ${j.heat}`)
    if (j.heatStage < 4 && j.heat >= T.stageAt[j.heatStage]!) out.push(`stage ${j.heatStage} at heat ${j.heat}`)
  }
  for (const k of ['handled', 'fumbled', 'missed', 'secAtWork', 'secAtHome', 'visibleCommits', 'letters'] as const) {
    if (j.today[k] < 0) out.push(`today.${k} ${j.today[k]}`)
  }
  if (s.toasts.length > MAX_TOASTS) out.push(`${s.toasts.length} toasts`)
  return out
}

const ofType = <K extends GameEvent['type']>(events: GameEvent[], type: K) =>
  events.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type)

describe('a whole workday, played', () => {
  it('a dutiful day: mostly on the work laptop, work handled, agents shipping in public -> an A, salary and bonus, cool heat', () => {
    const s = newGame(3)
    const events = playDay(s, all(routine([['work', 30], ['home', 12]]), workItems(15, ['handled', 'handled', 'handled', 'handled', 'handled', 'handled', 'handled', 'handled', 'handled', 'fumbled']), agentsCommitting(1)))

    expect(s.clock.phase).toBe('summary')
    const sum = s.summary!
    expect(sum.grade[0]).toBe('A')
    expect(sum.money).toContainEqual({ label: 'Salary', amount: T.salaryPerDay, tone: 'good' })
    expect(sum.money).toContainEqual({ label: 'Bonus for an A', amount: T.grade.bonus.A, tone: 'good' })
    expect(s.economy.ledger).toEqual(expect.arrayContaining([{ label: 'Salary', amount: T.salaryPerDay }, { label: 'Bonus for an A', amount: T.grade.bonus.A }]))

    // Eight work hours of attention, less the walks across the room (two each 42 s): most of it on the work laptop.
    const t = s.job.today
    expect(t.secAtWork + t.secAtHome).toBeGreaterThan(240 - 2 * Math.ceil(240 / 42) * (DESK_TO_BED + TICK_SEC))
    expect(t.secAtWork + t.secAtHome).toBeLessThanOrEqual(240 + 1e-6)
    expect(t.secAtWork).toBeGreaterThan(2 * t.secAtHome)
    expect(t.visibleCommits).toBeCloseTo(240, -1)

    // 240 public commits (+8.4 heat) against a day of cooling: noticed, not a thread.
    expect(s.job.heat).toBeGreaterThan(3)
    expect(s.job.heat).toBeLessThan(T.stageAt[0]!)
    expect(s.job.heatStage).toBe(0)
    expect(ofType(events, 'heatStage')).toHaveLength(0)
    expect(ofType(events, 'congressLetter')).toHaveLength(0)
    expect(s.job.security).toBe(T.startSecurity)

    const notes = sum.notes.map((n) => n.label)
    expect(notes).toContain(`Performance review: ${sum.grade}`)
    expect(sum.notes.find((n) => n.label.startsWith('Work laptop'))?.tone).toBe('neutral')
    expect(sum.headlines.length).toBeGreaterThanOrEqual(1)
    expect(sum.headlines.length).toBeLessThanOrEqual(T.headlines.max)
    for (const h of sum.headlines) expect(HEADLINE_TEXTS.has(h.text)).toBe(true)

    // The next morning: yesterday's grade on the brief, a fresh record, and the night took 8 heat (floored at 0).
    const night = s.job.heat
    nextDay(s)
    expect(s.clock.phase).toBe('brief')
    expect(s.job.lastGrade).toBe(sum.grade)
    expect(s.job.heat).toBe(Math.max(0, night - T.overnightHeatDecay))
    expect(s.job.today).toEqual({ handled: 0, fumbled: 0, missed: 0, secAtWork: 0, secAtHome: 0, visibleCommits: 0, letters: 0, start: { security: s.job.security, heat: s.job.heat, breach: s.incident.breach } })
  })

  it('a day on the home laptop: neglect heats you up 0.03/s past the grace, and the report card says so', () => {
    const neglect = newGame(4)
    const balanced = newGame(4)
    dispatch(neglect, { type: 'clock/startDay' })
    dispatch(balanced, { type: 'clock/startDay' })
    const atFive = (s: GameState) => s.clock.minute >= WORK_END_MIN
    playUntil(neglect, atFive, routine([['home', 1e9]]))
    playUntil(balanced, atFive, routine([['work', 20], ['home', 30]])) // 1.5x more home than work: not neglect

    // About 220 s of neglect after the grace, net of 0.01/s cooling.
    expect(neglect.job.heat).toBeCloseTo((240 - T.neglectGraceSec) * (T.neglectHeatPerSec - 0.01), 0)
    expect(balanced.job.heat).toBe(0)

    playUntil(neglect, () => false, routine([['home', 1e9]]))
    playUntil(balanced, () => false, routine([['work', 20], ['home', 30]]))
    expect(neglect.summary!.notes.find((n) => n.label.startsWith('Work laptop'))?.tone).toBe('bad')
    expect(balanced.summary!.notes.find((n) => n.label.startsWith('Work laptop'))?.tone).toBe('neutral')
    // Nothing arrived, nothing done: an ordinary C, no bonus, no penalty.
    expect(neglect.summary!.grade[0]).toBe('C')
    expect(neglect.summary!.money.some((m) => m.label.startsWith('Bonus'))).toBe(false)
  })

  it('a bad day costs job security at the review, and the next day is graded on its own', () => {
    const s = newGame(5)
    playDay(s, all(routine([['work', 1e9]]), workItems(12, ['missed', 'fumbled', 'missed', 'handled'])))
    expect(s.summary!.grade).toBe('F')
    expect(s.job.security).toBeCloseTo(T.startSecurity + T.grade.security.F!, 5)
    expect(s.summary!.notes).toContainEqual({ label: `The review cost ${-T.grade.security.F!} job security`, tone: 'bad' })

    nextDay(s)
    playDay(s, all(routine([['work', 1e9]]), workItems(12, ['handled'])))
    expect(s.summary!.grade).toBe('A+')
    expect(s.summary!.money).toContainEqual({ label: 'Bonus for an A', amount: T.grade.bonus.A, tone: 'good' })
  })
})

describe('heat across days', () => {
  it('public commits during a breach climb the snark stages in order, bring letters, and the drains get you fired', () => {
    const s = newGame(6)
    const events: GameEvent[] = []
    const problems: string[] = []
    const script = all(routine([['home', 1e9]]), agentsCommitting(6), breachFromDay2, (st) => problems.push(...jobProblems(st)))
    for (let d = 0; d < 8 && !s.ending; d++) {
      events.push(...playDay(s, script))
      problems.push(...jobProblems(s))
      if (s.clock.phase === 'summary') events.push(...nextDay(s))
    }
    expect(problems).toEqual([])

    const stages = ofType(events, 'heatStage').map((e) => e.stage)
    const firstLetter = events.findIndex((e) => e.type === 'congressLetter')
    expect(firstLetter).toBeGreaterThan(0)
    const climb = ofType(events.slice(0, firstLetter), 'heatStage').map((e) => e.stage)
    expect(climb.slice(0, 4)).toEqual([1, 2, 3, 4]) // one stage at a time, none skipped
    expect(stages.every((st) => st >= 0 && st <= 4)).toBe(true)

    // Every letter: -25 security, heat back to 70, a work-side toast.
    const letters = ofType(events, 'congressLetter').length
    expect(letters).toBeGreaterThanOrEqual(1)
    expect(ofType(events, 'security').filter((e) => e.reason === 'Congressional letter' && e.delta === T.congressSecurity).length).toBeGreaterThanOrEqual(letters - 1)

    expect(s.ending?.kind).toBe('fired')
    expect(s.clock.phase).toBe('lost')
    expect(s.job.security).toBe(0)
    const fired = new Set(HEADLINES.filter((h) => h.trigger === 'fired').map((h) => h.text))
    expect(s.feed.posts.some((p) => fired.has(p.text))).toBe(true)
  })

  it('the same public commits heat you 1.6x faster while the breach is on', () => {
    const [quiet, breached] = [newGame(16), newGame(16)]
    for (const s of [quiet, breached]) {
      s.mods.heatDecay = 0
      dispatch(s, { type: 'clock/startDay' })
    }
    breached.incident.active = true
    const atFive = (st: GameState) => st.clock.minute >= WORK_END_MIN
    playUntil(quiet, atFive, all(routine([['work', 1e9]]), agentsCommitting(1)))
    playUntil(breached, atFive, all(routine([['work', 1e9]]), agentsCommitting(1)))
    expect(quiet.job.heat).toBeCloseTo(240 * T.commitHeatPerUnit, 1)
    expect(breached.job.heat / quiet.job.heat).toBeCloseTo(T.breachCommitMult, 5)
  })

  it('(user, 2026-12-06) public heat is shown from the moment the internet notices you, and stays when it cools', () => {
    const s = newGame(7)
    dispatch(s, { type: 'clock/startDay' })
    adjustHeat(s, T.stageAt[0]! - 1, 'test')
    expect(s.job.heatKnown).toBe(false) // heat building, nobody looking yet: no meter to show
    adjustHeat(s, 1, 'test')
    expect(s.job.heatStage).toBe(1)
    expect(s.job.heatKnown).toBe(true)
    adjustHeat(s, -100, 'test')
    expect(s.job.heatStage).toBe(0)
    expect(s.job.heatKnown).toBe(true)
  })

  it('a night off the feed drops the stage it crosses, with an event at the brief and no climb toast', () => {
    const s = newGame(7)
    dispatch(s, { type: 'clock/startDay' })
    adjustHeat(s, 42, 'test') // a thread
    playUntil(s, () => false, routine([['work', 1e9]]))
    expect(s.job.heatStage).toBe(2) // cooled to ~39: inside the hysteresis, still a thread
    const toastIds = new Set(s.toasts.map((t) => t.id))
    const overnight = nextDay(s)
    expect(s.job.heat).toBeLessThan(T.stageAt[1]! - T.stageHysteresis)
    expect(s.job.heatStage).toBe(1)
    expect(ofType(overnight, 'heatStage')).toEqual([{ type: 'heatStage', stage: 1 }])
    const stageToasts = new Set(HEAT_STAGES.map((h) => h.toast).filter(Boolean))
    expect(s.toasts.filter((t) => !toastIds.has(t.id) && stageToasts.has(t.text))).toEqual([])
    expect(s.job.today.start.heat).toBe(s.job.heat)
  })
})

describe('only time you can see counts', () => {
  it('walks, the room, the hallway and a pause count for neither laptop; a pause costs nothing at all', () => {
    const s = newGame(8)
    dispatch(s, { type: 'clock/startDay' })
    adjustHeat(s, 85, 'test') // stage 4: 0.04 security/s while the day runs
    playUntil(s, (st) => st.clock.elapsedSec >= 10 - 1e-9)
    expect(s.job.today.secAtWork).toBeCloseTo(10, 5)

    // Across the room to the home laptop and back: 1.5 s on foot each way, of which only the tick that lands counts.
    dispatch(s, { type: 'player/look', view: 'home' })
    playUntil(s, settled)
    expect(s.job.today.secAtWork).toBeCloseTo(10, 5)
    expect(s.job.today.secAtHome).toBeCloseTo(TICK_SEC, 5)
    dispatch(s, { type: 'player/look', view: 'work' })
    playUntil(s, settled)
    expect(s.job.today.secAtHome).toBeCloseTo(TICK_SEC, 5)
    expect(s.job.today.secAtWork).toBeCloseTo(10 + TICK_SEC, 5)
    const work10 = s.job.today.secAtWork

    // Paused: the clock stops and so does everything the job does.
    dispatch(s, { type: 'clock/pause', paused: true })
    const frozen = JSON.stringify(s.job)
    for (let i = 0; i < 300; i++) step(s, TICK_SEC)
    expect(JSON.stringify(s.job)).toBe(frozen)
    dispatch(s, { type: 'clock/pause', paused: false })

    // To the hallway and back: 2.5 s walks, then the room, never a laptop.
    const lookAndWait = (view: View, sec: number) => {
      dispatch(s, { type: 'player/look', view })
      const until = s.clock.elapsedSec + sec
      playUntil(s, (st) => st.clock.elapsedSec >= until - 1e-9)
    }
    lookAndWait('hallway', 6)
    lookAndWait('room', 6)
    expect(s.job.today.secAtWork).toBeCloseTo(work10, 5)
    expect(s.job.today.secAtHome).toBeCloseTo(TICK_SEC, 5)

    // Room -> home: the walk from standing takes half a crossing before the laptop counts.
    lookAndWait('home', 5)
    expect(s.job.today.secAtHome).toBeGreaterThan(5 - DESK_TO_BED / 2 - 1e-6)
    expect(s.job.today.secAtHome).toBeLessThan(5 - DESK_TO_BED / 2 + 2 * TICK_SEC + 1e-6)
  })

  it('after work hours the laptops count for nothing and the snark stage drains nothing', () => {
    const s = newGame(9)
    dispatch(s, { type: 'clock/startDay' })
    playUntil(s, (st) => st.clock.minute >= WORK_END_MIN, routine([['work', 1e9]]))
    adjustHeat(s, 85, 'test')
    const { secAtWork, secAtHome } = s.job.today
    const security = s.job.security
    playUntil(s, () => false, routine([['home', 20], ['work', 20]], 'work'))
    expect(s.job.today.secAtWork).toBe(secAtWork)
    expect(s.job.today.secAtHome).toBe(secAtHome)
    expect(s.job.security).toBe(security)
  })
})

describe('mods at their extremes', () => {
  it('heatGain 0 (perfect opsec): a neglectful day of public commits gains no heat', () => {
    const s = newGame(10)
    s.mods.heatGain = 0
    playDay(s, all(routine([['home', 1e9]]), agentsCommitting(10)))
    expect(s.job.heat).toBe(0)
    expect(s.job.heatStage).toBe(0)
    expect(s.job.today.visibleCommits).toBeGreaterThan(2000) // still counted as commits, just not noticed
  })

  it('heatGain 30: letters pile up, each one counted, heat never sticks at 100, and on day 2 the run ends fired', () => {
    // (user, 2026-11-29) Day 1 cannot fire you: there the letters stop at its floor. Day 2 they fire you.
    const s = newGame(11)
    s.mods.heatGain = 30
    const problems: string[] = []
    const script = all(routine([['work', 1e9]]), agentsCommitting(2), (st) => problems.push(...jobProblems(st)))
    const day1 = playDay(s, script)
    expect(ofType(day1, 'congressLetter').length).toBeGreaterThanOrEqual(3)
    expect(s.ending).toBeNull()
    expect(s.job.security).toBe(T.firstDayFloor)
    nextDay(s)
    playDay(s, script)
    expect(problems).toEqual([])
    expect(s.ending?.kind).toBe('fired')
  })

  it('commitVisibility 0 (private repo): agents ship all day and nobody sees a commit', () => {
    const s = newGame(12)
    s.mods.commitVisibility = 0
    playDay(s, all(routine([['work', 1e9]]), agentsCommitting(10)))
    expect(s.job.today.visibleCommits).toBe(0)
    expect(s.job.heat).toBe(0)
  })

  it('heatDecay 0 keeps the heat all day; a huge heatDecay erases it every tick; the night still takes 8', () => {
    const keep = newGame(13)
    keep.mods.heatDecay = 0
    dispatch(keep, { type: 'clock/startDay' })
    adjustHeat(keep, 30, 'test')
    playUntil(keep, () => false, routine([['work', 1e9]]))
    expect(keep.job.heat).toBe(30)
    nextDay(keep)
    expect(keep.job.heat).toBe(22)

    const cool = newGame(13)
    cool.mods.heatDecay = 1e6
    let max = 0
    playDay(cool, all(routine([['work', 1e9]]), agentsCommitting(20), (st) => (max = Math.max(max, st.job.heat))))
    expect(max).toBeLessThan(1)
    expect(cool.job.heatStage).toBe(0)
  })

  it('salaryMult scales the salary but not the bonus', () => {
    const s = newGame(14)
    s.mods.salaryMult = 2.5
    playDay(s, all(routine([['work', 1e9]]), workItems(20, ['handled'])))
    // The job's own lines (rent and subscriptions are the economy's and compute's).
    expect(s.summary!.money.filter((m) => m.label === 'Salary' || m.label.startsWith('Bonus'))).toEqual([
      { label: 'Salary', amount: Math.round(T.salaryPerDay * 2.5), tone: 'good' },
      { label: 'Bonus for an A', amount: T.grade.bonus.A, tone: 'good' },
    ])
  })
})

describe('what other units send', () => {
  it('a non-finite number from another unit is ignored rather than poisoning security, heat or the grade', () => {
    const s = newGame(15)
    dispatch(s, { type: 'clock/startDay' })
    adjustSecurity(s, NaN, 'bug')
    adjustSecurity(s, -Infinity, 'bug')
    adjustHeat(s, NaN, 'bug')
    adjustHeat(s, Infinity, 'bug')
    recordWork(s, 'handled', NaN)
    recordWork(s, 'missed', Infinity)
    emit(s, { type: 'output', units: NaN, visible: true })
    emit(s, { type: 'output', units: Infinity, visible: true })
    step(s, TICK_SEC)
    expect(jobProblems(s)).toEqual([])
    expect(s.job.security).toBe(T.startSecurity)
    expect(s.ending).toBeNull()
    sleepNow(s)
    expect(GRADES).toContain(s.summary!.grade)
    expect(nonFinite(s.summary)).toEqual([])
  })
})

/** A player who does a bit of everything at random, and other units that send a bit of everything. */
function chaos(seed: number): Script {
  const r = scriptRng(seed)
  const views: View[] = ['work', 'home', 'room', 'hallway']
  return (s) => {
    const roll = r()
    if (roll < 0.03 && !s.player.busy) dispatch(s, { type: 'player/look', view: views[Math.floor(r() * 4)]! })
    else if (roll < 0.035) dispatch(s, { type: 'clock/pause', paused: true })
    else if (roll < 0.04) dispatch(s, { type: 'clock/pause', paused: false })
    else if (roll < 0.0402) dispatch(s, { type: 'clock/sleep' })
    if (s.clock.paused && r() < 0.05) dispatch(s, { type: 'clock/pause', paused: false })
    if (onTheSecond(s)) emit(s, { type: 'output', units: r() * 4, visible: r() < 0.7 && isWorkHours(s) })
    if (r() < 0.01) recordWork(s, (['handled', 'fumbled', 'missed'] as const)[Math.floor(r() * 3)]!, [0.5, 1, 1.5][Math.floor(r() * 3)])
    if (r() < 0.005) adjustSecurity(s, r() * 3 - 1.2, 'chaos')
    if (r() < 0.005) adjustHeat(s, r() * 8 - 4.5, 'chaos')
    if (r() < 0.003) s.incident.active = true
  }
}

describe('long runs', () => {
  const modes: Realism[] = ['vibes', 'standard', 'staff']
  for (const realism of modes) {
    it(`${realism}: up to twelve days of anything never throws, never goes non-finite and keeps the job in bounds`, () => {
      const s = newGame(100 + modes.indexOf(realism), realism)
      const problems: string[] = []
      const check = (st: GameState) => problems.push(...jobProblems(st))
      const script = all(chaos(7 + modes.indexOf(realism)), check)
      let days = 0
      for (; days < 12 && !s.ending; days++) {
        playDay(s, script)
        check(s)
        if (s.clock.phase === 'summary') {
          expect(GRADES).toContain(s.summary!.grade)
          expect(nonFinite(s.summary)).toEqual([])
          nextDay(s)
          check(s)
        }
      }
      expect(problems.slice(0, 5)).toEqual([])
      expect(days).toBeGreaterThanOrEqual(8)
    })
  }

  it('replays identically from the same seed and script', () => {
    const runs = [newGame(55), newGame(55)].map((s) => {
      const script = chaos(9)
      for (let d = 0; d < 3 && !s.ending; d++) {
        playDay(s, script)
        if (s.clock.phase === 'summary') nextDay(s)
      }
      return JSON.stringify(s)
    })
    expect(runs[0]).toBe(runs[1])
  })
})
