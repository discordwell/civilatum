import { add, clamp, cross, dice, FLOATS, mul, Sink, sub, turned, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Shot, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { skin, steps } from './net'
import { AGARIC } from './plan'

// Mushrooms, soft: whoever comes down on one is thrown a little, and its cap goes down and up again.

const CREAM: RGB = [0.86, 0.8, 0.68], RED: RGB = [0.78, 0.07, 0.03]
/** A thing that is round about its own upright: `line` says how far out and how high at v. */
type Line = (v: number) => readonly [out: number, up: number]
const turnedOut = (s: Sink, f: Frame, line: Line, cols: number, rows: number, paint: RGB | ((u: number, v: number) => RGB), stuff: number, wavy: (u: number, v: number) => number = () => 0, flip = false, /** How much of its line there is at u. */ upto: (u: number) => number = () => 1): void => skin(s, {
  cols, rows: steps(rows), round: true, stuff, flip, paint: typeof paint === 'function' ? (u, v) => paint(u, v) : paint,
  at: (u, v) => { v *= upto(u); const a = u * 2 * Math.PI, [r, y] = line(v), k = r * (1 + wavy(u, v)); return add(add(add(f.o, f.x, Math.cos(a) * k), f.z, Math.sin(a) * k), f.y, y) },
})
/** Thin leaves under a cap, from the stem to its rim. */
function gills(s: Sink, f: Frame, many: number, from: number, to: number, under: (r: number) => number, deep: number, c: RGB, pieces: number): void {
  s.room(many * pieces * 6)
  for (let i = 0; i < many; i++) {
    const a = (i / many) * 2 * Math.PI, way = add(mul(f.x, Math.cos(a)), f.z, Math.sin(a)), n = add(mul(f.x, -Math.sin(a)), f.z, Math.cos(a)), start = i % 2 ? mix(from, to, 0.45) : from
    // (Its lower edge hangs a little to one side: from right below one had looked up between them at bare flesh.)
    const at = (u: number, low: number): V3 => { const r = mix(start, to, u), hangs = low * deep * Math.sin(Math.PI * clamp(0.14 + 0.86 * u)) ** 0.7 * (1 - rise(0.5, 1, u)); return add(add(add(f.o, way, r), f.y, under(r) - hangs), n, 0.14 * hangs) }
    for (let k = 0; k < pieces; k++) {
      const [p, q] = [k / pieces, (k + 1) / pieces], [A, B, C, D] = [at(p, 0), at(q, 0), at(q, 1), at(p, 1)]
      // How near the rim it is stands in the paint: there the light comes through.
      const tone = (u: number, low: number): RGB => [c[0] * (0.55 + 0.45 * low), c[1] * (0.55 + 0.45 * low), mix(0.2, 1, u)]
      for (const [x, u, l] of [[A, p, 0], [B, q, 0], [C, q, 1], [A, p, 0], [C, q, 1], [D, p, 1]] as const) s.corner(...x, ...n, tone(u, l), ALP.gill)
    }
  }
}
/** Metres from which one sees all of it: six wheels, and the breadth of a cap. */
const CLOSE = 18
/** What a mushroom does: how far its cap is pressed down, and how it leans. */
interface Give { press: number; lean: number; way: number }
const REST: Give = { press: 0, lean: 0, way: 0 }

/** How much of it there is: 0 from across the path, 1 from near, 2 a hand's breadth away. */
type Fine = 0 | 1 | 2
/**
 * What is left on the cap of the skin it was wrapped in: a crumb with corners of its own, steep at its sides, torn on top. Round its foot the red is a little darker: there it keeps the sky away. `on` lies in the cap's surface, y out of it, `r` is how large it is, `bends` how round the cap is there.
 */
function wart(s: Sink, on: Frame, r: number, seed: number, bends: number, fine: boolean, red: RGB): void {
  const cols = fine ? 11 : 6, edge = (i: number): number => r * (0.88 + 0.2 * dice(seed + (i % cols) * 3) + 0.1 * Math.sin((i / cols) * 4 * Math.PI + seed))
  // How far out, how high, and what paint: the red again, its dark at the foot, its side, its top.
  const rows: readonly (readonly [number, number, RGB])[] = [...(fine ? [[1.34, -0.03 * r, red], [1.02, 0.05 * r, mul(red, 0.62) as RGB]] as const : []), [1, 0, [0.62, 0.52, 0.4]], [0.92, 0.3, [0.84, 0.78, 0.66]], [0.72, 0.5, [0.9, 0.86, 0.76]], [0.4, 0.62, [0.94, 0.9, 0.82]]]
  const at = (i: number, j: number): V3 => { const [out, up] = rows[j]!, a = ((i + 0.3 * dice(seed + (i % cols))) / cols) * 2 * Math.PI, q = edge(i) * out, h = (j >= rows.length - 3 ? up * r * (0.9 + 0.22 * dice(seed + (i % cols) * 5 + j)) : up) - (q * q) / (2 * bends); return add(add(add(on.o, on.x, Math.cos(a) * q), on.z, Math.sin(a) * q), on.y, h) }
  const peak = add(on.o, on.y, r * 0.66), out = (p: V3, j: number): V3 => (fine && j < 2 ? on.y : unit(add(mul(on.y, j > rows.length - 2 ? 1.6 : 0.5), mul(sub(p, on.o), 1 / r))))
  const all = rows.map(([, , c], j) => Array.from({ length: cols }, (_, i) => { const p = at(i, j); return { p, n: out(p, j), c } })), top = { p: peak, n: on.y, c: rows.at(-1)![2] }
  const put = ({ p, n, c }: typeof top): void => s.corner(p[0], p[1], p[2], n[0], n[1], n[2], c, ALP.fungus)
  s.room(cols * rows.length * 6)
  for (let i = 0; i < cols; i++) {
    const k = (i + 1) % cols
    for (let j = 0; j + 1 < rows.length; j++) for (const q of [all[j]![i]!, all[j + 1]![k]!, all[j]![k]!, all[j]![i]!, all[j + 1]![i]!, all[j + 1]![k]!]) put(q)
    for (const q of [all.at(-1)![i]!, top, all.at(-1)![k]!]) put(q)
  }
}
/** The fly agaric: as high as a mouse on a wheel, `size` 1. */
function agaric(s: Sink, o: V3, size: number, { press, lean, way }: Give = REST, much: Fine = 2): void {
  const fine = much > 0, close = much > 1, k = size, f0 = turned(o, 0), HIGH = 4.05 * k * (1 - 0.3 * press), tip: V3 = [Math.cos(way) * lean * HIGH, HIGH, Math.sin(way) * lean * HIGH]
  const stem = (v: number): V3 => add(o, [tip[0] * v * v, tip[1] * v, tip[2] * v * v])
  // The stem, white and a little shaggy, on a bulb with what is left of its shell.
  skin(s, {
    // (It goes on into the cap, up to where its leaves begin.)
    cols: close ? 30 : fine ? 18 : 10, rows: close ? [...steps(20).map((v) => v * 0.27), ...steps(7).slice(1).map((v) => 0.27 + v * 1.06)] : steps(fine ? 16 : 7).map((v) => v * 1.33), round: true, stuff: ALP.fungus,
    paint: (u, v) => { const t = 0.94 + 0.1 * dice(Math.floor(u * 18) + Math.floor(v * 14) * 31); return [CREAM[0] * t, CREAM[1] * t, CREAM[2] * t] },
    at: (u, v) => { const a = u * 2 * Math.PI, p = stem(v), r = k * (0.36 + 0.42 * Math.exp(-((v * 4.05 - 0.25) ** 2) / 0.45) + (v < 0.25 ? 0.045 * Math.max(0, Math.sin(v * 95)) * clamp(0.55 + 0.9 * Math.sin(a * 3 + Math.floor(v * 15.1) * 2.3) * Math.sin(a * 5 + Math.floor(v * 15.1))) : 0) + 0.05 * v) * (1 + 0.3 * press) * (1 + 0.03 * Math.sin(a * 6 + v * 9)); return [p[0] + Math.cos(a) * r, p[1] - 0.25 * k, p[2] + Math.sin(a) * r] },
  })
  // Its skirt: pleated, its hem in rags, and on one side it has torn up to the stem.
  const ring: Frame = { ...f0, o: stem(0.74) }, tear = (u: number): number => Math.max(Math.exp(-(((u - 0.18) / 0.035) ** 2)), 0.5 * Math.exp(-(((u - 0.62) / 0.02) ** 2))), rags = (u: number): number => 1 - 0.72 * tear(u) - 0.07 * (0.5 + 0.5 * Math.sin(u * 2 * Math.PI * 9 + 2 * Math.sin(u * 2 * Math.PI * 4)))
  turnedOut(s, ring, (v) => [k * (0.4 + 0.72 * v ** 0.8), k * (0.18 - 0.62 * v * v)], close ? 72 : fine ? 48 : 12, fine ? 5 : 2, (_, v) => mul(CREAM, 1.04 - 0.12 * v) as RGB, ALP.fungus, (u, v) => 0.1 * v * Math.sin(u * 2 * Math.PI * 7) + 0.07 * v * v * Math.sin(u * 2 * Math.PI * 13 + 1) + 0.16 * v ** 5 * Math.sin(u * 2 * Math.PI * 3 + 2), false, rags)
  // The cap: a dome, and the harder it is pressed the flatter.
  const R = 2.5 * k * (1 + 0.1 * press), H = 1.28 * k * (1 - 0.35 * press), q = turned(add(o, tip), 0, Math.sin(way) * lean * 0.8, -Math.cos(way) * lean * 0.8)
  // (Its rim rolls under: cut off straight it had been a lid.)
  const rolls = (v: number): number => Math.max(0, (v - 0.9) / 0.1), dome: Line = (v) => [R * (Math.sin(v * 1.52) - 0.035 * rolls(v) ** 2.5), H * Math.cos(v * 1.52) - 0.15 * k * rolls(v) ** 1.3]
  const red = (u: number, v: number): RGB => { const t = 0.98 + 0.06 * Math.sin(u * 2 * Math.PI * 3 + v * 4) * Math.sin(u * 2 * Math.PI * 2 - v * 7); return [mix(RED[0], 0.86, rise(0.8, 1, v) * 0.6) * t, mix(RED[1], 0.24, rise(0.8, 1, v)) * t, RED[2] * t] }
  turnedOut(s, q, dome, close ? 60 : fine ? 40 : 18, close ? 18 : fine ? 16 : 7, red, ALP.fungus, (u, v) => 0.018 * Math.sin(u * 2 * Math.PI * 3 + 1) * v, true)
  // The white flecks.
  for (let i = 0; i < (fine ? 64 : 26); i++) {
    const v = Math.sqrt((i + 0.6) / 64) * 0.91, a = i * 2.39996 + 0.4 * dice(i), [r, y] = dome(v), t = (0.23 - 0.13 * v) * k * mix(0.7, 1.35, dice(i + 9)), n: V3 = [Math.sin(v * 1.35) * Math.cos(a), Math.cos(v * 1.35), Math.sin(v * 1.35) * Math.sin(a)]
    const p = add(add(add(q.o, q.x, Math.cos(a) * r), q.z, Math.sin(a) * r), q.y, y), up = unit(add(add(mul(q.x, n[0]), q.y, n[1]), q.z, n[2])), x = unit(cross(up, turned([0, 0, 0], i * 1.7).x))
    wart(s, { o: p, x, y: up, z: cross(x, up) }, t, i * 17, R, close && v < 0.8, red((a / (2 * Math.PI)) % 1, v))
  }
  // Its flesh, between the skin and the leaves.
  // (It goes down to the rim, and so do they: from below one had looked at the red skin from inside.)
  const rim = dome(1)[1], skinAt = (r: number): number => Math.asin(clamp(r / R, 0, 0.999)) / 1.52, down = (r: number, y: number): number => mix(y, rim + 0.01 * k, rise(R * 0.62, R * 1.02, r))
  turnedOut(s, q, (v) => { const r = mix(R * 0.963, 0.3 * k, v ** 1.6); return [r, down(r, dome(skinAt(r))[1] - 0.08 * k)] }, close ? 60 : fine ? 40 : 18, close ? 9 : 6, [0.86, 0.7, 0.5], ALP.fungus, (u, v) => (0.018 * Math.sin(u * 2 * Math.PI * 3 + 1) - 0.006) * (1 - v))
  gills(s, q, fine ? 112 : 40, 0.4 * k, R * 0.955, (r) => down(r, dome(skinAt(r))[1] - (0.34 - 0.2 * skinAt(r)) * k), 0.4 * k, [0.92, 0.88, 1], close ? 7 : 4)
}

/** A boletus: a table. */
function boletus(s: Sink, o: V3, size: number, { press, lean, way }: Give = REST, much: Fine = 2): void {
  const [stem, cap] = much > 1 ? [28, 56] : [18, 34], k = size, H = 2.05 * k * (1 - 0.28 * press), tip: V3 = [Math.cos(way) * lean * H, H, Math.sin(way) * lean * H]
  skin(s, {
    cols: stem, rows: steps(9), round: true, stuff: ALP.fungus, paint: (u, v) => { const t = 0.94 + 0.1 * Math.sin(u * 2 * Math.PI * 5 + v * 3) * Math.sin(v * 9 + u * 2 * Math.PI * 2); return [0.74 * t, mix(0.56, 0.62, v) * t, mix(0.36, 0.44, v) * t] },
    at: (u, v) => { const a = u * 2 * Math.PI, r = k * (0.62 + 0.42 * Math.sin(Math.PI * clamp(0.12 + 0.62 * (1 - v)))) * (1 + 0.25 * press); return [o[0] + tip[0] * v * v + Math.cos(a) * r, o[1] + tip[1] * v - 0.2 * k, o[2] + tip[2] * v * v + Math.sin(a) * r] },
  })
  const q = turned(add(o, tip), 0, Math.sin(way) * lean * 0.8, -Math.cos(way) * lean * 0.8), R = 2.05 * k * (1 + 0.1 * press), D = 1.02 * k * (1 - 0.3 * press)
  const brown = (u: number, v: number): RGB => { const t = 0.98 + 0.1 * Math.sin(u * 2 * Math.PI * 3 + v * 5) * Math.sin(u * 2 * Math.PI * 2 - v * 6), w = rise(0.72, 1, v); return [mix(0.4, 0.58, w) * t, mix(0.22, 0.39, w) * t, mix(0.1, 0.2, w) * t] }
  turnedOut(s, q, (v) => [R * Math.sin(v * 1.62) ** 0.82, D * Math.cos(v * 1.62)], cap, 12, brown, ALP.fungus, (u, v) => 0.05 * v * Math.sin(u * 2 * Math.PI * 2 + 2) + 0.02 * Math.sin(u * 2 * Math.PI * 5), true)
  // Under it a sponge.
  turnedOut(s, q, (v) => [mix(R * 0.995, 0.6 * k, v), -0.045 * k - 0.34 * k * Math.sin(Math.PI * clamp(v * 0.92)) ** 0.6], cap, 7, [0.72, 0.64, 0.36], ALP.fungus, (u) => 0.05 * Math.sin(u * 2 * Math.PI * 2 + 2) + 0.02 * Math.sin(u * 2 * Math.PI * 5), true)
}

/** Seconds its spores hang in the light after somebody has come down on it. */
const SMOKES = 4.5
/** Brown dust out from under the cap: it sinks, spreads, and is taken along by what wind there is. */
function spores(s: Sink, o: V3, r: number, t: number, shot: Shot): void {
  const ahead = unit(sub(shot.aim, shot.at)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead), grows = 1 - Math.exp(-t * 3), goes = 1 - rise(SMOKES * 0.45, SMOKES, t)
  s.room(70 * 6)
  for (let i = 0; i < 70; i++) {
    const a = i * 2.4, k = 0.35 + 0.75 * dice(i), q = r * (0.5 + k * grows * 1.1), size = (0.02 + 0.035 * dice(i + 9)) * goes, p: V3 = [o[0] + Math.cos(a) * q + 0.25 * t, o[1] - 0.5 * r * grows * dice(i + 3) + 0.16 * t * (dice(i + 5) - 0.2) + 0.1 * Math.sin(t * 2 + i), o[2] + Math.sin(a) * q + 0.12 * t], x = mul(right, size), y = mul(up, size)
    s.quad(sub(sub(p, x), y), sub(add(p, x), y), add(add(p, x), y), add(sub(p, x), y), mul(ahead, -1), [0.62, 0.45, 0.28], ALP.tuft)
  }
}
interface Me { y: number; v: number; lean: number; leanV: number; way: number; /** The tick at which somebody last came down on it, 0 for nobody yet. */ hit: number }
interface Kind { draw(s: Sink, o: V3, size: number, give: Give, much: Fine): void; /** Its cap: how high its middle is, half of how thick, how wide; and its stem. */ cap: readonly [y: number, half: number, r: number]; stem: number }
const KINDS = {
  agaric: { draw: agaric, cap: [4.5, 0.42, 2.2], stem: 0.5 },
  boletus: { draw: boletus, cap: [2.42, 0.42, 1.85], stem: 0.85 },
} as const satisfies Record<string, Kind>

function mushroom(site: Site, id: string, kind: keyof typeof KINDS, x: number, z: number, size = 1): void {
  const { draw, cap: [y, half, r], stem } = KINDS[kind], o: V3 = [x, site.land(x, z) + 0.05, z]
  /** As long as nobody touches it it is the same in every picture, so it is made once and then only copied (0.04 ms; to make it takes 6 on a slow machine). */
  let rest: { much: Fine; data: Float32Array } | null = null
  const still = (sink: Sink, much: Fine): void => {
    if (rest?.much !== much) { const one = new Sink(); draw(one, o, size, REST, much); rest = { much, data: one.data.slice(0, one.n) } }
    sink.room(rest.data.length / FLOATS)
    sink.data.set(rest.data, sink.n)
    sink.n += rest.data.length
  }
  site.actor<Me>({
    id: `wood.${id}`, at: o, wakes: 60, seen: 170,
    begin: () => ({ y: 0, v: 0, lean: 0, leanV: 0, way: 0, hit: 0 }),
    step(me) {
      me.v += (-150 * me.y - 9 * me.v) / 60
      me.y = clamp(me.y + me.v / 60, -0.4, 1)
      me.leanV += (-60 * me.lean - 5 * me.leanV) / 60
      me.lean += me.leanV / 60
    },
    body: (me) => [
      { shape: 'post', f: turned([o[0], o[1] + (y - 0.9 * Math.max(0, me.y)) * size, o[2]], 0), half: [r * size, half * size, r * size], floor: 'cloud', bounce: 1.12 },
      { shape: 'post', f: turned([o[0], o[1] + (y / 2) * size, o[2]], 0), half: [stem * size, (y / 2 - half) * size, stem * size], floor: 'cloud' },
    ],
    hit(me, i, hard, s: State) {
      const { at } = s.ride
      me.way = Math.atan2(o[2] - at[2], o[0] - at[0])
      if (i) me.leanV += Math.min(2.4, hard * 0.32)
      else { me.v += Math.min(11, 3 + hard * 0.9); me.leanV += 0.5 }
      me.hit = s.tick
      say(s, 'mushroom', 2, [o[0], o[1] + y * size, o[2]], Math.min(1, hard / 8), id)
    },
    draw(me, sink, s, shot) {
      const away = Math.hypot(shot.at[0] - o[0], shot.at[2] - o[2])
      const much = away < CLOSE ? 2 : away < 60 ? 1 : 0
      if (Math.abs(me.y) + Math.abs(me.lean) < 1e-3) still(sink, much)
      else draw(sink, o, size, { press: me.y, lean: me.lean, way: me.way }, much)
      const t = (s.tick - me.hit) / 60
      if (me.hit && t < SMOKES) spores(sink, [o[0], o[1] + (y - half) * size, o[2]], r * size, t, shot)
    },
  })
}
export function mushrooms(site: Site): void {
  mushroom(site, 'agaric', 'agaric', ...AGARIC, 1.05)
  mushroom(site, 'agaric2', 'agaric', AGARIC[0] - 3.4, AGARIC[1] + 2.6, 0.52)
  for (const [i, [x, z, k]] of ([[-170.5, -178.6, 0.7], [-174, -180.2, 0.5], [-209.5, -184.6, 0.74], [-207, -186.4, 0.5], [-231, -189.5, 1], [-234.5, -188, 0.72], [-198, -211, 1], [-256, -181.5, 0.9]] as const).entries()) mushroom(site, `boletus${i}`, 'boletus', x, z, k)
}
