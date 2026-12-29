import { describe, expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { heightAt } from '../../solid'
import type { Input, State } from '../../types'
import { climbOf, TOP } from './gate'

// Two ways over the mountain on which everybody else counts: the game (its goal is the button), the autopilot, and whoever has
// only one finger.

const w = buildNow(MAPS.island!)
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
  // Beside the screen and beside the folder something stands so close to the slope that one pushes him into the other.
  it('lets nobody through its ground, wherever he pushes against it', () => {
    for (const [seed, x, z, tx, tz] of [[2, 8, -88, 17, -76], [7, 8, -88, 22, -76], [8, 8, -88, 23, -76], [17, 8, -88, 23, -75], [67, -46, 79.7, 0, 0], [69, -30.7, 86.7, 0, 0]] as const) {
      const s = create(w, { seed, ride: 'wheel', at: { at: [x, heightAt(w.land, x, z) + 0.3, z], yaw: Math.atan2(z - tz, tx - x) } })
      while (s.tick < 900) {
        step(w, s, { drive: 1 })
        const [hx, hy, hz] = s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 1, s.ride.at[2]]
        expect(hy - heightAt(w.land, hx, hz), `from ${x}, ${z}, seed ${seed}, tick ${s.tick}`).toBeGreaterThan(-0.05)
      }
    }
  })
})
