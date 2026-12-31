import { describe, expect, it } from 'vitest'
import { say } from '../../ride/moments'
import { create, step } from '../../ride'
import { buildNow } from '../../land/build'
import { alp } from '../map'
import { meadowOf } from './clocks'

const w = buildNow(alp)
const outOfTheYard = () => create(w, { seed: 1, ride: 'wheel', at: { at: [58, w.solid.under(58, 300, 106)!.y, 106], yaw: -0.52 } })

describe('the meadow answers', () => {
  it('a clock stands in the way of whoever holds nothing but W out of the yard, and bursts once', () => {
    const s = outOfTheYard()
    for (let i = 0; i < 60 * 6; i++) step(w, s, { drive: 1 })
    const all = meadowOf(s)!.bursts.map((b) => `${b.x} ${b.z}`)
    expect(all.length).toBeGreaterThan(0)
    expect(new Set(all).size).toBe(all.length)
  })
  it('a bell that rings is heard by the grass, whoever rings it', () => {
    const s = outOfTheYard()
    for (let i = 0; i < 5; i++) step(w, s, {})
    say(s, 'bell', 3, [10, 40, 20], 4, 'yard')
    for (let i = 0; i < 5; i++) step(w, s, {})
    expect(meadowOf(s)!.rung.map((r) => r.at)).toEqual([[10, 40, 20]])
  })
})
