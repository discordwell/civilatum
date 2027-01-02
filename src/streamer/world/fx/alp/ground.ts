import { add, dice, hex, mix3, mul } from '../../../deadwatch/ending/mesh'
import { PLANT, yardAt } from '../../alp/flora/stands'
import { floraOf } from '../../alp/flora/grows'
import { YARD } from '../../alp/flora/sown'
import { ROOM } from '../../alp/places/yard/stone'
import { brook } from '../../alp/stream'
import { skidOf } from '../../ride/skid'
import type { Moment, RGB, State, V3, World } from '../../types'
import { earth } from '../gives'
import { strawAt } from './hay'
import { bit, BIT, drop, DROP, falls, mark, MARK, soft, SOFT, type Thrown } from './thrown'
import { levelAt, under, type Step } from './way'

// What the ground of the alp gives back. He rolls gently, and there is hardly anything; where the wheel slips, pushes off, brakes or comes down there is more, and each ground has something of its own: dust from a dry path, clots from a wet one, blades and dew from grass, powder from snow, stalks from straw, and from stone two grains and nothing else.

const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
type Next = () => number

/** How hard he works the ground: slipping, pushing off, lying in a bend, and how fast. `out`: to which side it goes, -1 to 1. */
interface Works { skid: number; push: number; bend: number; fast: number; out: number; all: number }
function works(p: Step): Works {
  const v = Math.abs(p.v), fast = clamp((v - 3) / 7), lies = clamp((Math.abs(p.lean) - 0.14) / 0.5)
  const skid = p.skid * clamp(v / 4), push = clamp((Math.abs(p.push) - 2.5) / 6) * clamp(1.4 - v / 6), bend = lies * clamp(v / 7)
  return { skid, push, bend, fast, out: -Math.sign(p.lean) * clamp(bend * 1.3 + 0.2), all: clamp(skid + push + 0.6 * bend, 0, 1.4) }
}

/** What a ground is made of: its dust, how much of that there is, its grains, and how many. */
interface Ground { dust: RGB; much: number; grains: readonly RGB[]; many: number; kind: number; /** So loose that even whoever rolls gently stirs it, 0 to 1. */ loose: number }
const WAX: readonly RGB[] = [hex(0xc8102e), hex(0xa30d26), hex(0xd52a3c)]
const STONES: readonly RGB[] = [[0.56, 0.54, 0.51], [0.42, 0.4, 0.38], [0.68, 0.65, 0.6]]
const WOODY: readonly RGB[] = [[0.62, 0.52, 0.38], [0.5, 0.42, 0.32]]
const SNOWY: readonly RGB[] = [[0.93, 0.96, 1], [0.86, 0.91, 0.98]]
const STRAWS: readonly RGB[] = [[0.56, 0.45, 0.27], [0.47, 0.37, 0.21], [0.64, 0.53, 0.34]]
/** So near to the water, in metres from its edge, the earth is still wet. */
const DAMP = 7
export type Of = 'dry' | 'damp' | 'stone' | 'grass' | 'snow' | 'wood' | 'straw' | 'iron' | 'else'
export function groundOf(w: World, p: Step): Of {
  const { floor, at } = p
  if (floor === 'metal') return 'iron'
  if (floor === 'snow' || floor === 'ice') return 'snow'
  if (strawAt(w, at) > 0.9) return 'straw'
  if (floor === 'wood' || floor === 'card') return 'wood'
  if (floor === 'stone' || floor === 'road' || floor === 'plate') return 'stone'
  if (floor === 'grass') return 'grass'
  if (floor === 'mud') return 'damp'
  if (floor === 'dirt' || floor === 'sand') { const b = brook(at[0], at[2]); return b.d < b.wide + DAMP && Math.abs(at[1] - b.y) < 4 ? 'damp' : 'dry' }
  return 'else'
}
/** Dust is the ground in the light, and hardly paler than it. (A third of the way to white it had been the same yellow wool on black needles as on a white path: two art directors, 2027-01-02.) */
const pale = (c: RGB): RGB => mix3([Math.min(0.9, c[0] * 1.04 + 0.02), Math.min(0.9, c[1] * 1.07 + 0.022), Math.min(0.9, c[2] * 1.12 + 0.025)], [0.8, 0.77, 0.69], 0.2)
/** How much grass stands there, 0 to 1, whatever the ground under it is: it hangs out over the edge of a path, and out of it no dust gets up. */
function turfed(w: World, at: V3): number {
  const o = floraAt(w, at), { layers } = floraOf(w)
  return clamp((((layers[o] ?? 0) / 255) * 12 - 0.12) / 0.3) * clamp(((layers[o + 1] ?? 0) / 255 - 0.12) / 0.35)
}
function made(w: World, p: Step, of: Of): Ground {
  const own = earth(w, p.at) ?? [0.6, 0.49, 0.37]
  switch (of) {
    case 'dry': { const bare = 1 - turfed(w, p.at); return { dust: pale(own), much: bare < 0.3 ? 0 : bare, grains: [own, mul(own, 0.82), mul(own, 1.3), STONES[0]!], many: 3 * (0.3 + 0.7 * bare), kind: BIT.grain, loose: 0 } }
    case 'damp': return { dust: own, much: 0, grains: [mul(own, 0.8), mul(own, 1), mul(own, 0.65)], many: 3, kind: BIT.clot, loose: 1 }
    case 'snow': return { dust: [0.95, 0.975, 1], much: 1.2, grains: SNOWY, many: 2.6, kind: BIT.snow, loose: 1 }
    case 'wood': return { dust: [0.78, 0.7, 0.58], much: 0.16, grains: WOODY, many: 0.25, kind: BIT.grain, loose: 0 }
    case 'straw': return { dust: [0.84, 0.74, 0.54], much: 0.35, grains: STRAWS, many: 2.6, kind: BIT.straw, loose: 1 }
    default: return { dust: [0.72, 0.7, 0.66], much: 0, grains: STONES, many: of === 'stone' ? 0.3 : 0, kind: BIT.grain, loose: 0 }
  }
}

/** One thing that flies and comes down, thrown so. */
function throws(t: Thrown, w: World, p: Step, at: V3, v: V3, size: number, tint: RGB, kind: number, lives: number, next: Next): void {
  const sails = kind >= BIT.blade, y0 = at[1] - p.at[1] + 0.05, soon = sails ? 0.5 + 0.35 * next() + Math.max(0, v[1]) * 0.16 : falls(y0, v[1]), x = at[0] + v[0] * (sails ? 0.35 : soon), z = at[2] + v[2] * (sails ? 0.35 : soon), y = under(w, p, x, z)
  const lands = sails ? sinksIn(at[1] - y, v[1], kind) : falls(at[1] - y, v[1])
  bit(t, p.tick, at, v, lands, lands + lives, size, tint, next(), kind)
}
/** Seconds until what the air holds is down: as it goes in draw/alp/dust.ts. */
function sinksIn(up: number, vy: number, kind: number): number {
  const [k, sinks] = kind === BIT.petal ? [4.2, 1.1] : [2.6, 1.9]
  let t = 0
  for (let i = 0; i < 60; i++, t += 0.05) if (up + ((vy + sinks) * (1 - Math.exp(-k * t))) / k - sinks * t < 0.02 && t > 0.05) break
  return t
}
/** Snow hangs in the air as a cloud; dust is a veil, never more than a third of it there, and is over in seven tenths of a second. */
const cloud = (t: Thrown, p: Step, at: V3, v: V3, size: number, thick: number, g: Ground, next: Next): void => g.kind === BIT.snow
  ? soft(t, p.tick, at, v, (1 + 0.7 * next()) * (0.85 + 0.7 * size), size, 0.55 + 1.5 * size, thick, g.dust, next(), SOFT.powder)
  : soft(t, p.tick, at, v, 0.5 + 0.2 * next(), size * 1.3, 1 + 1.8 * size, Math.min(VEIL, thick * 1.1), g.dust, next(), SOFT.dust)
const VEIL = 0.46

/** Of something that comes so often in a tick: how many times now. */
const times = (often: number, next: Next): number => Math.floor(often + next())

/** One tick of rolling. */
export function rolls(t: Thrown, w: World, s: State, p: Step, next: Next): void {
  const v = Math.abs(p.v)
  // Iron on a rind that runs fast: it is the grit in it that strikes.
  if (p.iron) for (let i = times(0.8 * clamp((v - 5) / 4), next); i > 0; i--) spark(t, p, add(add(p.at, p.ahead, -0.1), p.up, 0.04), 1, next)
  if (!p.rides || p.air || p.deep > 0.05) t.rut = null
  if (!p.rides || p.air || p.deep > 0.05 || v < 0.3) return
  const of = groundOf(w, p), g = made(w, p, of), k = works(p), stirs = g.loose * clamp(v / 6), way = Math.sign(p.v) || 1, foot = add(p.at, p.right, edge(p))
  // Behind where he touches the ground, never at his foot: one would look through the cheese.
  const back = (far: number): V3 => add(add(foot, p.ahead, -way * far), p.right, (next() - 0.5) * 0.7)
  ruts(t, p, of, next)
  if (g.much) {
    // It comes in gushes, and no two lumps of it are as large.
    const gush = 0.25 + 1.5 * dice(Math.floor(p.tick / 5) * 31 + s.seed)
    for (let i = times(gush * g.much * (0.62 * k.skid + 0.6 * k.push + 1.5 * k.bend + 0.03 * k.fast + 0.16 * stirs), next); i > 0; i--) {
      const side = k.out * (0.5 + 1.1 * next()) + (next() - 0.5) * 2, hard = clamp(0.1 + 1.1 * Math.max(k.skid, k.push) + 0.6 * k.bend + 0.35 * stirs)
      cloud(t, p, add(back(0.35 + 0.35 * next()), p.up, 0.06), add(add(mul(p.ahead, p.v * (0.1 + 0.28 * next()) - way * 1.2 * k.push), p.right, side * (0.7 + 1.1 * hard)), p.up, 0.15 + 0.8 * next() ** 2), (0.12 + 0.36 * next() ** 2) * (0.75 + 0.6 * hard), (0.18 + 0.48 * hard) * Math.min(1, g.much * 1.4), g, next)
    }
  }
  for (let i = times(g.many * (0.34 * k.skid + 0.3 * k.push + 0.2 * k.bend + 0.025 * k.fast + 0.09 * stirs), next); i > 0; i--) {
    const up = 0.9 + 2.3 * next() * (0.4 + k.all + 0.5 * stirs), side = k.out * (0.5 + 2 * next()) + (next() - 0.5) * (g.loose ? 3.4 : 1.1), straw = g.kind === BIT.straw, clot = g.kind === BIT.clot
    // Wet earth clings to the tread, and lets go of it late: it goes up, and a good way along with him.
    throws(t, w, p, add(back(0.2), p.up, 0.06), add(add(mul(p.ahead, p.v * (0.08 + 0.34 * next() + (clot ? 0.28 : 0)) - way * 1.5 * k.push), p.right, side), p.up, straw ? up * 1.5 : clot ? up * 1.7 : up), straw ? 0.45 + 0.55 * next() : clot ? 0.05 + 0.11 * next() ** 2 : g.kind === BIT.snow ? 0.03 + 0.09 * next() ** 2 : 0.017 + 0.036 * next() ** 1.6, pick(g.grains, next), g.kind, straw ? 5 : clot ? 7 : 3 + 2 * next(), next)
  }
  // Here and there a stalk, where it has been carried about.
  const strewn = of === 'straw' ? 0 : strawAt(w, p.at)
  if (strewn) for (let i = times(strewn * (0.5 * k.skid + 0.4 * k.push + 0.3 * k.bend + 0.05 * k.fast), next); i > 0; i--) throws(t, w, p, add(back(0.2), p.up, 0.08), add(add(mul(p.ahead, p.v * (0.1 + 0.35 * next())), p.right, k.out + (next() - 0.5) * 2.4), p.up, 1.2 + 2.6 * next()), 0.4 + 0.5 * next(), pick(STRAWS, next), BIT.straw, 5, next)
  // In the cellar the dust is old, and lies deep: it gets up round him, and where the strip of sun runs through it one sees it.
  if (of === 'stone' && inCellar(p.at) && next() < 0.5 * clamp(v / 3)) soft(t, p.tick, add(add(back(next() * 3 - 1), p.right, (next() - 0.5) * 9), p.up, 0.1 + 0.8 * next()), add(add(mul(p.ahead, p.v * 0.12), p.right, (next() - 0.5) * 1.6), p.up, 0.5 + 0.7 * next()), 2.6 + 1.6 * next(), 0.18 + 0.2 * next(), 0.55, 0.5, [0.78, 0.72, 0.62], next(), SOFT.old)
  if (of === 'grass') grass(t, w, s, p, k, foot, next)
  else if (of === 'dry') tears(t, w, p, k, foot, turfed(w, p.at), GREEN, next)
  if (of === 'iron' && v > 5) for (let i = times(0.9 * clamp((v - 5) / 5) + k.skid, next); i > 0; i--) spark(t, p, add(back(0.1), p.up, 0.04), 1, next)
}
const inCellar = ([x, y, z]: V3): boolean => x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1 && y < 26
/** Leaning it stands on one edge of itself (fx/gives.ts): so far to his right that is. */
const edge = (p: Step): number => clamp(p.lean * 5, -1, 1) * 0.45 * Math.cos(p.lean) - Math.sin(p.lean)
const pick = (all: readonly RGB[], next: Next): RGB => all[Math.min(all.length - 1, Math.floor(next() * all.length))]!
/** What a fall takes off his cheese: a small shaving of the red wax it is in, and it curls (user, 2027-01-02). Nothing else does. They come in three sizes, and the smallest most often. */
const curl = (t: Thrown, w: World, p: Step, at: V3, v: V3, next: Next): void => throws(t, w, p, at, v, [0.035, 0.035, 0.035, 0.065, 0.065, 0.11][Math.floor(next() * 5.999)]! * (0.9 + 0.2 * next()), pick(WAX, next), BIT.curl, 3.5 + 2 * next(), next)
function spark(t: Thrown, p: Step, at: V3, hard: number, next: Next): void {
  const go = add(add(mul(p.ahead, -p.v * (0.1 + 0.3 * next())), p.right, (next() - 0.5) * 3 * hard), [0, 1, 0], 0.8 + 2.8 * next() * hard)
  drop(t, p.tick, at, go, Math.min(falls(0.05, go[1]), 0.2 + 0.34 * next()), 0.013 + 0.01 * next(), next(), DROP.spark)
}

/** A blade by itself is no brighter than those that stand there. */
const blade = (turf: RGB): RGB => [turf[0] * 0.85, turf[1] * 0.9, turf[2] * 0.8]
const GREEN = blade([0.3, 0.42, 0.14])
/** `much`: how much grass there is to tear, 0 to 1. */
function tears(t: Thrown, w: World, p: Step, k: Works, foot: V3, much: number, green: RGB, next: Next): void {
  for (let i = times(much * (0.14 * k.skid + 0.15 * k.bend + 0.1 * k.push + 0.014 * k.fast), next); i > 0; i--)
    throws(t, w, p, add(add(foot, p.up, 0.12), p.right, (next() - 0.5) * 0.8), add(add(mul(p.ahead, p.v * (0.2 + 0.4 * next())), p.right, k.out * (1 + 2 * next()) + (next() - 0.5) * 1.6), p.up, 2 + 2.6 * next()), 0.2 + 0.26 * next(), mix3(green, [0.5, 0.48, 0.22], next() * 0.5), BIT.blade, 3, next)
}
/** In the grass: two or three blades out of a bend, and as long as the morning is wet, dew off every blade he goes through. Where flowers stand a petal now and then. */
function grass(t: Thrown, w: World, s: State, p: Step, k: Works, foot: V3, next: Next): void {
  const own = earth(w, p.at)
  tears(t, w, p, k, foot, 1, own ? blade(own) : GREEN, next)
  const high = tall(w, p.at), dewy = clamp(1 - hourOf(s) / 0.62)
  if (dewy > 0) for (let i = times(dewy * clamp(Math.abs(p.v) / 7) * (0.8 + 1 * Math.min(high, 4)) * (1 + k.bend), next); i > 0; i--) {
    const side = next() < 0.5 ? -1 : 1, up = 0.15 + Math.min(high, 2.8) * next(), at = add(add(add(p.at, p.ahead, 0.7 * next()), p.right, side * (0.45 + 0.35 * next())), p.up, up), go = add(add(mul(p.ahead, p.v * (0.25 + 0.35 * next())), p.right, side * (0.8 + 1.8 * next())), p.up, 1.2 + 2.6 * next())
    drop(t, p.tick, at, go, falls(up * 0.8, go[1]), 0.01 + 0.016 * next() ** 2, next(), DROP.dew)
  }
  const flower = flowerAt(w, p.at)
  if (!flower) return
  if (next() < 0.16) throws(t, w, p, add(add(p.at, p.up, 0.8 + 0.8 * next()), p.right, (next() - 0.5) * 0.9), add(add(mul(p.ahead, p.v * (0.25 + 0.3 * next())), p.right, (next() - 0.5) * 2.4), p.up, 1.2 + 1.6 * next()), 0.13 + 0.08 * next(), flower.petal, BIT.petal, 4, next)
  if (next() < 0.1) soft(t, p.tick, add(p.at, p.up, 1 + 0.5 * next()), add(mul(p.ahead, p.v * 0.2), p.up, 0.4), 1.5, 0.12, 0.5, 0.2, [0.95, 0.8, 0.3], next(), SOFT.pollen)
}
/** The hour of the game that is played there (alp/now.ts), 0.3 if there is none. */
const hourOf = (s: State): number => (s.game as { hour?: number } | undefined)?.hour ?? 0.3
/** How high the grass stands, in metres. */
const tall = (w: World, at: V3): number => ((floraOf(w).layers[floraAt(w, at)] ?? 0) / 255) * 12
/** Where in the layers of what grows a point is. */
const floraAt = ({ land: { half, cell, side } }: World, [x, , z]: V3): number => (Math.round((z + half) / cell) * side + Math.round((x + half) / cell)) * 4
/** Of each flower, in the order of FLOWERS (alp/flora/sown.ts), its petals. A clock has none, and what becomes of it is its own (alp/flora/clocks.ts). */
const PETALS: readonly (RGB | null)[] = [[0.93, 0.92, 0.9], null, [0.95, 0.78, 0.12], [0.5, 0.42, 0.85], [0.86, 0.14, 0.08], [0.16, 0.24, 0.8], [0.88, 0.89, 0.84]]
function flowerAt(w: World, [x, , z]: V3): { petal: RGB } | null {
  const yard = yardAt(w, Math.floor(x / YARD), Math.floor(z / YARD), false)
  if (yard) for (const [n, petal] of PETALS.entries()) {
    const list = yard[n]
    if (petal && list) for (let i = 0; i < list.length; i += PLANT) if (Math.abs(list[i]! - x) < 0.8 && Math.abs(list[i + 1]! - z) < 0.8) return { petal }
  }
  return null
}

/** He has come down, `hard` 0 to 1: all round him it is pressed out from under the wheel, low and quick, and a few grains hop. */
export function thumps(t: Thrown, w: World, p: Step, hard: number, next: Next): void {
  const of = groundOf(w, p), g = made(w, p, of), n = Math.round((5 + 11 * hard) * Math.min(1, g.much * 1.3)), along = mul(p.ahead, p.v * 0.45)
  for (let i = 0; i < n; i++) {
    const a = ((i + next() * 0.7) / n) * 6.283, d = add(mul(p.ahead, Math.cos(a)), p.right, Math.sin(a)), fast = (1.6 + 3.4 * hard) * (0.65 + 0.6 * next())
    cloud(t, p, add(add(p.at, d, 0.5), p.up, 0.06), add(add(mul(d, fast), along, 1), p.up, 0.25 + 0.5 * next()), 0.2 + 0.24 * hard * (0.5 + next()), 0.42 + 0.26 * hard, g, next)
  }
  const many = Math.round((3 + 9 * hard) * Math.max(g.many, of === 'grass' ? 0 : 0.2))
  for (let i = 0; i < many; i++) {
    const a = next() * 6.283, d = add(mul(p.ahead, Math.cos(a)), p.right, Math.sin(a)), straw = g.kind === BIT.straw
    throws(t, w, p, add(add(p.at, d, 0.45), p.up, 0.06), add(add(mul(d, 0.8 + 2 * next()), along, 0.8), p.up, 1.4 + 2.6 * hard * (0.4 + next())), straw ? 0.45 + 0.55 * next() : 0.02 + 0.05 * next() ** 2, pick(g.grains, next), g.kind, 3 + 2 * next(), next)
  }
  // Out of grass it tears four to eight blades.
  const turf = of === 'grass' ? 1 : of === 'dry' ? turfed(w, p.at) : 0, own = of === 'grass' && earth(w, p.at), green = own ? blade(own) : GREEN
  for (let i = Math.round(turf * (2 + 6 * hard)); i > 0; i--) { const a = next() * 6.283; throws(t, w, p, add(p.at, p.up, 0.2), add(add(mul(p.ahead, Math.cos(a) * 1.6), p.right, Math.sin(a) * 1.6), p.up, 2 + 2 * next()), 0.2 + 0.24 * next(), green, BIT.blade, 3, next) }
}

/** On its side it goes on over the ground (ride/skid.ts): it ploughs up what is there. */
export function scrapes(t: Thrown, w: World, s: State, p: Step, next: Next): void {
  const c = skidOf(s)
  if (!c || (c.scrapes < 0.08 && !c.clacks)) return
  const here: Step = { ...p, at: c.foot, air: 0 }, g = made(w, here, groundOf(w, here)), v = Math.hypot(c.v[0], c.v[2]), way: V3 = v > 0.3 ? [c.v[0] / v, 0, c.v[2] / v] : p.ahead, side: V3 = [-way[2], 0, way[0]], much = c.scrapes + (c.clacks > 0 ? c.clacks : 0)
  for (let i = times(0.8 * much * g.much, next); i > 0; i--) { const a = next() * 2 - 1; cloud(t, here, add(add(c.foot, side, a * 0.9), [0, 1, 0], 0.07), add(add(mul(way, v * (0.25 + 0.4 * next())), side, a * 1.8), [0, 1, 0], 0.3 + 0.6 * next()), 0.13 + 0.14 * next(), 0.5, g, next) }
  // Through water it throws that, and out of grass it tears blades.
  const level = levelAt(w, c.foot), wet = level > c.foot[1] + 0.02, turf = groundOf(w, here) === 'grass' && !wet
  if (wet) for (let i = times(5 * much * clamp(v / 4 + 0.3), next); i > 0; i--) { const a = next() * 2 - 1, go = add(add(mul(way, v * (0.2 + 0.5 * next())), side, a * 2.6), [0, 1, 0], 1.6 + 3.4 * next()); drop(t, p.tick, add([c.foot[0], level, c.foot[2]], side, a * 0.8), go, falls(0, go[1]), 0.012 + 0.05 * next() ** 3, next()) }
  if (turf) for (let i = times(0.3 * much, next); i > 0; i--) { const a = next() * 2 - 1; throws(t, w, here, add(c.foot, [0, 1, 0], 0.15), add(add(mul(way, v * (0.2 + 0.4 * next())), side, a * 2.2), [0, 1, 0], 2 + 2 * next()), 0.2 + 0.24 * next(), blade(earth(w, c.foot) ?? [0.3, 0.42, 0.14]), BIT.blade, 3, next) }
  for (let i = times(0.45 * much * (0.3 + Math.min(g.many, 1.5)), next); i > 0; i--) {
    const a = next() * 2 - 1, at = add(add(c.foot, way, 0.5), side, a * 0.6), go = add(add(mul(way, v * (0.3 + 0.5 * next())), side, a * 2), [0, 1, 0], 1.2 + 2 * next())
    if (next() < 0.16) curl(t, w, here, add(at, [0, 1, 0], 0.08), go, next)
    else if (g.many) throws(t, w, here, add(at, [0, 1, 0], 0.06), go, 0.02 + 0.06 * next() ** 2, pick(g.grains, next), g.kind, 4, next)
  }
}

/** Old snow gives way under his wheel: a rut as wide as that, a piece of it every few hands' breadths. */
const RUT = { each: 0.4, lost: 1.6, half: 0.47, lasts: 18 } as const
function ruts(t: Thrown, p: Step, of: Of, next: Next): void {
  const far = t.rut ? Math.hypot(t.rut[0] - p.at[0], t.rut[1] - p.at[1], t.rut[2] - p.at[2]) : Infinity
  if (of !== 'snow') return void (t.rut = null)
  if (far < RUT.each) return
  if (t.rut && far < RUT.lost) mark(t, p.tick, t.rut, p.at, p.up, RUT.half, 1, RUT.lasts, next(), MARK.rut)
  t.rut = p.at
}
/** A cloud of snow, where there is much at once. */
export function powders(t: Thrown, p: Step, at: V3, hard: number, next: Next): void {
  for (let i = 0; i < 2 + 3 * hard; i++) {
    const a = next() * 6.283, d: V3 = [Math.cos(a), 0.05 + 0.3 * next(), Math.sin(a)]
    soft(t, p.tick, add(at, d, 0.5), add(mul(d, 1 + 1.6 * next()), p.ahead, 0.3 * p.v), 0.8 + 0.6 * next(), 0.2 + 0.2 * hard * next(), 0.9 + 0.4 * hard, 0.22 + 0.14 * hard, [0.95, 0.975, 1], next(), SOFT.powder)
  }
}

/** It comes down hard: shavings of its wax to all sides. */
export function bursts(t: Thrown, w: World, p: Step, at: V3, v: V3, many: number, wild: number, next: Next): void {
  const here: Step = { ...p, at: [at[0], Math.min(at[1], p.at[1]), at[2]] }
  for (let i = 0; i < many; i++) curl(t, w, here, add(at, [next() - 0.5, next() * 0.5, next() - 0.5], 0.8), [v[0] * 0.5 + (next() * 2 - 1) * wild, v[1] * 0.3 + (0.5 + next()) * wild, v[2] * 0.5 + (next() * 2 - 1) * wild], next)
}

/** What has been said of him (ride/moments.ts) and shows in the ground. */
export function heard(t: Thrown, w: World, s: State, p: Step, m: Moment, next: Next): void {
  const hard = clamp(m.power), own = m.what === undefined, here: Step = { ...p, tick: m.tick }
  if (p.deep > 0.05) return
  switch (m.kind) {
    case 'land': return thumps(t, w, own ? here : { ...here, at: m.what === 'him' ? [m.at[0], m.at[1] - 0.45, m.at[2]] : here.at, v: 0 }, own ? hard : hard * 0.5, next)
    case 'jump': return thumps(t, w, here, 0.12 * hard, next)
    case 'pancake': case 'imprint': return thumps(t, w, { ...here, at: m.at, v: 0 }, 0.5 + 0.5 * hard, next)
    case 'twirled': return thumps(t, w, here, 0.6, next)
    case 'fall': return bursts(t, w, here, [m.at[0], m.at[1] + 0.3, m.at[2]], s.fall?.thing.v ?? [0, 0, 0], 12, 2.6, next)
    case 'bump': return bursts(t, w, here, m.at, [0, 0, 0], Math.round(1 + 6 * hard), 1 + 1.8 * hard, next)
    // He comes up from under the snow (alp/places/rocks/roll.ts).
    case 'crump': return m.what === 'snow' ? powders(t, here, m.at, hard, next) : undefined
    case 'save': return thumps(t, w, here, 0.2 + 0.25 * hard, next)
  }
}
