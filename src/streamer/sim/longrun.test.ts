// A run has no last day (user, 2026-12-19: "let's not have a time limit or fail state"): everything that reads the day
// works on day 21, day 45 and day 120, and a run that never publishes is still in play. Regression (build-rules-w3i):
// day 20 ended unpublished lost the season, and three dead streams in a row lost the channel.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readSave, saveGame } from '../ui/save'
import { PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch } from './core'
import { fixtureState } from './fixtures'
import { burnRate } from './systems/agents/jobs'
import { AUDIENCE } from './systems/audience'
import { stateProblems } from './testkit'
import type { GameState } from './types'

/** A localStorage in memory, so the save is written and read as the page does. */
function memoryStorage(): Storage {
  const m = new Map<string, string>()
  return {
    get length() {
      return m.size
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
  vi.stubGlobal('location', { search: '' })
})
afterEach(() => vi.unstubAllGlobals())

const NEVER_CODES: BotProfile = PROFILES.nocode

/** What each day of a run brought: the mail that came and when it is due, the guests, how it ended. */
interface DayOf {
  day: number
  phase: string
  ended: string | null
  mail: { due: number }[]
  overdueOpen: number
  guests: number
  opening: { phase: string; interest: number; fans: number } // the state after the stream's first tick
}

function playDays(s: GameState, profile: BotProfile, seed: number, upTo: number, into: DayOf[]): void {
  const bot = makeBot(profile, seed)
  while (s.clock.day < upTo || s.clock.phase === 'bench') {
    let opening: DayOf['opening'] | null = null
    playDay(s, bot, (x) => void (opening ??= { phase: x.clock.phase, interest: x.audience.interest, fans: x.audience.fans }))
    const d = s.clock.day
    into.push({
      day: d,
      phase: s.clock.phase,
      ended: s.clock.endedBy,
      mail: s.inbox.mail.filter((m) => m.day === d).map((m) => ({ due: m.due.day })),
      overdueOpen: s.inbox.mail.filter((m) => (m.state === 'unread' || m.state === 'read') && m.due.day <= d).length,
      guests: s.guests.today.guests.length,
      opening: opening!,
    })
  }
}

describe('a run with no last day', () => {
  it('goes on for a player who never codes: day 45 brings mail due that day and a guest every second day', () => {
    const s = createGame(4)
    const days: DayOf[] = []
    playDays(s, NEVER_CODES, 4, 45, days)
    expect(days.map((d) => d.day)).toEqual(Array.from({ length: 45 }, (_, i) => i + 1))
    for (const d of days) {
      expect(d.phase, `day ${d.day}`).toBe('summary')
      expect(d.mail.length, `day ${d.day}: mail came`).toBeGreaterThan(0)
      for (const m of d.mail) expect([d.day, d.day + 1], `day ${d.day}: a mail's due day`).toContain(m.due)
      expect(d.overdueOpen, `day ${d.day}: mail past its day still open`).toBe(0)
    }
    // (user, 2026-12-15) a player who never codes meets a guest about every second day: as many after day 20 as before.
    const before = days.filter((d) => d.day <= 20 && d.guests > 0).length
    const after = days.filter((d) => d.day > 20 && d.day <= 40 && d.guests > 0).length
    expect(after).toBeGreaterThanOrEqual(before - 1)
    expect(after).toBeGreaterThanOrEqual(8)
    expect(s.build.points).toBe(0)
    expect(stateProblems(s)).toEqual([])

    // A save taken on day 45's bench loads, and goes live.
    dispatch(s, { type: 'clock/nextDay' })
    expect(saveGame(s)).toBe(true)
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.info).toMatchObject({ day: 46, phase: 'bench' })
    dispatch(read.state, { type: 'clock/goLive' })
    expect(read.state.clock).toMatchObject({ day: 46, phase: 'live' })
  }, 120_000)

  it('builds and bills agents by the same rules on day 120 as on day 6', () => {
    const early = fixtureState('bench', 5)
    const late = fixtureState('bench', 5)
    late.clock.day = 120
    const runs = [early, late].map((s) => {
      const log: { points: number; tier: number; cost: number[] } = { points: 0, tier: s.build.tier, cost: [] }
      playDay(s, makeBot(PROFILES.keys, 5), (x) => {
        for (const t of x.agents.terminals) if (t.job && t.job.held > 0) log.cost.push(burnRate(x, t.job) / t.job.held)
      })
      log.points = s.build.today.points
      log.tier = s.build.tier
      expect(s.clock.phase).toBe('summary')
      expect(stateProblems(s)).toEqual([])
      return log
    })
    // The same bench plays the same way but for the guest meter, which fills faster the further a run is behind.
    for (const r of runs) expect(r.points).toBeGreaterThan(500)
    expect(runs[1]!.points).toBeGreaterThan(runs[0]!.points * 0.6)
    expect(Math.min(...runs[1]!.cost)).toBeCloseTo(Math.min(...runs[0]!.cost), 6)
  }, 60_000)

  // (user, 2026-12-19) "you just lose audience each time": nothing ends the run of a streamer who is never there.
  it('keeps an absent streamer in play: its sixtieth day starts as its fifth did, on the floor of its channel', () => {
    const s = createGame(2)
    const days: DayOf[] = []
    playDays(s, PROFILES.absent, 2, 60, days)
    expect(days.map((d) => d.phase)).toEqual(Array(60).fill('summary'))
    expect(days.slice(1).every((d) => d.ended === 'dead')).toBe(true)
    expect(s.clock.deadStreak).toBe(59)
    // The run's own days 5 and 60, each after a dead stream: live, and chat opens where it did. Only the fans differ,
    // taken down to the floor by the dead streams between.
    const [fifth, sixtieth] = [days[4]!.opening, days[59]!.opening]
    expect(sixtieth.phase).toBe('live')
    expect(sixtieth.phase).toBe(fifth.phase)
    expect(sixtieth.interest).toBeCloseTo(fifth.interest, 6)
    expect(sixtieth.fans).toBeCloseTo(AUDIENCE.fanFloor, -1)
    expect(fifth.fans).toBeGreaterThan(2 * AUDIENCE.fanFloor)
  }, 60_000)
})
