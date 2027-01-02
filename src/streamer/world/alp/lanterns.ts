import { add, cross, dice, Sink, smooth, stamp, sub, tube, turned, unit, type RGB, type Ring, type V3 } from '../../deadwatch/ending/mesh'
import { inHisWay } from '../draw/way'
import { heightAt } from '../solid'
import type { Actor, Cone, Lamp, Prop, Shot, Site, Spot, State, World } from '../types'
import { footing } from './foot'
import { flameAt } from './hours'
import { lit, told } from './now'
import { rock } from './places/alp/forms'
import { pathOver } from './places/rocks/plan'
import { ROUND } from './ways'
import { ALP } from './stuff'

// Whoever lives here has set some lanterns down beside the way home, as large as they are: four metres high for a mouse. By day they stand there with a burnt wick, at dusk they burn low. When the great bell has rung they flare up one after the other, from the cableway down to the yard and along the round, and between them sit glow-worms: so he knows
// where he belongs.

/** One that is there three times, and never two of them in a row: its ring stands up, lies over to one side, or is gone. */
type Shape = 0 | 1 | 2
interface Stand { x: number; z: number; size: number; shape: Shape; yaw: number; /** How far it has sunk in on one side since somebody set it down. */ leans: readonly [pitch: number, roll: number]; /** How dark the years have made it. */ tint: number; /** It stands on a flat stone. */ stone?: true }
const stand = (x: number, z: number, size: number, shape: Shape, yaw: number, leans: Stand['leans'], tint: number, stone?: true): Stand => ({ x, z, size, shape, yaw, leans, tint, stone })
/**
 * Beside the way from the cableway home, in the order in which they go on; the last one stands in the yard, and round it they all sit. Only where the way bends, where it goes down beside it, or where another one leaves it: every twenty metres
 * had been a street, and five of them in one picture (an art director, 2027-01-01). From each one sees the next.
 */
const WAY_HOME: readonly Stand[] = [
  stand(247, -262, 1, 0, 0.4, [0.03, -0.05], 1), stand(228, -318, 0.95, 1, 2.1, [-0.06, 0.07], 1.08), stand(168, -322, 1.04, 0, 4.4, [0.08, 0.03], 1.16), stand(140, -307, 0.93, 2, 1.2, [-0.03, -0.08], 1),
  stand(98, -285, 1.05, 1, 5.3, [0.05, 0.06], 0.82), stand(64, -238, 0.96, 0, 3.1, [0.02, -0.03], 1.08, true), stand(63, -196, 1.03, 2, 0.2, [0.07, 0.1], 1.16), stand(38, -180, 0.94, 1, 4, [-0.09, 0.02], 1),
  stand(46, -102, 0.97, 2, 5.9, [-0.05, -0.04], 1.08), stand(78, -58, 1.05, 1, 1.7, [0.1, -0.03], 1), stand(75, -30, 0.95, 0, 0.9, [-0.04, 0.08], 1.16),
  stand(71, 16, 1.01, 1, 3.5, [0.02, -0.1], 1.08), stand(50, 60, 0.96, 0, 5, [-0.02, 0.03], 1),
]
/**
 * And along the round where it leaves that way: from the high meadow through the wood, down past the tree and the hives, along the western rim and past the hens, one about every fifteen wheels and one in each bend, on the side from which one sees him. The ride by itself goes there
 * from dusk to morning, and so does whoever goes on after the feast: the nearest lantern had been sixty to two hundred metres off, and the night was one blue for a minute and a half (two art directors, 2027-01-02).
 */
const ROUND_HOME: readonly Stand[] = [
  stand(-85.8, -187.6, 1, 0, 1.3, [0.04, 0.05], 1.08), stand(-123.9, -169.5, 0.95, 2, 3.7, [-0.05, 0.04], 1), stand(-165.6, -160.6, 1.04, 1, 0.6, [0.03, -0.07], 1.16), stand(-211.3, -159.5, 0.97, 0, 2.9, [0.07, 0.02], 0.9),
  stand(-243.8, -153.4, 1.02, 2, 5.1, [-0.04, -0.06], 1.08), stand(-264.6, -110.1, 0.94, 1, 2.2, [0.06, 0.06], 1), stand(-238, -90.2, 1.03, 0, 4.7, [-0.03, 0.09], 1.16), stand(-241.3, -62.2, 0.96, 2, 0.1, [0.05, -0.04], 0.86),
  stand(-230.4, -11.4, 1.05, 1, 3.3, [0.02, 0.08], 1.08), stand(-246.8, 23.8, 0.95, 0, 5.7, [-0.07, 0.03], 1), stand(-256.3, 60, 1.01, 2, 1.8, [0.06, -0.05], 1.16), stand(-234.7, 84.7, 0.98, 1, 4.2, [-0.02, 0.07], 1),
  stand(-225.5, 117.4, 1.04, 0, 0.9, [0.08, 0.01], 0.88), stand(-202.8, 147.8, 0.95, 2, 2.6, [-0.05, -0.05], 1.08), stand(-160.3, 156.3, 1.02, 1, 5.4, [0.03, 0.1], 1),
]
/** And one beside each of the two tracks that go off it, to the tree and to the honey: whoever comes by there sees where they go. */
const ASIDE: readonly Stand[] = [stand(-207.3, -50.1, 0.96, 1, 3.9, [-0.04, 0.05], 1), stand(-184, 13, 1, 0, 2.2, [0.05, 0.06], 1.08)]
const STAND: readonly Stand[] = [...WAY_HOME, ...ROUND_HOME, ...ASIDE]
/** The stretch of the round along which that second row stands. */
export function wayOut(): readonly V3[] {
  const near = ({ x, z }: Stand): number => ROUND.points.reduce((m, p, i, all) => (Math.hypot(p[0] - x, p[2] - z) < Math.hypot(all[m]![0] - x, all[m]![2] - z) ? i : m), 0)
  return ROUND.points.slice(near(ROUND_HOME[0]!), near(ROUND_HOME.at(-1)!))
}
/** The same without their size: low grass round each. (Not among the rocks: nothing is higher there, and at the foot of the snow it is brown.) */
export const BESIDE: readonly (readonly [x: number, z: number])[] = STAND.filter(({ z }) => z > -285).map(({ x, z }) => [x, z])
/** Where they come together at home, and the way that is open: a place says it with `yard.feast`. */
export const gathersAt = (w: World): Spot => w.spots['yard.feast'] ?? w.spots['alp.feast'] ?? { at: [22, heightAt(w.land, 22, 82), 82], yaw: -Math.PI / 2 }
/** The flat stone under one of them, half of it. */
const STONE: V3 = [1.7, 0.5, 1.4]
/** Ticks after the great bell at which the first one goes on, and from one to the next. Where the way home comes to the round the others begin, westward, and both rows run on at the same time; the one in the yard is the last of its own. */
const FIRST = 300, EACH = 36, FORK = 6, HASTE = 0.55
/** Which of them it is in that order; and after all of them the one at home. */
const TURN: readonly number[] = [...WAY_HOME.map((_, i) => i), ...ROUND_HOME.map((_, i) => FORK + HASTE * (i + 1)), ...ASIDE.map((_, i) => FORK + HASTE * (8.5 + 1.5 * i)), WAY_HOME.length]
const between = (a: number, b: number, v: number): number => Math.max(0, Math.min(1, (v - a) / (b - a)))
/** How far the wicks are turned up before the great bell has rung: at dusk somebody has gone round and lit them, and they burn low. Dark at alpenglow, and without a flame at night, they had been forgotten things (an art director, 2027-01-01). */
const LOW = 0.62
/** How bright number `i` burns now, 0 to 1. */
function burns(s: State, i: number): number {
  // In the morning somebody has put them out, and at night they burn in any case.
  const e = told(s).eve, hour = told(s).hour ?? 0, dusk = LOW * between(0.645 + 0.03 * dice(i), 0.69, hour) + (1 - LOW) * between(0.8, 0.9, hour)
  // When the great bell has rung they flare up one after the other.
  const on = Math.max(dusk, !e || !lit(s) || e.is === 'night' ? 0 : e.is === 'rings' ? between(0, 40, s.tick - e.tick - FIRST - TURN[i]! * EACH) : 1)
  return on * (0.93 + 0.05 * Math.sin(s.tick * 0.21 + i * 2.1) + 0.03 * Math.sin(s.tick * 0.53 + i))
}

/** Of each shape: bare tin, rust, and tin that has gone dull. (As the tint of a whole lantern it had painted the candle too.) */
const TINS: readonly RGB[] = [[0.16, 0.15, 0.15], [0.235, 0.155, 0.115], [0.2, 0.2, 0.205]], WAX: RGB = [0.72, 0.66, 0.5]
/** How far the candle in each of them has burnt down: so high over its foot is the wick. */
const WICK = [1.22, 1.06, 1.38] as const
/** A stable lantern: a foot, a font, four wires, a chimney with holes in it, a ring to carry it by. Its glass one does not see: a stuff that only shines at its edges is not there yet. */
const lantern = (shape: Shape, plain: boolean) => (s: Sink): void => {
  const TIN = TINS[shape]!, n = plain ? 8 : 20, ring = (y: number, r: number): Ring => ({ o: [0, y, 0], x: [1, 0, 0], z: [0, 0, 1], rx: r, rz: r }), skin = (rows: readonly (readonly [number, number])[], c: RGB, stuff: number, caps = true): void => tube(s, rows.map(([y, r]) => ring(y, r)), { c, stuff, segs: n, caps })
  skin([[0, 0.86], [0.1, 0.88], [0.18, 0.8], [0.5, 0.78], [0.62, 0.66], [0.7, 0.4], [0.86, 0.36]], TIN, ALP.tin)
  skin([[0.86, 0.22], [WICK[shape], 0.2]], WAX, ALP.skin)
  skin([[2.42, 0.5], [2.52, 0.62], [2.62, 0.6], [2.86, 0.38], [3.1, 0.36], [3.14, 0.46], [3.28, 0.4], [3.36, 0.1]], TIN, ALP.tin)
  // (From afar too, and thicker there: without them its cap hung in the air like a small pot.)
  const thick = plain ? 0.07 : 0.045, segs = plain ? 3 : 6, round = plain ? 4 : 10
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4, c = Math.cos(a), z = Math.sin(a), all: V3[] = [[c * 0.76, 0.5, z * 0.76], [c * 0.82, 1.2, z * 0.82], [c * 0.78, 2, z * 0.78], [c * 0.6, 2.54, z * 0.6]], path = plain ? [all[0]!, all[3]!] : all; tube(s, path.map((o) => ({ o, x: [1, 0, 0], z: [0, 0, 1], rx: thick, rz: thick })), { c: TIN, stuff: ALP.iron, segs }) }
  if (shape > 1) return
  // `over`: lying down it rests on the brim of its cap. (Both its ends go into that: they had ended a hand beside it, in the air.)
  const over = shape ? 1.78 : 0, [c, d] = [Math.cos(over), Math.sin(over)]
  tube(s, Array.from({ length: round + 1 }, (_, i) => { const a = (i / round) * Math.PI, [p, q] = [Math.cos(a), Math.sin(a)]; const w = 0.58 + 0.16 * Math.min(1, q * 2.2); return { o: [p * w, 2.56 + q * 1.38 * c, q * 1.38 * d], x: [p, q * c, q * d], z: [0, -d, c], rx: thick * 0.9, rz: thick * 0.9 } }), { c: TIN, stuff: ALP.iron, segs })
}
export const LANTERNS: readonly Prop[] = ([0, 1, 2] as const).map((shape) => ({ id: `alp.lantern.${shape}`, draw: lantern(shape, false), far: lantern(shape, true), solid: (s) => tube(s, [{ o: [0, 0, 0], x: [1, 0, 0], z: [0, 0, 1], rx: 0.86, rz: 0.86 }, { o: [0, 3.2, 0], x: [1, 0, 0], z: [0, 0, 1], rx: 0.7, rz: 0.7 }], { c: TINS[0]!, segs: 8 }), floor: 'metal', seen: 300, lures: true }))
/** The box it stands in, from its middle, for whoever asks whether it hides him. */
const HALF: V3 = [0.9, 1.75, 0.9]

/** How thick a flame is at each part of its height: a drop that runs out into a point. And how bright: dark and red at the wick, where it drinks, and white from its middle on. */
const thick = (y: number): number => 0.155 * Math.sin(Math.PI * Math.min(1, 0.06 + y * 1.25) ** 0.7) * (1 - y) ** 0.35 + 0.012 * (1 - y), white = (y: number): number => 0.42 + 0.58 * Math.min(1, y / 0.42) ** 1.3
const flame = (sink: Sink, o: V3, k: number, much: number, t: number, seed: number, far = 0): void => {
  // (A tube has one colour from ring to ring: with five of them there had been a line across it, as on a bulb. Who is far away sees none.)
  const lick = 0.06 * Math.sin(t * 7 + seed) + 0.03 * Math.sin(t * 13 + seed * 2), N = far > 45 ? 5 : far > 14 ? 14 : 36
  tube(sink, Array.from({ length: N + 1 }, (_, i): Ring => { const y = i / N, h = white(y + 0.5 / N), r = thick(y) * k * much; return { o: [o[0] + lick * y * y * 1.3 * k, o[1] + y * 0.88 * k * (0.7 + 0.3 * much), o[2] + lick * y * 0.4 * k], x: [1, 0, 0], z: [0, 0, 1], rx: r, rz: r, c: [5 * h * much, 3.75 * h * h * much, 1.05 * h ** 4 * much] } }), { c: [5, 3.6, 1], stuff: ALP.glow, segs: far > 45 ? 6 : 12 })
}

/** A glow-worm: a point that comes and goes, no larger than a grain: a stranger had seen green hexagons as large as his head (2026-12-31). `own`: which one it is, for it has a beat of its own; `size`: how many times as large. */
function worm(sink: Sink, s: State, w: World, shot: Shot, px: number, pz: number, much: number, own: number, size = 1): void {
  const q = (n: number): number => dice(own + n), glows = much * Math.max(0, Math.sin(s.tick * (0.012 + q(3) * 0.01) + q(4) * 6.3)) ** 0.6, r = 0.02 + q(5) * 0.012
  if (glows < 0.08) return
  const y0 = heightAt(w.land, px, pz)
  if (y0 !== y0) return
  const o: V3 = [px, y0 + 0.25 + q(6) * 0.5, pz], to = sub(shot.at, o), far = Math.hypot(...to), c: RGB = [1.3 * glows, 3.2 * glows, 0.6 * glows]
  // Right before the lens it would be a lamp.
  if (far < 9) return
  // A point of light, turned to whoever looks.
  const z = unit(to), x = unit(cross([0, 1, 0], z)), y = cross(z, x), wide = Math.max(r, far * 0.0016) * size
  sink.quad(add(o, x, -wide), add(o, y, -wide), add(o, x, wide), add(o, y, wide), z, c, ALP.glow)
}
const WORMS = 190
/** Between the lanterns, low in the grass. */
function worms(sink: Sink, s: State, all: readonly V3[], w: World, shot: Shot): void {
  const [x, , z] = s.ride.at
  all.forEach((a, i) => {
    // (The one at home is the last of the way home.)
    const b = i === WAY_HOME.length - 1 ? all[STAND.length] : i >= STAND.length - 1 - ASIDE.length ? undefined : all[i + 1], much = burns(s, i)
    if (!b || much < 0.05 || Math.min(Math.hypot(a[0] - x, a[2] - z), Math.hypot(b[0] - x, b[2] - z)) > 110) return
    for (let k = 0; k < WORMS / all.length * 2; k++) {
      const own = i * 97 + k * 7, u = dice(own + 1), side = (dice(own + 2) - 0.5) * 9, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
      worm(sink, s, w, shot, a[0] + (b[0] - a[0]) * u + ((b[2] - a[2]) / l) * side, a[2] + (b[2] - a[2]) * u - ((b[0] - a[0]) / l) * side, much, own)
    }
  })
}
/** And under the spruces, where the moon does not get to: there they sit along both edges of the round, where the moss begins, closer than anywhere, and that is how one sees where the way goes (the lead, 2027-01-02). */
const DIM = { from: [-152, -171], to: [-262, -143], wide: 5.4, each: 2.6, seen: 120 } as const
const edges: { x: number; z: number; own: number }[] = []
function alongTheWood(): typeof edges {
  if (edges.length) return edges
  const near = (x: number, z: number): number => ROUND.points.reduce((m, p, i, all) => (Math.hypot(p[0] - x, p[2] - z) < Math.hypot(all[m]![0] - x, all[m]![2] - z) ? i : m), 0)
  let gone = 0, own = 5000
  for (let i = near(...DIM.from); i < near(...DIM.to); i++) {
    const [a, b] = [ROUND.points[i]!, ROUND.points[i + 1]!], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
    for (; gone < l; gone += DIM.each) for (const k of [-1, 1]) {
      own += 11
      const u = (gone + (dice(own + 8) - 0.5) * DIM.each) / l, out = (k * (DIM.wide + (dice(own + 9) - 0.3) * 1.5)) / l
      if (dice(own + 10) < 0.8) edges.push({ x: a[0] + (b[0] - a[0]) * u - (b[2] - a[2]) * out, z: a[2] + (b[2] - a[2]) * u + (b[0] - a[0]) * out, own })
    }
    gone -= l
  }
  return edges
}
function wormsInTheWood(sink: Sink, s: State, w: World, shot: Shot): void {
  const [x, , z] = s.ride.at, much = smooth(((s.night ?? 0) - 0.3) / 0.4)
  if (!much || Math.hypot(x - (DIM.from[0] + DIM.to[0]) / 2, z - (DIM.from[1] + DIM.to[1]) / 2) > DIM.seen + 60) return
  for (const e of alongTheWood()) if (Math.hypot(e.x - x, e.z - z) < DIM.seen) worm(sink, s, w, shot, e.x, e.z, much, e.own, 2.2)
}

export function lanterns(site: Site): void {
  // Where old snow lies they stand on that, sunk in a little: on the ground below it one of them had only its cap over it, which hung in the air.
  const on = pathOver(site.land), home = STAND.length, at: V3[] = STAND.map(({ x, z, size, stone }) => [x, Math.max(site.land(x, z), on(x, z) - 0.12) + (stone ? STONE[1] * 1.3 * size : 0), z])
  /** The wick of each: it leans as its lantern does. */
  const wicks = STAND.map(({ size, shape, yaw, leans: [pitch, roll] }, i) => add(at[i]!, turned([0, 0, 0], yaw, pitch, roll).y, (WICK[shape] + 0.02) * size))
  for (const [i, { x, z, size, shape, yaw, leans, tint, stone }] of STAND.entries()) {
    site.put(LANTERNS[shape]!, x, z, { size, yaw, tilt: leans, tint: [tint, tint, tint], y: at[i]![1], abs: true })
    if (stone) site.draw((s) => rock(s, turned([x + 0.1, at[i]![1] - STONE[1] * 0.93, z], yaw + 1, leans[0], leans[1]), STONE, 77, { net: [18, 9], stuff: ALP.rock, root: 1 }), { solid: true, floor: 'stone', seen: 300 })
    // The others on a bit of level earth, or in a dent of the snow, into which they have sunk as they lean: on a slope half of a foot had stood in the air.
    else { const snow = on(x, z) > site.land(x, z) + 0.15; site.draw((s) => footing(s, snow ? on : site.land, [x, at[i]![1] + 0.04, z], 0.92 * size, i, { snow }), { seen: 200, flat: true }) }
  }
  const lights = (s: State): Cone[] => {
    const [x, , z] = s.ride.at, as = 1 - flameAt(told(s).hour ?? 0)
    return as ? at.flatMap((o, i) => { const k = burns(s, i) * as; return k > 0.02 && Math.hypot(o[0] - x, o[2] - z) < 95 ? [shines(o, k)] : [] }) : []
  }
  const lamps = (s: State): Lamp[] => STAND.flatMap(({ size, yaw }, i) => { const k = burns(s, i) * flameAt(told(s).hour ?? 0); return k > 0.02 ? [flameOf(wicks[i]!, size, k, yaw)] : [] })
  const actor: Actor<{ home: V3 | null }> = {
    id: 'alp.lanterns', at: [60, 0, -100], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({ home: null }),
    step(me, _s, w) { me.home ??= gathersAt(w).at },
    lights: (me, s) => { const all = lights(s), k = burns(s, home) * (1 - flameAt(told(s).hour ?? 0)); return me.home && k > 0.02 ? [...all, shines(me.home, k * 1.1)] : all },
    lamps: (me, s) => { const all = lamps(s), k = burns(s, home) * flameAt(told(s).hour ?? 0); return me.home && k > 0.02 ? [...all, flameOf(add(me.home, [0, WICK[0] + 0.02, 0]), 1, k * 1.1, HOME_YAW)] : all },
    draw(me, sink, s, shot, w) {
      wormsInTheWood(sink, s, w, shot)
      if (burns(s, 0) < 0.02 && !lit(s)) return
      const all = me.home ? [...at, me.home] : at, flames = me.home ? [...wicks, add(me.home, [0, WICK[0] + 0.02, 0])] : wicks
      const night = smooth(((s.night ?? 0) - 0.12) / 0.4)
      all.forEach((o, i) => {
        const k = burns(s, i)
        if (k <= 0.02) return
        const far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]), own = STAND[i]?.size ?? 1
        // Where the lantern is not in the picture because he stands behind it, its flame is not either: it had hung in the air by itself (2027-01-01).
        if (inHisWay(turned(o, 0, 0, 0), [0, HALF[1] * own, 0], [HALF[0] * own, HALF[1] * own, HALF[2] * own], shot, 'lure')) return
        const size = own * (1 + Math.max(0, far - 30) * (lit(s) ? 0.04 - 0.025 * night : 0.01))
        flame(sink, flames[i]!, size, k * (1 - 0.33 * night * smooth((far - 25) / 95)), s.tick / 60, i, far)
      })
      worms(sink, s, all, w, shot)
    },
  }
  site.actor(actor)
}
/** In the red of the evening: a pool from above. It lies deeper than its foot, for most of them stand on a slope: a metre and a half below the middle of a pool there is no light at all (draw/cones.ts), and that had been a straight line across
 * the snow and his cheese. On the level it is eleven metres wide. */
const DEEP = 3.5
const shines = (o: V3, k: number): Cone => ({ at: [o[0], o[1] - DEEP, o[2]], r: 16, high: 5.5 + DEEP, hue: [3.5 * k, 2 * k, 0.77 * k], air: 0.06 })
/** At night: the middle of the flame over its wick, and the tin it burns in, as `lantern` makes it: its brim is a good half as far out as it is over the flame, and its font keeps the ground right round it dark. */
const flameOf = ([x, y, z]: V3, size: number, k: number, yaw: number): Lamp => ({ at: [x, y + 0.36 * size, z], much: BRIGHT * k, tin: { turn: 0.4 - yaw, over: 1.05, under: 1.25 } })
const BRIGHT = 8.5, HOME_YAW = 0.5
/** One that somebody has set down where no place stands for it: all of it, and its flame. */
export const standing = (sink: Sink, at: V3, yaw: number): void => stamp(sink, whole(), turned(at, yaw, 0, 0))
export const burning = (sink: Sink, at: V3, k: number, t: number): void => flame(sink, add(at, [0, WICK[0] + 0.02, 0]), 1, k, t, 3)
const kept: Sink[] = []
function whole(): Sink { if (!kept[0]) lantern(0, false)((kept[0] = new Sink())); return kept[0]! }
/** The one at home, where the yard has none of its own. */
export function homeLantern(site: Site, x: number, z: number): void {
  site.put(LANTERNS[0]!, x, z, { yaw: HOME_YAW })
  site.spot('feast', x, z, -Math.PI / 2)
}
