import { add, cross, dice, sub, tube, unit, type RGB, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { heightAt } from '../solid'
import type { Actor, Cone, Prop, Shot, Site, Spot, State, World } from '../types'
import { footing } from './foot'
import { lit, told } from './now'
import { pathOver } from './places/rocks/plan'
import { ALP } from './stuff'

// Whoever lives here has set some lanterns down beside the way home, as large as they are: four metres high for a mouse. By day they stand there with a burnt wick. When the great bell has rung they go on one after the other, from the cableway down to the yard, and between them glow-worms: so he knows
// where he belongs.

/** Beside the way from the cableway home, in the order in which they go on; the last one stands in the yard, and round it they all sit. */
const STAND: readonly (readonly [x: number, z: number, size: number])[] = [
  [247, -262, 1], [252, -294, 0.9], [228, -318, 1], [204.5, -326.6, 0.9], [168, -322, 1], [140, -307, 0.9], [112, -294, 1], [88, -278, 0.9], [66, -262, 1], [64, -238, 0.9], [80, -216, 1], [63, -196, 0.9], [38, -180, 1],
  [25, -162, 0.9], [13, -142, 1], [22, -120, 0.9], [46, -102, 1], [53, -80, 0.9], [78, -58, 1], [75, -32, 0.9], [59, -8, 1], [71, 16, 0.9], [67, 40, 1], [50, 60, 0.9], [33, 70, 1],
]
/** The same without their size: low grass round each. (Not among the rocks: nothing is higher there, and at the foot of the snow it is brown.) */
export const BESIDE: readonly (readonly [x: number, z: number])[] = STAND.filter(([, z]) => z > -285).map(([x, z]) => [x, z])
/** Where they come together at home, and the way that is open: a place says it with `yard.feast`. */
export const gathersAt = (w: World): Spot => w.spots['yard.feast'] ?? w.spots['alp.feast'] ?? { at: [22, heightAt(w.land, 22, 82), 82], yaw: -Math.PI / 2 }
/** Ticks after the great bell at which the first one goes on, and from one to the next. */
const FIRST = 300, EACH = 19
/** How bright number `i` burns now, 0 to 1. */
function burns(s: State, i: number): number {
  const e = told(s).eve
  if (!e || !lit(s)) return 0
  // At night they burn too, and in the morning somebody has put them out.
  const hour = told(s).hour ?? 0, on = e.is === 'rings' ? Math.max(0, Math.min(1, (s.tick - e.tick - FIRST - i * EACH) / 40)) : e.is === 'night' ? Math.max(0, Math.min(1, (hour - 0.62) * 25)) : 1
  return on * (0.93 + 0.05 * Math.sin(s.tick * 0.21 + i * 2.1) + 0.03 * Math.sin(s.tick * 0.53 + i))
}

const TIN: RGB = [0.16, 0.15, 0.15], WAX: RGB = [0.72, 0.66, 0.5]
/** A stable lantern: a foot, a font, four wires, a chimney with holes in it, a ring to carry it by. Its glass one does not see: a stuff that only shines at its edges is not there yet. */
const lantern = (plain: boolean) => (s: Sink): void => {
  const n = plain ? 8 : 20, ring = (y: number, r: number): Ring => ({ o: [0, y, 0], x: [1, 0, 0], z: [0, 0, 1], rx: r, rz: r }), skin = (rows: readonly (readonly [number, number])[], c: RGB, stuff: number, caps = true): void => tube(s, rows.map(([y, r]) => ring(y, r)), { c, stuff, segs: n, caps })
  skin([[0, 0.86], [0.1, 0.88], [0.18, 0.8], [0.5, 0.78], [0.62, 0.66], [0.7, 0.4], [0.86, 0.36]], TIN, ALP.tin)
  skin([[0.86, 0.22], [1.22, 0.2]], WAX, ALP.skin)
  skin([[2.42, 0.5], [2.52, 0.62], [2.62, 0.6], [2.86, 0.38], [3.1, 0.36], [3.14, 0.46], [3.28, 0.4], [3.36, 0.1]], TIN, ALP.tin)
  // (From afar too, and thicker there: without them its cap hung in the air like a small pot.)
  const thick = plain ? 0.07 : 0.045, segs = plain ? 3 : 6, round = plain ? 4 : 10
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4, c = Math.cos(a), z = Math.sin(a), all: V3[] = [[c * 0.76, 0.5, z * 0.76], [c * 0.82, 1.2, z * 0.82], [c * 0.78, 2, z * 0.78], [c * 0.6, 2.54, z * 0.6]], path = plain ? [all[0]!, all[3]!] : all; tube(s, path.map((o) => ({ o, x: [1, 0, 0], z: [0, 0, 1], rx: thick, rz: thick })), { c: TIN, stuff: ALP.iron, segs }) }
  const loop: V3[] = Array.from({ length: round + 1 }, (_, i) => { const a = (i / round) * Math.PI; return [Math.cos(a) * 0.72, 2.6 + Math.sin(a) * 1.35, 0] })
  tube(s, loop.map((o, i) => { const a = (i / round) * Math.PI; return { o, x: [Math.cos(a), Math.sin(a), 0], z: [0, 0, 1], rx: thick * 0.9, rz: thick * 0.9 } }), { c: TIN, stuff: ALP.iron, segs })
}
export const LANTERN: Prop = { id: 'alp.lantern', draw: lantern(false), far: lantern(true), solid: (s) => tube(s, [{ o: [0, 0, 0], x: [1, 0, 0], z: [0, 0, 1], rx: 0.86, rz: 0.86 }, { o: [0, 3.2, 0], x: [1, 0, 0], z: [0, 0, 1], rx: 0.7, rz: 0.7 }], { c: TIN, segs: 8 }), floor: 'metal', seen: 420 }

const flame = (sink: Sink, o: V3, k: number, much: number, t: number, seed: number): void => {
  const lick = 0.06 * Math.sin(t * 7 + seed) + 0.03 * Math.sin(t * 13 + seed * 2), rows: readonly (readonly [number, number, number])[] = [[0, 0.03, 0.5], [0.12, 0.13, 0.75], [0.28, 0.15, 1], [0.5, 0.1, 1], [0.74, 0.04, 0.9], [0.86, 0.005, 0.8]]
  tube(sink, rows.map(([y, r, h]): Ring => ({ o: [o[0] + lick * y * y * 1.6 * k, o[1] + y * k * (0.7 + 0.3 * much), o[2] + lick * y * 0.5 * k], x: [1, 0, 0], z: [0, 0, 1], rx: r * k * much, rz: r * k * much, c: [5.2 * h * much, 3.1 * h * h * much, 1.1 * h * h * h * much] })), { c: [5, 3, 1], stuff: ALP.glow, segs: 9 })
}

/** Between them, low in the grass: each a point that comes and goes, no larger than a grain: a stranger had seen green hexagons as large as his head (2026-12-31). */
const WORMS = 190
function worms(sink: Sink, s: State, all: readonly V3[], w: World, shot: Shot): void {
  const [x, , z] = s.ride.at
  all.forEach((a, i) => {
    const b = all[i + 1], much = burns(s, i)
    if (!b || much < 0.05 || Math.min(Math.hypot(a[0] - x, a[2] - z), Math.hypot(b[0] - x, b[2] - z)) > 110) return
    for (let k = 0; k < WORMS / all.length * 2; k++) {
      const q = (n: number): number => dice(i * 97 + k * 7 + n), u = q(1), side = (q(2) - 0.5) * 9, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, px = a[0] + (b[0] - a[0]) * u + ((b[2] - a[2]) / l) * side, pz = a[2] + (b[2] - a[2]) * u - ((b[0] - a[0]) / l) * side
      const glows = much * Math.max(0, Math.sin(s.tick * (0.012 + q(3) * 0.01) + q(4) * 6.3)) ** 0.6, r = 0.02 + q(5) * 0.012
      if (glows < 0.08) continue
      const o: V3 = [px, heightAt(w.land, px, pz) + 0.25 + q(6) * 0.5, pz], to = sub(shot.at, o), far = Math.hypot(...to), c: RGB = [1.3 * glows, 3.2 * glows, 0.6 * glows]
      // Right before the lens it would be a lamp.
      if (far < 9) continue
      // A point of light, turned to whoever looks.
      const z = unit(to), x = unit(cross([0, 1, 0], z)), y = cross(z, x), wide = Math.max(r, far * 0.0016)
      sink.quad(add(o, x, -wide), add(o, y, -wide), add(o, x, wide), add(o, y, wide), z, c, ALP.glow)
    }
  })
}

export function lanterns(site: Site): void {
  // Where old snow lies they stand on that, sunk in a little: on the ground below it one of them had only its cap over it, which hung in the air.
  const on = pathOver(site.land), home = STAND.length, at: V3[] = STAND.map(([x, z]) => [x, Math.max(site.land(x, z), on(x, z) - 0.12), z])
  STAND.forEach(([x, z, size], i) => site.put(LANTERN, x, z, { size, yaw: x * 0.7, y: at[i]![1], abs: true }))
  // Each on a bit of level earth, or in a dent of the snow: on a slope half of its foot had stood in the air.
  for (const [i, o] of at.entries()) { const snow = on(o[0], o[2]) > site.land(o[0], o[2]) + 0.15; site.draw((s) => footing(s, snow ? on : site.land, o, 0.92 * STAND[i]![2], i, { snow }), { seen: 200, flat: true }) }
  const lights = (s: State): Cone[] => {
    const [x, , z] = s.ride.at
    return at.flatMap((o, i) => { const k = burns(s, i); return k > 0.02 && Math.hypot(o[0] - x, o[2] - z) < 95 ? [shines(o, k)] : [] })
  }
  const actor: Actor<{ home: V3 | null }> = {
    id: 'alp.lanterns', at: [60, 0, -100], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({ home: null }),
    step(me, _s, w) { me.home ??= gathersAt(w).at },
    lights: (me, s) => { const all = lights(s), k = burns(s, home); return me.home && k > 0.02 ? [...all, shines(me.home, k * 1.1)] : all },
    draw(me, sink, s, shot, w) {
      if (!lit(s)) return
      const all = me.home ? [...at, me.home] : at
      all.forEach((o, i) => { const k = burns(s, i), far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]), size = STAND[i]?.[2] ?? 1; if (k > 0.02) flame(sink, [o[0], o[1] + 1.24 * size, o[2]], size * (1 + Math.max(0, far - 34) * 0.021), k, s.tick / 60, i) })
      worms(sink, s, all, w, shot)
    },
  }
  site.actor(actor)
}
const shines = (o: V3, k: number): Cone => ({ at: o, r: 9.5, high: 5.5, hue: [2.5 * k, 1.42 * k, 0.55 * k], air: 0.06 })
/** The one at home, where the yard has none of its own. */
export function homeLantern(site: Site, x: number, z: number): void {
  site.put(LANTERN, x, z, { yaw: 0.5 })
  site.spot('feast', x, z, -Math.PI / 2)
}
