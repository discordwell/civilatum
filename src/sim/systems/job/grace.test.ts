// (user, 2026-11-29) "I think a bit of a grace period on the first day is fine but if you're not doing your job, you
// get fired. ... maybe just for the first day". Day 1 cannot fire you; day 2 fires as before, with every system real.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../core'
import { WORK_END_MIN } from '../../types'
import type { GameState } from '../../types'
import { canUse, isWorkHours } from '../../util'
import { lookAt, playDay, playUntil, sleepNow, startDay } from '../../testkit'
import { REASON } from '../work'
import { JOB_TUNING as T, adjustHeat, adjustSecurity, recordWork } from '.'

const FLOOR = T.firstDayFloor

/** A real game, nobody dropping in (their dice would shift the work's), on the morning of `day`. */
function game(seed: number, day = 1): GameState {
  const s = createGame(seed)
  s.mods.dropInRate = 0
  s.neighbors.dropIns = []
  if (day > 1) startDay(s, day)
  return s
}
/** Never sits at a laptop: out in the hallway all day. */
const wanderer = (s: GameState) => lookAt(s, 'hallway')
/** At the work laptop, answering every phish (anything but Archive) and nothing else. */
const phishClicker = (s: GameState) => {
  lookAt(s, 'work')
  if (!canUse(s, 'work')) return
  const phish = s.work.emails.find((e) => e.state === 'open' && e.kind === 'phish')
  if (!phish) return
  dispatch(s, { type: 'work/typeReply', emailId: phish.id, keys: 500 })
  dispatch(s, { type: 'work/respond', emailId: phish.id })
}
/** The breach on day 1, which the hackers never start on their own: three systems fall at once (all sixteen would
 * take the meter to 100 in a minute and a half, which ends the run as a breach, not a firing). */
const breachNow = (s: GameState) => {
  s.incident.active = true
  for (const n of s.incident.nodes.slice(0, 3)) Object.assign(n, { state: 'compromised', timer: 0 })
}

describe('day 1 cannot fire you (user, 2026-11-29)', () => {
  const ways: [string, (s: GameState) => void, (s: GameState) => void][] = [
    ['away all day', () => {}, wanderer],
    ['every phish clicked', (s) => (s.job.security = FLOOR + 5), phishClicker], // at the laptop, misses cost their base price
    ['a congressional letter every few minutes', (s) => (s.mods.heatGain = 40), (s) => {
      lookAt(s, 'home')
      if (isWorkHours(s)) adjustHeat(s, 0.5, 'Public commits')
    }],
    ['the breach on day 1', breachNow, wanderer],
  ]
  for (const [name, setup, script] of ways) {
    it(`${name}: security stops at ${FLOOR} and the day ends in its summary`, () => {
      let phished = 0
      for (const seed of [1, 2, 3, 4]) {
        const s = game(seed)
        dispatch(s, { type: 'clock/startDay' })
        setup(s)
        const events = playUntil(s, () => false, script)
        phished += events.filter((e) => e.type === 'phishClicked').length
        if (name === 'the breach on day 1') expect(events.some((e) => e.type === 'security' && e.reason === 'Compromised systems')).toBe(true)
        expect(s.ending).toBeNull()
        expect(s.clock.phase).toBe('summary')
        expect(s.job.security).toBe(FLOOR)
        expect(events.some((e) => e.type === 'ended')).toBe(false)
      }
      if (name === 'every phish clicked') expect(phished).toBeGreaterThan(1)
    })
  }

  it('the nightly review stops at the floor too', () => {
    const s = game(4)
    dispatch(s, { type: 'clock/startDay' })
    s.job.security = FLOOR + 1
    for (let i = 0; i < 6; i++) recordWork(s, 'missed') // an F: -6
    sleepNow(s)
    expect(s.clock.phase).toBe('summary')
    expect(s.summary?.grade).toBe('F')
    expect(s.job.security).toBe(FLOOR) // 21 - 6 = 15, held at the floor
    // The night says what the review took, not what it would have: 1, then nothing at all once at the floor.
    expect(s.summary!.notes).toContainEqual({ label: 'The review cost 1 job security', tone: 'bad' })
    const floored = game(4)
    dispatch(floored, { type: 'clock/startDay' })
    floored.job.security = FLOOR
    for (let i = 0; i < 6; i++) recordWork(floored, 'missed')
    sleepNow(floored)
    expect(floored.summary!.grade).toBe('F')
    expect(floored.summary!.notes.some((n) => n.label.startsWith('The review cost'))).toBe(false)
  })

  it('a loss at the floor raises the part it applied, and nothing once nothing applies', () => {
    const s = game(5)
    dispatch(s, { type: 'clock/startDay' })
    s.job.security = FLOOR + 0.5
    adjustSecurity(s, -2, REASON.pingMissed)
    expect(s.job.security).toBe(FLOOR)
    expect(s.pending.filter((e) => e.type === 'security')).toEqual([{ type: 'security', delta: -0.5, reason: REASON.pingMissed }])
    adjustSecurity(s, -3, REASON.pingMissed)
    expect(s.pending.filter((e) => e.type === 'security')).toHaveLength(1)
  })
})

describe('from day 2, every rule fires you as before', () => {
  it('the same days fire you on day 2: away all day, a letter, the nightly review', () => {
    const away = game(1, 2)
    playUntil(away, () => false, wanderer)
    expect(away.ending?.kind).toBe('fired')
    expect(away.clock.minute).toBeLessThan(WORK_END_MIN)

    const letter = game(2, 2)
    letter.job.security = 20
    letter.job.heat = 99.9
    adjustHeat(letter, 1, 'Public commits')
    expect(letter.ending?.kind).toBe('fired')

    const review = game(3, 2)
    review.job.security = 5
    for (let i = 0; i < 6; i++) recordWork(review, 'missed')
    sleepNow(review)
    expect(review.ending?.kind).toBe('fired')
  })

  it('a player who wasted day 1 starts day 2 at the floor, and is fired by noon if day 2 goes the same way', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = game(seed)
      playDay(s, wanderer)
      expect(s.job.security).toBe(FLOOR)
      dispatch(s, { type: 'clock/nextDay' })
      expect(s.job.security).toBe(FLOOR)
      playDay(s, wanderer)
      expect(s.ending?.kind).toBe('fired')
      expect(s.clock.minute).toBeLessThan(13 * 60)
    }
  })
})
