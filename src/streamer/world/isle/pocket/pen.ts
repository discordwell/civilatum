import { atIn, hex, turned, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, lathe } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Shot, type Sink, type State, type Wheel, type World } from '../../types'
import { bottom, ways, type Kind } from './kind'

// A thick marker, its cap off. Its tip is on the ground for a third of every turn: a dashed line, wherever he goes, until it is dry. One sees it from
// everywhere, and in the window called Trash.

export const INKY = hex(0xff2d87)
const body = hex(0xfbf4ea), grip = hex(0x2b2440), felt = hex(0xc91a63)
/** Dashes in it; ticks one stays; how wide it writes, and how far from the middle of his way. */
const DASHES = 170, STAYS = 5 * 3600, WIDE = 0.33, ASIDE = 0.1
/** It writes while the gap is so near the bottom, in radians; a point every so many metres. */
const WRITES = 1.45, EVERY = 0.32
/** On a lawn it writes on grass that he has rolled flat, and that stays down under the ink (draw/tread.ts). */
const LAWN = 0.06

export const pen: Kind = {
  id: 'pen', says: 'scribble', foot: 0, mid: 0.8,
  rim: [[-0.12, 1.07], [0.12, 1.07]],
  rides(g, s, w, r, c) {
    const down = bottom(r)
    // Its tail hangs out to his left, and pulls there when it is low.
    c.tug = r.air ? 0 : -1.1 * Math.max(0, Math.cos(down)) * Math.min(1, Math.abs(r.v) / 3)
    const on = !r.air && !s.fall && Math.abs(down) < WRITES && r.wet < 0.1 && g.n < DASHES
    writes(g, s, w, r, on)
  },
  draw: (sink, f) => {
    // From the corner on his left to the rim, a little right of the middle.
    const [a, b]: [V3, V3] = [[0, 0.36, -1.02], [0, 1.08, ASIDE]]
    marker(sink, upTo(f, a, b), Math.hypot(b[1] - a[1], b[2] - a[2]))
  },
  lies(sink, f, m) {
    // It stands on its tip and draws a flower, again and again.
    const t = m.t * 1.6, r = 0.55 * Math.cos(t * 2.5)
    const tip: V3 = [Math.cos(t) * r, 0.02, Math.sin(t) * r]
    const top: V3 = [tip[0] * 0.55 + 0.22, 1.5 + 0.12 * m.glad * Math.sin(m.t * 9), tip[2] * 0.55 - 0.3]
    for (let i = 0; i < 70; i++) {
      const p = (k: number): V3 => { const q = (k / 70) * 4 * Math.PI, d = 0.55 * Math.cos(q * 2.5); return [Math.cos(q) * d, 0.035, Math.sin(q) * d] }
      const [a, b] = [p(i), p(i + 1)], d = unit([b[0] - a[0], 0, b[2] - a[2]]), n: V3 = [-d[2] * 0.055, 0, d[0] * 0.055]
      const q = (v: V3, k: number): V3 => atIn(f, [v[0] + n[0] * k, v[1], v[2] + n[2] * k])
      sink.quad(q(a, -1), q(b, -1), q(b, 1), q(a, 1), f.y, INKY, STUFF.flat)
    }
    marker(sink, upTo(f, top, tip), Math.hypot(top[0] - tip[0], top[1] - tip[1], top[2] - tip[2]))
  },
}

/** y from b to a, its tip in b. */
function upTo(f: Frame, a: V3, b: V3): Frame {
  const y = unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]])
  const x = unit([y[1], -y[0], 0]), z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  const d = (v: V3): V3 => [f.x[0] * v[0] + f.y[0] * v[1] + f.z[0] * v[2], f.x[1] * v[0] + f.y[1] * v[1] + f.z[1] * v[2], f.x[2] * v[0] + f.y[2] * v[1] + f.z[2] * v[2]]
  return { o: atIn(f, b), x: d(x), y: d(y), z: d(z) }
}
function marker(s: Sink, f: Frame, long: number): void {
  lathe(s, f, [[0, 0.03], [0.02, 0.075], [0.13, 0.1]], felt, 14, 0, 'none')
  lathe(s, f, [[0.13, 0.115, grip], [0.3, 0.17, grip], [0.36, 0.2, INKY], [0.46, 0.215, body], [long - 0.3, 0.215, INKY], [long - 0.27, 0.235], [long + 0.12, 0.225], [long + 0.16, 0.19]], body, 20, 1, 'top')
}

// ---- what it has written

/** A dash: the tick, and then points, three numbers each. A new one begins every turn. */
function writes(g: { n: number; tick: number }, s: State, w: World, r: Wheel, on: boolean): void {
  const ink = (s.gifts!.ink ??= [])
  const last = ink.at(-1)
  // The one it is at has its tick below 0 until it is done.
  if (!on) {
    if (last && last[0]! < 0) last[0] = s.tick
    return
  }
  const { right } = ways(r)
  const [x, z] = [r.at[0] + right[0] * ASIDE, r.at[2] + right[2] * ASIDE]
  const point = (): number[] => {
    const on = w.solid.under(x, r.at[1] + 0.6, z)
    return [x, (on?.y ?? r.at[1]) + (on?.floor === 'grass' ? LAWN : 0), z].map((v) => Math.round(v * 100) / 100)
  }
  if (!last || last[0]! >= 0) {
    ink.push([-1, ...point()])
    g.n++
    if (g.n === DASHES) say(s, 'dry', 2, r.at)
    return
  }
  const n = last.length
  if (Math.hypot(last[n - 3]! - x, last[n - 1]! - z) > EVERY && n < 40) last.push(...point())
}
/** What has been there long enough is gone. */
export function fades(s: State): void {
  const g = s.gifts!
  if (g.ink && s.tick % 30 === 0) g.ink = g.ink.filter((d) => d[0]! < 0 || s.tick - d[0]! < STAYS)
  if (g.ink?.length === 0) g.ink = undefined
}
const flat = turned([0, 0, 0], 0).y
export function drawInk(sink: Sink, s: State, shot: Shot): void {
  for (const d of s.gifts?.ink ?? []) {
    if (d.length < 7 || Math.hypot(d[1]! - shot.at[0], d[3]! - shot.at[2]) > 150) continue
    const old = d[0]! < 0 ? 0 : Math.max(0, (s.tick - d[0]! - STAYS + 240) / 240)
    const wide = WIDE * (1 - old)
    const points = (d.length - 1) / 3
    const at3 = (i: number): V3 => [d[1 + i * 3]!, d[2 + i * 3]! + 0.045, d[3 + i * 3]!]
    let was: [V3, V3] | null = null
    for (let i = 0; i < points; i++) {
      const a = at3(Math.max(0, i - 1)), b = at3(Math.min(points - 1, i + 1)), p = at3(i)
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
      const k = wide * (i === 0 || i === points - 1 ? 0.72 : 1)
      const n: V3 = [(-(b[2] - a[2]) / l) * k, 0, ((b[0] - a[0]) / l) * k]
      const now: [V3, V3] = [[p[0] + n[0], p[1], p[2] + n[2]], [p[0] - n[0], p[1], p[2] - n[2]]]
      if (was) sink.quad(was[0], now[0], now[1], was[1], flat, INKY, STUFF.flat)
      was = now
    }
  }
}
