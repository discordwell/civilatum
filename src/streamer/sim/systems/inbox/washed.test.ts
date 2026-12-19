// The washed streamer's mail: an easter egg for a player who wrecks a grown channel on purpose, and for no one else.
// (user, 2026-12-19) "this is more of an easter egg for someone who intentionally fucks the game up and a joke about how
// millenials are basically so old that they're selling elder help products to them"
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { dispatch } from '../../core'
import { act, newGame, playStream } from '../../testkit'
import type { GameState } from '../../types'
import { CLOCK } from '../clock'
import { INBOX, inboxSystem } from './index'

const FAMILY = MAILS.filter((m) => m.trigger === 'washed').map((m) => m.id)
/** The washed streamer's mails that came this run, in order. */
const washed = (s: GameState): string[] => FAMILY.filter((id) => s.inbox.sent[id])

/**
 * (user, 2026-12-19) "let's not have a time limit or fail state." The unit rules takes the clock's two endings out;
 * until that lands on this branch, a long run here sets them out of reach while it plays.
 */
function noEnding<T>(play: () => T): T {
  const was = { lastDay: CLOCK.lastDay, deadStreakLoses: CLOCK.deadStreakLoses }
  Object.assign(CLOCK, { lastDay: Number.MAX_SAFE_INTEGER, deadStreakLoses: Number.MAX_SAFE_INTEGER })
  try {
    return play()
  } finally {
    Object.assign(CLOCK, was)
  }
}

/** A stream ends with the channel's story as given, and the next morning's mail comes. */
function dawnAfter(story: { peak: number; fans: number; deadRun: number }, s = newGame(5)): GameState {
  playStream(s)
  s.inbox.peakFans = story.peak
  s.inbox.deadRun = story.deadRun
  s.audience.fans = story.fans
  act(s, { type: 'clock/nextDay' })
  return s
}

describe("the washed streamer's trigger", () => {
  const { grownFans, downShare, deadRun } = INBOX.washed
  const peak = 1.5 * grownFans
  const down = peak * downShare

  it('brings the first mail the morning a grown channel is far down after dead stream after dead stream', () => {
    const s = dawnAfter({ peak, fans: down - 1, deadRun })
    expect(washed(s)).toEqual([FAMILY[0]])
    expect(s.inbox.mail.find((m) => m.def === FAMILY[0])!.at).toBe(-1)
  })

  it('keeps away when any of the three is missing', () => {
    expect(washed(dawnAfter({ peak: grownFans - 1, fans: (grownFans - 1) * downShare - 1, deadRun }))).toEqual([])
    expect(washed(dawnAfter({ peak, fans: down + 1, deadRun }))).toEqual([])
    expect(washed(dawnAfter({ peak, fans: down - 1, deadRun: deadRun - 1 }))).toEqual([])
  })

  it('counts dead streams in a row: a stream that lived starts the count again', () => {
    const s = newGame(5)
    const end = (by: 'dead' | 'time' | 'quit'): void => inboxSystem.onEvent!(s, { type: 'clock/end', day: 1, by })
    end('dead')
    end('dead')
    expect(s.inbox.deadRun).toBe(2)
    end('time')
    expect(s.inbox.deadRun).toBe(0)
    end('dead')
    end('quit')
    expect(s.inbox.deadRun).toBe(0)
  })

  it('sends each mail once a run, in order, each after as many dead streams in a row again', () =>
    noEnding(() => {
      const s = dawnAfter({ peak, fans: down - 1, deadRun })
      expect(s.inbox.deadRun).toBe(0)
      for (let i = 1; i < FAMILY.length + 2; i++) {
        for (let d = 1; d < deadRun; d++) dawnAfter({ peak, fans: down - 1, deadRun: d }, s)
        expect(washed(s), `after ${deadRun - 1} more`).toHaveLength(Math.min(i, FAMILY.length))
        dawnAfter({ peak, fans: down - 1, deadRun }, s)
        expect(washed(s)).toEqual(FAMILY.slice(0, Math.min(i + 1, FAMILY.length)))
      }
    }))
})

/** Play up to `days` days, each with the profile `who` names for it, until a washed mail comes. */
function play(seed: number, days: number, who: (day: number) => BotProfile): GameState {
  return noEnding(() => {
    const s = newGame(seed)
    const bots = new Map<BotProfile, ReturnType<typeof makeBot>>()
    for (let day = 1; day <= days; day++) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      if (s.clock.phase !== 'bench' || washed(s).length > 0) break
      const p = who(day)
      if (!bots.has(p)) bots.set(p, makeBot(p, seed))
      playDay(s, bots.get(p)!)
    }
    return s
  })
}

describe('the washed streamer, played', () => {
  it('writes to a player who grows the channel and then lets stream after stream die', () => {
    const s = play(1101, 60, (day) => (day <= 4 ? PROFILES.nocode : PROFILES.absent))
    expect(s.inbox.peakFans).toBeGreaterThan(INBOX.washed.grownFans)
    expect(washed(s)).toEqual([FAMILY[0]])
    const m = s.inbox.mail.find((x) => x.def === FAMILY[0])!
    expect(m.day).toBe(s.clock.day)
    expect(m.at).toBe(-1)
    expect(s.audience.fans).toBeLessThanOrEqual(s.inbox.peakFans * INBOX.washed.downShare)
  })

  it('never writes to a channel that never grew, or to one that never had a dead stream', () => {
    expect(washed(play(1102, 60, () => PROFILES.absent))).toEqual([])
    expect(washed(play(1103, 60, () => PROFILES.nocode))).toEqual([])
  })
})
