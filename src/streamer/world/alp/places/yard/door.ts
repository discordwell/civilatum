import { add, clamp, dice, mul, Sink, stamp, turned, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { soft } from '../../../fx/memory'
import { say } from '../../../ride/moments'
import type { Actor, Prop, State } from '../../../types'
import { ALP } from '../../stuff'
import { cord, skin, stone } from './form'
import { arch, DOOR, FLOOR } from './stone'

// The cellar door: four old boards that hang on the west side and stand ajar. Whoever comes pushes it open, and it says so.

export const DOOR_ID = 'yard.door'
export interface DoorMe { /** How far it is open, in radians, and how fast that changes. */ a: number; v: number; creaked: number; /** The tick in which the morning wind took it, while he was on his way to it; 0: not yet. */ gust: number }
const AJAR = 0.36, OPEN = 2.55
/** Ticks the breath of wind lasts. */
const GUST = 190
/** Its hinge, and how wide the leaf is. */
const HINGE: V3 = [DOOR.from + 0.12, 0, DOOR.out + 0.05], WIDE = DOOR.to - DOOR.from - 0.2
const LARCH: RGB = [0.33, 0.26, 0.19], IRON: RGB = [0.13, 0.12, 0.115]

const leaf = new Sink()
/** Made once: x from the hinge along it, y up from the map's 0, z out of the house. */
function made(): Sink {
  if (leaf.n) return leaf
  const low = FLOOR + 0.12, boards = [2.3, 2.62, 2.2, WIDE - 7.12]
  let x = 0
  boards.forEach((w, i) => {
    const [a, b] = [x + 0.045, x + w - 0.045], c = mul(LARCH, 0.85 + 0.35 * dice(i + 2))
    // Its lower end has rotted a little, and is not straight any more.
    const foot = (u: number): number => low + 0.18 * dice(i + 5) + 0.12 * hills(u * 3 + i * 4, 1, 3), head = (px: number): number => arch(clamp(DOOR.from + 0.12 + px, DOOR.from + 0.3, DOOR.to - 0.3)) - 0.12
    const at = (u: number, v: number, z: number): V3 => { const px = a + (b - a) * u, f = foot(u); return [px, f + (head(px) - f) * v, z + 0.05 * hills(px * 1.3 + i * 3, v * 9, 7)] }
    const tone = (_u: number, v: number, p: V3): RGB => mul(c, (0.72 + 0.34 * rise(0, 0.14, v)) * (1 + 0.09 * hills(p[0] * 2.4, p[1] * 0.3, i)))
    skin(leaf, 5, 14, (u, v) => at(u, v, 0.24), { c: tone, stuff: ALP.beam })
    skin(leaf, 5, 14, (u, v) => at(u, v, -0.24), { c: tone, stuff: ALP.beam, flip: true })
    for (const [u, flip] of [[0, false], [1, true]] as const) skin(leaf, 1, 12, (k, v) => at(u, v, -0.24 + 0.48 * k), { c: mul(c, 0.7), stuff: ALP.beam, flip })
    skin(leaf, 5, 1, (u, k) => at(u, 0, 0.24 - 0.48 * k), { c: mul(c, 0.6), stuff: ALP.cut, flip: true })
    x += w
  })
  // Two battens and a brace, on the inside.
  const batten = (p: V3, q: V3, r: number): void => {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]), d: V3 = [(q[0] - p[0]) / long, (q[1] - p[1]) / long, 0], o: V3 = [-d[1], d[0], 0]
    skin(leaf, 8, 6, (u, v) => { const a = u * 2 * Math.PI, e = Math.cos(a), f = Math.sin(a), m = add(add(p, d, v * long), o, Math.sign(e) * Math.abs(e) ** 0.3 * r); return [m[0], m[1], -0.42 + Math.sign(f) * Math.abs(f) ** 0.3 * 0.2] }, { c: mul(LARCH, 1.15), stuff: ALP.beam })
  }
  batten([0.4, FLOOR + 2.9, 0], [WIDE - 0.4, FLOOR + 2.8, 0], 0.62)
  batten([0.4, FLOOR + 12.3, 0], [WIDE - 0.4, FLOOR + 12.4, 0], 0.62)
  batten([0.9, FLOOR + 3.8, 0], [WIDE - 1, FLOOR + 11.5, 0], 0.55)
  // Its hinges: straps that end in a leaf, with the smith's marks in them.
  for (const y of [FLOOR + 2.85, FLOOR + 12.35]) {
    skin(leaf, 12, 2, (u, v) => { const w = (0.42 - 0.2 * u + (u > 0.86 ? 0.45 * Math.sin(((u - 0.86) / 0.14) * Math.PI) : 0)) * (v * 2 - 1); return [-0.2 + u * 7.4, y + w, 0.33 + 0.07 * (1 - Math.abs(v * 2 - 1)) + 0.02 * hills(u * 14, v * 2, 5)] }, { c: IRON, stuff: ALP.iron })
    for (const px of [0.9, 2.6, 4.3, 5.9]) stone(leaf, [px, y, 0.42], [0.17, 0.17, 0.09], mul(IRON, 1.5), ALP.iron, px, 7)
    skin(leaf, 9, 1, (u, v) => { const a = u * 2 * Math.PI; return [Math.cos(a) * 0.24 - 0.05, y - 0.75 + v * 1.5, 0.2 + Math.sin(a) * 0.24] }, { c: IRON, stuff: ALP.iron, flip: true })
  }
  // The latch: a bar, a thumb piece worn bright, a handle.
  cord(leaf, [[WIDE - 1.5, FLOOR + 6.9, 0.3], [WIDE - 1.45, FLOOR + 6.7, 0.75], [WIDE - 1.4, FLOOR + 5.9, 0.95], [WIDE - 1.42, FLOOR + 5.1, 0.75], [WIDE - 1.5, FLOOR + 4.9, 0.3]], 0.13, mul(IRON, 2.6), ALP.iron, 8)
  for (const z of [0.34, -0.4]) skin(leaf, 6, 6, (u, v) => { const a = u * 2 * Math.PI; return [WIDE - 2.6 + v * 2.75, FLOOR + 7.4 + Math.sin(a) * 0.16, z + Math.cos(a) * 0.09] }, { c: mul(IRON, 1.6), stuff: ALP.iron, flip: true })
  return leaf
}

const frame = (a: number) => turned(HINGE, -a)
const LEAF: Prop = { id: 'yard.door.leaf', draw: (s) => stamp(s, made(), { o: [0, 0, 0], x: [0, -1, 0], y: [1, 0, 0], z: [0, 0, 1] }), seen: 420, plain: 200 }, LIES = new Float32Array(12)
export const door: Actor<DoorMe> = {
  id: DOOR_ID, at: [midway(), FLOOR + 8, DOOR.out], wakes: 170, seen: 420,
  begin: () => ({ a: AJAR, v: 0, creaked: -999, gust: 0 }),
  step(me, s) {
    const [x, y, z] = s.fall?.him.at ?? s.ride.at, near = Math.abs(x - midway()) < 6.5 && y < FLOOR + 9
    // Coming from inside he leans it open; it goes on by itself for a while and stays where it is. From outside it is open already.
    const pushed = near && z > DOOR.in - 3 && z < DOOR.out + 7 ? AJAR + (OPEN - AJAR) * rise(DOOR.in - 2.6, DOOR.out - 1.2, z) : 0
    // Half way down the aisle a breath of wind takes it: the blade of light grows broad, runs over the shelves, and narrows again.
    if (!me.gust && x > 2 && x < 22 && z > -14 && z < 6 && y < FLOOR + 9 && Math.abs(s.ride.v) > 2 && me.a < AJAR + 0.1) me.gust = s.tick
    const t = s.tick - me.gust, blown = me.gust && t < GUST ? AJAR + 0.62 * Math.sin((Math.PI * t) / GUST) ** 2 + 0.03 * Math.sin(t / 6) : AJAR
    if (pushed > me.a) me.v += ((pushed - me.a) * 60 - me.v * 9) / 60
    else if (me.gust && t < GUST + 60 && me.a < 1.2) me.v += ((blown - me.a) * 22 - me.v * 7) / 60
    else me.v *= 0.975
    me.a += me.v / 60
    if (me.a > OPEN + 0.16) [me.a, me.v] = [OPEN + 0.16, me.v * -0.25]
    if (me.a < AJAR) [me.a, me.v] = [AJAR, 0]
    if (me.v > 0.35 && s.tick - me.creaked > 70) {
      me.creaked = s.tick
      say(s, 'opens', 3, [DOOR.from, FLOOR + 9, DOOR.out], clamp(me.v / 3))
    }
  },
  // As a copy and not as what moves: only so the painter gives its boards their grain. They stand upright, so the copy's x is up.
  draw() {},
  copies(me) {
    const { o, x, z } = frame(me.a)
    LIES.set([...o, 0, 1, 0, -x[0], -x[1], -x[2], ...z])
    return [{ prop: LEAF, at: LIES, n: 1 }]
  },
  body(me) {
    const f = frame(me.a)
    return [{ shape: 'box', f: { ...f, o: add([f.o[0], FLOOR + 8.4, f.o[2]], f.x, WIDE / 2) }, half: [WIDE / 2, 8.2, 0.3], floor: 'wood', turn: -me.v }]
  },
}
function midway(): number { return (DOOR.from + DOOR.to) / 2 }
export const doorOf = (s: State): DoorMe | undefined => s.cast[DOOR_ID] as DoorMe | undefined

/** Towards the sun as it stands for whoever is in the cellar: low, and nearly straight before the door. */
export const LOW: V3 = [0.19, 0.212, 1]
/**
 * The blade of light through the gap, and the dust in it. The painter has the light on what it falls on by itself, and some of it in the air (film.ts); this is the rest: long soft streaks that lie side by side from the gap to the floor.
 */
export const blade: Actor<{ on: true }> = {
  id: 'yard.blade', at: [midway(), FLOOR, 10], wakes: 90, seen: 90,
  begin: () => ({ on: true }),
  step() {},
  draw(_me, _sink, s) {
    const z = s.ride.at[2], a = doorOf(s)?.a ?? AJAR
    // Only for whoever is inside: from the yard it is a hole in the dark.
    const much = 0.12 + 0.88 * rise(DOOR.in - 2, 0, z)
    if (z > DOOR.in + 2) return
    // Where the gap is: from the edge of the leaf to the jamb.
    const f = frame(a), tip: V3 = add(f.o, f.x, WIDE), k = LOW[0] / LOW[2], at = (p: V3): number => p[0] - (p[2] - DOOR.in) * k, [x0, x1] = [Math.max(DOOR.from, Math.min(at(tip), DOOR.to)), DOOR.to - 0.2 - (DOOR.out - DOOR.in) * k]
    const wide = Math.max(0, x1 - x0), fall = 0.208, high = DOOR.side - FLOOR
    if (wide < 0.1) return
    const n = 13
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, top = FLOOR + 0.5 + (high - 0.6) * u, long = Math.min((top - FLOOR) / fall, DOOR.in + 38), breath = 1 + 0.22 * Math.sin(s.tick / 97 + i * 2.1) + 0.12 * Math.sin(s.tick / 41 + i)
      const mid: V3 = [(x0 + x1) / 2 - (k * long) / 2, top - (fall * long) / 2, DOOR.in - long / 2]
      soft({ at: mid, size: Math.max(1.1, wide * 0.5), tint: [1, 0.9, 0.72], thick: 0.035 * much * breath * clamp(1.4 / wide, 0.35, 1), odd: 0, way: [(-k * long) / 2, (-fall * long) / 2, -long / 2] })
    }
  },
}
