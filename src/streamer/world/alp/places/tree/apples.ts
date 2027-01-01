import { atIn, ball, turned, type Sink } from '../../../../deadwatch/ending/mesh'
import { Distant } from '../../../../roll/props/kit'
import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import { say } from '../../../ride'
import { loosen } from '../../../ride/loose'
import type { Actor, LooseKind, RGB, Site, State, World } from '../../../types'
import { ALP } from '../../stuff'
import type { Grown } from './grow'
import { add, PIVOT, sub, type V3 } from './plan'
import { CROWN, shake, type CrownMe } from './shaken'
import { rings } from './wood'

// The apples: as large as his wheel, green, with a red cheek where the sun has been. They hang there until somebody comes down hard in the tree: then down they come, one, two, and one a moment later. What has fallen lies in the grass and can be rolled about.

const R = 0.67
/** An apple by its outline, from the eye at its bottom to where its stalk goes in. */
const OUTLINE: readonly (readonly [up: number, out: number])[] = [[-0.74, 0.05], [-0.8, 0.12], [-0.9, 0.27], [-0.86, 0.46], [-0.66, 0.7], [-0.36, 0.89], [0, 1], [0.34, 1.0], [0.62, 0.86], [0.82, 0.62], [0.88, 0.4], [0.8, 0.22], [0.62, 0.08], [0.56, 0.02]]
/** `cheek`: how red it is; each its own way round. */
function apple(s: Sink, cheek: number, seed: number): void {
  const far = s instanceof Distant, segs = far ? 9 : 34, rows = far ? OUTLINE.filter((_, i) => [1, 3, 5, 7, 9, 11, 13].includes(i)) : OUTLINE
  const at = (i: number, k: number): { p: V3; n: V3; c: RGB } => {
    const [up, out] = rows[i]!, a = (k / segs) * Math.PI * 2, five = 1 + 0.035 * Math.cos(a * 5 + seed) * (1 - Math.abs(up)) + 0.03 * Math.cos(a * 2 + seed * 3), [u0, o0] = rows[Math.max(i - 1, 0)]!, [u1, o1] = rows[Math.min(i + 1, rows.length - 1)]!
    const l = Math.hypot(u1 - u0, o1 - o0) || 1, n: V3 = [(Math.cos(a) * (u1 - u0)) / l, -(o1 - o0) / l, (Math.sin(a) * (u1 - u0)) / l]
    // The cheek is on one side and runs out in stripes from the stalk down, farther here and less there; in the hollow of the stalk it is brown. (With an even edge, and green round the eye at its bottom, it had been a target: an art director, 2027-01-01.)
    const [x, z] = [Math.cos(a), Math.sin(a)], sun = 0.5 + 0.5 * Math.cos(a - 0.6), stripe = 0.5 + 0.5 * hills(x * 11 + seed * 5, z * 11 + up * 0.6, 5), spot = hills(x * 1.5 + seed * 3, z * 1.5 + up * 1.3, 7)
    const red = clamp(rise(0.4, 1, sun * 0.62 + (1 - Math.abs(up - 0.2)) * 0.14 + 0.24 * spot + 0.2 * stripe + 0.06) * cheek * 1.15)
    const green: RGB = [mix(0.46, 0.66, sun), mix(0.56, 0.62, sun), 0.13], ripe: RGB = [mix(0.66, 0.5, stripe), 0.1 + 0.06 * stripe, 0.08], brown = up > 0 ? rise(0.32, 0.1, out) : 0.9 * rise(0.16, 0.06, out)
    return { p: [Math.cos(a) * out * R * five, up * R, Math.sin(a) * out * R * five], n, c: [0, 1, 2].map((q) => mix(mix(green[q]!, ripe[q]!, red), [0.4, 0.31, 0.14][q]!, brown)) as unknown as RGB }
  }
  s.room((rows.length - 1) * segs * 6)
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < segs; k++) {
    const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i, k + 1), at(i - 1, k + 1)]
    for (const { p, n, c: tint } of [a, b, c, a, c, d]) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], tint, ALP.skin)
  }
  stalk(s, seed)
}
function stalk(s: Sink, seed: number): void {
  const line: V3[] = [[0, 0.5 * R, 0], [0.03, 0.95 * R, 0.02], [0.12 * Math.cos(seed), 1.35 * R, 0.12 * Math.sin(seed)]], net = rings(line, [0.045, 0.04, 0.06]), n = 5
  s.room(n * 12)
  for (let i = 1; i < net.length; i++) for (let k = 0; k < n; k++) {
    const p = (j: number, q: number): [V3, V3] => { const r = net[j]!, a = (q / n) * Math.PI * 2, o = add([r.x[0] * Math.cos(a), r.x[1] * Math.cos(a), r.x[2] * Math.cos(a)], r.z, Math.sin(a)); return [add(r.o, o, r.rx), o] }
    for (const [at, m] of [p(i - 1, k), p(i, k), p(i, k + 1), p(i - 1, k), p(i, k + 1), p(i - 1, k + 1)]) s.corner(...at, ...m, [0.33, 0.25, 0.13], ALP.bark)
  }
}
const kind = (id: string, cheek: number, seed: number): LooseKind => ({ id, shape: 'ball', half: [R, R, R], mass: 0.3, bounce: 0.34, noise: 'sack', back: 90, hangs: true, seen: 260, plain: 24, draw: (s) => apple(s, cheek, seed) })
export const APPLES = [kind('apple.red', 1, 1), kind('apple.half', 0.75, 2.4), kind('apple.green', 0.3, 4)] as const
export const isApple = (k: LooseKind): boolean => k.id.startsWith('apple.')

/** In the grass, where the wind has thrown them: near the trunk and down the slope, one with a wasp in it. */
const FALLEN: readonly (readonly [x: number, z: number])[] = [[-201.5, -30.5], [-199, -21.5], [-182, -21], [-176.5, -26], [-194, -14], [-179.5, -9], [-186, -3], [-203, -42.5], [-190.5, -17], [-172, -14.5], [-212, -34.5]]
export const WASP: V3 = [-201.5, 0, -30.5]

export function hangApples(site: Site, { apples }: Grown): void {
  for (const [i, at] of apples.entries()) site.loose(APPLES[Math.floor(hash(i, 3) * 2.6)]!, at[0], at[2], { y: at[1], abs: true, yaw: hash(i, 5) * 6.28, tilt: [(hash(i, 6) - 0.5) * 0.5, (hash(i, 7) - 0.5) * 0.5] })
  for (const [i, [x, z]] of FALLEN.entries()) site.loose(APPLES[i % 3]!, x, z, { y: R * 0.86, yaw: i * 2.1, tilt: [1.2 * hash(i, 8), 1.5 * hash(i, 9)] })
}

/** Those that hang in the tree, by their number among all loose things of the map. */
const hanging = new WeakMap<World, readonly { i: number; at: V3 }[]>()
const hangingIn = (w: World): readonly { i: number; at: V3 }[] => {
  let all = hanging.get(w)
  if (!all) hanging.set(w, (all = w.loose.flatMap(({ kind: k, at }, i) => (isApple(k) && at[1] > 56 ? [{ i, at }] : []))))
  return all
}

/** The crown as somebody who has a will of his own: it trembles, and it lets go of what is ripe. */
export const crown: Actor<CrownMe & { /** Still to fall: when, and which. */ due: { tick: number; i: number }[] }> = {
  id: CROWN, at: [-188, 80, -30], wakes: 200, seen: 150,
  begin: () => ({ shaken: { at: [0, 0, 0], tick: -10000, hard: 0 }, due: [] }),
  step(me, s, w) {
    // The swing pulls at its limb, and the twig that has thrown him whips back.
    for (const m of s.moments) if (m.tick === s.tick && ((m.kind === 'swing-end' && m.power > 0.62) || m.kind === 'twig-throws')) ripe(me, s, w, m.kind === 'swing-end' ? PIVOT : m.at, 0.5)
    // Whoever lands hard on it, or bumps into it.
    for (const m of s.moments) if (m.tick === s.tick && (m.kind === 'land' || m.kind === 'fall' || m.kind === 'bump') && m.power > 0.34 && Math.hypot(m.at[0] + 189, m.at[2] + 31) < 44 && m.at[1] > 58) {
      shake(s, m.at, clamp(0.35 + m.power * 0.7))
      ripe(me, s, w, m.at, m.power)
    }
    me.due = me.due.filter(({ tick, i }) => {
      if (s.tick < tick) return true
      const { at } = w.loose[i]!
      if (!s.loose.some((l) => l.i === i)) {
        loosen(w, s, i, { at, v: [hash(i, s.tick) - 0.5, 0, hash(s.tick, i) - 0.5], w: [2 * hash(i, 1) - 1, 0, 2 * hash(i, 2) - 1] })
        say(s, 'apple', 2, at, 0.6, CROWN)
      }
      return false
    })
  },
  // And a few leaves let go with it, and take their time.
  draw({ shaken: { at, tick, hard } }, sink, s) {
    const t = (s.tick - tick) / 60
    if (t < 0 || t > 9 || hard < 0.3) return
    for (let i = 0; i < Math.round(26 * hard); i++) drifts(sink, i, t - 0.5 * hash(i, 11), at, tick)
  },
}
/** One leaf on its way down: it goes to and fro, and turns over at each end. */
function drifts(s: Sink, i: number, t: number, at: V3, seed: number): void {
  const n = hash(i, seed), down = t * (2.1 + 1.6 * hash(i, 12)), side = Math.sin(t * (1.7 + n) + i * 2) * 1.7, a = i * 2.4 + 0.5 * Math.sin(t + i), r = 1.5 + 8 * Math.sqrt(hash(i, 13))
  if (t < 0 || down > 34) return
  const o: V3 = [at[0] + Math.cos(a) * r + side * Math.cos(i) + t * 0.5, at[1] + 2 + 7 * hash(i, 14) - down, at[2] + Math.sin(a) * r + side * Math.sin(i) + t * 0.35]
  const f = turned(o, i + t * 0.8, 0.9 * Math.cos(t * (1.7 + n) + i * 2), 0.5 * Math.sin(t * 2.3 + i)), k = 0.62 + 0.25 * n, c: RGB = n > 0.55 ? [0.62, 0.53, 0.16] : [0.34, 0.45, 0.14]
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x * k, y * k, z * k]), rim = [[-1, 0], [-0.45, 0.42], [0.2, 0.46], [0.75, 0.2], [1.05, 0]] as const
  s.room(24)
  for (const q of [-1, 1]) for (let j = 1; j < rim.length; j++) {
    const [[x0, z0], [x1, z1]] = [rim[j - 1]!, rim[j]!], n3: V3 = [f.y[0] - f.z[0] * q * 0.35, f.y[1] - f.z[1] * q * 0.35, f.y[2] - f.z[2] * q * 0.35]
    for (const [x, z] of [[x0, 0], [x0, z0], [x1, z1], [x0, 0], [x1, z1], [x1, 0]] as const) s.corner(...p(x, 0.32 * z - 0.16 * x * x, z * q), ...n3, c, ALP.leaf)
  }
}
/** Thud, thud, and one a moment later. */
function ripe(me: { due: { tick: number; i: number }[] }, s: State, w: World, at: V3, hard: number): void {
  if (me.due.length) return
  const near = hangingIn(w).filter(({ i }) => !s.loose.some((l) => l.i === i)).map((a) => ({ i: a.i, far: Math.hypot(...sub(a.at, at)) })).filter((a) => a.far < 26).sort((a, b) => a.far - b.far)
  const n = Math.min(near.length, hard > 0.7 ? 4 : 3)
  near.slice(0, n).forEach((a, k) => me.due.push({ i: a.i, tick: s.tick + (k === n - 1 && n > 1 ? 96 : 9 + k * 17) }))
}

/** There is a wasp in one of them. She has eaten herself a door, comes out, goes round it, goes in again. Whoever rolls the apple away has her round his ears for a moment. */
interface WaspMe { up: number; tick: number }
const wasp: Actor<WaspMe> = {
  id: 'tree.wasp', at: WASP, wakes: 60, seen: 40,
  begin: () => ({ up: 0, tick: 0 }),
  step(me, s, w) {
    me.tick = s.tick
    const i = hers(w), l = s.loose.find((o) => o.i === i)
    me.up += (+!!(l && Math.hypot(...l.v) > 0.4) - me.up) * (l ? 0.05 : 0.01)
  },
  draw(me, sink, s, _shot, w) {
    const i = hers(w), at = s.loose.find((o) => o.i === i)?.at ?? w.loose[i]?.at
    if (!at) return
    const t = me.tick / 60, walk = Math.sin(t * 0.37) * 1.4 + 0.3 * Math.sin(t * 2.9), u = me.up, him = add(s.ride.at, [0, 1, 0], 3)
    const on: V3 = [at[0] + Math.sin(walk) * 0.5, at[1] + 0.6 * Math.cos(walk * 0.8) + 0.07, at[2] + 0.35 * Math.cos(t * 0.5)], fly: V3 = [him[0] + Math.cos(t * 7) * 1.7, him[1] + 0.5 * Math.sin(t * 5), him[2] + Math.sin(t * 7) * 1.7]
    const o: V3 = [mix(on[0], fly[0], u), mix(on[1], fly[1], u), mix(on[2], fly[2], u)], f = turned(o, u > 0.3 ? -t * 7 - 1.6 : t * 0.7 + walk, 0, 0.05 * Math.sin(t * 9)), p = (x: number, y = 0, z = 0) => ({ ...f, o: atIn(f, [x, y, z]) })
    ball(sink, p(0.14), [0.09, 0.08, 0.08], [0.05, 0.04, 0.03], ALP.skin, 8)
    ball(sink, p(0.27, -0.01), [0.06, 0.07, 0.07], [0.62, 0.45, 0.05], ALP.skin, 8)
    for (let k = 0; k < 5; k++) ball(sink, p(-0.03 - k * 0.075, -0.015 * k), [0.055, 0.085 - 0.004 * (k - 1.5) ** 2 - (k === 4 ? 0.02 : 0), 0.085 - 0.004 * (k - 1.5) ** 2 - (k === 4 ? 0.02 : 0)], k % 2 ? [0.05, 0.04, 0.03] : [0.72, 0.53, 0.05], ALP.skin, 8)
    for (const k of [-1, 1]) sink.quad(atIn(f, [0.12, 0.07, 0.03 * k]), atIn(f, [-0.28, 0.1 + 0.1 * u, (0.12 + 0.2 * u) * k]), atIn(f, [-0.33, 0.09 + 0.1 * u, (0.05 + 0.2 * u) * k]), atIn(f, [0.06, 0.07, 0.02 * k]), f.y, [0.6, 0.56, 0.46], ALP.petal)
  },
}
/** Which of all the loose things is hers. */
const whose = new WeakMap<World, number>()
const hers = (w: World): number => { let i = whose.get(w); if (i === undefined) whose.set(w, (i = w.loose.findIndex(({ kind: k, at }) => isApple(k) && Math.hypot(at[0] - WASP[0], at[2] - WASP[2]) < 0.1))); return i }
export const waspIn = (site: Site): void => site.actor(wasp)
