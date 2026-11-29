// (user, 2026-11-29) "They get a text message from their boss at every threshold, with the final one being a
// notification that they've been put on a performance improvement plan." The boss texts once per rung on the way
// down, the PIP last, nothing after it; a rung texts again only once security has climbed back; the PIP is state.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { BossTextKind, GameEvent, GameState } from '../../types'
import { pickQuiet } from '../../rng'
import { isWorkHours } from '../../util'
import { BOSS, BOSS_TEXTS } from '../../../content/boss'
import { lookAt, newGame, playDay, playUntil, sleepNow, startDay, workTheJob } from '../../testkit'
import { JOB_TUNING as T, adjustSecurity, onPip, recordWork } from '.'

const kinds = (s: GameState): BossTextKind[] => s.job.boss.texts.map((t) => t.kind)
const texted = (events: GameEvent[]) => events.filter((e) => e.type === 'bossText')

/** Day 2 (no floor), nothing else moving: job security is only what the test sets. */
function still(seed = 1): GameState {
  const s = newGame(seed)
  startDay(s, 2)
  return s
}
/** Hold job security at `security` long enough for the boss to text every rung it passes (each waits its turn). */
function at(s: GameState, security: number): void {
  const waiting = () => s.job.boss.rung < T.boss.rungs.length && security <= T.boss.rungs[s.job.boss.rung]!.at
  let ticks = 0
  do {
    s.job.security = security
    step(s, TICK_SEC)
  } while (waiting() && ++ticks < 1000)
}
/** A real game, nobody dropping in, on the morning of day 1. */
function real(seed: number): GameState {
  const s = createGame(seed)
  s.mods.dropInRate = 0
  s.neighbors.dropIns = []
  return s
}
const wanderer = (s: GameState) => lookAt(s, 'hallway')
const dutiful = (s: GameState) => {
  if (!isWorkHours(s)) return
  lookAt(s, 'work')
  workTheJob(s)
}

describe('your boss texts as job security falls (user, 2026-11-29)', () => {
  it('texts once at each rung on the way down, the PIP last, and nothing after it', () => {
    const s = still()
    const seen: BossTextKind[][] = []
    for (const x of [79, 61, 60, 59, 50, 45, 40, 31, 30, 25, 21, 20, 19, 10, 5, 1]) {
      at(s, x)
      seen.push(kinds(s))
    }
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk', 'pip'])
    expect(seen.findIndex((k) => k.length === 1)).toBe(2) // at 60, not 61
    expect(onPip(s)).toBe(true)
    expect(s.job.boss.pips).toBe(1)
    for (const t of s.job.boss.texts) expect(BOSS_TEXTS[t.kind].first).toContain(t.text)
    expect(s.job.boss.texts.at(-1)!.text).toMatch(/performance improvement plan/i)
    // Falling on to 0 is the surprise: fired, and the boss said nothing more.
    drainOutbox(s)
    adjustSecurity(s, -5, 'Showing Away')
    const events = playUntil(s, () => false)
    expect(s.ending?.kind).toBe('fired')
    expect(texted(events)).toEqual([])
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk', 'pip'])
  })

  it('a big fall texts every rung it passes, in order down, one at a time so each shows on its own', () => {
    // Regression (check, 2026-11-29): a fall past two rungs sent only the deeper text, so a rung never texted.
    const s = still(2)
    s.job.security = 25
    const events = playUntil(s, () => s.job.boss.texts.length === 3, undefined, 60)
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk'])
    const secs = s.job.boss.texts.map((t) => t.sec)
    for (const gap of [secs[1]! - secs[0]!, secs[2]! - secs[1]!]) {
      expect(gap).toBeGreaterThanOrEqual(T.boss.spacingSec)
      expect(gap).toBeLessThan(T.boss.spacingSec + 2 * TICK_SEC)
    }
    expect(texted(events).map((e) => e.kind)).toEqual(['noticed', 'concerned', 'talk'])
    at(s, 18)
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk', 'pip'])
  })

  it('a rung waiting its turn does not text if security has climbed back over it by then', () => {
    const s = still(10)
    s.job.security = 40
    step(s, TICK_SEC)
    expect(kinds(s)).toEqual(['noticed'])
    at(s, 50)
    expect(kinds(s)).toEqual(['noticed'])
  })

  it('hovering at a rung texts once; it texts again only once security has climbed back past it', () => {
    const s = still(3)
    for (const x of [59, 61, 58, 62, 60, 65, 59, 69.9, 59]) at(s, x)
    expect(kinds(s)).toEqual(['noticed'])
    at(s, 60 + T.boss.rearm)
    expect(kinds(s)).toEqual(['noticed'])
    at(s, 59)
    expect(kinds(s)).toEqual(['noticed', 'noticed'])
  })

  it('climbing well above the PIP takes you off it, with one text; the texts after it know', () => {
    const s = still(4)
    at(s, 20)
    for (const x of [30, 35, T.boss.offPip - 0.1]) at(s, x)
    const down = ['noticed', 'concerned', 'talk', 'pip']
    expect(onPip(s)).toBe(true)
    expect(kinds(s)).toEqual(down)
    at(s, T.boss.offPip)
    expect(onPip(s)).toBe(false)
    expect(kinds(s)).toEqual([...down, 'offPip'])
    expect(BOSS_TEXTS.offPip.first).toContain(s.job.boss.texts.at(-1)!.text)
    at(s, 60)
    at(s, 30)
    at(s, 20)
    expect(kinds(s)).toEqual([...down, 'offPip', 'concerned', 'talk', 'pip'])
    expect(BOSS_TEXTS.concerned.again).toContain(s.job.boss.texts[5]!.text)
    expect(BOSS_TEXTS.talk.again).toContain(s.job.boss.texts[6]!.text)
    expect(BOSS_TEXTS.pip.again).toContain(s.job.boss.texts[7]!.text)
    expect(s.job.boss.pips).toBe(2)
  })

  it('a fall at night (the nightly review) texts that night, quoted in the summary, and not again next morning', () => {
    const s = still(5)
    at(s, 31)
    expect(kinds(s)).toEqual(['noticed', 'concerned'])
    for (let i = 0; i < 6; i++) recordWork(s, 'missed') // an F: -6
    sleepNow(s)
    expect(s.job.security).toBe(25)
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk'])
    const talk = s.job.boss.texts.at(-1)!
    expect(talk.day).toBe(2)
    expect(s.summary!.notes).toContainEqual({ label: `${BOSS.name} texted: \u201c${talk.text}\u201d`, tone: 'bad' })
    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/startDay' })
    step(s, TICK_SEC)
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk'])
  })

  it('a review that fires you sends nothing that night: the firing is the surprise', () => {
    const s = still(11)
    at(s, 25)
    for (let i = 0; i < 6; i++) recordWork(s, 'missed')
    s.job.security = 4
    sleepNow(s)
    expect(s.ending?.kind).toBe('fired')
    expect(kinds(s)).toEqual(['noticed', 'concerned', 'talk'])
  })

  it("picks the words with the run's dice without moving them, so a text changes nothing else in the game", () => {
    // Regression: drawing the words moved every later roll, and a whole day away under the breach ended at 12.4
    // security instead of under 10 (integration.test.ts, the 2026-11-27 rule).
    const s = still(9)
    const rng = s.rng
    const lines = BOSS_TEXTS.noticed.first
    const picks = Array.from({ length: 40 }, (_, i) => pickQuiet(s, lines, i))
    expect(s.rng).toBe(rng)
    expect(new Set(picks).size).toBeGreaterThan(2)
    expect(pickQuiet(s, lines, 7)).toBe(picks[7])
  })

  it('keeps the last texts for the phone', () => {
    const s = still(6)
    for (let i = 0; i < T.boss.keep + 3; i++) {
      at(s, 59)
      at(s, 70)
    }
    expect(s.job.boss.texts).toHaveLength(T.boss.keep)
    expect(new Set(s.job.boss.texts.map((t) => t.id)).size).toBe(T.boss.keep)
  })
})

describe('in real play', () => {
  it('a wasted day 1 ends on the PIP, not fired; on day 2 the firing comes with no further text', () => {
    for (const seed of [1, 2, 3]) {
      const s = real(seed)
      const day1 = playDay(s, wanderer)
      expect(s.ending).toBeNull()
      expect(s.job.security).toBe(T.firstDayFloor)
      // Every rung once, in order down, the PIP last.
      expect(texted(day1).map((e) => e.kind)).toEqual(T.boss.rungs.map((r) => r.kind))
      expect(onPip(s)).toBe(true)
      expect(s.summary!.notes).toContainEqual({ label: 'Put on a performance improvement plan', tone: 'bad' })
      dispatch(s, { type: 'clock/nextDay' })
      const day2 = playDay(s, wanderer)
      expect(s.ending?.kind).toBe('fired')
      expect(s.clock.minute).toBeLessThan(WORK_END_MIN)
      expect(texted(day2)).toEqual([])
    }
  })

  it('a player doing the job at the work laptop never hears from the boss, on day 1 or with the breach on day 2', () => {
    for (const seed of [1, 2, 3]) {
      const s = real(seed)
      const events = [...playDay(s, dutiful)]
      dispatch(s, { type: 'clock/nextDay' })
      events.push(...playDay(s, dutiful))
      expect(s.incident.active).toBe(true)
      expect(texted(events)).toEqual([])
      expect(s.job.boss.texts).toEqual([])
    }
  })

  it('the night remembers the plan: put on it, still on it, off it', () => {
    const s = still(7)
    at(s, 20)
    sleepNow(s)
    expect(s.summary!.notes).toContainEqual({ label: 'Put on a performance improvement plan', tone: 'bad' })
    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/startDay' })
    sleepNow(s)
    expect(s.summary!.notes).toContainEqual({ label: 'Still on a performance improvement plan', tone: 'bad' })
    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/startDay' })
    at(s, T.boss.offPip)
    sleepNow(s)
    expect(s.summary!.notes).toContainEqual({ label: 'Off the performance improvement plan', tone: 'good' })
    expect(s.summary!.notes.some((n) => n.label.startsWith('Still on'))).toBe(false)
  })

  it('the PIP survives a save: a saved game goes on exactly as the live one', () => {
    const live = still(8)
    at(live, 20)
    const loaded = JSON.parse(JSON.stringify(live)) as GameState
    expect(onPip(loaded)).toBe(true)
    for (const s of [live, loaded]) {
      for (const x of [10, 30, T.boss.offPip, 25]) at(s, x)
    }
    expect(kinds(loaded)).toEqual(['noticed', 'concerned', 'talk', 'pip', 'offPip', 'talk'])
    expect(loaded.job.boss).toEqual(live.job.boss)
  })

  it('is deterministic: the same seed and play give the same texts', () => {
    const play = () => {
      const s = real(9)
      playDay(s, wanderer)
      return s.job.boss
    }
    expect(play()).toEqual(play())
  })
})
