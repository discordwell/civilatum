import type { Sink } from '../../../../deadwatch/ending/mesh'
import { Distant } from '../../../../roll/props/kit'
import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import { say } from '../../../ride'
import { loosen } from '../../../ride/loose'
import type { Actor, LooseKind, RGB, Site, State, World } from '../../../types'
import { ALP } from '../../stuff'
import type { Grown } from './grow'
import { add, BASKET, BELL, bitAt, GIVES, longOf, sub, type V3 } from './plan'
import { CROWN, shake, type CrownMe } from './shaken'
import { rings } from './wood'

// The apples: as large as his wheel, green, with a red cheek where the sun has been. They hang there until somebody comes down hard in the tree: then down they come, one, two, and one a moment later. What has fallen lies in the grass and can be rolled about.

const R = 0.67
/** An apple by its outline, from the eye at its bottom to where its stalk goes in. */
const OUTLINE: readonly (readonly [up: number, out: number])[] = [[-0.74, 0.05], [-0.8, 0.12], [-0.9, 0.27], [-0.86, 0.46], [-0.66, 0.7], [-0.36, 0.89], [0, 1], [0.34, 1.0], [0.62, 0.86], [0.82, 0.62], [0.88, 0.4], [0.8, 0.22], [0.62, 0.08], [0.56, 0.02]]
/** `cheek`: how red it is; each its own way round. */
function apple(s: Sink, cheek: number, seed: number): void {
  const far = s instanceof Distant, segs = far ? 9 : 22, rows = far ? OUTLINE.filter((_, i) => [1, 3, 5, 7, 9, 11, 13].includes(i)) : OUTLINE
  const at = (i: number, k: number): { p: V3; n: V3; c: RGB } => {
    const [up, out] = rows[i]!, a = (k / segs) * Math.PI * 2, five = 1 + 0.035 * Math.cos(a * 5 + seed) * (1 - Math.abs(up)) + 0.03 * Math.cos(a * 2 + seed * 3), [u0, o0] = rows[Math.max(i - 1, 0)]!, [u1, o1] = rows[Math.min(i + 1, rows.length - 1)]!
    const l = Math.hypot(u1 - u0, o1 - o0) || 1, n: V3 = [(Math.cos(a) * (u1 - u0)) / l, -(o1 - o0) / l, (Math.sin(a) * (u1 - u0)) / l]
    // The cheek is on one side and runs out in stripes from the stalk down; in the hollow of the stalk it is brown.
    const sun = 0.5 + 0.5 * Math.cos(a - 0.6), stripe = 0.5 + 0.5 * hills(a * 7 + seed, up * 0.8, 5), red = clamp(rise(0.45, 1, sun * 0.8 + up * 0.18 + 0.2 * stripe) * cheek * 1.15)
    const green: RGB = [mix(0.46, 0.66, sun), mix(0.56, 0.62, sun), 0.13], ripe: RGB = [mix(0.66, 0.5, stripe), 0.1 + 0.06 * stripe, 0.08], brown = rise(0.32, 0.1, out) * (up > 0 ? 1 : 0.8)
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
const kind = (id: string, cheek: number, seed: number): LooseKind => ({ id, shape: 'ball', half: [R, R, R], mass: 0.3, bounce: 0.34, noise: 'sack', back: 90, seen: 260, plain: 24, draw: (s) => apple(s, cheek, seed) })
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

/** The crown as somebody who has a will of his own: it trembles, it lets go of what is ripe, and its thinnest limb bends under him. */
export const crown: Actor<CrownMe & { /** Still to fall: when, and which. */ due: { tick: number; i: number }[] }> = {
  id: CROWN, at: [-188, 80, -30], wakes: 200, seen: 0,
  begin: () => ({ shaken: { at: [0, 0, 0], tick: -10000, hard: 0 }, give: [0, 0, 0], giveV: [0, 0, 0], due: [] }),
  step(me, s, w) {
    // Whoever lands hard on it, or right under it.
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
    bends(me, s)
  },
  draw() {},
}
/** Thud, thud, and one a moment later. */
function ripe(me: { due: { tick: number; i: number }[] }, s: State, w: World, at: V3, hard: number): void {
  if (me.due.length) return
  const near = hangingIn(w).filter(({ i }) => !s.loose.some((l) => l.i === i)).map((a) => ({ i: a.i, far: Math.hypot(...sub(a.at, at)) })).filter((a) => a.far < 26).sort((a, b) => a.far - b.far)
  const n = Math.min(near.length, hard > 0.7 ? 4 : 3)
  near.slice(0, n).forEach((a, k) => me.due.push({ i: a.i, tick: s.tick + (k === n - 1 && n > 1 ? 96 : 9 + k * 17) }))
}
/** Under him it goes down, the farther out the deeper, and swings when he has gone. */
const SOFT = { stiff: 46, damp: 3.4, gives: 5.2 }
function bends(me: CrownMe, s: State): void {
  const end = longOf(BELL), tip = bitAt(BELL, end).at, root = bitAt(BELL, end - GIVES).at, at = s.fall ? null : s.ride.at, way = sub(tip, root), l2 = way[0] ** 2 + way[2] ** 2
  const u = at ? ((at[0] - root[0]) * way[0] + (at[2] - root[2]) * way[2]) / l2 : 0, off = at ? Math.abs((at[0] - root[0]) * way[2] - (at[2] - root[2]) * way[0]) / Math.sqrt(l2) : 9
  const on = !!at && u > 0 && u < 1.12 && off < 1.6 && Math.abs(at[1] - (root[1] + way[1] * u + 0.4 + me.give[1] * u * u)) < 1.6 && (s.ride.kind === 'wheel' && s.ride.air < 4)
  const wants: V3 = on ? [0, -SOFT.gives * u * u - 0.3 * u, 0] : [0.12 * Math.sin(s.tick * 0.021), 0.1 * Math.sin(s.tick * 0.027), 0.1 * Math.sin(s.tick * 0.018)]
  const v = [0, 1, 2].map((k) => me.giveV[k]! + (SOFT.stiff * (wants[k]! - me.give[k]!) - SOFT.damp * me.giveV[k]!) / 60) as unknown as V3
  me.giveV = v
  me.give = add(me.give, v, 1 / 60)
}
export { BASKET }
