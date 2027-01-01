import { add, clamp, cross, dot, mul, Sink, stamp, turned, unit, WORLD, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride/moments'
import { DT, G, wrap } from '../../../ride/tuning'
import type { Actor, State } from '../../../types'
import { HOUSE, NESTS } from './plan'
import { EGG, egg, eggAt } from './straw'
import { throws, flockOf } from './flock'

// Eggs in the nests, warm, as large as his head. Whoever pushes one has company: it rolls along with him, before him, wherever he goes, over the straw, down the ladder; and it stays whole as long as nobody lets it fall from too high.

interface Egg { at: V3; v: V3; /** How it lies: the way its long side goes, and which way is up on it. */ x: V3; y: V3; /** Out of its nest since then, 0: it still lies in it. */ out: number; /** Broken, since when. */ broken: number; brown: number }
export interface EggsMe { eggs: Egg[] }
/** Harder than this, m/s, and it was an egg. */
const BREAKS = 9.4, NEAR = 1.75, LOST = 60 * 40
/** Those in the nests lie behind a board. But one of them never gets there in time, and hers lies in the straw, where he comes by. */
const BESIDE: V3 = [-146.6, HOUSE.floor + 0.3 + EGG.r, 76.2]
const laid = (): Egg[] => [...NESTS.flatMap(([, many], n) => Array.from({ length: many }, (_, k) => [eggAt(n, k), n + k] as const)), [BESIDE, 1] as const].map(([at, n]): Egg => { const f = turned(at, 0.8 + n * 2.3); return { at: f.o, v: [0, 0, 0], x: f.x, y: f.y, out: 0, broken: 0, brown: n % 2 ? 1 : 0.12 } })

export const eggs: Actor<EggsMe> = {
  id: 'hens.eggs', at: eggAt(1, 0), wakes: 200, seen: 220, roams: true,
  begin: () => ({ eggs: laid() }),
  step(me, s, w) {
    const r = s.ride, go: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
    for (const [i, e] of me.eggs.entries()) {
      if (e.broken) { if (s.tick - e.broken > LOST) me.eggs[i] = laid()[i]!; continue }
      const to: V3 = [e.at[0] - r.at[0], e.at[1] - r.at[1] - 0.9, e.at[2] - r.at[2]], far = Math.hypot(to[0], to[2]), near = Math.abs(to[1]) < 2.2 && !s.fall
      if (!e.out && !(near && far < NEAR)) continue
      if (!e.out) { e.out = s.tick; say(s, 'egg', 3, e.at, 1); r.v *= 0.8 }
      let v: V3 = add(e.v, [0, -G * DT, 0])
      if (near && far < NEAR + 0.2) {
        // He has run into it: it is off before him, and a little faster than he is.
        const n = unit([to[0] || 0.01, 0, to[2]]), want = Math.max(Math.abs(r.v) * 1.08 + 0.8, 2), had = dot(v, n)
        if (had < want) { if (want - had > 2.5) say(s, 'tok', 1, e.at, clamp((want - had) / 8)); v = add(v, n, (want - had) * 0.7) }
      } else if (near && far < 11 && Math.abs(r.v) > 1.5) {
        // Round bends it comes along: it rolls to where he will be in a moment, and waits for him when he is slow.
        const ahead = 3.4 + Math.abs(r.v) * 0.12, t = add(r.at, go, ahead * Math.sign(r.v)), d: V3 = [t[0] - e.at[0], 0, t[2] - e.at[2]], l = Math.hypot(d[0], d[2]) || 1, want = Math.abs(r.v) + clamp(l - 0.5, -1, 3) * 1.6
        v = [v[0] + ((d[0] / l) * want - v[0]) * 0.09, v[1], v[2] + ((d[2] / l) * want - v[2]) * 0.09]
      } else { const slow = 1 - 0.7 * DT; v = [v[0] * slow, v[1], v[2] * slow] }
      let at = add(e.at, v, DT), hard = 0
      for (const c of w.solid.touch(at, EGG.r)) {
        const into = dot(v, c.n)
        at = add(at, c.n, c.deep)
        if (into < 0) { hard = Math.max(hard, -into); v = add(v, c.n, -into * (into < -2 ? 1.28 : 1)) }
      }
      if (hard > 2.4 && hard < BREAKS) say(s, 'tok', 1, at, clamp(hard / 8))
      // Between the perch and the floor there is less room than an egg needs: it had been pressed down through the boards.
      if (at[1] < HOUSE.floor + EGG.r && e.at[1] >= HOUSE.floor && Math.abs(at[0] - HOUSE.x) < HOUSE.hx && Math.abs(at[2] - HOUSE.z) < HOUSE.hz) { at = [at[0], HOUSE.floor + EGG.r, at[2]]; v = [v[0], Math.max(0, v[1]), v[2]] }
      // It turns as it rolls: about the level axis across its way.
      const way = Math.hypot(v[0], v[2])
      if (way > 0.05) { const axis: V3 = [v[2] / way, 0, -v[0] / way], a = (way / EGG.r) * DT; e.x = spun(e.x, axis, a); e.y = spun(e.y, axis, a); if (way > 3) { const lie = dot(e.x, axis), side = mul(axis, Math.sign(lie) || 1); e.x = unit(add(e.x, side, 0.03)); e.y = unit(add(e.y, e.x, -dot(e.y, e.x))) } }
      Object.assign(e, { at, v })
      if (hard > BREAKS || at[1] < 0) {
        e.broken = s.tick
        say(s, 'eggbreak', 4, at, 1)
        const f = flockOf(s)
        if (f) throws(f, s, 'straw', at, 4, 2, 2)
      } else if (s.tick - e.out > LOST && Math.hypot(r.at[0] - at[0], r.at[2] - at[2]) > 60) me.eggs[i] = laid()[i]!
    }
  },
  draw(me, sink, s) {
    for (const [i, e] of me.eggs.entries()) {
      const f: Frame = { o: e.at, x: e.x, y: e.y, z: cross(e.x, e.y) }
      if (!e.broken) { stamp(sink, whole(e.brown, i + 3), f); continue }
      splat(sink, e, i, (s.tick - e.broken) * DT)
    }
  },
  where: (me) => me.eggs.find((e) => e.out)?.at ?? eggAt(1, 0),
}
/** Each is turned once and then only set down. */
const shells = new Map<number, Sink>()
function whole(brown: number, seed: number): Sink {
  let s = shells.get(seed)
  if (!s) { shells.set(seed, (s = new Sink())); egg(s, WORLD, brown, seed, 18) }
  return s
}
const spun = (p: V3, n: V3, a: number): V3 => { const [c, q] = [Math.cos(a), Math.sin(a)]; return add(add(mul(p, c), cross(n, p), q), n, dot(n, p) * (1 - c)) }
/** Two halves of a shell that rock, the white of it, and the yellow one, whole, looking up. */
function splat(s: Sink, e: Egg, i: number, t: number): void {
  const wide = 1.7 * (1 - Math.exp(-t * 9)), o = add(e.at, [0, -EGG.r + 0.06, 0]), ring = (r: number, y: number, n: number): V3[] => Array.from({ length: n }, (_, k): V3 => { const a = (k / n) * Math.PI * 2, q = r * (1 + 0.2 * Math.sin(a * 3 + i) + 0.1 * Math.sin(a * 5)); return [o[0] + Math.cos(a) * q, o[1] + y, o[2] + Math.sin(a) * q] })
  const outer = ring(wide, 0, 22), inner = ring(wide * 0.86, 0.1, 22)
  s.room(22 * 9)
  for (let k = 0; k < 22; k++) { const j = (k + 1) % 22; for (const [p, up] of [[outer[k]!, 0.3], [inner[k]!, 1], [inner[j]!, 1], [outer[k]!, 0.3], [inner[j]!, 1], [outer[j]!, 0.3], [inner[k]!, 1], [[o[0], o[1] + 0.12, o[2]] as V3, 1], [inner[j]!, 1]] as const) { const n = unit([(p[0] - o[0]) * (1 - up), up, (p[2] - o[2]) * (1 - up)]); s.corner(p[0], p[1], p[2], n[0], n[1], n[2], [0.78, 0.74, 0.6], 1) } }
  const jump = 1 + 0.22 * Math.exp(-t * 5) * Math.sin(t * 26), rows = 6
  s.room(rows * 16 * 6)
  const p = (u: number, v: number): [V3, V3] => { const a = u * Math.PI * 2, b = v * Math.PI * 0.5, n: V3 = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return [[o[0] + n[0] * 0.56 / jump, o[1] + 0.08 + n[1] * 0.42 * jump, o[2] + n[2] * 0.56 / jump], n] }
  for (let v = 0; v < rows; v++) for (let u = 0; u < 16; u++) for (const [a, b] of [[u, v], [u + 1, v], [u + 1, v + 1], [u, v], [u + 1, v + 1], [u, v + 1]] as const) { const [q, n] = p(a / 16, b / rows); s.corner(q[0], q[1], q[2], n[0], n[1], n[2], [0.86, 0.5, 0.08], 1) }
  for (const k of [1, -1]) shell(s, turned([o[0] + k * (0.7 + wide * 0.35), o[1] + 0.3, o[2] - 0.6 * k], i + k, 0.25 * Math.sin(t * 9 + k) * Math.exp(-t * 1.6), Math.PI + 0.5 * k), e.brown)
}
/** Half of it, hollow, with a jagged edge. */
function shell(s: Sink, f: Frame, brown: number): void {
  const n = 14, m = 5, c: V3 = [0.78 - 0.18 * brown, 0.74 - 0.38 * brown, 0.66 - 0.44 * brown], at = (u: number, v: number, r: number): V3 => { const a = (u / n) * Math.PI * 2, b = (v / m) * Math.PI * 0.5 + (v === m ? (u % 2 ? 0.12 : -0.1) : 0); return add(add(add(f.o, f.x, Math.sin(b) * Math.cos(a) * r * EGG.r), f.y, Math.cos(b) * r * EGG.long * 0.9), f.z, Math.sin(b) * Math.sin(a) * r * EGG.r) }
  s.room(n * m * 12)
  for (let v = 0; v < m; v++) for (let u = 0; u < n; u++) for (const [k, r] of [[1, 1], [-1, 0.94]] as const) for (const [a, b] of k > 0 ? ([[u, v], [u + 1, v], [u + 1, v + 1], [u, v], [u + 1, v + 1], [u, v + 1]] as const) : ([[u, v], [u + 1, v + 1], [u + 1, v], [u, v], [u, v + 1], [u + 1, v + 1]] as const)) { const p = at(a, b, r), q = unit(add(p, f.o, -1)); s.corner(p[0], p[1], p[2], q[0] * k, q[1] * k, q[2] * k, k > 0 ? c : [0.8, 0.77, 0.7], 1) }
}
export const eggsOf = (s: State): EggsMe | undefined => s.cast['hens.eggs'] as EggsMe | undefined
void wrap
