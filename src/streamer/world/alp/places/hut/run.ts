import { add, clamp, dice, mix3, mul, turned, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { hills } from '../../../land/noise'
import { delight, press } from '../../../ride/body'
import { throwHim } from '../../../ride/fling'
import { flow } from '../../../ride/flow'
import { say } from '../../../ride/moments'
import { lineOf, onLine } from '../../../ride/rails'
import { DT, G } from '../../../ride/tuning'
import type { Prop, Rail, Site, State, Wheel } from '../../../types'
import { ALP } from '../../stuff'
import { leaf } from './barrel'
import { BARREL, GUTTER, gutterAt, ROOF, roofAt, RUN } from './plan'
import { cap, CUT, each, flatOn, GREY, HONEY, MOSS, moss, once, paler, pole, SILVER, skin, stone, twelve, ROCK, WARM } from './timber'

// The bob run: down the shingles between the stones, round the bend where a crooked trunk lies, over the eave into the gutter, eighty metres of it with a finger of water, and out of its end into the air. Below stands the barrel.

export const RAIL = 'hut.run'
const rail: Rail = { id: RAIL, kind: 'slide', points: RUN, reach: 2.4, speed: 0.8, wide: 1.5, floor: 'wood' }
/** From so many metres on he is in the gutter. */
export const line = () => lineOf(rail)
const wet = (z: number): boolean => z > -9

/** How fast it goes there at most, by how far down he is: W a little faster, S slower. */
function pace(s: State, along: number, long: number): void {
  const on = s.rail!, u = along / long, top = u < 0.1 ? 9.5 : u < 0.36 ? 14.5 : 13.5, want = along > long - 16 ? LEAVES : top * (1 + 0.1 * s.input.drive)
  if (on.v > want) on.v += (want - on.v) * (along > long - 16 ? 3.4 : 1.3) * DT
  else if (on.v < want) on.v += Math.min((want - on.v) * 0.7, 6) * DT
}
/** So fast he leaves it, whatever he has done before: from there he falls into the barrel. */
const FALLS = Math.sqrt((2 * (gutterAt(GUTTER.south) - BARREL.water)) / G), LEAVES = (BARREL.z - RUN.at(-1)![2]) / FALLS

/** `high`, `up`: how high he is in a hop, and how fast; `held`: the key is still down; `gone`: for each dam the tick at which he went through it, 0: it lies there. */
interface Me { was: number; course: number; out: number; high: number; up: number; held: boolean; gone: number[] }
/** Leaves and needles that the water has brought together: here they lie across the gutter. Whoever hops is over them, and whoever does not goes through. */
const DAMS = [10, 26, 42] as const
/** How high one has to be for that; how fast a hop goes up, and how much harder it comes down than anything else: in a gutter nobody has time. */
const OVER = 0.55, HOP = { up: 7.4, falls: 1.55 } as const
export function run(site: Site): void {
  site.rail(rail)
  site.actor<Me>({
    id: 'hut.way-down', at: [40, 70, 0], wakes: 190, seen: 260,
    // Not 0: that is the tick before the first one, and whoever went on from a saved run in the yard had just come out of the gutter, and was thrown nine metres (2027-01-01).
    begin: () => ({ was: -9, course: 0, out: 0, high: 0, up: 0, held: false, gone: DAMS.map(() => 0) }),
    step(me, s) {
      const r = s.ride, l = line()
      if (r.kind !== 'wheel') return
      const [x, y, z] = r.at
      if (s.rail?.id === RAIL) {
        const { along } = s.rail
        pace(s, along, l.long)
        // Out of its end he comes in its middle.
        if (along > l.long - 14) s.rail.aside = (s.rail.aside ?? 0) * 0.93
        me.was = s.tick
        hops(me, s, r)
        const row = Math.floor(along / 2.6)
        // Every shingle clatters; in the gutter the water flies.
        if (row !== me.course) {
          me.course = row
          if (me.high > 0.1) { /* in the air nothing clatters */ }
          else if (!wet(z)) say(s, 'knock', 1, r.at, 0.35 + 0.35 * dice(row), dice(row * 3) > 0.7 ? 'plank' : 'can')
          else if (row % 3 === 0) say(s, 'splash', 1, r.at, 0.25)
        }
        return
      }
      me.high = me.up = 0
      // While nobody is near the water brings new ones.
      for (const [i, tick] of me.gone.entries()) if (tick && s.tick - tick > 1100 && (y < 50 || z < -20)) me.gone[i] = 0
      if (me.was === s.tick - 1 && !s.fall && z > GUTTER.south - 2) {
        me.was = -9
        me.out = s.tick
        throwHim(s, [0, -0.4, LEAVES], true)
        say(s, 'whee', 3, r.at)
      }
      // In the air his way goes to the middle of the barrel.
      // (The end of the gutter is an edge like any other: he had hung from it by his paws.)
      if (me.out && s.tick - me.out < 150 && (r.air || s.tick - me.out < 20) && !s.fall && y > BARREL.rim - 1) {
        r.air = Math.max(r.air, 14)
        r.soft = true
// (Whoever held a key had flown past it.)
        Object.assign(r, { side: 0, v: LEAVES / Math.max(0.5, Math.abs(Math.sin(r.yaw))), at: [x + (BARREL.x - x) * 0.09, y, z] })
        r.yaw += (-Math.PI / 2 - r.yaw) * 0.12
      } else if (me.out && !r.air) me.out = 0
      // Whoever comes sliding down the shingles anywhere else is in the gutter too.
      if (!s.fall && !s.held && !s.hang && x > 50.6 && x < 57.4 && z > GUTTER.north + 1 && z < GUTTER.south - 3 && y < gutterAt(z) + 3.4 && y > gutterAt(z) - 0.8) {
        let [best, at] = [Infinity, 0]
        for (let d = 60; d < l.long; d += 1) { const p = onLine(l, d).at, far = Math.hypot(p[0] - x, p[2] - z); if (far < best) [best, at] = [far, d] }
        // North of where the way comes in there is only the gutter itself.
        const p = onLine(l, at).at
        if (best < 6) s.rail = { id: RAIL, along: at, v: clamp(Math.abs(r.v) * 0.6, 3, 11), back: false, since: s.tick, off: [x - p[0], y - p[1], z - p[2]] }
      }
    },
    copies: (me) => { const at = DAMS.flatMap((z, i) => (me.gone[i] ? [] : twelve([GUTTER.x, gutterAt(z) + 0.2, z], [i % 2 ? -1 : 1, 0, 0], [0, 1, 0], [0, 0, i % 2 ? -1 : 1]))); return [{ prop: DAM, n: at.length / 12, at: Float32Array.from(at) }] },
    draw(me, sink, s) {
      const on = s.rail?.id === RAIL ? s.rail : null
      for (const [i, tick] of me.gone.entries()) if (tick && s.tick - tick < 110) bursts(DAMS[i]!, (s.tick - tick) * DT, i)
      if (s.ride.at[1] > 44 && s.ride.at[0] > 20) runs(sink, s)
      // What drips out of the end of the gutter when nobody is there: a few drops, now two and now none. Nine, as large as fists and as far apart as each other, had stood in the sky of every picture of the yard as a dashed line (2027-01-01).
      for (let i = 0; i < 4; i++) {
        const t = (s.tick * DT * 0.62 + (i + 0.85 * dice(i)) / 4) % 1, fall = t * FALLS, y = gutterAt(GUTTER.south) - 0.3 - (G * fall * fall) / 2
        if (y < BARREL.water) continue
        soft({ at: [GUTTER.x + 0.16 * Math.sin(i * 7), y, GUTTER.south + 0.4 + fall * 1.1], size: 0.1 + 0.05 * t, tint: WATERY, thick: 0.6 - 0.3 * t, odd: (i * 0.618) % 1, way: [0, -0.2 - 0.9 * t, 0.1], kind: 'water' })
      }
      // And in it: flakes of light that run down, and a leaf now and then.
      const near = s.ride.at[1] > 55 && s.ride.at[0] > 34
      if (near) for (let i = 0; i < 40; i++) {
        const z = GUTTER.north + ((dice(i) + s.tick * DT * 0.034 * (0.8 + 0.5 * dice(i + 3))) % 1) * (GUTTER.south - GUTTER.north), w = 0.75 * Math.sin(i * 7.3 + z * 0.35)
        if (Math.abs(z - s.ride.at[2]) > 34) continue
        soft({ at: [GUTTER.x + w, gutterAt(z) + 0.36, z], size: 0.07 + 0.09 * dice(i + 5), tint: WATERY, thick: 0.3 + 0.4 * dice(i + 9), odd: dice(i), way: [0, -0.01, 0.35 + 0.5 * dice(i + 1)], kind: 'water' })
      }
      if (!on || !wet(s.ride.at[2])) return
      // Two wings of water beside the wheel, and a tail behind it.
      const { at } = s.ride, k = clamp(on.v / 12)
      for (let i = 0; i < 16; i++) {
        const age = ((s.tick * 1.3 + i * 5.3) % 26) / 26, side = i % 2 ? 1 : -1, b = dice(i * 3 + Math.floor((s.tick * 1.3 + i * 5.3) / 26))
        soft({ at: [at[0] + side * (0.35 + age * (1.3 + b)), at[1] + 0.25 + 3.4 * k * age * (1 - age) * (0.7 + b), at[2] - 0.6 - age * 5.4 * k], size: (0.24 + 0.55 * age) * k, tint: WATERY, thick: (1 - age) * 0.95 * k, odd: b, way: [side * 0.24, 0.3 * (1 - 2 * age), -0.55], kind: 'water' })
      }
    },
  })
}
const WATERY: RGB = [0.9, 0.97, 1]
/** Space, and he is off the ground for half a second; the cheese comes along. */
function hops(me: Me, s: State, r: Wheel): void {
  const { jump } = s.input
  if (jump && !me.held && !me.high) { me.up = HOP.up; say(s, 'jump', 1, r.at, 0.6) }
  me.held = jump
  if (me.up || me.high) {
    me.high += me.up * DT
    me.up -= G * HOP.falls * DT
    if (me.high <= 0) { me.high = me.up = 0; say(s, 'land', 1, r.at, 0.5); press(r, 0.5, 5) }
  }
  s.rail!.off = [s.rail!.off[0], me.high, s.rail!.off[2]]
  for (const [i, z] of DAMS.entries()) {
    if (me.gone[i] || Math.abs(r.at[2] - z) > 0.2 + s.rail!.v * DT) continue
    if (me.high > OVER) { if (Math.abs(r.at[2] - z) < s.rail!.v * DT * 0.6) { flow(s, r); delight(r, 0.7); say(s, 'save', 2, r.at, 0.5) } continue }
    me.gone[i] = s.tick
    say(s, 'splash', 2, r.at, 0.7)
    say(s, 'leaf', 2, r.at, 1)
  }
}
const LEAVES_: readonly RGB[] = [[0.5, 0.42, 0.14], [0.42, 0.3, 0.13], [0.36, 0.42, 0.15], [0.55, 0.35, 0.12]]
const DAM: Prop = { id: 'hut.dam', seen: 150, draw(s) {
  for (let i = 0; i < 34; i++) { const a = dice(i) * 2 - 1, high = 0.75 * (1 - a * a * 0.5) * dice(i + 9); leaf(s, turned([a * 1.55, 0.12 + high + 0.3 * a * a, (dice(i + 3) - 0.5) * 1.5 * (1 - 0.5 * high)], dice(i + 5) * 6.28, 0.9 * (dice(i + 7) - 0.5), 0.9 * (dice(i + 11) - 0.5)), 0.95 + 0.5 * dice(i + 13), LEAVES_[i % 4]!) }
  for (let i = 0; i < 4; i++) pole(s, turned([(dice(i) - 0.5) * 1.6, 0.35 + 0.16 * i, (dice(i + 4) - 0.5) * 0.9], dice(i + 2) * 3, 0, 0.25 * (dice(i + 6) - 0.5)), { half: 0.9 + 0.5 * dice(i), r: [0.055, 0.03], c: [0.3, 0.22, 0.15], seed: i, sides: 5, knots: 1, crook: 0.15, every: 0.6 })
} }
/** All of it goes up, and comes down over the eave. */
function bursts(z0: number, age: number, n: number): void {
  for (let i = 0; i < 40; i++) {
    const a = dice(i * 3 + n), side = i % 2 ? 1 : -1, vx = side * (1 + 5 * a), vy = 5 + 8 * dice(i + 5), vz = 5 + 9 * dice(i + 9), k = Math.exp(-age * 0.9), y = gutterAt(z0) + 0.8 + vy * age * k - 3.4 * age * age
    soft({ at: [GUTTER.x + vx * age * k, y, z0 + vz * age * k], size: 0.2 + 0.14 * dice(i + 1), tint: LEAVES_[i % 4]!, thick: 1 - Math.max(0, age - 1.3) * 2, odd: (age * (1.5 + a) + a) % 1, way: [0.3 * Math.cos(i), 0.14 * Math.sin(i * 2), 0.3 * Math.sin(i)], kind: 'flake' })
  }
}
/** The finger of water: it runs, and light and dark run down with it. Only what is near him, for nobody sees it from below. */
function runs(sink: Sink, s: State): void {
  const t = s.tick * DT, mid = s.ride.at[2], from = Math.max(GUTTER.north + 0.5, mid - 30), to = Math.min(GUTTER.south + 0.2, mid + 46), n = Math.max(1, Math.round((to - from) / 1.3))
  const at = (z: number): { w: number; y: number } => ({ w: 0.95 + 0.14 * Math.sin(z * 0.9) + 0.06 * Math.sin(z * 2.3 - t * 9), y: gutterAt(z) + 0.3 + 0.03 * Math.sin(z * 2.9 - t * 12) + 0.025 * Math.sin(z * 1.1 - t * 7) })
  for (let i = 0; i < n; i++) { const [p, q] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n], [a, b] = [at(p), at(q)], k = 1 + 0.3 * Math.sin(p * 2.1 - t * 10) * Math.sin(p * 0.7 - t * 5); sink.quad([GUTTER.x - a.w, a.y, p], [GUTTER.x + a.w, a.y, p], [GUTTER.x + b.w, b.y, q], [GUTTER.x - b.w, b.y, q], [0, 1, 0.03 + (a.y - b.y)], mul([0.3, 0.43, 0.44], k), ALP.dew) }
}

/** The trunk it is hewn out of: round below, hollow above, with a rim as thick as a hand is wide. In the axes of the map. */
function trough(s: Sink, step: number, fine: number, moved: number): void {
  const { x, north, south, r, thick } = GUTTER, rows: V3[][] = [], n = Math.round((south - north) / step)
  for (let i = 0; i <= n; i++) {
    const z = north + ((south - north) * i) / n, y = gutterAt(z), q = (a: number, k: number): number => moved * hills(z / 5 + a, k, 91), row: V3[] = []
    // Round the outside from one rim to the other, and back through the hollow. Seen along z: x goes left, y up.
    for (let j = 0; j <= fine; j++) { const a = Math.PI * (j / fine), k = r + thick + q(j, 1); row.push([x - Math.cos(a) * k, y + r + 0.35 - Math.sin(a) * k * 1.04, z]) }
    for (let j = 0; j <= fine; j++) { const a = Math.PI * (1 - j / fine), k = r + 0.5 * q(j, 2); row.push([x - Math.cos(a) * k, y + r + 0.35 * (j === 0 || j === fine ? 1 : 0) - Math.sin(a) * k, z]) }
    rows.push(row)
  }
  skin(s, rows, (_, j) => (j < fine ? each(GREY, j, 0.1) : j === fine || j === 2 * fine + 1 ? paler(SILVER, 1.08) : [0.2, 0.19, 0.15]), ALP.beam)
  cap2(s, rows[0]!, fine, [0, 0, -1])
  cap2(s, rows[n]!, fine, [0, 0, 1])
}
/** Its end: a half moon. */
function cap2(s: Sink, row: readonly V3[], fine: number, n: V3): void {
  for (let j = 0; j < fine; j++) s.quad(row[j]!, row[j + 1]!, row[2 * fine - j]!, row[2 * fine + 1 - j]!, n, CUT, ALP.cut)
}
export function* gutter(site: Site): Generator<void, void, void> {
  const { x, north, south } = GUTTER, mid: V3 = [x, 61, (north + south) / 2]
  once(site, 'gutter', mid, -Math.PI / 2, 0, (s) => trough(s, 3.4, 8, 0.12), { seen: 900, plain: 130, far: (s) => trough(s, 24, 4, 0), floor: 'wood', solid: (s) => trough(s, 12, 6, 0) })
  yield
  site.draw((s) => {
    // Crooks of wood, grown bent, hold it: from every second rafter one.
    for (let i = 0; i < 9; i++) {
      const z = -52 + i * 13.4, y = gutterAt(z), a: V3 = [47.5, roofAt(47.5) - 2.6, z]
      const bend: V3[] = [a, [50.6, y + 1.2, z], [51.6, y - 0.55, z], [54, y - 1.15, z], [56.6, y + 0.35, z], [57.3, y + 2.2, z]]
      const rows = bend.map((p, j) => { const go = unit([bend[Math.min(5, j + 1)]![0] - bend[Math.max(0, j - 1)]![0], bend[Math.min(5, j + 1)]![1] - bend[Math.max(0, j - 1)]![1], 0]), out: V3 = [-go[1], go[0], 0], w = 0.5 - 0.05 * j; return Array.from({ length: 6 }, (_, c): V3 => { const b = (c / 6) * Math.PI * 2; return add(add(p, out, Math.cos(b) * w), [0, 0, 1], Math.sin(b) * w) }) })
      skin(s, rows, each(GREY, i + 3), ALP.beam)
      cap(s, rows[5]!, [0.3, 0.95, 0], HONEY, ALP.cut)
    }
    // Moss hangs over its rim where it drips.
    for (let i = 0; i < 60; i++) { const z = north + 3 + dice(i) * (south - north - 5), side = dice(i + 90) > 0.5 ? 1 : -1; moss(s, turned([x + side * (GUTTER.r + 0.35 + 0.3 * dice(i + 3)), gutterAt(z) + GUTTER.r + 0.32, z], i), 0.45 + 0.5 * dice(i + 5), 0.3, i, each(MOSS, i, 0.25)) }
  }, { seen: 240 })
  yield
  bend(site)
}
/** Where it goes round: a trunk that the snow had bent when it was young, and stones on both sides of the way. */
function bend(site: Site): void {
  const l = line(), side = (d: number, off: number, y = 0): V3 => { const { at, go } = onLine(l, d), n = unit([-go[2], 0, go[0]]), x = at[0] - n[0] * -off, z = at[2] + n[2] * off; return [x, roofAt(x) + ROOF.lies + y, z] }
  const long = l.long, from = 0.235 * long, to = 0.365 * long
  site.draw((s) => {
    const pts = Array.from({ length: 13 }, (_, i) => side(from + ((to - from) * i) / 12, -2.7 - 0.5 * Math.sin((i / 12) * Math.PI), 0.75))
    const rows = pts.map((p, i) => { const go = unit(add(pts[Math.min(12, i + 1)]!, pts[Math.max(0, i - 1)]!, -1)), out = unit([go[2], 0, -go[0]]), up: V3 = unit([-go[1] * go[0], 1, -go[1] * go[2]]), w = 1.25 - 0.03 * i + 0.06 * Math.sin(i * 3); return Array.from({ length: 11 }, (_, c): V3 => { const b = (c / 11) * Math.PI * 2; return add(add(p, up, Math.cos(b) * w), out, Math.sin(b) * -w) }) })
    skin(s, rows, each(SILVER, 4), ALP.beam)
    cap(s, [...rows[0]!].reverse(), unit(add(pts[0]!, pts[1]!, -1)), CUT, ALP.cut)
    cap(s, rows[12]!, unit(add(pts[12]!, pts[11]!, -1)), CUT, ALP.cut)
  }, { solid: true, floor: 'wood', seen: 500 })
  const all: readonly (readonly [d: number, off: number, big: number])[] = [[13, 4.2, 1.5], [18, -4.2, 1.9], [26, 4.6, 2.2], [27.6, -3.6, 1.2], [33.5, 4, 1.5], [36, -5.6, 2], [43, -5.8, 1.7], [50, 4.2, 1.7], [58, 4.3, 1.4], [58.5, -5.8, 1.9]]
  // (Worn round, as what lies in a brook: of a few deep flat faces one of them ended in a block, right beside his way up: an art director, 2027-01-02. What one bumps into is as it was.)
  const lie = (look: Parameters<typeof stone>[5]) => (s: Sink): void => all.forEach(([d, off, big], i) => stone(s, flatOn(side(d, off, big * 0.42), unit([ROOF.fall, 1, 0]), i), [big * 1.15, big * 0.7, big], each(mix3(ROCK, WARM, dice(i + 3)), i, 0.15), i + 400, look))
  site.draw(lie({ fine: 17, flat: 7, worn: 0.16, deep: 0.8, keen: 1 }), { seen: 480 })
  site.draw(lie({ fine: 13 }), { solid: 'only', floor: 'stone' })
}
