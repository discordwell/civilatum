// The summary's clip of the day names the moment, or gives its time alone (play-first10: "Clip of the day: Moment,
// 3:40 PM" named nothing). Every moment the game opens has a name: a bot's days, played through.
import { describe, expect, it } from 'vitest'
import { CLIP_NAMES } from '../../content/screens'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { clockLabel } from '../../sim/systems/clock'
import { newGame, nextDay } from '../../sim/testkit'
import { clipLine } from './SummaryScreen'

describe('the clip of the day', () => {
  it('names its moment, or gives the time alone', () => {
    expect(clipLine({ kind: 'firstLook', sec: 100 })).toBe(`First look, ${clockLabel(100)}`)
    expect(clipLine({ kind: 'near miss', sec: 100 })).toBe(`Near miss, ${clockLabel(100)}`)
    expect(clipLine({ kind: 'no such moment', sec: 100 })).toBe(clockLabel(100))
  })

  it('has a name for every moment two bots met in four days', () => {
    const kinds = new Set<string>()
    for (const profile of ['expert', 'keys'] as const) {
      const s = newGame(5)
      const bot = makeBot(PROFILES[profile], 5)
      for (let d = 0; d < 4; d++) {
        if (d > 0) nextDay(s)
        playDay(s, bot, (x) => {
          for (const m of x.audience.moments) kinds.add(m.kind)
        })
      }
    }
    expect(kinds.size).toBeGreaterThan(3)
    expect([...kinds].filter((k) => !CLIP_NAMES[k])).toEqual([])
  })
})
