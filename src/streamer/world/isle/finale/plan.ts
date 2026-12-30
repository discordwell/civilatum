import { atIn, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/heap/gate'
import type { Body, Floor } from '../../types'
import { partsOf, trackOf, type WindowLook } from '../story/window'

// The last window, and where one rolls on it. It stands on the very top, as high as a church, and looks north: whoever reads it has the sun behind it in the morning. Its lower
// edge lies round the button. All places in it are in metres from its middle: `u` to the right as one reads, `v` up, `w` out of it to whoever reads.
//
//   the sill       from the button to the right, to the scroll bar; whoever falls off the top comes down here
//   the scroll bar its handle takes him up, and turns him round
//   the top        back to the left, over the bar with its name: 100 m long, 4 m wide, and three round knobs to roll over
//   the end        there the arrow sticks in it, by its own fault, and is a plank out over nothing

export const LOOK: WindowLook = { title: 'Trash', text: ['Empty the trash?', 'This cannot be undone.'], buttons: ['Empty', 'Cancel'], wide: 112, high: 64, knobs: true, track: true, single: true }
const A = LOOK.wide / 2, B = LOOK.high / 2
/** Its frame is so thick; from so far behind the glass to so far before it. */
const THICK = 1.66, BACK = -2.6, FRONT = 1.34

/** The sill reaches so far out, and its middle, on which he stands as he comes out at the top. */
export const SILL = { v: -B + THICK, w: 6.5, mid: (FRONT + 6.5) / 2 } as const
/** Where the button is in it. */
export const HOME = 18
export const F: Frame = { o: [TOP[0] + HOME, TOP[1] - 0.27 - SILL.v, TOP[2] + SILL.mid], x: [-1, 0, 0], y: [0, 1, 0], z: [0, 0, -1] }
export const at = (u: number, v: number, w: number): V3 => atIn(F, [u, v, w])
/** And back: where something in the world is, on it. */
export const uvw = ([x, y, z]: V3): V3 => [F.o[0] - x, y - F.o[1], F.o[2] - z]
/** The ways to look on it: to the right as one reads, and to the left. */
export const RIGHT = Math.PI, LEFT = 0

/** The top of its frame, the middle of that, and from where to where one rolls there, from right to left. */
export const LEDGE = { v: B, w: (BACK + FRONT) / 2, half: (FRONT - BACK) / 2, from: 53, to: -53 } as const
const track = trackOf(LOOK)
/** The handle of the scroll bar: how large the plate is on which he stands. */
export const LIFT = { u: track.u, r: 3, low: SILL.v, high: LEDGE.v + 0.32 } as const
const parts = partsOf(LOOK)
/** The knobs, in the order in which he comes to them. */
export const KNOBS = (['+', '-', 'x'] as const).map((name) => ({ name, ...parts[name]! }))
export const BUTTONS = { Empty: parts.Empty!, Cancel: parts.Cancel! } as const

/** A box in it, from its middle and half its sides, turned about `w` by so much. */
const slab = (u: number, v: number, w: number, a: number, b: number, c: number, floor: Floor, turn = 0): Body => {
  const [k, n] = [Math.cos(turn), Math.sin(turn)], { x, y, z } = F
  const mix = (p: number, q: number): V3 => [x[0] * p + y[0] * q, x[1] * p + y[1] * q, x[2] * p + y[2] * q]
  return { shape: 'box', f: { o: at(u, v, w), x: mix(k, n), y: mix(-n, k), z }, half: [a, b, c], floor }
}
const FACETS = 5
/** Half as high as they are, the ropes for whoever has fallen off too often. */
export const KERB = 0.6
/** The part of a knob that looks out over the top, as flat pieces round it; pressed down by so much. */
const bump = (k: (typeof KNOBS)[number], down: number): Body[] => {
  const rise = k.v + k.a - LEDGE.v, half = Math.acos(1 - rise / k.a) * 1.02
  return Array.from({ length: FACETS }, (_, i) => {
    const a = ((i + 0.5) / FACETS - 0.5) * 2 * half, r = k.a - 0.5
    return slab(k.u + Math.sin(a) * r, k.v - down + Math.cos(a) * r, LEDGE.w, (half / FACETS) * k.a * 1.04, 0.5, LEDGE.half, 'rubber', -a)
  })
}
/** Everything one can stand on and bump into there. `cut`: the piece of the top that is marked is a body of its own, for it goes and comes back by itself (solid/cuts.ts bodyNow);
 * `down`: how far each knob is pressed; `kerbs`: along both its edges runs something soft that throws one back. */
export function bodies(near: V3, cut: { from: number; to: number } | null, down: readonly number[], kerbs = false): Body[] {
  const [u, v] = near, out: Body[] = []
  if (v < 0) {
    // The sill, round the button, and its outer edge; and both ends.
    const [l, r] = [-A + 3, LIFT.u + LIFT.r]
    out.push(slab((l + r) / 2, SILL.v - 0.7, SILL.mid, (r - l) / 2, 0.7, SILL.mid - FRONT + 0.6, 'card'), slab((l + r) / 2, SILL.v + 0.4, SILL.w + 0.3, (r - l) / 2, 1.1, 0.3, 'card'))
    for (const x of [l, r + 0.4]) out.push({ ...slab(x, SILL.v + 1.5, SILL.mid, 0.4, 2.5, 3.4, 'cloth'), gives: true })
    out.push(slab(0, 0, -0.2, A, B, 0.6, 'glass'))
    return out
  }
  const piece = (a: number, b: number): void => { if (b - a > 0.05 && b > u - 14 && a < u + 14) out.push(slab((a + b) / 2, LEDGE.v - THICK / 2, LEDGE.w, (b - a) / 2, THICK / 2, LEDGE.half, 'card')) }
  const [a, b] = [cut?.from ?? 0, cut?.to ?? 0]
  piece(LEDGE.to, a)
  piece(a, b)
  piece(b, LEDGE.from)
  if (kerbs) for (const k of [-1, 1]) out.push({ ...slab((LEDGE.from + LEDGE.to) / 2, LEDGE.v + KERB, LEDGE.w + k * (LEDGE.half + 0.1), (LEDGE.from - LEDGE.to) / 2, KERB, 0.25, 'cloth'), gives: true })
  KNOBS.forEach((k, i) => { if (Math.abs(k.u - u) < 14) out.push(...bump(k, down[i] ?? 0)) })
  return out
}
/** The arrow that sticks in its end, as a plank. */
export const bodyOnEnd: Body = slab(-A - 4, LEDGE.v - 0.6, LEDGE.w, 7.5, 0.6, LEDGE.half, 'paper')
