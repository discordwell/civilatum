import { describe, expect, it } from 'vitest'
import { say } from '../../ride/moments'
import { create, step } from '../../ride'
import { buildNow } from '../../land/build'
import { alp } from '../map'
import { floraOf } from './grows'
import { meadowOf } from './clocks'
import { FLOWERS } from './sown'

const w = buildNow(alp)
const outOfTheYard = () => create(w, { seed: 1, ride: 'wheel', at: w.spots['yard.door'] })

describe('the meadow answers', () => {
  it('a clock stands in the way of whoever holds nothing but W out of the yard, and bursts once', () => {
    const s = outOfTheYard()
    for (let i = 0; i < 60 * 20; i++) step(w, s, { drive: 1 })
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
  // A film is played among them (film/reels/clocks.ts). Twice they went while the fields round them were laid, and nobody would have seen it before the film (2027-01-01).
  it('the forty of the clearing stand where they have always stood', () => {
    const all = [...floraOf(w).flowers.values()].flatMap((yard) => { const l = yard[FLOWERS.indexOf('clock')]!; return Array.from({ length: l.length / 4 }, (_, i) => `${l[i * 4]!.toFixed(2)} ${l[i * 4 + 1]!.toFixed(2)}`) })
    expect(all).toHaveLength(40)
    expect(all).toEqual(expect.arrayContaining(['-37.39 -146.60', '-44.36 -157.16', '-73.10 -172.50', '-81.36 -166.88']))
  })
})
