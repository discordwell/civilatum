import { atIn, box, dice, hex, turned, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, line, puff, violet } from '../../../roll/props/kit'
import { blots, hills } from '../../land/noise'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Eye, type Pools, type Site, type State } from '../../types'
import { beside, POLES } from './desert'
import type { FamilyMe } from './family'
import { by, HIGH, onRoad, YAW } from './ground'
import { PAINTWORK } from './house'
import { LAMP } from './luggage'
import { church, gable } from './roadside'
import { STORM, type SleeperMe } from './sleeper'
import { pole } from './wires'

// It has rained, and the road holds the water: here is where it lies, how it moves when somebody goes through, and what one sees in it. In the puddles
// the road is still as it was before it was deleted, and the storm that sleeps up here is awake.

/** Each: its middle along and to the right of the road, half its length and half its width; `turn` to the left. The first two are the pictures: the sign in one,
 * the storm in the other. Its eyes lie in the water five metres to the left for whoever rides in the middle, from 30 m on until he is past them. */
const LIE: readonly (readonly [along: number, right: number, long: number, wide: number, turn?: number])[] = [
  [41.5, -1.5, 13.5, 5.8], [77, -3, 21, 7], [107.5, 0.6, 8, 3.4, 0.05], [120.5, -1.2, 4.6, 2.8, -0.15],
  // On the forecourt: where it drips from the roof, before the kiosk's door, behind the pump.
  [58.6, 11.5, 1.7, 4.6], [47, 20.6, 5.2, 1.3, 0.05], [38.6, 7.2, 1.5, 2.3], [61, 19.5, 2.6, 1.7, 0.5],
]
/** Metres to the edge of the nearest: more than nothing in it. */
function inside(along: number, right: number): number {
  let best = -9
  for (const [a, r, long, wide, turn = 0] of LIE) {
    const [x, z] = [along - a, right - r], [c, s] = [Math.cos(turn), Math.sin(turn)]
    best = Math.max(best, (1 - Math.hypot((x * c + z * s) / long, (z * c - x * s) / wide)) * Math.min(long, wide))
  }
  return best
}
/** How much water there is: a pool from 0.5 on, below that a wet road. */
export function wetAt(x: number, z: number): number {
  const [along, right] = onRoad(x, z)
  // Its shore goes in and out, and here and there the road stands out of it.
  const shore = blots(x / 3.4, z / 3.4, 81) * 1.05 + hills(x / 1.3, z / 1.3, 82) * 0.35
  const pool = 0.5 + (inside(along, right) + shore) * 0.17
  // All of the road is wet a little, in patches; the middle of its two lanes longest.
  const road = Math.abs(right) < 5.1 ? 0.27 + blots(x / 7, z / 7, 83) * 0.2 - Math.abs(Math.abs(right) - 2.4) * 0.03 : 0
  return Math.min(1, Math.max(pool, road))
}
export const MIRROR = HIGH - 0.02

/** `yaw` and `v`: how he went when he threw it up; without them it is only a drop that fell. */
interface Ring { x: number; z: number; tick: number; power: number; yaw?: number; v?: number }
export interface PuddlesMe { rings: Ring[]; /** The tick at which he last went into one. */ into: number; was: boolean }
const LASTS = 210, MOST = 10
const drop = (me: PuddlesMe, tick: number, x: number, z: number, power: number, yaw?: number, v?: number): void => {
  me.rings.push(yaw === undefined ? { x, z, tick, power } : { x, z, tick, power, yaw, v })
  if (me.rings.length > MOST) me.rings.shift()
}
const [mx, mz] = by(76, 10.5)
/** Where it still drips, and from how high: from the roof's edge, from the wires. A drop falls each so many ticks, and all know beforehand from where. */
export const DRIPS: readonly (readonly [x: number, z: number, high: number])[] = [[58.4, 9.4, 6.1], [58.6, 12.2, 6.1], [58.3, 14.6, 6.1], [47, 7, 6.1], [74, 5, 7.4], [66, 8.4, 7]].map(([a, r, h]) => [...by(a!, r!), h!] as const)
export const EVERY = 23
export const dripAt = (tick: number): number => Math.floor(dice(tick * 1.7) * DRIPS.length)

const puddles: Actor<PuddlesMe> = {
  id: 'exit-puddles', at: [mx, HIGH, mz], wakes: 130, seen: 130,
  begin: () => ({ rings: [], into: 0, was: false }),
  step(me, s) {
    while (me.rings[0] && s.tick - me.rings[0].tick > LASTS) me.rings.shift()
    const { ride: r } = s
    const [x, y, z] = r.at, fast = Math.abs(r.v), on = !s.fall && r.air < 1 && y < HIGH + 0.4 && y > HIGH - 0.5 && wetAt(x, z) > 0.5
    if (on && !me.was && fast > 1.5) {
      me.into = s.tick
      say(s, 'splash', 1, [x, HIGH, z], Math.min(0.6, fast / 16), 'puddle')
    }
    if (on && fast > 0.6 && s.tick % (fast > 5 ? 7 : 12) === 0) drop(me, s.tick, x, z, Math.min(1, 0.3 + fast / 10), r.yaw, r.v)
    me.was = on
    const f = s.cast.family as FamilyMe | undefined
    if (f && f.v > 1 && s.tick % 14 === 0) for (const k of [-1.1, 1.1]) {
      const [fx, fz] = [f.at[0] + Math.cos(f.yaw) * 2.4 + Math.sin(f.yaw) * k, f.at[2] - Math.sin(f.yaw) * 2.4 + Math.cos(f.yaw) * k]
      if (wetAt(fx, fz) > 0.5) drop(me, s.tick, fx, fz, 0.7, f.yaw, f.v)
    }
    // A drop falls now and then.
    if (s.tick % EVERY === 0 && me.rings.length < MOST - 3) {
      const [dx, dz] = DRIPS[dripAt(s.tick)]!
      drop(me, s.tick, dx, dz, 0.3)
    }
  },
  draw(me, s, st) { for (const r of me.rings) if (r.yaw !== undefined) fan(s, r, st.tick) },
}
/** What a wheel throws up to both sides, with the low sun in it. */
const DROPS = 12, GOLD: RGB = [1, 0.8, 0.5], PALE: RGB = [1, 0.88, 0.82]
function fan(s: Sink, { x, z, tick, power, yaw = 0, v = 0 }: Ring, now: number): void {
  const t = (now - tick) / 60
  if (t > 0.7 || Math.abs(v) < 2) return
  const [c, n] = [Math.cos(yaw), -Math.sin(yaw)], fast = Math.min(1.3, Math.abs(v) / 8)
  for (let i = 0; i < DROPS * 2; i++) {
    const [a, b, d] = [dice(tick * 3 + i * 7), dice(tick * 3 + i * 7 + 1), dice(tick * 3 + i * 7 + 2)], side = i % 2 ? 1 : -1
    // Low and wide, a few high; and it goes on a little with him.
    const [out, up, on] = [(0.9 + 3 * a) * fast * side, (0.9 + 3.6 * b * b) * fast, v * (0.1 + 0.45 * d)], h = up * t - 7.5 * t * t
    if (h < 0) continue
    const [o, l] = [side * 0.42 + out * t, on * t - 0.3], big = (0.012 + 0.034 * d * d) * (0.7 + 0.5 * power)
    puff(s, turned([x + c * l - n * o, HIGH + h, z + n * l + c * o], yaw), [big * 1.25, big, big], i % 4 ? PALE : GOLD, 5, i % 4 ? STUFF.gloss : STUFF.glow, 3)
  }
}

// ---- what is only down there

/** An eye that is awake has a ring that shines in the dusk: one stranger had not seen that it is open, and another took the white of it for spilt paint. */
const lid = hex(0x8f6cc0), white: RGB = [1, 0.97, 0.92], ring: RGB = [1, 0.66, 0.16]
/** Its eyes in its own frame, over those that are shut up here, and larger: one has to see them in a puddle sixty metres away. */
const EYES = { x: 14.7, y: 13.6, z: 6, r: [4.3, 4.9, 5.3] as V3 }
const frame = turned(STORM.at, STORM.yaw)

function awake(s: Sink, st: State): void {
  const me = st.cast.storm as SleeperMe | undefined
  if (!me) return
  const him = st.fall?.him.at ?? st.ride.at
  // They take turns: when it looks up here, it sleeps down there.
  const sees = me.eye, blink = Math.max(0, 1 - Math.abs((st.tick % 260) - 6) / 6)
  const open = Math.max(0, 1 - Math.max(sees * 1.6, blink))
  for (const k of [-1, 1]) {
    const f = at(frame, [EYES.x, EYES.y, EYES.z * k], k * -0.2)
    const [rx, ry, rz] = EYES.r
    puff(s, f, [rx * 0.96, ry, rz], lid, 16)
    if (open < 0.12) {
      for (let i = 0; i < 8; i++) {
        const p = (u: number): V3 => [rx * (1 - 0.32 * u * u), -1 + 0.95 * u * u, u * rz * 0.78]
        line(s, f, p(i / 4 - 1), p((i + 1) / 4 - 1), 0.24, ink, 6)
      }
      continue
    }
    const g = at(f, [0.42, -0.1, 0])
    puff(s, g, [rx, ry * 0.9 * open, rz * 0.9], white, 26, STUFF.gloss)
    // It looks at him.
    const d = [him[0] - f.o[0], him[1] + 1.6 - f.o[1], him[2] - f.o[2]] as const, l = Math.hypot(...d) || 1
    const [a, b, c] = [f.x, f.y, f.z].map((v) => (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l) as [number, number, number]
    const [side, up] = [Math.max(-0.75, Math.min(0.75, Math.atan2(c, Math.max(a, 0.2)))), Math.max(-0.7, Math.min(0.5, b * 1.4))]
    // Each lies on the ball like a lens, wherever it looks: the ring, the hole in it, and the light on both.
    const lens = (lift: number, u0: number, v0: number, wide: number, c: RGB, stuff: number): void => {
      const n = 24, on = (u: number, v: number): [V3, V3] => {
        const d: V3 = [Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u)], e: V3 = [rx, ry * 0.9 * open, rz * 0.9]
        const m = unit([d[0] / e[0], d[1] / e[1], d[2] / e[2]])
        return [atIn(g, [d[0] * e[0] * lift, d[1] * e[1] * lift, d[2] * e[2] * lift]), [g.x[0] * m[0] + g.y[0] * m[1] + g.z[0] * m[2], g.x[1] * m[0] + g.y[1] * m[1] + g.z[1] * m[2], g.x[2] * m[0] + g.y[2] * m[1] + g.z[2] * m[2]]]
      }
      const at_ = (k: number, q: number): [V3, V3] => on(u0 + Math.cos((k / n) * 6.2832) * wide * q, v0 + Math.sin((k / n) * 6.2832) * wide * q)
      s.room(n * 9)
      for (let k = 0; k < n; k++) for (const [j, q] of [[k, 0], [k, 0.5], [k + 1, 0.5], [k, 0.5], [k, 1], [k + 1, 1], [k, 0.5], [k + 1, 1], [k + 1, 0.5]] as const) {
        const [o, m] = at_(j, q)
        s.corner(...o, ...m, c, stuff)
      }
    }
    lens(1.015, side, up, 0.62, ring, STUFF.glow)
    lens(1.03, side, up, 0.4, ink, STUFF.gloss)
    lens(1.045, side - 0.17, up + 0.19, 0.12, [1, 1, 1], STUFF.glow)
  }
}

/** Down there the road goes on: lamps, wires, houses with a light in each window, and the church one passed on the left. */
function goesOn(s: Sink): void {
  for (let i = 0; i < 9; i++) {
    const f = beside(146 + i * 21, i % 2 ? 8.2 : -8.2, i % 2 ? Math.PI : 0)
    line(s, f, [0, 0, 0], [0, 7, 0], 0.17, violet, 6)
    line(s, f, [0, 7, 0], [0, 7.6, 1.9], 0.12, violet, 6)
    puff(s, at(f, [0, 7.2, 2]), [1.3, 1, 1.5], LAMP, 8, STUFF.glow)
  }
  for (let i = 0; i < 5; i++) pole(s, beside(150 + i * 32, 12), 10)
  for (const [i, [a, r]] of ([[158, -22], [176, 24], [196, -25], [214, 23], [238, -24], [262, 25], [290, -26]] as const).entries()) {
    const f = beside(a, r, r > 0 ? Math.PI / 2 : -Math.PI / 2), { wall, roof } = PAINTWORK[i % PAINTWORK.length]!
    box(s, at(f, [0, 2.9, 0]), [5, 2.9, 6.4], wall)
    gable(s, at(f, [0, 5.8, 0], Math.PI / 2), 6.9, 5.8, 3.6, roof, wall)
    for (const z of [-3.6, 3.6]) for (const x of [5.05, -5.05]) box(s, at(f, [x, 3, z]), [0.05, 0.95, 1.2], LAMP, STUFF.glow)
    for (const x of [-2.4, 2.4]) for (const z of [6.45, -6.45]) box(s, at(f, [x, 3, z]), [0.9, 0.95, 0.05], LAMP, STUFF.glow)
  }
  church(s, beside(168, -52, -0.6))
}

export const POOLS: Pools = {
  at: [mx, MIRROR, mz], yaw: YAW, long: 56, wide: 19.5,
  deep: wetAt,
  rings: (s) => ((s.cast['exit-puddles'] as PuddlesMe | undefined)?.rings ?? []).map((r) => [r.x, r.z, (s.tick - r.tick) / 60, r.power] as const),
  still: goesOn,
  live: awake,
}

/** Whoever stops on the big one sees both of them at once: the storm that sleeps, and under it the one that does not. He stands to the left of the middle, and the eye
 * so low that the water is a mirror and the sky begins in the middle of the picture. */
const STANDS = { from: 56, to: 99, left: -9.5, right: 4.8 }
/** From where: so far behind him, and to the right of the line from him to its face. The first from which no pole is in the way. */
const LOOKS = [[8.8, 4.3], [8, 2.6], [10.5, 5.6], [7, 4.6], [8.8, -4.3], [7, -3]] as const, UP = 3
/** Is one of the poles near the eye at (x, z) that looks along (c, n), or before it? */
const poled = (x: number, z: number, c: number, n: number): boolean => POLES.some(([px, , pz]) => {
  const [a, b] = [px - x, pz - z], far = a * c + b * n, side = Math.abs(b * c - a * n)
  return far > -1.5 && far < 14 && side < 1.6 + Math.max(0, far) * 0.75
})
function both(s: State, shape: number): Eye | null {
  const { ride: r } = s, [along, right] = onRoad(r.at[0], r.at[2])
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || Math.abs(r.v) > 0.8 || r.at[1] > HIGH + 1 || along < STANDS.from || along > STANDS.to || right < STANDS.left || right > STANDS.right) return null
  const face = atIn(frame, [15, 0, 0]), [x, z] = [face[0] - r.at[0], face[2] - r.at[2]], l = Math.hypot(x, z) || 1, [c, n] = [x / l, z / l]
  const from = LOOKS.map(([back, aside]) => [r.at[0] - c * back - n * aside, r.at[2] - n * back + c * aside] as const).find(([a, b]) => {
    const d = Math.hypot(face[0] - a, face[2] - b), down = UP / (UP + EYES.y)
    // And both of its eyes have to fall into the water.
    return !poled(a, b, (face[0] - a) / d, (face[2] - b) / d) && [-1, 1].every((k) => {
      const e = atIn(frame, [EYES.x, 0, EYES.z * k])
      return wetAt(a + (e[0] - a) * down, b + (e[2] - b) * down) > 0.55
    })
  })
  if (!from) return null
  return { at: [from[0], HIGH + UP, from[1]], aim: [face[0], HIGH + UP + 0.5, face[2]], up: [0, 1, 0], wide: 2 * Math.atan(Math.tan(0.5) * Math.max(1, Math.min(1.5, 1.4 / shape))), on: [r.at[0], r.at[1] + 2, r.at[2]] }
}

export function thePuddles(site: Site): void {
  site.lens({ id: 'exit.both', at: [mx, HIGH, mz], half: [40, 8, 40], idle: 0.9, blend: 1.6, clear: true, eye: both })
  site.actor(puddles)
}
