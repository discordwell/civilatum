import { describe, expect, it } from 'vitest'
import { island } from '../../land/island'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State } from '../../types'
import { climbOf, TOP } from './gate'

// Two ways over the mountain on which everybody else counts: the game (its goal is the button), the autopilot, and whoever has
// only one finger.

const w = buildNow(island)
const run = (s: State, input: Input, until: (s: State) => boolean, seconds: number): number => {
  const from = s.tick
  while (!until(s) && s.tick - from < seconds * 60) step(w, s, input)
  return (s.tick - from) / 60
}

describe('the Heap', () => {
  it('is climbed by whoever holds W and nothing else; his hats wait at the gate, and S brings him out to them', () => {
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: [0, 4, 172], yaw: Math.PI / 2 }, found: ['fish', 'duck'] })
    expect(run(s, { drive: 1 }, (q) => climbOf(q) !== null, 90)).toBeLessThan(80)
    expect(s.hats).toEqual([])
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
    run(s, { drive: -1 }, (q) => climbOf(q) === null, 20)
    run(s, {}, (q) => q.hats.length > 1, 5)
    expect(s.hats.slice(0, 2)).toEqual(['fish', 'duck'])
    expect(s.held ?? null).toBeNull()
  })

  it('throws him off its top, round the rim and home on the paper', () => {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: TOP, yaw: Math.PI } })
    const seconds = run(s, { drive: 1 }, (q) => q.ride.at[2] > 203, 60)
    expect(seconds).toBeLessThan(40)
    expect(s.moments.filter((m) => m.kind === 'beep').length).toBe(1)
  })
})
