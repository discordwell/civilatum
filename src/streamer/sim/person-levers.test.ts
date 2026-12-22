// The lever bench (scripts/balance/levers.ts, read by scripts/balance/streamer-levers.ts): each lever is taken alone on
// a copy of a person's bench and used as a player who bought it would, and an arm says whether its lever was used.
// Regression (verify-person-w3m-r1): the Judge and the second harness were bought and never used, so their arms played
// exactly as taking none and the table called them "Nothing".
import { describe, expect, it } from 'vitest'
import { arm, leversOn } from '../../../scripts/balance/levers'
import type { Lever } from '../../../scripts/balance/levers'
import { PROFILES, makeBot, playDay } from './bot'
import { createGame, dispatch } from './core'
import type { GameState } from './types'

// A seed whose day-4 bench has a ticket with a known bug within the next day, so FIX IT gets a job (since the busy unit
// landed, 4201's had none that day; since build-back-w3p moved the person's returns, 4203's has none and 4204's none).
const SEED = 4202

/** The person's benches of these days, as it plays its run to them. */
function benches(days: number[]): Map<number, GameState> {
  const s = createGame(SEED)
  const bot = makeBot(PROFILES.person, SEED)
  const out = new Map<number, GameState>()
  for (const day of days) {
    while (!(s.clock.phase === 'bench' && s.clock.day === day)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    out.set(day, structuredClone(s))
  }
  return out
}

const NONE: Lever = { lever: 'none', acts: [], use: { k: 'always' } }

describe('the lever bench, for a person', () => {
  it('puts the Judge and the second harness to work, and says when a lever was not used', () => {
    const b = benches([2, 4])
    const day4 = b.get(4)!
    const levers = leversOn(day4)
    const play = (bench: GameState, name: string) => {
      const l = (name === 'none' ? NONE : leversOn(bench).find((x) => x.lever === name))!
      expect(l, name).toBeDefined()
      return arm(bench, PROFILES.person, SEED, l, 1)
    }
    const none = play(day4, 'none')
    for (const name of ['judge as DO THE THING', 'harness2 as FIX IT']) {
      expect(levers.some((x) => x.lever === name), name).toBe(true)
      const a = play(day4, name)
      expect(a.used, name).toBe(true)
      expect([a.points, a.income], name).not.toEqual([none.points, none.income])
    }
    // The second harness as it comes, SWARM IT, which the person's chip rule never picks: not used, and said so.
    expect(play(day4, 'harness2').used).toBe(false)
    // The Climbing Harness on day 2, when the person owns no card for its third sleeve: not used.
    expect(b.get(2)!.agents.cards).toEqual(['builder'])
    expect(play(b.get(2)!, 'climbing').used).toBe(false)
  }, 60_000)
})
