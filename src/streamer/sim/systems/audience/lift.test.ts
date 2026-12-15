// What the audience gives other systems for a visit or a raid: more viewers while a lift holds, a fan bonus at the
// day's end, and the day's trace for the summary's sparkline.
import { describe, expect, it } from 'vitest'
import { act, both, goLive, newGame, playSec, playUntil, talking } from '../../testkit'
import type { Script } from '../../testkit'
import { AUDIENCE, dropLift, fanBonusTonight, liftViewers, viewerTarget } from '.'

const holdAt = (level: number): Script => (s) => {
  s.audience.interest = level
}

describe('a viewer lift', () => {
  it('raises where viewers settle by its share while it holds, and they leave once it is dropped', () => {
    // Talking through it: a long silence costs fans of its own (silence.test.ts), which would move where viewers settle.
    const held = both(talking, holdAt(60))
    const s = newGame()
    act(s, { type: 'stream/senses', mic: 'level', camera: false }, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    playSec(s, 200, held)
    const settled = viewerTarget(s.audience.fans, 60)
    liftViewers(s, 'guests', 0.2)
    playSec(s, 150, held)
    expect(s.audience.viewers / viewerTarget(s.audience.fans, 60)).toBeCloseTo(1.2, 1)
    expect(s.audience.viewers).toBeGreaterThan(settled * 1.15)
    dropLift(s, 'guests')
    playSec(s, 5, held)
    expect(s.audience.viewers / viewerTarget(s.audience.fans, 60)).toBeLessThan(1.2)
    expect(s.audience.lifts).toEqual({})
  })

  it('ends at midnight', () => {
    const s = newGame()
    goLive(s)
    liftViewers(s, 'raid', 0.08)
    act(s, { type: 'clock/endStream' })
    expect(s.audience.lifts).toEqual({})
  })
})

describe('the fan bonus', () => {
  it('grows fans by its share when the stream ends, once, and the day records it', () => {
    const s = newGame()
    goLive(s)
    fanBonusTonight(s, 0.1)
    fanBonusTonight(s, 0.05) // the biggest asked for counts
    playSec(s, 10, holdAt(60))
    const fans = s.audience.fans
    act(s, { type: 'clock/endStream' })
    expect(s.audience.fans).toBeCloseTo(fans * 1.1, 6)
    expect(s.audience.today.closeFans).toBeCloseTo(fans * 1.1, 6)
    expect(s.audience.today.bonusFans).toBeCloseTo(fans * 0.1, 6)
    expect(s.audience.fanBonus).toBe(0)
  })

  it('never takes fans past the cap', () => {
    const s = newGame()
    goLive(s)
    s.audience.fans = AUDIENCE.fanCap - 100
    fanBonusTonight(s, 0.1)
    act(s, { type: 'clock/endStream' })
    expect(s.audience.fans).toBeLessThanOrEqual(AUDIENCE.fanCap)
  })
})

describe("the day's trace", () => {
  it('samples interest and viewers every 10 s from the open, for the summary', () => {
    const s = newGame()
    goLive(s)
    playUntil(s, () => false, holdAt(60))
    const t = s.audience.today.trace
    expect(t.viewers.length).toBe(360 / AUDIENCE.traceSec + 1)
    expect(t.interest.length).toBe(t.viewers.length)
    expect(Math.abs(t.interest.at(-1)! - 60)).toBeLessThan(2) // held at 60 before each tick, which then moves it
  })
})
