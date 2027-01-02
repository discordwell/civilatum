import { describe, expect, it } from 'vitest'
import { flameAt, nightAt } from '../../alp/hours'
import type { Lamp, State, World } from '../../types'
import { outOfTheWay } from '../way'
import { HALOS, hazes, LAMP_BLOCK, LAMP_FLOATS, LAMPS, lampsInto, lampsOf, MOST_LAMPS } from './lamps'

/** A row of lanterns, and he beside it at `x`. */
const row = Array.from({ length: 9 }, (_, i): Lamp => ({ at: [i * 31 + (i % 2) * 9, 2, 0], much: 1 }))
const at = (x: number, lamps = row): readonly Lamp[] => lampsOf({ actors: [{ id: 'row', lamps: () => lamps }] } as unknown as World, { tick: 0, fall: null, ride: { at: [x, 0, 6] }, cast: { row: {} } } as unknown as State)

describe('the lamps of the alp', () => {
  it('has nothing of the night before the red of the evening has gone, and all of it by the hour the moon is up', () => {
    for (const hour of [0, 0.3, 0.58, 0.7]) expect(Object.values(nightAt(hour)), `at ${hour}`).toEqual([0, 0, 0, 0])
    expect(nightAt(0.83).much).toBe(1)
  })
  it('leaves the red of the evening as it was: up to there a lantern lights from above, and after it as a flame, and never as both in full', () => {
    for (const hour of [0, 0.3, 0.58, 0.7]) expect(flameAt(hour), `at ${hour}`).toBe(0)
    for (const hour of [0.73, 0.76, 1]) expect(flameAt(hour), `at ${hour}`).toBe(1)
  })
  it('lets no pool of light go on or off as he rides by: each grows and goes', () => {
    const light = (x: number, lamp: Lamp): number => at(x).find((l) => l.at[0] === lamp.at[0])?.much ?? 0
    for (let x = -40; x < 290; x += 0.25) {
      expect(at(x).length).toBeLessThanOrEqual(MOST_LAMPS)
      for (const lamp of row) expect(Math.abs(light(x + 0.25, lamp) - light(x, lamp)), `at ${x}`).toBeLessThan(0.06)
    }
  })
  it('a pool stays as light as it was when its lantern is taken from before him', () => {
    const before = at(20).map(({ much }) => much)
    outOfTheWay.add('row')
    expect(at(20).map(({ much }) => much)).toEqual(before)
    outOfTheWay.clear()
  })
  it('the haze of a flame goes with its lantern, where that is taken from before him', () => {
    const d = new Float32Array(LAMP_FLOATS), lit = { much: 1, things: 0, he: 0, damp: 1 }, tin = { turn: 0, over: 1, under: 1 }, two: readonly Lamp[] = [{ at: [1, 2, 3], much: 1, tin }, { at: [40, 2, 3], much: 1, tin }]
    lampsInto(d, 0, hazes(two, { of: (_who, m) => (m[0] === 1 ? 2 : 0) }), [], [], lit)
    expect([d[7], d[15]]).toEqual([1, 0])
    expect(HALOS).toContain('(1.-alpLamps[i*2+1].w)')
  })
  it('has as many numbers as its shader says', () => {
    const vec4s = [...LAMP_BLOCK.matchAll(/vec4 \w+(?:\[(\d+)\])?;/g)].reduce((n, m) => n + Number(m[1] ?? 1), 0)
    expect(vec4s * 4).toBe(LAMP_FLOATS)
    expect(LAMPS).toContain('flamesAt')
  })
})
