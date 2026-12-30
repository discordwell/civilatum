import { add, hex, Sink, stamp, sub, unit, cross, type RGB } from '../../deadwatch/ending/mesh'
import type { Frame, Shot, V3 } from '../types'
import { STUFF } from '../types'

// What somebody thinks of: a round white bubble that always turns to the eye, a picture in it, two small ones down to his head.

const paper = hex(0xfffaf0), line = hex(0x302035)
const made = new Map<(s: Sink) => void, Sink>()

/** Stands at `o` and looks at the eye. */
export function toEye(o: V3, shot: Shot): Frame {
  const z = unit(sub(shot.at, o))
  const x = unit(cross(shot.up, z))
  return { o, x, y: cross(z, x), z }
}

export function disc(s: Sink, f: Frame, r: number, c: RGB, deep = 0, n = 22): void {
  s.room(n * 3)
  const at = (i: number): V3 => add(add(add(f.o, f.x, Math.cos((i / n) * 6.2832) * r), f.y, Math.sin((i / n) * 6.2832) * r), f.z, deep)
  const mid = add(f.o, f.z, deep)
  for (let i = 0; i < n; i++) for (const p of [mid, at(i), at(i + 1)]) s.corner(p[0], p[1], p[2], f.z[0], f.z[1], f.z[2], c, STUFF.flat)
}

/** `foot` is the point over his head, `show` how far it has popped up: 0 to 1; `least` how small it may get close by. */
export function bubble(s: Sink, foot: V3, shot: Shot, want: (s: Sink) => void, show: number, now: number, least = 0.45): void {
  let part = made.get(want)
  if (!part) {
    made.set(want, part = new Sink())
    want(part)
  }
  const far = Math.hypot(foot[0] - shot.at[0], foot[1] - shot.at[1], foot[2] - shot.at[2])
  // A film has a frame, and what is thought far off in it is nobody's business.
  if (far > (shot.talk ?? Infinity)) return
  // It never gets too small to read, nor in the way: farther away it is drawn larger, close by smaller.
  const k = show * (2 - show) * Math.max(least, Math.min(2.4, far / 19))
  const bob = Math.sin(now * 2.2) * 0.06
  const f = toEye(add(foot, [0, 1, 0], (1.36 + bob) * k), shot)
  for (const [y, x, r] of [[-1.02, -0.3, 0.19], [-1.3, -0.44, 0.1]]) {
    const g = { ...f, o: add(add(f.o, f.y, y * k), f.x, x * k) }
    disc(s, g, (r + 0.055) * k, line, -0.02, 10)
    disc(s, g, r * k, paper, 0, 10)
  }
  disc(s, f, 0.92 * k, line, -0.03)
  disc(s, f, 0.85 * k, paper)
  // The picture: the thing itself, pressed almost flat.
  stamp(s, part, { ...f, o: add(f.o, f.z, 0.1 * k) }, [k * 1.15, k * 1.15, k * 0.1])
}
