import { add, hex, Sink, stamp, sub, unit, cross, type RGB } from '../../deadwatch/ending/mesh'
import type { Frame, Shot, V3 } from '../types'
import { STUFF } from '../types'

// What somebody thinks of: a round bubble of warm paper that always turns to the eye, a picture in it, two small ones down to his head. All of it is in the picture, or nothing; and it is beside the mouse, never
// over him. Who has one at all: word.ts.

/** What bubbles and sheets are of, and the line round them. Less than nothing for blue tells the painter that it is in the light of the place (draw/surface.ts `said`). */
const spoken = (c: number): RGB => { const [r, g, b] = hex(c); return [r, g, -b] }
export const PAPER = spoken(0xfff4dc), LINE = spoken(0x302035)
/** So much of what it was: they were what one saw first, and the mouse second (an art director, 2026-12-31). */
export const SMALL = 0.6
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

/** How large it is, and how high its middle hangs over `foot`. It never gets too small to read, nor in the way: farther away it is drawn larger, close by smaller. */
export function bubbleAt(foot: V3, shot: Shot, least = 0.45): { at: V3; r: number } {
  const k = Math.max(least, Math.min(2.4, Math.hypot(...sub(foot, shot.at)) / 19)) * SMALL
  return { at: add(foot, [0, 1, 0], 1.36 * k), r: 0.92 * k }
}

/** So far under the point over him his head begins. */
const HEAD = 0.3
/** Pixels between a bubble and the edge of the picture. */
const EDGE = 24
/** Where it hangs in the picture, `r` metres large round `o`, if not there: so far in that nothing of it is cut off, and beside the mouse (his middle), on the side where it is anyway. Null: whoever thinks it is not
 * in the picture. */
function inside(o: V3, r: number, foot: V3, shot: Shot, him?: V3): V3 | null {
  const p = shot.see(o), head = shot.see(foot)
  if (!p || !head || head.x < 0 || head.x > shot.w || head.y < 0 || head.y > shot.h) return null
  const all = shot.h / (2 * Math.tan(shot.wide / 2)), px = all / p.far, R = r * px + EDGE, into = (v: number, most: number): number => Math.max(R, Math.min(most - R, v))
  let [x, y] = [into(p.x, shot.w), into(p.y, shot.h)]
  const his = him && shot.see(him)
  if (his) {
    const [w, h] = [(0.95 * all) / his.far + R, (2 * all) / his.far + R]
    if (Math.abs(x - his.x) < w && Math.abs(y - his.y) < h) {
      const side = x < his.x ? -1 : 1, there = his.x + side * w, room = there > R && there < shot.w - R
      x = room ? there : his.x - side * w
    }
  }
  if (x === p.x && y === p.y) return o
  const f = toEye(o, shot)
  return add(add(o, f.x, (x - p.x) / px), f.y, (p.y - y) / px)
}

/** `foot` is the point over which it hangs, `show` how far it has popped up: 0 to 1; `least` how small it may get close by. `him`: the mouse's middle, if somebody else thinks it. `head`: whose thought it is, there end the
 * small ones; left out, he is right under it. */
export function bubble(s: Sink, foot: V3, shot: Shot, want: (s: Sink) => void, show: number, now: number, { least = 0.45, him, head = add(foot, [0, 1, 0], -HEAD) }: { least?: number; him?: V3; head?: V3 } = {}): void {
  let part = made.get(want)
  if (!part) {
    made.set(want, part = new Sink())
    want(part)
  }
  // A film has a frame, and what is thought far off in it is nobody's business.
  if (shot.talk !== undefined && Math.hypot(foot[0] - shot.at[0], foot[1] - shot.at[1], foot[2] - shot.at[2]) > shot.talk) return
  const k = show * (2 - show) * (bubbleAt(foot, shot, least).r / 0.92)
  const bob = Math.sin(now * 2.2) * 0.06
  const o = inside(add(foot, [0, 1, 0], (1.36 + bob) * k), 0.92 * k, foot, shot, him)
  if (!o) return
  const f = toEye(o, shot), down = sub(head, o), long = Math.hypot(...down) || 1
  // Down to his head, wherever that is from here: past its edge, and smaller.
  for (const [out, r] of [[0.92 + 0.17 * Math.max(1, long / k - 0.92), 0.17], [0.92 + 0.62 * Math.max(0.6, long / k - 0.92), 0.09]] as const) {
    const g = { ...f, o: add(o, down, (out * k) / long) }
    disc(s, g, (r + 0.055) * k, LINE, -0.02, 10)
    disc(s, g, r * k, PAPER, 0, 10)
  }
  disc(s, f, 0.92 * k, LINE, -0.03)
  disc(s, f, 0.86 * k, PAPER)
  // The picture: the thing itself, pressed almost flat.
  stamp(s, part, { ...f, o: add(f.o, f.z, 0.1 * k) }, [k * 1.22, k * 1.22, k * 0.1])
}
