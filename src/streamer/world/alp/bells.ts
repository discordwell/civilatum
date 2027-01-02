import { add, atIn, ball, cross, FLOATS, hex, mix3, mul, Sink, smooth, stamp, sub, tube, turned, unit, type Frame, type RGB, type Ring, type V3 } from '../../deadwatch/ending/mesh'
import { hides } from '../draw/way'
import { soft } from '../fx/memory'
import { lastSaid, say } from '../ride/moments'
import type { Actor, Many, Prop, Shot, Site, State, World } from '../types'
import { lightAt } from './hours'
import { rang, told, wireFree } from './now'
import { ALP } from './stuff'

// The twelve brass bells of the alp, and the great one on the needle. Each hangs on top of something that takes balance to get up; whoever comes by near enough rings it. Every bell is a note of one chord.
//
//   bell(site, { id: 'garden', at: [150, 44, 96], note: 4 })      its crown, where it hangs from; `yaw` the way its yoke lies
//
// It brings its yoke along and wants something under both ends of that: a fork, two posts, a beam. Once it has rung it has a red ribbon. What comes of it is the game's affair (games/alp/); whoever wants to know whether one has rung asks now.ts, and for
// the ring that runs through grass and flowers there is `rings`.

export interface Bell {
  /** One for each: hut, yard, garden, hens, edge, fall, mill, tree, hives, wood, greg, cairn; and `great`. */
  id: string
  /** Where it hangs from. */
  at: V3
  /** Which note of the chord, 0 the deepest to 11. */
  note: number
  /** How high it is, in metres (default 2.2, as a cow's). */
  size?: number
  /** The way its yoke lies; it swings across that. */
  yaw?: number
  /** It hangs on somebody who moves: where it is now, and which way he looks. Then it hangs from his strap and has no yoke. */
  on?(s: State): { at: V3; yaw: number } | null
  /** It has been out in every rain for years: dark bronze, bright only where it strikes, rubs and hangs. */
  rained?: true
  /** One rings it from somewhere else: the strap on an ox's neck, when the bell is under his throat. By folk/greg.ts. Null: from right under it, just now. */
  by?(s: State): V3 | null
}
/** `rang`: the tick at which it rang last, 0 never; whether he is beside it still: it rings once for each time he comes; how it swings, in radians, and how fast; the same of its clapper; and since when it has its ribbon. */
export interface BellMe { rang: number; near: boolean; swing: number; v: number; clap: number; clapV: number; tied: number; /** And how: to which end of its yoke, and which way it blows. */ tie?: Tied; /** Where it hangs now, if it hangs on somebody (Bell.on). */ hangs?: { at: V3; yaw: number } | null }
export interface BellActor extends Actor<BellMe> { bell: Bell }

/** The twelve, from the deepest note to the highest. */
export const TWELVE = ['yard', 'garden', 'hens', 'mill', 'edge', 'fall', 'tree', 'hives', 'wood', 'greg', 'cairn', 'hut'] as const
export const GREAT = 'great'
export const BELLS = 'bell.'
/** So near he rings it, besides its own size; and whoever is right under it stretches so far. The one on the ridge had hung half a metre over his helmet, and he had stood under it for good (whole.check, 2026-12-31). */
const REACH = 2.6, STRETCH = 1.3

// ---- the bells of a world

const lists = new WeakMap<World, readonly BellActor[]>()
/** Every bell that hangs, the great one too. */
export function bellsOf(w: World): readonly BellActor[] {
  let all = lists.get(w)
  if (!all) lists.set(w, (all = w.actors.filter((a): a is BellActor => 'bell' in a)))
  return all
}
export const bellMe = (s: State, id: string): BellMe | undefined => s.cast[BELLS + id] as BellMe | undefined
/** Where it hangs now, and the middle of its body. */
export const crownOf = (s: State, { at, on }: Bell): V3 => on?.(s)?.at ?? at
export const middleOf = (s: State, b: Bell): V3 => add(crownOf(s, b), [0, -0.6 * sizeOf(b), 0])
/** The way its yoke lies. */
const yawOf = (b: Bell): number => b.yaw ?? (seedOf(b.id) % 7) * 0.45
const sizeOf = (b: Bell): number => b.size ?? 2.2

/** A ring that runs through grass and flowers, from below a bell that has just rung: where, since which tick, and how far it reaches, in metres. The last four of the last eight seconds. */
export interface Ringing { at: V3; tick: number; far: number }
export const RUNS = 16
export const rings = (s: State): Ringing[] => s.moments.filter((m) => m.kind === 'bell' && s.tick - m.tick < 480).slice(-4).map((m) => ({ at: m.at, tick: m.tick, far: m.what === GREAT ? 400 : 70 }))

/** The wind strikes it, or another bell answers: it sounds, and nobody has rung it. */
export function strikes(s: State, b: Bell, hard: number, kind: 'bell-wind' | 'bell-answers'): void {
  const me = bellMe(s, b.id)
  if (me) me.v += hard * 4.2
  say(s, kind, 1, middleOf(s, b), b.note, b.id)
}

// ---- how it is made

const BRASS: RGB = [0.7, 0.51, 0.2], /** By how blue it is, for how red, the painter knows it (draw/alp/look.ts, `old_`). */ BRONZE: RGB = [0.44, 0.32, 0.24], WORN: RGB = [0.8, 0.65, 0.33], /** The same on dark bronze: more red in it. */ RUBBED: RGB = [0.74, 0.52, 0.22], DARK: RGB = [0.36, 0.26, 0.12], IRON = hex(0x3a3430), LARCH: RGB = [0.5, 0.42, 0.34], LEATHER: RGB = [0.3, 0.17, 0.09], RED: RGB = [0.66, 0.09, 0.11]

/** Cast, for a bell one metre high, from the crown down: how far, how wide. Shoulder, two beads round the waist, one more over the lip; and the lip, thick and rubbed bright, where the clapper strikes. */
const OUTSIDE: readonly (readonly [y: number, r: number, c?: RGB])[] = [
  [0, 0.02], [0.012, 0.13], [0.035, 0.215], [0.075, 0.28], [0.125, 0.322], [0.18, 0.344], [0.225, 0.352], [0.238, 0.369], [0.258, 0.372], [0.272, 0.356], [0.28, 0.368], [0.293, 0.369], [0.303, 0.357, DARK], [0.315, 0.358, BRASS],
  [0.42, 0.372], [0.54, 0.39], [0.65, 0.413], [0.71, 0.431, DARK], [0.72, 0.449, BRASS], [0.742, 0.455], [0.757, 0.446, DARK], [0.77, 0.45, BRASS], [0.84, 0.482], [0.9, 0.517, WORN], [0.945, 0.547], [0.975, 0.562], [0.992, 0.56], [1, 0.545],
]
const INSIDE: readonly (readonly [y: number, r: number])[] = [[1, 0.545], [0.985, 0.515], [0.93, 0.48], [0.82, 0.425], [0.6, 0.365], [0.35, 0.33], [0.2, 0.3], [0.12, 0.2], [0.1, 0.02]]
const UP: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
const level = (y: number, r: number, c?: RGB): Ring => ({ o: [0, -y, 0], x: [1, 0, 0], z: [0, 0, 1], rx: r, rz: r, c })
/** The radius of its waist at a height. */
const waist = (y: number): number => { const i = OUTSIDE.findIndex((p) => p[0] >= y), [a, b] = [OUTSIDE[i - 1]!, OUTSIDE[i]!]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0] || 1) }
/** A small raised lump on it, `a` round and `y` down. */
const boss = (s: Sink, a: number, y: number, r: number, thick = 0.5, c = BRASS): void => {
  const f = turned([0, 0, 0], a), k = waist(y)
  ball(s, { o: add([f.x[0] * k, -y, f.x[2] * k], f.x, -0.004), x: f.x, y: [0, 1, 0], z: f.z }, [r * thick, r, r], c, ALP.brass, 8)
}
/** No two have the same thing round their waist: whoever cast them had a year for each. */
const ROUND: readonly ((s: Sink) => void)[] = [
  // Flowers of six petals.
  (s) => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; boss(s, a, 0.5, 0.02); for (let k = 0; k < 6; k++) { const b = (k * Math.PI) / 3; boss(s, a + (Math.cos(b) * 0.042) / 0.38, 0.5 + Math.sin(b) * 0.042, 0.021, 0.35) } } },
  // A tendril with berries.
  (s) => {
    const at = (a: number): V3 => { const y = 0.5 + 0.055 * Math.sin(a * 7), k = waist(y) + 0.002, f = turned([0, 0, 0], a); return [f.x[0] * k, -y, f.x[2] * k] }
    const all = Array.from({ length: 113 }, (_, i) => at((i / 112) * Math.PI * 2))
    tube(s, all.map((o, i) => { const t = unit(sub(all[(i + 1) % 112]!, all[(i + 111) % 112]!)), x = unit([o[0], 0, o[2]]); return { o, x, z: cross(x, t), rx: 0.008, rz: 0.009 } }), { c: BRASS, stuff: ALP.brass, segs: 6, caps: false })
    for (let i = 0; i < 14; i++) boss(s, ((i + 0.5) / 14) * Math.PI * 2, 0.5 + (i % 2 ? 0.02 : -0.02), 0.017, 0.7)
  },
  // Small stars, two rows of them.
  (s) => { for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { const a = ((i + row / 2) * Math.PI) / 6, b = (k * Math.PI) / 2, y = 0.44 + row * 0.13; boss(s, a + (Math.cos(b) * 0.018) / 0.38, y + Math.sin(b) * 0.018, 0.013, 0.4) } },
  // Three beads more, and nothing.
  (s) => { for (const y of [0.44, 0.5, 0.56]) tube(s, [level(y - 0.01, waist(y - 0.01)), level(y - 0.006, waist(y) + 0.011), level(y + 0.006, waist(y) + 0.011), level(y + 0.01, waist(y + 0.01))], { c: BRASS, stuff: ALP.brass, segs: 48, caps: false }) },
]
type Near = 0 | 1 | 2
const bodies = new Map<string, Sink>()
/** What stands out of it, and so is rubbed bright whatever the weather does: the beads, and the lip with what flares above it. */
const STANDS_OUT = (y: number): boolean => (y > 0.23 && y < 0.3) || (y > 0.715 && y < 0.75) || y > 0.95
/** Cast by the same hand, and then out in the rain. Flowers and stars on it are as dark as it is. */
function rained(s: Sink): void {
  for (let i = 0; i < s.n; i += FLOATS) { const d = s.data, y = -d[i + 1]!, inside = Math.abs(d[i + 6]! - DARK[0]) < 1e-3 && y > 0.01, c = y < 0.01 || (STANDS_OUT(y) && !inside) ? RUBBED : inside ? mul(BRONZE, 0.62) : BRONZE; d[i + 6] = c[0]; d[i + 7] = c[1]; d[i + 8] = c[2] }
}
/** The brass, one metre high, its crown in the origin; how near one is says how round it is. */
function body(round: number, near: Near, old = false): Sink {
  const key = `${round} ${near} ${old}`
  let s = bodies.get(key)
  if (s) return s
  bodies.set(key, (s = new Sink()))
  const segs = [44, 22, 10][near]!, some = near === 2 ? OUTSIDE.filter((_, i) => [1, 4, 6, 15, 20, 25, 27].includes(i)) : OUTSIDE
  tube(s, some.map(([y, r, c]) => level(y, r, c)), { c: BRASS, stuff: ALP.brass, segs, caps: false })
  tube(s, INSIDE.filter((_, i) => near < 2 || i % 3 === 0 || i === 8).map(([y, r]) => level(y, r)), { c: DARK, stuff: ALP.brass, segs, caps: false })
  if (near) { if (old) rained(s); return s }
  ROUND[round % ROUND.length]!(s)
  // The loop it hangs from.
  const loop = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * 0.1, -0.02 + Math.sin(a) * 0.14, 0] as V3 })
  tube(s, loop.map((o, i) => { const t = unit(sub(loop[Math.min(12, i + 1)]!, loop[Math.max(0, i - 1)]!)), x: V3 = [0, 0, 1]; return { o, x, z: cross(x, t), rx: 0.038, rz: 0.026 } }), { c: BRASS, stuff: ALP.brass, segs: 10 })
  if (old) rained(s)
  return s
}

const small = new Map<boolean, Sink>()
/** A little one, one metre high, its crown in the origin: cast and rubbed bright, or as dull as if nobody had ever rung it. With its clapper, and with a loop to hang it on a hook. places/rocks/cable.ts */
export function littleBell(dull: boolean): Sink {
  let s = small.get(dull)
  if (s) return s
  small.set(dull, (s = new Sink()))
  const [c, stuff] = dull ? [[0.36, 0.33, 0.3] as RGB, ALP.iron] : [BRASS, ALP.brass], tint = (k?: RGB): RGB | undefined => (dull ? k && [k[0] * 0.5, k[1] * 0.56, k[2] * 0.8] : k)
  tube(s, OUTSIDE.filter((_, i) => [1, 3, 5, 9, 15, 17, 20, 23, 25, 27, 28].includes(i)).map(([y, r, k]) => level(y, r, tint(k))), { c, stuff, segs: 20, caps: false })
  tube(s, INSIDE.filter((_, i) => i % 2 === 0).map(([y, r]) => level(y, r)), { c: dull ? [0.06, 0.05, 0.05] : DARK, stuff, segs: 20, caps: false })
  const loop = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.1, -0.02 + Math.sin(a) * 0.16, 0] as V3 })
  tube(s, loop.map((o, i) => { const t = unit(sub(loop[Math.min(8, i + 1)]!, loop[Math.max(0, i - 1)]!)), x: V3 = [0, 0, 1]; return { o, x, z: cross(x, t), rx: 0.034, rz: 0.028 } }), { c, stuff, segs: 7 })
  ball(s, { ...UP, o: [0, -0.98, 0] }, [0.11, 0.13, 0.11], IRON, ALP.iron, 8)
  return s
}

let hung: Sink | null = null
/** The yoke, for a bell one metre high: a piece of larch as somebody has hewn it, higher in the middle, round at both ends where it lies; two irons that go round it and hold the crown. It lies along x. */
function yoke(): Sink {
  if (hung) return hung
  const s = (hung = new Sink())
  const at = [-0.62, -0.6, -0.5, -0.36, -0.2, 0, 0.2, 0.36, 0.5, 0.6, 0.62], high = [0.05, 0.062, 0.075, 0.12, 0.15, 0.162, 0.15, 0.12, 0.075, 0.062, 0.05]
  tube(s, at.map((x, i): Ring => ({ o: [x, 0.12 + high[i]! * 0.42, 0.006 * Math.sin(i * 2.3)], x: [0, 1, 0], z: [0, 0, 1], rx: high[i]!, rz: 0.085 + 0.008 * Math.sin(i * 1.7) })), { c: LARCH, stuff: ALP.beam, segs: 16, square: 4 })
  for (const x of [-0.15, 0.15]) {
    const band: V3[] = [[x * 0.55, -0.02, 0.05], [x * 0.8, 0.02, 0.1], [x, 0.12, 0.104], [x, 0.28, 0.104], [x, 0.342, 0.07], [x, 0.35, 0], [x, 0.342, -0.07], [x, 0.28, -0.104], [x, 0.12, -0.104], [x * 0.8, 0.02, -0.1], [x * 0.55, -0.02, -0.05]]
    tube(s, band.map((o, i) => { const t = unit(sub(band[Math.min(10, i + 1)]!, band[Math.max(0, i - 1)]!)), wide: V3 = [1, 0, 0]; return { o, x: wide, z: cross(wide, t), rx: 0.024, rz: 0.009 } }), { c: IRON, stuff: ALP.iron, segs: 8, square: 5 })
  }
  // What it turns on.
  for (const x of [-1, 1]) tube(s, [[0.58, 0.028], [0.74, 0.028], [0.745, 0.016]].map(([a, r]) => ({ o: [x * a!, 0.11, 0] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: r!, rz: r! })), { c: IRON, stuff: ALP.iron, segs: 8 })
  return s
}

/** Its brass, its clapper and its yoke are one thing under this number (Prop.one). */
const ONE = 1
/** One that hangs on a yoke of its own is copies, brass and wood: then the painter gives it what it is made of (draw/alp/look.ts). What is drawn anew in every picture is one colour to it, and the first bell there is had looked like
 * chocolate (the lead, 2027-01-01). */
const cast = (old: boolean): readonly Prop[] => ROUND.map((_, i) => ({ id: `alp.bell.${old ? 'rained.' : ''}${i}`, draw: (s) => stamp(s, body(i, 0, old), UP), plain: 14, between: { upto: 45, draw: (s) => stamp(s, body(i, 1, old), UP) }, far: (s) => stamp(s, body(i, 2, old), UP), seen: 480, lures: true, one: ONE }))
const CAST = cast(false), RAINED = cast(true)
/** It stays as long as its bell stays: asked by itself it had gone from before him a fifth of a second after the ring on the cairn, and the bell hung in the air (2027-01-01). */
const YOKE: Prop = { id: 'alp.bell.yoke', draw: (s) => stamp(s, yoke(), UP), seen: 130, lures: true, one: ONE, within: { mid: [0, -0.46, 0], half: [0.56, 0.57, 0.56] } }
/** What strikes it, on its strap, for a bell one metre high. Copies as well: what goes from before him goes with all of itself, or the clapper hangs there alone. So the two are one thing for whoever asks, and it is as good as the brass round it: by itself it is too small to hide him. */
const CLAPPER: Prop = { id: 'alp.bell.clapper', draw: (s) => clapper(s, UP, 1), seen: 130, lures: true, one: ONE, within: { mid: [0, -0.29, 0], half: [0.56, 0.57, 0.56] } }
/** Where the three of them are when it has swung so far, and its clapper. On somebody's strap or twig it has no yoke. */
function lies(b: Bell, { swing, clap, hangs }: BellMe, [brass, wood, iron]: readonly [Float32Array, Float32Array, Float32Array], who: Int32Array): readonly Many[] {
  const size = sizeOf(b), at = hangs?.at ?? b.at, yaw = hangs?.yaw ?? yawOf(b), f = turned(at, yaw, swing), to = (at: Float32Array, { x, y, z }: Frame, o: V3): void => at.set([...o, ...mul(x, size), ...mul(y, size), ...mul(z, size)])
  to(brass, f, add(at, f.y, -0.03 * size))
  to(wood, f, at)
  to(iron, turned(at, yaw, swing + clap), add(at, f.y, -0.17 * size))
  return [{ prop: (b.rained ? RAINED : CAST)[seedOf(b.id) % CAST.length]!, at: brass, n: 1, who }, ...(b.on ? [] : [{ prop: YOKE, at: wood, n: 1, who }]), { prop: CLAPPER, at: iron, n: 1, who }]
}

function clapper(s: Sink, c: Frame, size: number): void {
  const rod = (y: number, r: number): Ring => ({ o: add(c.o, c.y, -y * size), x: c.x, z: c.z, rx: r * size, rz: r * size })
  tube(s, [rod(0, 0.016), rod(0.62, 0.02)], { c: LEATHER, stuff: ALP.iron, segs: 7 })
  tube(s, [rod(0.6, 0.02), rod(0.68, 0.05), rod(0.76, 0.075), rod(0.83, 0.07), rod(0.88, 0.03), rod(0.95, 0.022)], { c: IRON, stuff: ALP.iron, segs: 12 })
}

// ---- the ribbon

const WIND: V3 = unit([0.9, 0, -0.35])
/** Which end of its yoke the ribbon is tied to, the one that is farther from him, and which way it blows: away from him, and with the wind a little. As he stands when it is tied; then it stays so. On a strap it is tied to the front of that. Under each end of a yoke stands
 * something, and mostly it leans: so the knot sits on the side of it to which the ribbon blows, and it blows a little more that way than it would, or it had gone through the post. */
interface Tied { end: 1 | -1; blows: readonly [x: number, z: number] }
/** To which side of its yoke that goes. */
const sideOf = (yaw: number, [x, , z]: V3): 1 | -1 => (Math.sin(yaw) * x + Math.cos(yaw) * z < 0 ? -1 : 1)
/** So far beside the yoke the knot sits, in metres. */
const BESIDE = 0.42
function ties(s: State, b: Bell): Tied {
  const o = crownOf(s, b), yaw = b.on?.(s)?.yaw ?? yawOf(b), him = s.fall?.him.at ?? s.ride.at, x = o[0] - him[0], z = o[2] - him[2], far = Math.hypot(x, z) || 1, near = far < 14 ? 1.5 : 0
  const go = unit([WIND[0] * 0.5 + (x / far) * near, 0, WIND[2] * 0.5 + (z / far) * near]), along = Math.cos(yaw) * go[0] - Math.sin(yaw) * go[2], k = (b.on ? 0 : 1.3) * sideOf(yaw, go), way = unit([go[0] + Math.sin(yaw) * k, 0, go[2] + Math.cos(yaw) * k])
  return { end: along < 0 ? -1 : 1, blows: [way[0], way[2]] }
}
/** So long and so wide are its two tails, in metres: 0.8 and 0.65 of a wheel, and a tenth of one. In so many pieces, so that it bends; from afar in fewer. */
const TAILS = [[1.6, 0.2], [1.3, 0.18]] as const, PIECES = [26, 9] as const
/** About where its ribbon flies, for whoever looks for a place from which nothing is before his face. */
export function tailOf(s: State, b: Bell): V3 {
  const o = crownOf(s, b), yaw = b.on?.(s)?.yaw ?? yawOf(b), { end, blows } = bellMe(s, b.id)?.tie ?? ties(s, b), size = sizeOf(b), k = 0.52 * end * size, q = BESIDE * sideOf(yaw, [blows[0], 0, blows[1]])
  return add([o[0] + Math.cos(yaw) * k + Math.sin(yaw) * q, o[1] - 0.5, o[2] - Math.sin(yaw) * k + Math.cos(yaw) * q], [blows[0], 0, blows[1]], 0.55)
}
/** Cloth: two tails from a knot with two loops. Each hangs down and is lifted the more the farther from the knot it is, and the wind runs through it in waves from the knot to its end; it turns about its own length as it flies. Every corner has the light of the bend it lies in: of
 * eleven flat pieces with one light each it had looked like a board (two art directors, 2027-01-01). */
function ribbon(sink: Sink, knot: V3, [wx, wz]: Tied['blows'], size: number, t: number, seed: number, grown: number, moves: number, near: boolean): void {
  const gust = 0.5 + 0.3 * Math.sin(t * 0.63 + seed) + 0.2 * Math.sin(t * 1.7 + seed * 2.1), wind: V3 = [wx, 0, wz], side: V3 = [-wz, 0, wx], n = PIECES[near ? 0 : 1]!
  const both = (a: V3, b: V3, c: V3, d: V3, na: V3, nc: V3): void => {
    sink.room(12)
    for (const k of [1, -1]) for (const [p, m] of k > 0 ? [[a, na], [b, na], [d, nc], [a, na], [d, nc], [c, nc]] as const : [[a, na], [d, nc], [b, na], [a, na], [c, nc], [d, nc]] as const) sink.corner(p[0], p[1], p[2], m[0] * k, m[1] * k, m[2] * k, RED, ALP.wool)
  }
  /** A band along a line, so wide at each of its points, turned about it by so much. */
  const band = (line: readonly V3[], wide: (u: number) => number, turn: (u: number) => number, across: V3, notch = 0): void => {
    let was: { a: V3; b: V3; m: V3 } | null = null
    for (const [i, o] of line.entries()) {
      const u = i / (line.length - 1), go = unit(sub(line[Math.min(line.length - 1, i + 1)]!, line[Math.max(0, i - 1)]!)), flat = unit(cross(go, across)), c = Math.cos(turn(u)), q = Math.sin(turn(u)), x = add(mul(across, c), flat, q), m = add(mul(flat, c), across, -q), half = wide(u) / 2
      const now = { a: add(o, x, half), b: add(o, x, -half), m }
      if (was && (!notch || i < line.length - 1)) both(was.a, was.b, now.a, now.b, was.m, now.m)
      // The end is cut like a swallow's tail.
      else if (was) { const mid = add(o, go, -notch); both(was.a, mix3(was.a, was.b, 0.5), now.a, mid, was.m, now.m); both(mix3(was.a, was.b, 0.5), was.b, mid, now.b, was.m, now.m) }
      was = now
    }
  }
  for (const [tail, [long, wide]] of TAILS.entries()) {
    const line: V3[] = [knot], step = (long * size * grown) / n
    for (let i = 1; i <= n; i++) {
      const u = i / n, wave = u * 7.2 - t * (5.4 + tail * 0.7) + seed + tail * 2.1, lift = 0.16 + (0.5 + 0.75 * gust) * u ** 0.7 + 0.5 * u * Math.sin(wave) * (0.5 + gust) + moves * 0.4 * u, aside = (tail ? -0.16 : 0.13) + 0.34 * u * Math.sin(wave * 0.63 + 1.3)
      line.push(add(line[i - 1]!, unit([wind[0] * Math.sin(lift) + side[0] * aside, -Math.cos(lift), wind[2] * Math.sin(lift) + side[2] * aside]), step))
    }
    // Gathered where it comes out of the knot.
    band(line, (u) => wide * size * (0.45 + 0.55 * smooth(Math.min(1, u * 7))), (u) => 0.42 * Math.sin(u * 4.4 - t * 2.3 + seed * 1.3 + tail * 1.7) * u + (tail ? -0.35 : 0.3), side, step * 1.4)
  }
  // The knot, and its two loops of the same cloth.
  ball(sink, { ...UP, o: knot }, [0.065 * size, 0.06 * size, 0.065 * size], RED, ALP.wool, 9)
  for (const k of [-1, 1]) band(Array.from({ length: near ? 15 : 7 }, (_, i): V3 => { const a = (i / (near ? 14 : 6)) * Math.PI * 2, out = 0.13 * size * (1 - Math.cos(a)), up = 0.07 * size * Math.sin(a) - 0.25 * out; return add(add(knot, side, k * out), [0, 1, 0], up) }), (u) => wide0 * size * (0.5 + 0.5 * Math.sin(Math.PI * u)), () => 0, wind)
}
const wide0 = 0.13

// ---- it hangs

/** Seconds from the ring until somebody has tied it: the wind takes it over to him, and he has to have laughed before that. */
const TIES = 2
const seedOf = (id: string): number => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)

/** Light on brass, soft and without an edge (fx/memory.ts, `shine`); above white, so that it runs over a little on the film. */
const SHINE: RGB = [3.6, 2.35, 0.8]
/**
 * One that has not rung is half as bright again as what is round it, and that breathes, a breath in four seconds: one finds it from a hundred metres and farther. Stars with four points had been stuck on all of them (two art directors, 2027-01-01).
 * How large the light is, for each metre one is away from it; and how much of it there is right before one, where one sees the bell itself, and from so many metres on. In the middle of each breath its shoulder catches the sun, as large as `sun` says and as hot as
 * `hot`: that is what calls. With more light on all of it the whole bell had gone to cream, as if there were a lamp in it (a stranger, 2027-01-02).
 */
const BREATHES = { seconds: 4, far: 0.026, near: 0.06, most: 0.18, from: 12, upto: 75, sun: 0.0115, hot: [18, 12, 4.6] } as const
function breathes(b: Bell, s: State, o: V3, size: number, far: number, eye: V3): void {
  const night = s.night ?? 0, said = lastSaid(s, 'bell-answers', b.id), since = said ? (s.tick - said.tick) / 60 : ANSWERS
  // One that answers from the other side of the clouds lights up, by night too: one sees which it was.
  const answers = since < ANSWERS ? Math.min(1, since * 6) * smooth((ANSWERS - since) / 1.2) : 0
  const calls = rang(s, b.id) || (b.id === GREAT && !wireFree(s)) ? 0 : Math.max(0, 1 - 2 * night)
  if (!answers && !calls) return
  const u = 0.5 - 0.5 * Math.cos((s.tick / 60 / BREATHES.seconds + seedOf(b.id) * 0.37) * 2 * Math.PI), much = BREATHES.near + (BREATHES.most - BREATHES.near) * smooth((far - BREATHES.from) / (BREATHES.upto - BREATHES.from))
  // (On the shoulder that is turned to the sun.)
  const d = unit(sub(eye, o)), share = (much - BREATHES.near) / (BREATHES.most - BREATHES.near), sun = lightAt((s.game as { hour?: number } | null)?.hour ?? 0).light.sun!, k = (sun[2] * d[0] - sun[0] * d[2] < 0 ? -0.24 : 0.24) * size
  soft({ at: add([o[0], o[1] - 0.5 * size, o[2]], d, 0.6 * size), size: Math.max(1.25 * size, far * BREATHES.far) * (1 + 0.6 * answers), tint: SHINE, thick: Math.max(much * (0.15 + 0.85 * u) * calls, 0.85 * answers), odd: 0, kind: 'shine' })
  soft({ at: add([o[0] - d[2] * k, o[1] - 0.26 * size, o[2] + d[0] * k], d, 0.62 * size), size: Math.max(0.42 * size, far * BREATHES.sun), tint: BREATHES.hot, thick: 0.95 * Math.max(share * u * u * calls, answers), odd: 0, kind: 'shine' })
}
/** So many seconds it lights up when it answers. */
const ANSWERS = 1.5
/**
 * And as it swings a light runs across it from one side to the other, on the curve that looks at us, in the third of a second in which it goes through its middle. On something cast round it is a streak along its profile, `at` so many heights, each so wide, shares of its own height:
 * as one round spot it had been a lamp on the bell. `much`: how strong each is; `from`: how quick a swing it begins with, and where it is all there.
 */
const RUNS_OVER = { at: [0.34, 0.47, 0.6, 0.73, 0.86], wide: 0.17, much: 0.26, from: 0.35, all: 2 } as const
function runsOver(me: BellMe, s: State, { o, y }: Frame, size: number, eye: V3): void {
  const quick = smooth((Math.abs(me.v) - RUNS_OVER.from) / (RUNS_OVER.all - RUNS_OVER.from))
  if (quick <= 0) return
  // How far on its way from one side to the other it is, by where it swings just now and how far it swings at all.
  const u = Math.max(-1, Math.min(1, me.swing / Math.max(0.04, Math.hypot(me.swing, me.v / Math.sqrt((70 * 2.2) / size)))))
  const d = unit([eye[0] - o[0], 0, eye[2] - o[2]]), side: V3 = [-d[2], 0, d[0]], a = u * 1.25, out = add(mul(d, Math.cos(a)), side, Math.sin(a))
  for (const h of RUNS_OVER.at) soft({ at: add(add(o, y, -h * size), out, waist(h) * size * 1.02), size: RUNS_OVER.wide * size, tint: SHINE, thick: RUNS_OVER.much * quick * Math.cos(a) * (1 - (s.night ?? 0) * 0.75), odd: 0, kind: 'shine' })
}

/** Its ribbon would fly before him: on the cairn it had lain across his face for two seconds of the finest picture there is (the lead, 2027-01-01). */
const furled = new Map<string, { is: boolean; tick: number; u: number }>()
/** How much of it is there, 0 to 1: within a quarter of a second it is drawn in to its knot, and out again. */
function crosses(s: State, b: Bell, shot: Shot): number {
  const him = s.fall?.him.at ?? add(s.ride.at, [0, 2, 0]), was = furled.get(b.id), gone = was ? s.tick - was.tick : -1, is = hides(tailOf(s, b), [0.75, 0, 0], [0, 0.9, 0], [0, 0, 0.75], him, shot, 'lives', was?.is)
  const u = gone < 0 || gone > 30 ? (is ? 0 : 1) : Math.max(0, Math.min(1, was!.u + (is ? -gone : gone) / 15))
  furled.set(b.id, { is, tick: s.tick, u })
  return u
}
function hangs(b: Bell, me: BellMe, sink: Sink, s: State, shot: Shot): void {
  const now = b.on?.(s), o = now?.at ?? b.at, yaw = now?.yaw ?? yawOf(b), size = sizeOf(b), far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
  // The yoke lies along x, and all of it turns about that.
  const still = turned(o, yaw), f = turned(o, yaw, me.swing), low: Frame = { ...f, o: add(o, f.y, -0.03 * size) }
  breathes(b, s, low.o, size, far, shot.at)
  if (far < 60 * size) runsOver(me, s, low, size, shot.at)
  if (me.tied) {
    const grown = smooth((s.tick - me.tied) / 60 / 0.5) * smooth(crosses(s, b, shot)), { end, blows } = me.tie ?? ties(s, b)
    if (grown > 0.02) ribbon(sink, b.on ? atIn(low, [0, 0.02 * size, 0.36 * size]) : add(atIn(still, [end * 0.52 * size, -0.03 * size, 0]), still.z, BESIDE * sideOf(yaw, [blows[0], 0, blows[1]])), blows, b.id === GREAT ? 2.6 : size > 3 ? 1.5 : 1, s.tick / 60, seedOf(b.id), grown, me.swing, far < 14 * size)
  }
}

export function bell(site: Site, b: Bell): void {
  const size = sizeOf(b), stiff = (70 * 2.2) / size, three = [new Float32Array(12), new Float32Array(12), new Float32Array(12)] as const, who = Int32Array.of(TWELVE.findIndex((id) => id === b.id) + 1), actor: BellActor = {
    id: BELLS + b.id, at: b.at, bell: b, wakes: 1e4, seen: 480, stays: true,
    begin: () => ({ rang: 0, near: false, swing: 0, v: 0, clap: 0, clapV: 0, tied: 0 }),
    step(me, s) {
      if (b.on) me.hangs = b.on(s)
      const o = middleOf(s, b), r = s.ride, him = s.fall?.him.at ?? add(r.at, [0, 2, 0]), from = b.by?.(s), up = o[1] - him[1]
      const far = from ? Math.hypot(...sub(r.at, from)) : Math.hypot(him[0] - o[0], Math.max(0, Math.abs(up) - (up > 0 ? STRETCH : 0)), him[2] - o[2])
      const reach = REACH + (from ? 0 : size * 0.4) + (told(s).help?.id === b.id ? told(s).help!.more : 0), comes = far < reach && !me.near && (!from || Math.abs(r.v) > 1)
      me.near = far < reach + (me.near ? 0.8 : 0)
      if (comes && (!me.rang || s.tick - me.rang > 45)) {
        me.rang = s.tick
        // It goes the way he came.
        const yaw = b.on?.(s)?.yaw ?? yawOf(b), goes = Math.cos(r.yaw) * Math.sin(yaw) * Math.sign(r.v || 1) - Math.sin(r.yaw) * Math.cos(yaw) * Math.sign(r.v || 1)
        me.v += (goes < 0 ? 1 : -1) * Math.min(7, 4.6 + Math.abs(r.v) * 0.2) * Math.sqrt(2.2 / size)
        say(s, 'bell', rang(s, b.id) ? 3 : 4, o, b.note, b.id)
      }
      if (!me.tied && rang(s, b.id)) Object.assign(me, { tied: me.rang ? me.rang + TIES * 60 : -600, ...(me.rang && { tie: ties(s, b) }) })
      // As a clock's weight: three quarters of a second there and back for a cow's, twice as slow for the great one; and the wind never quite leaves it alone.
      const breeze = 0.012 * Math.sin(s.tick * 0.021 + b.note) * Math.sin(s.tick * 0.0073 + b.note * 2)
      me.v += (-stiff * (me.swing - breeze) - 0.62 * me.v) / 60
      me.swing += me.v / 60
      // The clapper is left behind, and strikes.
      me.clapV += (-stiff * 0.8 * me.clap - 1.1 * me.clapV + stiff * 0.9 * me.swing) / 60
      me.clap = Math.max(-0.42, Math.min(0.42, me.clap + me.clapV / 60))
      if (Math.abs(me.clap) >= 0.42) me.clapV *= -0.4
    },
    draw: (me, sink, s, shot) => hangs(b, me, sink, s, shot),
    // The lens goes round it, and it does not stand before him: in the cellar door it had looked past the bell's lip from a metre away.
    hides: (me) => { const f = turned(add(b.at, [0, -0.5 * size, 0]), yawOf(b), me.swing); return b.on ? [] : [{ shape: 'box', f, half: [0.5 * size, 0.55 * size, 0.5 * size], floor: 'metal' }] },
    copies: (me) => lies(b, me, three, who),
    // Whoever points at it roughly comes to it, once he is up there: from below it would only draw him under it.
    lure(_me, s) {
      const o = middleOf(s, b), y = s.ride.at[1]
      return rang(s, b.id) || o[1] - y > 5.5 || o[1] < y - 1 ? null : [o[0], y, o[2]]
    },
  }
  site.actor(actor)
}
