import { dice, turned, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { throwHim } from '../../../ride/fling'
import { putBack } from '../../../ride/safe'
import { say } from '../../../ride/moments'
import { clamp, DT, wrap } from '../../../ride/tuning'
import type { LooseKind, Site, State } from '../../../types'
import { DOOR, ROOM } from '../yard/stone'
import { BALCONY, DECK, PLANK, ROOF, roofAt, ROUND, TRUNK, WALL } from './plan'
import { each, ROCK, stone } from './timber'

// Who goes along what by himself, and what the house does to him: the wind on the ridge, shingles that clatter, a stone that rolls. And whoever falls off it falls softly.

/** The wind over the ridge comes in gusts out of the west; before each it is quiet for a while. How hard it blows now, metres a second. */
export const gust = (t: number): number => { const u = (t / 7.5) % 1, own = 0.6 + 0.4 * dice(Math.floor(t / 7.5)); return 1.4 + 7.2 * own * Math.max(0, Math.sin(Math.PI * Math.min(1, u / 0.42))) ** 1.5 }
const PEBBLE: LooseKind = { id: 'hut.pebble', shape: 'ball', half: [0.75, 0.75, 0.75], mass: 1.2, bounce: 0.25, noise: 'stone', back: 40, seen: 260,
  draw: (s) => stone(s, turned([0, 0, 0], 0.4), [0.82, 0.68, 0.76], each(ROCK, 3), 5, { fine: 10 }), far: (s) => stone(s, turned([0, 0, 0], 0.4), [0.82, 0.68, 0.76], each(ROCK, 3), 5, { fine: 6 }) }

/** The cellar, its door and the arch over it: all of the house one can be in. */
const inCellar = ([x, y, z]: V3): boolean => y < ROOM.crown && ((x > ROOM.x0 - 1 && x < ROOM.x1 + 1 && z > ROOM.z0 - 1 && z < ROOM.z1 + 1) || (x > DOOR.from - 1 && x < DOOR.to + 1 && z > ROOM.z1 - 1))
const onHouse = ([x, y, z]: V3): boolean => Math.abs(x) < 57 && z > ROOF.north - 2 && z < 67 && y > BALCONY.y - 1
/** `at`, `since`: where he is on the shingles, and since when he gets no further; how often he has hopped there, and which way. */
interface Me { lost: number; up: number; course: number; been: boolean; at: [x: number, z: number]; since: number; hops: number; to: number }
export function ways(site: Site): void {
  const over = (p: V3, y = 0.03): V3 => [p[0], p[1] + y, p[2]]
  site.way({ id: 'hut.plank', pull: 3.6, points: [[0, site.land(0, -92) + 0.05, -92], over(PLANK[0], 0), [0, 87, -71.5], over(PLANK[1]), [0, DECK.y + 0.03, -52], [0, DECK.y + 0.03, TRUNK.north - 1]] })
// Along the ridge nobody is led: it is the hardest of the twelve.
  site.way({ id: 'hut.ridge', points: [[0, TRUNK.y + 0.03, TRUNK.north - 1], ...ROUND.map((p) => over(p)), [0, TRUNK.y + 0.03, 30], [0, TRUNK.y + 0.03, TRUNK.south - 1.2]] })
  site.air({ id: 'hut.wind', at: [0, 93, 8], half: [5, 4.2, 54], blow: (t) => [gust(t), 0, 0] })
  for (const [x, z] of [[20, -40], [31, -36], [24.6, -56], [-9, -22], [-20, 12], [-34, -14]] as const) site.loose(PEBBLE, x, z, { y: roofAt(x) + ROOF.lies + 0.72, abs: true })
  site.actor<Me>({
    id: 'hut.house', at: [0, 80, 0], wakes: 200, seen: 120,
    begin: () => ({ lost: 0, up: -999, course: 0, been: false, at: [0, 0], since: 0, hops: 0, to: 0 }),
    step(me, s, w) {
      const r = s.ride, [x, y, z] = r.at
      if (r.kind !== 'wheel') return
      if (onHouse(r.at) && !r.air && !s.fall) me.up = s.tick
      // Off the roof, off the ridge, off the balcony: wherever he comes down now, it is soft.
      if (r.air > 3 && s.tick - me.up < 240 && !s.rail && !s.fall) r.soft = true
      // Who has slipped off, or hung by his paws and let go, catches up with his cheese in the air.
      const f = s.fall
      if (f && s.tick - me.up < 900 && s.tick - f.tick > 30 && s.tick < f.still && !f.hit && f.him.v[1] < -5) {
        const [hx, hy, hz] = f.him.at, ground = w.solid.under(hx, hy, hz)
        if (ground && hy - ground.y > 6) {
          s.fall = null
          Object.assign(r, { at: [hx, hy - 1, hz], yaw: f.from.yaw, v: Math.min(4, Math.hypot(f.him.v[0], f.him.v[2])), side: 0, vy: f.him.v[1], lean: 0, leanV: 0, air: 20, soft: true, carried: null, wait: null, crouch: 0, help: 60, trouble: 0, up: [0, 1, 0] })
          say(s, 'up', 2, r.at, 1)
        }
      }
      const onShingles = !r.air && Math.abs(x) < 52 && Math.abs(x) > 0.75 && Math.abs(y - roofAt(x) - ROOF.lies) < 0.5 && z > ROOF.north && z < ROOF.south
      // Whoever pushes against something up here and gets nowhere for a second hops over it; whoever holds S wants to stand. On the roof he looks where it goes down, into the gutter on one side, into the chips on the other; on the balcony
      // along it, and out of its corners. (A pole had held him, and the clogs before the door, until he was fetched.) If that was no good he tries the sides, and each hop is higher.
      const outside = !r.air && Math.abs(x) < 42.5 && Math.abs(y - BALCONY.y) < 2 && z > WALL.z && z < BALCONY.front
      if (s.fall || s.rail || (!onShingles && !outside && !r.air)) { me.hops = 0; me.at = [x, z]; me.since = s.tick }
      else if (Math.hypot(x - me.at[0], z - me.at[1]) > 1.5 || s.input.drive <= 0) { if (!r.air) { if (Math.hypot(x - me.at[0], z - me.at[1]) > 4) me.hops = 0; me.at = [x, z]; me.since = s.tick } }
      else if (s.tick - me.since > 65 && !r.air) {
        const k = Math.min(3, me.hops), first = outside ? (Math.abs(x) > 36 ? (z < 53 ? -Math.PI / 2 : x > 0 ? Math.PI : 0) : Math.cos(r.yaw) * s.input.drive > 0 ? 0 : Math.PI) : x > 0 ? 0 : Math.PI
        me.to = first + [0, outside ? Math.PI : -Math.PI / 2, outside ? 0 : Math.PI / 2][me.hops++ % 3]! * (x > 0 || outside ? 1 : -1)
        me.since = s.tick
        if (me.hops < 6) r.stuck = 0
        throwHim(s, [Math.cos(me.to) * (4.2 + k), 8.5 + 1.3 * k, -Math.sin(me.to) * (4.2 + k)], true)
        say(s, 'hop', 2, r.at, 1)
      }
      if (r.air && onHouse(r.at) && s.tick - me.since < 40 && me.hops) r.yaw += clamp(wrap(me.to + (s.input.drive < 0 ? Math.PI : 0) - r.yaw), -0.09, 0.09)
      // Whoever only stands on the trunk and looks is left looking along it: the wind had turned him aside, and with the next W he was off.
      if (Math.abs(x) < TRUNK.half && Math.abs(y - TRUNK.y) < 0.3 && z > TRUNK.north && !s.fall && !r.air && Math.abs(r.v) < 0.8 && !s.input.drive && !s.input.lean) r.yaw += clamp(wrap((Math.sin(r.yaw) < 0 ? -1 : 1) * Math.PI / 2 - r.yaw), -0.03, 0.03)
      // The cellar lies under all of it, but up here he is on the hut: fetched from the roof, he had found himself down there. And in the cellar he is in the cellar, from wherever he comes.
      if (s.place === 'cellar' && y > WALL.stone - 1) s.place = 'hut'
      else if (s.place === 'hut' && inCellar(r.at)) s.place = 'cellar'
      // Nobody can be between the walls and the cellar. Whoever is there all the same is fetched: there is no way out.
      if (!s.held && !s.rail && Math.abs(x) < WALL.x - 1.4 && Math.abs(z) < WALL.z - 1.4 && y > WALL.foot - 3 && y < roofAt(x) - 4 && !inCellar(r.at)) { if (++me.lost > 60) { me.lost = 0; putBack(w, s) } } else me.lost = 0
      const row = Math.floor(Math.abs(x) / 1.6) * 31 + Math.floor(z / 2.4)
      if (onShingles && row !== me.course && Math.abs(r.v) > 1.5) { me.course = row; say(s, 'knock', 1, r.at, 0.25 + 0.03 * Math.abs(r.v), dice(row) > 0.6 ? 'plank' : 'can') }
    },
    draw(_me, _sink, s) { blown(s) },
  })
}
/** One sees it come: what it carries over the ridge, a hand before it leans on him. */
function blown(s: State): void {
  const [x, y, z] = s.ride.at
  if (y < 86 || Math.abs(x) > 12) return
  const t = s.tick * DT, now = gust(t + 0.25)
  if (now < 2) return
  for (let i = 0; i < 14; i++) {
    const own = dice(i * 3), u = (t * (0.8 + 0.5 * own) + own) % 1, k = (now - 2) / 4
    const at: V3 = [x - 12 + 26 * u, y - 0.6 + 5 * dice(i + 5) + 0.7 * Math.sin(u * 5 + i), z - 6 + 16 * dice(i + 9)]
    if (i % 3) soft({ at, size: 0.05 + 0.05 * dice(i), tint: [0.92, 0.88, 0.8], thick: 0.55 * k * Math.sin(Math.PI * u), odd: 0, way: [1.4, 0.05, 0] })
    else soft({ at, size: 0.1, tint: [0.8, 0.7, 0.42], thick: k, odd: (t * 1.7 + own) % 1, way: unit([1, 0.4 * Math.sin(t * 5 + i), 0.5]).map((v) => v * 0.14) as unknown as V3, kind: 'flake' })
  }
}
