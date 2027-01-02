import { describe, expect, it } from 'vitest'
import { game } from '../games/alp'
import { buildNow } from '../land/build'
import { heightAt } from '../solid'
import { MOST_WORMS } from '../draw/alp/lamps'
import type { State, V3 } from '../types'
import { wayOut } from './lanterns'
import { fliers, shinesOn, wormsOf, type Worm } from './worms'

const w = buildNow(game.map), all = w.copies.filter(({ prop }) => prop.id.startsWith('alp.lantern')).flatMap(({ at, n }) => Array.from({ length: n }, (_, i): V3 => [at[i * 15]!, at[i * 15 + 1]!, at[i * 15 + 2]!]))

describe('the night of the alp', () => {
  // All fourteen of them stood along the way from the cableway, and the ride by itself goes round the other side from dusk to morning: sixty to two hundred metres from the next one, for a minute and a half (two art directors, 2027-01-02).
  it('whoever rides the round from the high meadow to the hens always has a lantern within ten wheels', () => {
    const far = wayOut().map(([x, , z]) => Math.min(...all.map((o) => Math.hypot(o[0] - x, o[2] - z))))
    expect(far.length).toBeGreaterThan(100)
    expect(Math.max(...far)).toBeLessThan(26)
  })
  it('no glow-worm is higher over the ground than two wheels, and there is room for all of them in the painter', () => {
    const me = { tick: 0, night: 1, him: [0, 0, 0] as V3, come: 0 }, s = { tick: 0, night: 1, cast: { glowworms: me }, game: { hour: 1 } } as unknown as State
    let seen = 0
    for (const [x, , z] of wayOut().filter((_, i) => i % 12 === 0)) for (let t = 0; t < 600; t += 97) {
      Object.assign(me, { tick: t, him: [x, heightAt(w.land, x, z), z] })
      s.tick = t
      const list = wormsOf(w, s, [x, heightAt(w.land, x, z) + 3, z])
      expect(list.length).toBeLessThanOrEqual(MOST_WORMS)
      for (const { at } of [...list, ...fliers(w, me)]) { expect(at[1] - heightAt(w.land, at[0], at[2]), `at ${at}`).toBeLessThan(5.2); seen++ }
    }
    expect(seen).toBeGreaterThan(200)
  })
  it('the light of one never jumps to another', () => {
    const two: Worm[] = [{ at: [0, 1.5, 0], glows: 1, size: 1 }, { at: [10, 1.5, 0], glows: 1, size: 1 }]
    let was = shinesOn(two, [0, 0, 0])
    for (let x = 0; x <= 10; x += 0.05) {
      const now = shinesOn(two, [x, 0, 0])
      if (now?.at !== was?.at) expect(Math.max(now?.much ?? 0, was?.much ?? 0)).toBeLessThan(0.05)
      was = now
    }
  })
})
