import { add, clamp, cross, hex, mul, tube, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { puff } from '../../../../roll/props/kit'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { STUFF, type Actor, type Site } from '../../../types'
import { pinsActor, type PinsState } from '../pins'
import { F, PINS, PINS_LATER, PIPE } from '../plan'

// A half pipe with ten pins behind it is a gutter: whatever has been rolling to and fro in it comes out after him, a bowling ball with three holes and a face made of them. The first time it goes past the pins by a hand.
// The second time it does not.

interface Rolls extends Beat { inside: number; side: number; from: V3 }
const R = 1.45, FAST = 26 / 60, BEHIND = 2.5
const BALL: RGB = [1.55, 1.3, 0.12], SHINE: RGB = [1.7, 1.6, 1.1], HOLE = hex(0x1d1428)

/** Its way: out of the pipe beside him, round to the pins, and through them or past them. */
function wayOf(m: Rolls): readonly V3[] {
  const [x, , z] = m.from, hits = which(m, 2) === 1
  if (m.side < 0) return [[x, F, z], [PIPE.x0 - 16, F, z + 3], [PIPE.x0 - 26, F, z + 12]]
  // It comes in beside the lens and never through it, past him on his right, where the picture is open, right across before his nose, and only then to the pins.
  const end: readonly V3[] = hits ? [[PINS.x + 7.2, F, PINS_LATER.z + 5.6], [PINS.x + 5, F, PINS_LATER.z - 3], [PINS.x + 2, F, PINS_LATER.z - 12]] : [[PINS.x + 13.2, F, PINS_LATER.z + 6], [PINS.x + 14.8, F, PINS_LATER.z - 2], [PINS.x + 15, F, PINS_LATER.z - 12]]
  return [[x, F, z], [PIPE.x1 + 3.5, F, z - 0.9], [PIPE.x1 + 12, F, z - 6], ...end]
}
/** So far along it, on a soft line. */
function along(way: readonly V3[], d: number): { at: V3; go: V3; done: boolean } {
  let left = d
  for (let i = 0; i < way.length - 1; i++) {
    const [a, b, c, e] = [way[Math.max(0, i - 1)]!, way[i]!, way[i + 1]!, way[Math.min(way.length - 1, i + 2)]!], long = Math.hypot(c[0] - b[0], c[2] - b[2])
    if (left > long && i < way.length - 2) { left -= long; continue }
    const u = Math.min(1, left / long), on = (k: 0 | 2, t: number): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t)
    const go = unit([on(0, u + 0.02) - on(0, u - 0.02), 0, on(2, u + 0.02) - on(2, u - 0.02)])
    return { at: [on(0, u), F, on(2, u)], go, done: left >= long }
  }
  return { at: way.at(-1)!, go: [1, 0, 0], done: true }
}
/** It runs out of breath at its end. */
const farAt = (t: number, long: number): number => { const s = t * FAST, soft = long - 7; return s < soft ? s : soft + 7 * (1 - Math.exp(-(s - soft) / 7)) }
const longOf = (way: readonly V3[]): number => way.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - way[i - 1]![0], p[2] - way[i - 1]![2]) : 0), 0)

const gutter: Actor<Rolls> = {
  id: 'flips.pipe.last', at: [PIPE.x1, F, PIPE.z], wakes: 90, seen: 120, sudden: true,
  begin: () => ({ ...quiet(), inside: 0, side: 1, from: [0, 0, 0] }),
  step(m, s) {
    const [x, , z] = s.ride.at, r = s.ride, t = s.tick - m.tick
    const inside = r.kind === 'wheel' && !s.fall && !s.held && x > PIPE.x0 + 1 && x < PIPE.x1 - 1 && Math.abs(z - PIPE.z) < 9
    if (inside) m.inside++
    else if (m.inside) {
      const out = x >= PIPE.x1 - 1 ? 1 : x <= PIPE.x0 + 1 ? -1 : 0
      if (out && m.inside > 70 && t > 300 && !s.fall && r.v > 2) {
        if (!beats(m, s)) return
        Object.assign(m, { side: out, from: [x - out * BEHIND, F, Math.max(PIPE.z - 2.2, Math.min(PIPE.z + 1, z)) + 4.6 * out] })
        say(s, 'marble', 2, m.from, 1)
      }
      m.inside = 0
    }
    if (t < 0 || t > 400 || m.side < 0) return
    if (t % 11 === 5 && t < 90) say(s, 'thump', 1, along(wayOf(m), farAt(t, longOf(wayOf(m)))).at, 0.5)
    const way = wayOf(m), near = longOf(way.slice(0, 4)) / FAST
    if (t !== Math.round(near)) return
    if (which(m, 2) === 0) return say(s, 'uhoh', 2, way[3]!, 0.9)
    const pins = s.cast[pinsActor.id] as PinsState | undefined, { at, go } = along(way, near * FAST)
    if (pins) Object.assign(pins, { blow: { at: s.tick, x: at[0], z: at[2], v: mul(go, 19), spares: [] }, his: true, last: s.tick })
    say(s, 'strike', 4, at, 1, 'flips.pins')
  },
  draw(m, sink, s) {
    const t = s.tick - m.tick
    if (m.n < 1 || t < 0 || t > 60 * 16) return
    const way = wayOf(m), long = longOf(way), d = farAt(t, long), { at, go } = along(way, d), side = cross(go, [0, 1, 0]), a = d / R, k = t > 60 * 15 ? (60 * 16 - t) / 60 : clamp(t / 6)
    ball(sink, { o: add(at, [0, 1, 0], R * k), x: go, y: [0, 1, 0], z: side }, -a, R * k)
  },
}
function ball(s: Sink, f: Frame, a: number, r: number): void {
  const [c, n] = [Math.cos(a), Math.sin(a)], x = add(mul(f.x, c), f.y, n), y = add(mul(f.y, c), f.x, -n), g: Frame = { o: f.o, x, y, z: f.z }
  puff(s, g, [r, r, r], BALL, 22, STUFF.gloss)
  // A stripe round it, so that one sees it roll.
  tube(s, [-1, 1].map((k) => ({ o: add(g.o, g.z, k * 0.16 * r), x: g.x, z: g.y, rx: r * 0.995, rz: r * 0.995 })), { c: SHINE, stuff: STUFF.gloss, segs: 26, caps: false })
  // Two holes and a third, larger one: it cannot believe it.
  for (const [u, v, q, tone] of [[0.36, 0.3, 0.17, HOLE], [0.36, -0.3, 0.17, HOLE], [-0.2, 0, 0.25, HOLE], [0.36, 0.3, 0.22, SHINE], [0.36, -0.3, 0.22, SHINE], [-0.2, 0, 0.31, SHINE]] as const) {
    const out = unit(add(add(mul(x, Math.sqrt(1 - u * u - v * v)), y, u), f.z, v)), e = unit(cross(out, y)), w = cross(e, out), o = add(f.o, out, r * (tone === HOLE ? 1.006 : 0.999)), N = 14
    s.room(N)
    for (let i = 0; i < N; i++) { const p = (j: number): V3 => add(add(o, e, Math.cos((j / N) * 6.2832) * q * r), w, Math.sin((j / N) * 6.2832) * q * r); for (const p_ of [o, p(i + 1), p(i)]) s.corner(p_[0], p_[1], p_[2], out[0], out[1], out[2], tone, tone === HOLE ? STUFF.flat : STUFF.gloss) }
  }
}
wears(gutter.id, {
  pose(p, s) {
    const m = s.cast[gutter.id] as Rolls | undefined, t = m && m.n > 0 && !s.fall ? s.tick - m.tick : -1
    if (!m || t < 6 || t > 150 || m.side < 0) return
    // It gives him a fright, and then he looks where it goes.
    const way = wayOf(m), { at } = along(way, farAt(t, longOf(way))), [x, y, z] = s.ride.at, [c, n] = [Math.cos(s.ride.yaw), -Math.sin(s.ride.yaw)], [dx, dz] = [at[0] - x, at[2] - z]
    Object.assign(p, { ...(t < 66 ? FACES.alarm : t < 96 ? {} : which(m, 2) === 0 ? FACES.unsure : FACES.joy), ...(t < 66 && { ears: 1 }), gaze: [dx * c + dz * n, R - 2 - y + F, dz * c - dx * n], you: t < 96 ? 0 : p.you })
  },
})
export function setGutter(site: Site): void {
  site.actor(gutter)
}
