// The game looks through the eye of ride/ and drives on its springs, which others change. Five things went wrong here unseen (2026-12-29): whoever
// drove past a green thing lost sight of himself for seconds and went over the edge blind, the SUN rolled through the lens, a sheet
// of cardboard that came down under the car threw it ten metres up, the eye swung to his side and back whenever he lifted his foot before
// the SUN, and a car that only goes backwards stood at a wall for ever.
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

/** Which way the eye looks, tick for tick, in degrees from where his nose points: how often it swings to and fro by 35 or more, and how far round it gets. */
function swings(round: number, hands: Hands, ticks: number): { swings: number; most: number; caught: boolean } {
  const w = buildNow(mapOf(round)), s = create(w, { ride: 'card', seed: 1 }), r = (s.game = game.begin(s, w, round)) as Rules
  let [end, way, many, most, caught] = [0, 0, 0, 0, false]
  for (let t = 0; t < ticks && r.scene !== 'won' && r.scene !== 'dusk'; t++) {
    tick(r, s, w, hands(r, s, w))
    const { at, aim } = eyeOf(w, s, W / H, false, (own) => game.eye!(r, s, w, own, W / H))
    const off = Math.atan2(-(aim[2] - at[2]), aim[0] - at[0]) - s.ride.yaw, now = (Math.atan2(Math.sin(off), Math.cos(off)) * 180) / Math.PI
    caught ||= r.scene === 'flat'
    if (r.scene !== 'drive' && r.scene !== 'flat') [end, way] = [now, 0]
    else if (!way || (now - end) * way > 0) [end, way] = [now, Math.sign(now - end) || 1]
    else if (Math.abs(now - end) > 35) [end, way, many] = [now, -way, many + 1]
    most = Math.max(most, Math.abs(now))
  }
  return { swings: many, most, caught }
}

describe('CAR GAME (1)', () => {
  it.each([[0, 7.6], [0, -7.6], [2, 7.6]])('round %i: he is in the picture, also when he drives past the green things by %f m', (round, by) => {
    const { unseen, sun, won } = watch(round, misses(by))
    expect(won).toBe(true)
    expect(unseen).toBe(0)
    expect(sun).toBeGreaterThan(5)
  })

  it.each([[30, 20], [90, 45]])('the SUN after him, whoever drives with W down for %i ticks and up for %i sees the road and no swinging', (down, up) => {
    const seen = swings(2, (r, s, w) => ({ ...game.bot(r, s, w), drive: s.tick % (down + up) < down ? 1 : 0 }), 60 * 60)
    // It is the turns between the lanes that are left. It was 41 and 17.
    expect(seen.swings).toBeLessThan(5)
  })

  it('whoever stops is seen from the side when the SUN gets him, once there and once back', () => {
    const { most, caught, ...seen } = swings(2, (r, s, w) => (s.tick > 475 && s.tick < 820 ? {} : game.bot(r, s, w)), 960)
    expect(caught).toBe(true)
    expect(most).toBeGreaterThan(90)
    expect(seen.swings).toBeLessThan(3)
  })

  it.each([[[]], [['reverseOnly']]])('a WALL he pushes against gives way (%s)', (bugs) => {
    const w = buildNow(mapOf(0)), { r, s } = put(w, 0, 0, 30, -9, 0)
    s.bugs = bugs
    s.ride.yaw = bugs.length ? -Math.PI / 2 : Math.PI / 2
    for (let t = 0; t < 300; t++) tick(r, s, w, { drive: 1 })
    expect(s.moments.some((m) => m.kind === 'spring')).toBe(true)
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

// Regression (third check, 2026-12-29): from the second round on whoever only holds W drove off the same edge for ever; and whoever had taken the third green thing before the second looked for it in the wrong lane.
it('is won with W alone in every round', () => {
  for (const round of [1, 3, 6]) {
    const w = buildNow(mapOf(round))
    for (const seed of [1, 2]) {
      const s = create(w, { ride: 'card', seed })
      const r = game.begin(s, w, round, undefined)
      s.game = r
      for (let t = 0; t < 60 * 90 && r.scene !== 'won'; t++) {
        const input = game.input!(r, s, w, { drive: 1 })
        if (!game.holds!(r, s)) step(w, s, input)
        game.step(r, s, w, input)
      }
      expect(r.scene, `round ${round + 1}, seed ${seed}: ${r.greens} green things after 90 seconds`).toBe('won')
    }
  }
})
