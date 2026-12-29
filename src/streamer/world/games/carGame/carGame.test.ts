// The game looks through the eye of ride/ and drives on its springs, which others change. Three things went wrong here unseen (2026-12-29): whoever
// drove past a green thing lost sight of himself for seconds and went over the edge blind, the SUN rolled through the lens, and a sheet
// of cardboard that came down under the car threw it ten metres up.
import { describe, expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { Input, State, V3, World } from '../../types'
import { FLATS, type Flats } from './flats'
import { GREENS, type Greens } from './green'
import { him } from './huge'
import { game } from '.'
import { LANES } from './lanes'
import { mapOf } from './map'
import { planOf } from './plan'
import type { Rules } from './state'
import { SUN, type SunNow } from './sun'

const [W, H] = [1054, 593]
type Hands = (r: Rules, s: State, w: World) => Input

function tick(r: Rules, s: State, w: World, keys: Input): void {
  const input = game.input!(r, s, w, keys)
  if (!game.holds!(r, s)) step(w, s, input)
  game.step(r, s, w, input)
}
/** In lane `n`, `u` metres along it and `w` to the right, driving at `v`. */
function put(w: World, round: number, n: number, u: number, aside: number, v: number): { r: Rules; s: State } {
  const s = create(w, { ride: 'card', seed: 1, at: { at: LANES[n]!.at(u, aside), yaw: LANES[n]!.yaw } })
  const r = (s.game = game.begin(s, w, round)) as Rules
  Object.assign(r, { scene: 'drive', began: 0, greens: n, steers: true })
  s.ride.v = v
  return { r, s }
}
/** Goes for a point so far beside the next green thing, once for each, and then for the thing itself. */
const misses = (by: number): Hands => {
  const past = new Set<number>()
  return (r, s, w) => {
    const keys = { ...game.bot(r, s, w) }, g = (s.cast[GREENS] as Greens | undefined)?.all[r.greens]
    if (!g || past.has(r.greens) || r.scene !== 'drive') return keys
    const { at, yaw } = s.ride, ahead = [Math.cos(yaw), -Math.sin(yaw)] as const, d = [g.at[0] - at[0], g.at[2] - at[2]] as const
    const on = d[0] * ahead[0] + d[1] * ahead[1]
    if (Math.hypot(...d) > 34) return keys
    if (on < -12) past.add(r.greens)
    if (on < 0) return { drive: 1 }
    const off = Math.atan2(-(d[1] + ahead[0] * by), d[0] - ahead[1] * by) - yaw
    return { drive: 1, lean: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(off), Math.cos(off)) * 2.6)) }
  }
}

/** Plays a round, and says for how many ticks at a stretch he was not to be seen, and how near the SUN came to the eye. */
function watch(round: number, hands: Hands): { unseen: number; sun: number; won: boolean } {
  const w = buildNow(mapOf(round)), s = create(w, { ride: 'card', seed: 1 }), r = (s.game = game.begin(s, w, round)) as Rules
  let [now, unseen, sun] = [0, 0, 99]
  for (let t = 0; t < 60 * 80 && r.scene !== 'won'; t++) {
    tick(r, s, w, hands(r, s, w))
    const eye = eyeOf(w, s, W / H, false, (own) => game.eye!(r, s, w, own, W / H))
    const [x, y, z] = him(s), p = lens(eye, W, H).see([x, y + (s.fall ? 0 : 1.9), z])
    const seen = !!p && p.x > 0 && p.x < W && p.y > 0 && p.y < H && !(p.x > W * 0.7875 && p.y > H * 0.533)
    unseen = Math.max(unseen, now = seen ? 0 : now + 1)
    const me = s.cast[SUN] as SunNow | undefined
    if (me?.how === 'rolls') sun = Math.min(sun, Math.hypot(...eye.at.map((v, k) => v - me.at[k]!) as unknown as V3))
  }
  return { unseen, sun, won: r.scene === 'won' }
}

describe('CAR GAME (1)', () => {
  it.each([[0, 7.6], [0, -7.6], [2, 7.6]])('round %i: he is in the picture, also when he drives past the green things by %f m', (round, by) => {
    const { unseen, sun, won } = watch(round, misses(by))
    expect(won).toBe(true)
    expect(unseen).toBe(0)
    expect(sun).toBeGreaterThan(5)
  })

  it('the houses go down one after the other, each a little before he comes by', () => {
    const w = buildNow(mapOf(0)), { first } = planOf(0).town!
    for (const v of [8, 14]) {
      const { r, s } = put(w, 0, 2, 0, -3, v), before: number[] = []
      for (let t = 0; t < 900 && before.length < 11; t++) {
        const [u, aside] = LANES[2]!.uw(s.ride.at)
        tick(r, s, w, { drive: s.ride.v < v ? 1 : 0, lean: Math.max(-1, Math.min(1, (-3 - aside) * 0.3 + s.ride.yaw * 2)) })
        while (before.length < 11 && (s.cast[FLATS] as Flats).now[first + 1 + before.length]![3]) before.push(22 + 6 * before.length - u)
      }
      expect(before).toHaveLength(11)
      // Until the first one goes he may still be a long way off.
      expect(Math.min(...before)).toBeGreaterThan(4)
      expect(Math.max(...before.slice(2))).toBeLessThan(24)
    }
  })

  it('a tree that comes down under the car does not throw it up', () => {
    const w = buildNow(mapOf(0))
    for (const v of [6, 10, 17]) {
      const { r, s } = put(w, 0, 0, 66, 10.5, v)
      let high = 0
      for (let t = 0; t < 240 && s.ride.at[0] < 50; t++) {
        tick(r, s, w, { drive: s.ride.v < v ? 1 : 0 })
        high = Math.max(high, s.ride.at[1] - 4)
      }
      expect(high).toBeLessThan(1.6)
    }
  })
})
