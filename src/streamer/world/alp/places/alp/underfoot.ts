import { add, dice, lerp, mix3, mul, turned, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { STUFF, type Site } from '../../../types'
import { trodden } from '../../foot'
import { ALP } from '../../stuff'
import { near, type Track } from '../../path'
import { DITCH, SHORT } from '../../ways'
import { barky, DARK, gneiss, GREY, HONEY, limb, lumps, net, rock, timber } from './forms'
import { between, hewn, once, pole, SILVER } from '../hut/timber'
import { mark, on } from './on'
import { stone } from './stones'
import { strip } from './wild'

// What lies in the path itself and is felt. A wheel stays on a crest that is only earth; an edge lets it go. So wherever the way down shall lift him there is a thing with an edge, as there is on any path in the mountains: living rock that comes through,
// a root behind which the earth has stayed, a log somebody has laid across against the rain. Whoever comes up from below finds each of them in two steps that a wheel can climb (0.38 m, ride/tuning.ts).

/** Its edge stands at `s`, where one goes down with the sun; before it the ledge comes out of the earth over so many metres, `high` over the path at its edge. */
interface Ledge { s: number; n: number; high: number; run?: number; wide?: number; half?: number; /** On which path, if not on the round. */ of?: Track }

/** Living rock through the path, worn smooth in its middle: a low shoulder that the wheel meets and that lifts it, a slope up to an edge, and there it has broken off in two steps. */
export function ledge(site: Site, { s: edge, n, high, run = 5.5, wide = 11 }: Ledge): void {
  /** Out of the earth, a shoulder, up to the edge, one step down, and under the earth again: how far along, and how high for all of `high`. */
  const shape: readonly (readonly [along: number, up: number])[] = [
    [-run, -0.3], [-run * 0.86, -0.06], [-run * 0.7, 0.01], [-2.2, 0.02], [-1.2, 0.02], [-0.72, 0.02], [-0.62, 0.08], [-0.5, 0.85], [-0.42, 0.96], [-0.25, 1], [-0.1, 0.98], [0, 0.88], [0.06, 0.6], [0.14, 0.42], [0.3, 0.38],
    [0.6, 0.36], [0.95, 0.34], [1.1, 0.28], [1.18, 0], [1.3, -0.15], [1.6, -0.5],
  ]
  const across = 22, crooked = (z: number): number => 0.5 * hills(z / 2.3, n, 21) + 0.18 * hills(z / 0.8, n, 22)
  site.draw((s) => net(s, across, shape.length - 1, (u, v) => {
    const [along, up] = shape[Math.round(v * (shape.length - 1))]!, z = (u - 0.5) * wide, sides = 1 - rise(0.66, 1, Math.abs(u - 0.5) * 2 + 0.14 * hills(along / 1.6, n + 3, 23))
    const { at } = on(site, edge + along + crooked(z), z)
    return [at[0], at[1] + (high * up + 0.2 + 0.03 * lumps([along, 0, z], 0.8, n)) * sides - 0.2, at[2]]
  }, { stuff: ALP.rock, turn: true, colour: (u, _v, p, nn) => {
    const worn = 1 - rise(0.1, 0.42, Math.abs(u - 0.5))
    return mix3(gneiss(60 + n)(u, 0, p), [0.62, 0.59, 0.54], 0.7 * worn * Math.max(0, nn[1]))
  } }), { solid: true, floor: 'stone', seen: 160 })
}

/** A root right across, as thick as his wheel is wide, the earth behind it washed up to its back. */
export function root(site: Site, { s: edge, n, high, half = 6.5, of }: Ledge, lean = 0): void {
  site.draw((s) => {
    const points = Array.from({ length: 9 }, (_, i): V3 => {
      const k = i / 8 - 0.5, { at } = on(site, edge + lean * k * 2 + 0.5 * hills(i * 0.9, n, 31), k * 2 * half, 0, of)
      return [at[0], at[1] + high * (1 - rise(0.36, 0.5, Math.abs(k)) * 2.2) - high * 0.9, at[2]]
    })
    limb(s, points, (v) => high * (1.08 - 0.45 * v), { seed: n, segs: 12, rings: 26, lump: 0.1, colour: (u, v, p, nn) => mix3(barky(n)(u, v, p), [0.52, 0.42, 0.32], 0.6 * (1 - rise(0.1, 0.35, Math.abs(v - 0.5))) * Math.max(0, nn[1])) })
  }, { solid: true, floor: 'wood', seen: 130 })
}
/** Many of them, one after the other, thinner and nearer: a drum. Each is a stroke of its own, for one hears a wheel only where it is told to. */
export function drum(site: Site, from: number, gaps: readonly number[], n: number): void {
  const strokes: number[] = []
  let s = from
  for (const [i, gap] of gaps.entries()) {
    root(site, { s, n: n + i, high: 0.17 + 0.07 * dice(n + i), half: 5.2 + 1.6 * dice(n + i * 3) }, 1.2 * (dice(n + i * 7) - 0.5))
    strokes.push(s)
    s += gap
  }
  const middle = on(site, (from + s) / 2).at, spots = strokes.map((k) => on(site, k).at)
  site.actor<{ last: number }>({
    id: `alp.drum.${n}`, at: middle, wakes: 60, seen: 0, begin: () => ({ last: -1 }), draw: () => {},
    step(me, st) {
      const { at: p, air, v } = st.ride
      if (air || Math.abs(v) < 2) return
      const i = spots.findIndex((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 1.3 || (Math.abs((q[0] - p[0]) * Math.cos(st.ride.yaw) - (q[2] - p[2]) * Math.sin(st.ride.yaw)) < 0.35 && Math.hypot(q[0] - p[0], q[2] - p[2]) < 5))
      if (i < 0 || i === me.last) return
      me.last = i
      say(st, `alp-root${(i * 2) % 3}`, 1, p, Math.min(1, 0.35 + Math.abs(v) / 14))
    },
  })
}
/** A log laid across against the rain, held by two pegs: the earth lies level with it above, and has gone below. */
export function step(site: Site, { s: edge, n, high, half = 6.2 }: Ledge): void {
  site.draw((s) => {
    const [a, b] = [on(site, edge, -half), on(site, edge + 0.7, half)], r = 0.52
    // A path is hollow, and a log is not: its height is that of the middle.
    const middle = on(site, edge + 0.35).at[1], tips = (b.at[1] - a.at[1]) / 2, lies = (p: V3, side: number): V3 => [p[0], middle + side * tips + high - r, p[2]]
    timber(s, lies(a.at, -1), lies(b.at, 1), [r, r * 0.88], { seed: n, wedge: 0.25, segs: 14, rings: 16, crooked: 0.08 })
    for (const right of [-half * 0.72, half * 0.66]) { const p = on(site, edge + 0.85, right).at; timber(s, add(p, [0, -0.8, 0]), add(p, [0.1, high + 0.75 + 0.3 * dice(n + right), 0]), [0.24, 0.2], { seed: n + 3 + right, wedge: 0.5, segs: 8, rings: 3 }) }
  }, { solid: true, floor: 'wood', seen: 160 })
  // The earth that has stayed behind it.
  site.draw((s) => net(s, 14, 7, (u, v) => {
    const x = -5.4 + v * 5.45, z = (u - 0.5) * 2 * (half - 0.5), { at } = on(site, edge + x, z), side = 1 - rise(0.7, 1, Math.abs(u - 0.5) * 2)
    return [at[0], at[1] + 0.02 * rise(-5.6, 0.2, x) * side - 0.1 + 0.03 * lumps([x, 0, z], 0.9, n), at[2]]
  }, { stuff: ALP.soil, turn: true, colour: (_u, _v, p) => mul([0.6, 0.48, 0.36], 0.94 + 0.12 * lumps(p, 0.8, n)) as RGB }), { solid: true, floor: 'dirt', seen: 120 })
}

/** Over a ditch: two planks side by side, grey, their middle worn by feet and hanging through a little, each end on a log that lies across in the earth. What one rolls on is one piece, and a hand's breadth higher than the ground at both ends; there the earth has been trodden up against it. */
export function plank(site: Site, middle: number, long: number, n: number): void {
  const [a, b] = [on(site, middle - long / 2, -0.35), on(site, middle + long / 2, 0.45)], half = 1.9, thick = 0.42, UP = 0.12, SAG = 0.17
  const c = Math.cos(a.yaw), z = Math.sin(a.yaw), lies = (u: number): number => lerp(a.at[1], b.at[1], u) + UP - SAG * 4 * u * (1 - u)
  /** A point of it: how far along, 0 to 1, so many metres to the right, and up from its middle. */
  const at = (u: number, right: number, up: number): V3 => [lerp(a.at[0], b.at[0], u) + z * right, lies(u) + up, lerp(a.at[2], b.at[2], u) + c * right]
  const wide = (u: number, side: number): number => side * half * (1 + 0.035 * hills(u * 7, side + n, 41)), top = (u: number, k: number): number => -0.07 * (1 - k * k) * Math.sin(Math.PI * u) - 0.02 * Math.abs(hills(k * 6, u * 1.4, 42))
  site.draw((s) => {
    const look = { stuff: ALP.board, colour: GREY }
    net(s, 16, 18, (k, u) => { const q = k * 2 - 1; return at(u, wide(u, 1) * q, thick / 2 + top(u, q)) }, { ...look, turn: true })
    net(s, 4, 18, (k, u) => at(u, wide(u, 1) * (k * 2 - 1), -thick / 2), look)
    for (const side of [-1, 1]) net(s, 2, 18, (k, u) => at(u, wide(u, side), thick * (k - 0.5) + (k ? top(u, side) : 0)), { ...look, turn: side < 0 })
    for (const u of [0, 1]) net(s, 8, 2, (k, v) => at(u + (u ? 1 : -1) * 0.006 * hills(k * 9, u, 43), wide(u, 1) * (k * 2 - 1), thick * (v - 0.5)), { ...look, turn: u > 0 })
  }, { solid: 'only', floor: 'wood' })
  // What one sees of it is a prop, or its grain would not run along it (hut/timber.ts, `once`): as one piece across the grain it had been a strip of carpet.
  for (const [k, from, to] of [[-1, -0.012, 0.985], [1, 0.014, 1.02]] as const) {
    const g = between([at(from, k * 0.97, 0)[0], lies(0) + (lies(1) - lies(0)) * from, at(from, k * 0.97, 0)[2]], [at(to, k * 0.97, 0)[0], lies(0) + (lies(1) - lies(0)) * to, at(to, k * 0.97, 0)[2]])
    once(site, 'ditch', g.f.o, g.yaw, g.roll, (s) => hewn(s, g.f, { half: [g.half, thick / 2 - 0.01, 0.93], c: mix3(SILVER, HONEY, k > 0 ? 0.22 : 0.05) as RGB, seed: n + k, e: 0.07, rough: 0.035, bow: -SAG, every: 0.9, stuff: ALP.board, ragged: 0.22, cup: 0.02 }), { seen: 170 })
  }
  // The logs under it, longer than it is wide, half in the earth; and each has a stone before it, or it would roll away.
  for (const [u, seed] of [[0.1, 3], [0.9, 8]] as const) {
    const r = 0.5, y = lies(u) - thick / 2 - r * 0.93, g = between([at(u, -half - 0.95, 0)[0], y, at(u, -half - 0.95, 0)[2]], [at(u, half + 0.8, 0)[0], y + 0.03, at(u, half + 0.8, 0)[2]])
    once(site, 'sill', g.f.o, g.yaw, g.roll, (s) => pole(s, g.f, { half: g.half, r: [r, r * 0.9], c: mix3(DARK, HONEY, 0.25) as RGB, seed: n + seed, stuff: ALP.bark, sides: 12, crook: 0.06, knots: 1, every: 1 }), { seen: 130 })
    site.draw((s) => { for (const side of [-1, 1]) { const o = at(u + (u < 0.5 ? 0.06 : -0.06), side * (half + 0.55), 0); rock(s, turned([o[0], site.land(o[0], o[2]) + 0.02, o[2]], seed + side), [0.62, 0.3, 0.5], 200 + seed + side, { net: [16, 10], root: 1 }) } }, { seen: 120 })
  }
  site.draw((s) => { for (const end of [0, 1]) trodden(s, site.land, at(end, 0, 0), [end ? c : -c, 0, end ? -z : z], half, lies(end) + thick / 2 - 0.13, n + end) }, { seen: 130, flat: true })
}

/** A gutter hewn out of half a log and let into the path, so that what comes from the spring goes over it and not down it. */
export function gutter(site: Site, s0: number, slant: number, n: number): void {
  const half = 6.6, points = [0, 1, 2, 3, 4, 5, 6].map((i) => on(site, s0 + slant * (i / 6 - 0.5), (i / 6 - 0.5) * 2 * half))
  // All of it lies over the ground, the hollow too: that had been below the path, which one saw between its two lips, and they were two thin bars that somebody had left lying there (an art director, 2027-01-01).
  const wide = 1.05, LIP = 0.22, WET: RGB = [0.2, 0.165, 0.125], BARK: RGB = [0.35, 0.285, 0.22]
  const across = (e: number): number => (e < 0.5 ? 0.06 + (LIP - 0.06) * (e / 0.5) ** 2.4 : e < 0.7 ? LIP : LIP - 0.36 * ((e - 0.7) / 0.3) ** 1.4)
  const at = (q: number, v: number, h: number): V3 => {
    const t = Math.min(5.999, v * 6), i = Math.floor(t), k = t - i, o = mix3(points[i]!.at, points[i + 1]!.at, k), yaw = points[i]!.yaw
    // Beside the path both of its ends go into the bank: cut off in the open, its two lips had lain in the grass like slips of paper (2027-01-01).
    return [o[0] + Math.cos(yaw) * q * wide, o[1] + h - 0.45 * rise(0.72, 0.96, Math.abs(v * 2 - 1)), o[2] - Math.sin(yaw) * q * wide]
  }
  site.draw((s) => net(s, 20, 24, (u, v) => { const q = u * 2 - 1; return at(q * (1 + 0.05 * hills(v * 7, q, n)), v, across(Math.abs(q)) + 0.025 * hills(v * 30, u * 5, n)) }, { stuff: ALP.beam, colour: (u, v) => { const e = Math.abs(u * 2 - 1); return e < 0.46 ? WET : e < 0.74 ? mix3(GREY, BARK, 0.35 + 0.3 * hills(v * 9, e, n + 3)) : BARK } }), { solid: true, floor: 'wood', seen: 120 })
  // And what runs in it.
  site.draw((s) => net(s, 4, 24, (u, v) => at((u * 2 - 1) * 0.36, v, 0.115 + 0.008 * Math.sin(v * 46 + u * 3)), { stuff: STUFF.water, colour: [0.24, 0.3, 0.28] }), { seen: 60, flat: true })
}
/** Where each of them lies, in metres along the round. */
const AT = { upper: mark(-224, -151) - 1.2, lower: mark(-238, -46) - 1.8, log: mark(-243, -10) - 1.8, first: mark(-244, 61) - 1.6, second: mark(-214, 134) - 1.4, ditch: mark(...DITCH), gutter: 521 } as const
/** From where to where something lies across the whole of it: there nothing else lies (lying.ts, `freeIn`). */
export const LAID: readonly (readonly [from: number, to: number])[] = [[AT.upper - 4.8, AT.upper + 1.7], [AT.lower - 5.2, AT.lower + 1.7], [AT.log - 5.7, AT.log + 1.2], [AT.first - 0.9, AT.first + 0.9], [AT.second - 0.9, AT.second + 0.9], [AT.ditch - 7.9, AT.ditch + 7.9], [AT.gutter - 2.6, AT.gutter + 2.6]]
export function underfoot(site: Site): void {
  // Down from the wood to the hens: rock, rock, log, root, root, and none in a bend. Their edges stand where the path itself falls away (ways.ts, `lip`), and what is round a step before that: whoever comes up shall have the slope behind him when he meets it.
  ledge(site, { s: AT.upper, n: 1, high: 0.28, run: 4.6 })
  ledge(site, { s: AT.lower, n: 3, high: 0.32, run: 5 })
  step(site, { s: AT.log, n: 4, high: 0.3 })
  root(site, { s: AT.first, n: 5, high: 0.3 }, -1.2)
  root(site, { s: AT.second, n: 6, high: 0.27 }, -1.2)
  // Along the wood they come one after the other.
  drum(site, mark(-158, -170), [2.7, 2.3, 2.6, 2.1, 2.5, 2.2, 2.9, 2.2, 2.4], 20)
  plank(site, AT.ditch, 14.5, 3)
  bough(site, mark(-116, -177))
}
/** The wood cutter's stick, of hazel: he has leant it on a stone while he drank, and it has slid down. It lies across the short way, its tip in the earth, and the root before it throws whoever comes down over it; whoever comes up rolls over the tip. */
function stick(site: Site, s0: number): void {
  const at = (along: number, right: number, up: number): V3 => on(site, s0 + along, right, up, SHORT).at
  site.draw((s) => {
    const line = [at(0, 12.5, 3.3), at(0.5, 8, 1.9), at(1, 4, 0.72), at(1.5, 0.6, -0.12), at(2.1, -3.6, -0.3)]
    limb(s, line, (v) => 0.44 - 0.09 * v, { seed: 21, segs: 13, rings: 40, lump: 0.05, stuff: ALP.beam, colour: (u, v, p, n) => { const cut = v < 0.2 && Math.sin(v * 160 + u * 6.28) > 0.2; return cut ? [0.66, 0.52, 0.34] : mix3([0.42, 0.3, 0.2], [0.5, 0.42, 0.34], 0.5 + 0.5 * lumps(p, 0.7, 4) + 0.2 * n[1]) } })
    rock(s, turned(at(0.2, 9.2, 0.6), 1.1), [2.4, 2.3, 2.1], 152, { net: [22, 14] })
  }, { solid: true, floor: 'wood', seen: 170 })
}
/** The short way down, as the rain has left it: stones washed clean in its bed, roots that hang out of its walls, and at its end the leap. */
export function gully(site: Site): void {
  const from = near(SHORT, 36, -158), to = near(SHORT, 56, -94), leap = near(SHORT, 65, 10)
  for (let i = 0; i < 26; i++) {
    const s = from + (to - from) * dice(i * 1.9 + 3), side = dice(i * 3.3) > 0.5 ? 1 : -1, h = on(site, s, side * (3.5 + 1.2 * dice(i * 2.7)), 0, SHORT)
    stone(site, h.at[0], h.at[2], 0.2 + 0.34 * dice(i * 4.1) ** 2, 700 + i * 3, 0.1)
  }
  site.draw((s) => {
    for (let i = 0; i < 9; i++) {
      const s0 = from + 8 + (to - from - 12) * (i / 9) + 3 * dice(i), side = i % 2 ? 1 : -1, at = (along: number, right: number, up: number): V3 => on(site, s0 + along, side * right, up, SHORT).at, down = 1.2 + 1.6 * dice(i + 4)
      const top = at(0, 5.4, 0), knee = at(0.6, 3.9, 0), foot = at(1.4, 3.3, 0)
      limb(s, [add(top, [0, -0.3, 0]), [knee[0], top[1] + 0.1, knee[2]], [foot[0], top[1] - down, foot[2]]], (v) => 0.2 * (1 - 0.8 * v), { seed: 90 + i, segs: 7, rings: 9, colour: barky(90 + i) })
    }
  }, { seen: 110 })
  root(site, { s: leap - 1.4, n: 95, high: 0.34, half: 5, of: SHORT }, 0.8)
  stick(site, leap + 4.5)
}

/** A branch of a larch that the last storm has laid beside the path: its thin end on the ground, its thick one on a stone. Whoever steers at it rides up along it, and at its end there is nothing any more. */
function bough(site: Site, s0: number): void {
  const at = (along: number, right: number, up: number): V3 => on(site, s0 + along, right, up).at
  const line: V3[] = [at(-17, 4.6, -0.3), at(-11, 4.1, 0.25), at(-4, 3.9, 1.15), at(3, 4.2, 2.1), at(10, 5, 2.7), at(16, 6.4, 2.75)]
  site.draw((s) => limb(s, line, (v) => 0.3 + 0.66 * v, { seed: 5, segs: 15, rings: 44, lump: 0.13, colour: barky(5) }), { solid: true, floor: 'wood', seen: 170 })
  site.draw((s) => {
    // Where it has broken off: long splinters, light inside.
    const [p, q] = [line[4]!, line[5]!], way: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...way)
    for (let i = 0; i < 9; i++) { const a = i * 0.7, o = add(q, [Math.sin(a) * 0.5 * (way[2] / l), Math.cos(a) * 0.55, -Math.sin(a) * 0.5 * (way[0] / l)]); timber(s, o, add(o, way, (0.6 + 1.3 * dice(i + 8)) / l), [0.24, 0.03], { seed: 140 + i, wedge: 0.9, segs: 5, rings: 3, stuff: ALP.cut, ends: false }) }
    // Side branches, dry, with beards of lichen. What had hung over the path has been broken off by whoever goes by there: one had gone into his mouth, and one right before the lens into nothing (an art director, 2027-01-01).
    const [near_, out_] = [at(0, 0, 0), at(0, 4, 0)]
    for (let i = 0; i < 9; i++) {
      const v = 0.12 + 0.09 * i, t = v * 5, k = Math.floor(t), o = mix3(line[k]!, line[k + 1]!, t - k), side = i % 2 ? 1 : -1, a = Math.atan2(way[2], way[0]) + side * (0.8 + 0.5 * dice(i + 30)) + Math.PI, stump = Math.cos(a) * (near_[0] - out_[0]) + Math.sin(a) * (near_[2] - out_[2]) > 0, long = stump ? 0.5 + 0.5 * dice(i + 20) : 2.6 + 3 * dice(i + 20)
      const tip: V3 = [o[0] + Math.cos(a) * long, o[1] + (stump ? 0.25 : (side > 0 ? 0.5 : 1.6) + 1.4 * dice(i + 40)), o[2] + Math.sin(a) * long], bow: V3 = [lerp(o[0], tip[0], 0.5), lerp(o[1], tip[1], 0.5) - (stump ? 0 : 0.3), lerp(o[2], tip[2], 0.5)]
      limb(s, [o, bow, tip], (u) => 0.17 * (1 - (stump ? 0.35 : 0.8) * u), { seed: 60 + i, segs: 7, rings: 8, colour: barky(60 + i) })
      for (let j = 0; j < (stump ? 0 : 16); j++) { const u = 0.25 + 0.75 * dice(i * 9 + j), q0 = u < 0.5 ? mix3(o, bow, u * 2) : mix3(bow, tip, u * 2 - 1), w = dice(j + i * 5) * 6, d = 0.35 + 0.8 * dice(j * 3 + i); strip(s, [q0, add(q0, [Math.cos(w) * 0.12, -d * 0.6, Math.sin(w) * 0.12]), add(q0, [Math.cos(w) * 0.05, -d, Math.sin(w) * 0.05])], (n) => 0.05 * (1.1 - n), () => [0.56, 0.62, 0.47], ALP.moss, [Math.sin(w), 0, -Math.cos(w)]) }
    }
    rock(s, turned(at(13.5, 5.8, 0.5), 0.6), [2.1, 1.5, 1.8], 150, { net: [22, 14] })
  }, { seen: 130 })
  site.draw((s) => rock(s, turned(at(13.5, 5.8, 0.5), 0.6), [2.1, 1.5, 1.8], 150, { net: [10, 7] }), { solid: 'only', floor: 'stone' })
  site.way({ id: 'bough', points: line.map((p, i): V3 => [p[0], p[1] + 0.3 + 0.132 * i, p[2]]), pull: 2.4 })
}
