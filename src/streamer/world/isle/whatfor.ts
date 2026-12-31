import { add, hex, mul, sub, type Sink } from '../../deadwatch/ending/mesh'
import { lastSaid } from '../ride/moments'
import { measure, write } from '../signs'
import { STUFF, type Shot, type State, type V3 } from '../types'
import { toEye } from './bubble'
import { PAPER } from './paper'
import { topOf } from './tower'

// "Sunbeams and confetti. I have won something. What?" (a stranger, 2026-12-31, three times in his first minute). In the middle of the rays stands what they are for: two or three words, as somebody would call it who has
// just seen it, over his head and whoever sits on that.

const INK = hex(0x302035)
/** How high its letters are, as a part of the picture, and at least so many pixels; so much of its width it takes at the most; so near to its upper edge it may come, and so many pixels to the others. */
const HIGH = 0.036, LEAST = 16, WIDE = 0.66, EDGE = 0.13, MARGIN = 12
/** `u`: how far the rays are, 0 to 1. The words are there as long, and a moment longer. */
export function whatFor(sink: Sink, s: State, shot: Shot, words: string, u: number): void {
  // While the window hangs over the mountain that is read, and nothing behind it (isle/story, asked here by its place in the state: this file is in the first part of the page).
  if (u <= 0 || u >= 1.25 || (s.cast.story as { show?: unknown } | undefined)?.show) return
  // Nor over what somebody wants who has just got on (wish.ts).
  if (s.tick - (lastSaid(s, 'lift-on')?.tick ?? -1e6) < 100) return
  const top = topOf(s)
  label(sink, shot, words, u, { at: add(top.o, top.y, (s.load?.tall ?? 0) + 0.3) })
}
/** Such words over a point of the world, and beside it if `x` says where across the picture, in its pixels. Upright it takes more of the width: there is no other room. */
export function label(sink: Sink, shot: Shot, words: string, u: number, { at: head, x: beside, size = 1 }: { at: V3; x?: number; size?: number }): void {
  const p = u <= 0 || u >= 1.25 ? null : shot.see(head)
  if (!p) return
  // So near the eye nothing stands before it, and it is not drawn out into streaks as he rolls (draw/rush.ts): "the words are blurred" (a stranger, 2026-12-31). `px`: pixels for a metre there.
  const near = Math.min(1, 1.5 / p.far), px = shot.h / (2 * Math.tan(shot.wide / 2)) / (p.far * near)
  const pop = u < 0.06 ? u / 0.06 : u < 0.14 ? 1.18 - 2.2 * (u - 0.06) : Math.min(1, (1.25 - u) * 8)
  let k = Math.max(HIGH * shot.h * size, LEAST) / px
  const long = measure(words, { high: k }).w * px
  k *= Math.min(1, (WIDE * shot.w) / long)
  const half = (Math.min(long, WIDE * shot.w) / 2) * 1.06 + MARGIN, x = Math.min(shot.w - half, Math.max(half, beside ?? p.x)), y = Math.max(EDGE * shot.h, p.y - k * px * 1.9)
  const f = toEye(add(shot.at, sub(head, shot.at), near), shot), o = add(add(f.o, f.x, (x - p.x) / px), f.y, (p.y - y) / px)
  // On paper of its own shape, a little askew, as if somebody had stuck it there.
  const tilt = 0.05, g = { o, x: add(f.x, f.y, tilt), y: add(f.y, f.x, -tilt), z: f.z }
  for (const [fat, colour, out] of [[2, PAPER, -0.04], [0.78, INK, 0]] as const) write(sink, { ...g, o: add(o, mul(f.z, k), out) }, words, { high: k * pop, colour, fat, stuff: STUFF.flat, seed: 7 })
}
