import { add, atIn, ball, box, cross, dirIn, hex, mix3, Sink, stamp, sub, turned, unit } from '../../../deadwatch/ending/mesh'
import { line } from '../../../roll/props/kit'
import { cone } from '../../../roll/props'
import { hatOf } from '../../hero/hats'
import { towerHigh } from '../../ride/hats'
import { clamp } from '../../ride/tuning'
import type { Frame, State, V3 } from '../../types'
import { BALL, crumpled, rolled } from './ball'
import type { Beetle } from './beetle'

// What the beetle looks like, and his ball.

const shell = hex(0x26346b), sheen = hex(0x3f5bb0), belly = hex(0x1b1f3c), leg = hex(0x2a2140), white = hex(0xfff5d7), black = hex(0x1b1426), nose = hex(0x5a74c8)

/** Ticks: he bends down, and kicks; and he watches it go. */
export const KICK = { bends: 34, watches: 40 }

type On = { at: V3; go: V3 }
const ease = (u: number): number => { const v = clamp(u); return v * v * (3 - 2 * v) }

/** He and his ball `b`, whose middle that is; `he`: his feet. */
export function paint(sink: Sink, me: Beetle, b: On, he: On, s: State, eye: V3): void {
  crumpled(sink, rolled(b.at, b.go, me.rolled))
  const { at, go } = he
  const up = unit(cross(cross(go, [0, 1, 0]), go))
  const upward = Math.atan2(-go[2], go[0])
  const far = Math.hypot(at[0] - eye[0], at[2] - eye[2]) > 38
  const age = (s.tick - me.since) / 60
  const his = s.fall ? s.fall.him.at : s.ride.at
  const seen = Math.atan2(at[2] - his[2], his[0] - at[0])
  const off = Math.hypot(his[0] - at[0], his[2] - at[2])
  const close = off < 16
  const beat = me.legs * 6.283
  const wears = { far, hat: hatWorn(me, s) }
  // On his way down whoever is before him is jumped over, with all that he has on his head.
  const tall = towerHigh(s), reach = 6 + tall * 0.5
  const over = me.does === 'runs' && off < reach && Math.abs(his[1] - at[1]) < 5 ? Math.cos((off / reach) * Math.PI * 0.5) * (4 + tall) * Math.min(1, age * 2) : 0
  const runs = (yaw: number, nose: number): void => {
    const hop = Math.max(Math.abs(Math.sin(beat)) * 0.32, over)
    body(sink, turned(add(at, up, hop), yaw, 0, Math.sin(beat) * 0.12 + nose), { ...wears, beat, nod: 0.1, look: 0, tip: close && Math.abs(his[1] - at[1]) < 4 ? 1 : 0, feelers: 0.2, holds: true })
  }
  /** He stands about and looks at whoever comes; close to him he takes his hat off. */
  const looks = (yaw: number, nod = 0): void => body(sink, turned(at, yaw), { ...wears, beat: 0, nod, look: 0, tip: off < 11 ? ease((11 - off) / 3) : 0, feelers: 0.4 + me.feelers / 70, holds: off < 11 })
  if (me.does === 'thanks') {
    // Up onto his ball; once round on it; then down again, without his hat.
    const u = Math.min(1, age / 0.5), d = Math.max(0, Math.min(1, (age - 3.5) / 0.5))
    const high = (u - d) * BALL * 1.95 + Math.sin(Math.PI * Math.min(1, u)) * 1.2 * (1 - d)
    const o = add(add(at, sub([b.at[0], b.at[1] - BALL, b.at[2]], at), u - d), [0, 1, 0], Math.max(0, high))
    const turns = upward + Math.max(0, Math.min(1, (age - 0.7) / 1.5)) * 2 * Math.PI
    const bow = Math.max(0, Math.sin(Math.max(0, Math.min(1, (age - 2.4) / 0.9)) * Math.PI))
    return body(sink, turned(o, age > 2.2 ? seen : turns, 0, -bow * 0.5), { beat: 0, nod: bow * 0.4, look: 0, tip: bow, feelers: 1, far, hat: age > 2.8 && !hatless(s, me) ? null : hatWorn(me, s) })
  }
  if (me.does === 'pushes') {
    const u = me.up ?? 0
    if (u < 0.5) {
      // Backwards, head down, his hind legs on it, as they do.
      const f = turned(add(add(add(at, up, 0.55), sub(b.at, at), u), [0, 1, 0], 9 * u * (1 - u)), upward + Math.PI, 0, -0.62 * (1 - u))
      return body(sink, f, { ...wears, beat, nod: -0.25, look: close ? Math.sin(s.tick / 40) * 0.5 : 0, tip: 0, feelers: me.feelers / 70, hind: true })
    }
    // On top of it he walks, and it rolls away under him: he is no better off than whoever pushes it, and waves him on.
    const f = turned(add(mix3(add(at, up, 0.55), add(b.at, [0, 1, 0], BALL * 0.98), u), [0, 1, 0], 9 * u * (1 - u)), upward + Math.PI + 0.12 * Math.sin(s.tick / 13), 0, 0.1 * Math.sin(s.tick / 9))
    return body(sink, f, { ...wears, beat, nod: -0.3, look: 0, tip: 0.6 + 0.4 * Math.sin(s.tick / 7), feelers: 1, holds: true })
  }
  if (me.does === 'kicks' || (me.does === 'follows' && age < KICK.watches / 120)) {
    // He bends down and draws his legs in; and out they go.
    const u = me.does === 'kicks' ? ease((s.tick - me.since) / KICK.bends) : 0
    const out = me.does === 'kicks' ? -u : 1 - age / (KICK.watches / 120)
    const f = turned(add(add(at, up, 0.55 - 0.2 * u + Math.max(0, out) * 0.7), go, 0.25 * u - 0.5 * Math.max(0, out)), upward + Math.PI, 0, -0.62 - 0.14 * u - 0.3 * Math.max(0, out))
    return body(sink, f, { ...wears, beat: 0, nod: -0.25 + 0.3 * u, look: 0, tip: Math.max(0, out) * 0.5, feelers: u, hind: true, kick: out })
  }
  if (me.does === 'follows') return me.trots ? runs(upward, Math.asin(go[1])) : me.kick ? looks(upward, 0.42) : looks(seen)
  if (me.does === 'runs') return runs(upward + Math.PI, -Math.asin(go[1]))
  if (me.does === 'waits') return looks(close ? seen : upward)
  if (me.does === 'stands') {
    // He watches it go, all the way. Then he looks at you.
    const [x, z] = [b.at[0] - at[0], b.at[2] - at[2]]
    const yaw = age < 0.75 ? Math.atan2(-z, x) : seen
    return body(sink, turned(at, yaw), { ...wears, beat: 0, nod: 0, look: 0, tip: 0, feelers: 0 })
  }
  // It is up there. He gives it a turn, steps back, and looks.
  const [x, z] = [b.at[0] - at[0], b.at[2] - at[2]]
  const cock = Math.sin(age * 1.3) * 0.18
  body(sink, turned(at, Math.atan2(-z, x), cock * 0.4), { ...wears, beat: 0, nod: -0.16 + 0.1 * Math.sin(age * 2), look: cock * 2, tip: 0, feelers: 0.6 + me.feelers / 70 })
}
const hatless = (s: State, me: Beetle): boolean => me.times === 0 && !s.found.includes('top')
const hatWorn = (me: Beetle, s: State): 'top' | 'cone' => (me.times > 0 && s.found.includes('top') ? 'cone' : 'top')

interface Pose { beat: number; nod: number; look: number; tip: number; feelers: number; hat: 'top' | 'cone' | null; hind?: boolean; /** His hind legs: drawn in (-1) or all the way out (1). */ kick?: number; holds?: boolean; far?: boolean }

/** He, 2.6 m long, on y 0, facing +x. */
function body(s: Sink, f: Frame, p: Pose): void {
  // Round enough for where he is.
  const n = (sides: number): number => (p.far ? Math.ceil(sides / 2.6) : sides)
  const at = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  const part = (o: V3, yaw = 0, roll = 0): Frame => {
    const g = turned([0, 0, 0], yaw, 0, roll)
    return { o: atIn(f, o), x: dirIn(f, g.x), y: dirIn(f, g.y), z: dirIn(f, g.z) }
  }
  // Two wing cases with a line between them, and under them a belly.
  for (const z of [-1, 1]) ball(s, part([-0.35, 1.04, 0.09 * z], 0.05 * z), [1.22, 0.86, 0.82], z < 0 ? shell : hex(0x2b3b78), 1, n(18), 0, 0.62)
  ball(s, part([-0.3, 0.98, 0]), [1.12, 0.5, 0.78], belly, 0, n(14), 0.45, 1)
  box(s, part([-0.35, 1.89, 0]), [0.8, 0.03, 0.028], belly)
  for (const z of [-1, 1]) ball(s, part([-0.05, 1.68, 0.36 * z], 0, 0.15), [0.42, 0.06, 0.1], sheen, 3, n(8))
  ball(s, part([0.78, 1.06, 0]), [0.56, 0.62, 0.78], shell, 1, n(16))
  // His head goes where he looks.
  const h = part([1.24, 1.12, 0], p.look, p.nod)
  const on = (x: number, y: number, z: number): V3 => atIn(h, [x, y, z])
  const face = (o: V3): Frame => ({ ...h, o })
  ball(s, face(on(0.18, 0, 0)), [0.48, 0.44, 0.52], shell, 1, n(14))
  ball(s, face(on(0.5, -0.2, 0)), [0.3, 0.14, 0.44], nose, 1, n(12))
  for (const z of [-1, 1]) {
    ball(s, face(on(0.42, 0.28, 0.24 * z)), [0.2, 0.25, 0.2], white, 0, n(12))
    ball(s, face(on(0.57, 0.27, 0.22 * z)), [0.08, 0.12, 0.09], black, 0, n(8))
    // Feelers with a little fan at the end: up when he hears something.
    const [a, b] = [on(0.5, 0.05, 0.42 * z), on(0.85, 0.22 + p.feelers * 0.5, (0.72 - p.feelers * 0.12) * z)]
    line(s, h, sub3(h, a), sub3(h, b), 0.035, leg)
    ball(s, face(b), [0.13, 0.06, 0.1], hex(0xe58437), 0, n(8))
  }
  // Six legs: three and three in turn.
  for (const z of [-1, 1]) for (const i of [0, 1, 2]) {
    const phase = p.beat + (i % 2 ? Math.PI : 0) + (z > 0 ? Math.PI : 0)
    const root: V3 = [0.75 - i * 0.68, 0.78, 0.6 * z]
    let foot: V3 = [0.95 - i * 0.95 + Math.cos(phase) * 0.34, Math.max(0, Math.sin(phase)) * 0.34, 1.42 * z]
    let knee: V3 = [0.85 - i * 0.8 + Math.cos(phase) * 0.12, 1.12, 1.16 * z]
    if (p.hind && i === 2) {
      const k = p.kick ?? 0
      ;[foot, knee] = [[-1.75 + Math.cos(phase) * 0.2 - k * (k > 0 ? 1 : 0.5), 1.7 + Math.sin(phase) * 0.35 + k * 0.5, 0.62 * z], [-1.35 - k * 0.45, 1.15 + k * 0.35, 1.02 * z]]
    }
    if (p.holds && i === 0 && z > 0) [foot, knee] = [[0.95, 2.05 + p.tip * 0.8, 0.52], [1.05, 1.5, 1.05]]
    line(s, f, root, knee, 0.11, leg)
    line(s, f, knee, foot, 0.085, leg)
    ball(s, part(foot), [0.13, 0.1, 0.13], leg, 0, n(8))
  }
  if (!p.hat) return
  const brim: Frame = { ...h, o: add(on(-0.02, 0.4, 0), h.y, p.tip * 0.75) }
  if (!hats[p.hat]) {
    const part = hats[p.hat] = new Sink()
    if (p.hat === 'top') hatOf('top').draw(part)
    else cone(part)
  }
  stamp(s, hats[p.hat]!, brim, p.hat === 'top' ? 0.85 : 0.8)
}
const hats: { top?: Sink; cone?: Sink } = {}
const sub3 = (h: Frame, p: V3): V3 => {
  const d = sub(p, h.o)
  return [d[0] * h.x[0] + d[1] * h.x[1] + d[2] * h.x[2], d[0] * h.y[0] + d[1] * h.y[1] + d[2] * h.y[2], d[0] * h.z[0] + d[1] * h.z[1] + d[2] * h.z[2]]
}
