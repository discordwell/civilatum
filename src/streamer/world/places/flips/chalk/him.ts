import type { Pen } from './hand'
import { lid, sits, tower } from './wears'

// He on his wheel, in chalk. In his own size: the wheel is 1 high from its middle to the ground, which is y = 0 under him, and he looks along +x. All that he does is in a few numbers (Doing);
// acts.ts says which, and here they become lines.

export interface Doing {
  /** How far the wheel has turned, and how flat it is pressed (0 round). Below 0 for `flat`: it stands out long. */
  turn: number
  flat: number
  /** How high the wheel is off the drawn ground, and how high he is off the wheel; and how far along. */
  up: number
  off: number
  along: number
  /** The two of them turned over backwards about where the wheel touches, in radians: up a wall, round a loop. */
  tilt: number
  /** Where the wheel is, and he, when they are not one on top of the other: so far from there, and he turned over backwards about his middle. */
  wheelX: number
  wheelY: number
  heX: number
  heY: number
  heTurn: number
  /** The wheel has fallen over and lies there like a coin, 0 to 1; and so much of its round is left, for one can pull at the end of a line. */
  coin: number
  part: number
  /** Where his head is when it is not on his neck, and how far it has turned; `headWide` below 0: the wrong way round. */
  headX: number
  headY: number
  headTurn: number
  headWide: number
  /** Under a bed sheet, 0 to 1; and nothing of him is there but his eyes. */
  sheet: number
  only: 'all' | 'eyes' | 'none'
  /** He leans forward, in radians, and his head besides; he crouches, 0 to 1, below 0 he stretches. */
  bend: number
  nod: number
  crouch: number
  /** His ears and his tail: 0 as they hang, 1 up and back, -1 down. */
  ears: number
  tail: number
  /** His arms, the near one and the far one: the angle of the upper part from straight ahead, to the left, and how much the lower part turns on from there. */
  near: [number, number]
  far: [number, number]
  /** His legs: he stands, runs on the wheel (a turn of it for each stride), so fast that one sees only a scribble, or they hang in the air. */
  legs: 'stands' | 'runs' | 'blurs' | 'hangs' | 'sits' | 'tiptoe'
  stride: number
  eye: 'open' | 'shut' | 'wide' | 'gone' | 'narrow'
  mouth: 'smile' | 'open' | 'grit' | 'flat' | 'keys'
  /** He looks at whoever looks at him, and not along the wall. */
  front: boolean
  /** Which parts there are: without its wheel; without him; without a head on him. */
  wheel: boolean
  he: boolean
  head: boolean
  /** Turned over from side to side, 1 to -1, as he turns round; and on the whole thinner or flatter. */
  wide: number
  high: number
  /** His arms are of rubber: so many times as long. */
  long: number
}
export const doing = (): Doing => ({ turn: 0, flat: 0, up: 0, off: 0, along: 0, tilt: 0, wheelX: 0, wheelY: 0, heX: 0, heY: 0, heTurn: 0, coin: 0, part: 1, headX: 0, headY: 0, headTurn: 0, headWide: 1, sheet: 0, only: 'all', bend: 0, nod: 0, crouch: 0, ears: 0, tail: 0, near: [-0.5, 0.9], far: [-0.2, 0.8], legs: 'stands', stride: 0, eye: 'open', mouth: 'smile', front: false, wheel: true, he: true, head: true, wide: 1, high: 1, long: 1.15 })
const FRESH = doing()
/** As he stands there when nothing is the matter: the same object, and nothing made anew. */
export function calm(d: Doing): Doing {
  const { near, far } = d
  Object.assign(d, FRESH, { near, far })
  ;[near[0], near[1]] = FRESH.near
  ;[far[0], far[1]] = FRESH.far
  return d
}

/** Out of the wheel: from this angle, so far round. */
const GAP = [-1.95, 0.75] as const
const HOLES = [[0.4, 0.4, 0.24], [-0.4, 0.46, 0.17], [0.52, -0.3, 0.15], [-0.52, -0.14, 0.14], [0.02, 0.7, 0.08]] as const
const rind: number[] = [], inner: number[] = []
{
  const n = 13
  for (let i = 0; i <= n; i++) {
    const t = GAP[0] + GAP[1] + ((Math.PI * 2 - GAP[1]) * i) / n
    rind.push(Math.cos(t), Math.sin(t))
    if (i > 0 && i < n) inner.push(Math.cos(t + 0.03) * 0.85, Math.sin(t + 0.03) * 0.85)
  }
}
const cut = (t: number, r: number): [number, number] => [Math.cos(t) * r, Math.sin(t) * r]
const BITE = [...cut(GAP[0] + GAP[1], 1), 0.03, -0.1, ...cut(GAP[0], 1)]
/** The wheel alone, its middle at the origin. With only a `part` of its line left the rest is in his hand, and the holes have fallen out. */
export function wheel(p: Pen, turn: number, part = 1): void {
  p.push(0, 0, turn)
  if (part < 1) {
    if (part > 0.05) p.bow(0, 0, 1, GAP[0] + GAP[1], GAP[0] + GAP[1] + (Math.PI * 2 - GAP[1]) * part, 2.1)
    p.pop()
    HOLES.forEach(([x, y, r], i) => { const out = part < 0.92 - i * 0.16; p.bow(out ? -1.15 + i * 0.36 : x, out ? r * 0.8 - 1 : y, out ? r * 0.8 : r, 0.4, 6.9, 1.1, 0.85) })
    return
  }
  p.line(rind, 2.1, 1)
  p.line(BITE, 1.7, 1, { sharp: true })
  p.line(inner, 1, 0.6)
  for (const [x, y, r] of HOLES) p.bow(x, y, r, 0.4, 6.9, 1.1, 0.85, r * 0.92)
  p.pop()
}

const BACK = [-0.2, 0.56, -0.44, 0.36, -0.52, 0.06, -0.38, -0.2, -0.08, -0.28], BELLY = [0.24, 0.52, 0.46, 0.34, 0.52, 0.06, 0.36, -0.18, 0.02, -0.28], BIB = [0.3, 0.38, 0.14, 0.2, 0.13, 0, 0.28, -0.16]
const TAIL = [-0.46, -0.1, -0.78, -0.2, -1.14, -0.04, -1.28, 0.36, -1.1, 0.7, -0.84, 0.66, -0.86, 0.44]
const tail: number[] = [...TAIL]
const FACE = [0.5, 0, 0.6, -0.06, 0.78, -0.08, 0.88, -0.2, 0.78, -0.34, 0.56, -0.44, 0.26, -0.52, -0.08, -0.5, -0.38, -0.32, -0.5, -0.02]
const DOME = [-0.54, 0, -0.52, 0.3, -0.28, 0.54, 0.06, 0.59, 0.38, 0.46, 0.55, 0.16, 0.56, 0.02], RIM = [-0.56, 0.01, -0.1, -0.05, 0.3, 0, 0.6, 0.06, 0.84, 0.05], BOLT = [0.16, 0.46, 0, 0.27, 0.15, 0.27, 0.02, 0.07]
const STRAP = [-0.1, -0.06, -0.06, -0.3, 0.04, -0.5]
const SMILE = [0.76, -0.34, 0.62, -0.3, 0.5, -0.2], FLAT = [0.76, -0.33, 0.52, -0.31]
const WHISKERS = [[0.72, -0.22, 0.98, -0.3, 1.16, -0.24], [0.7, -0.27, 0.92, -0.4, 1.08, -0.42]] as const
const limb = [0, 0, 0, 0, 0, 0]
/** An arm or a leg: from a point, two lengths, two angles, and where it ends. */
function reach(p: Pen, x: number, y: number, l: number, a: number, b: number, fat = 1.1): readonly number[] {
  limb[0] = x; limb[1] = y
  limb[2] = x + Math.cos(a) * l; limb[3] = y + Math.sin(a) * l
  limb[4] = limb[2]! + Math.cos(a + b) * l; limb[5] = limb[3]! + Math.sin(a + b) * l
  p.line(limb, fat, 1)
  return limb
}
const HAND = [0, 0, 0.17, 0.11, 0.02, 0, 0.22, -0.01, 0.02, 0, 0.16, -0.12]
function hand(p: Pen, at: readonly number[], turn: number, long = 1): void {
  p.push(at[4]!, at[5]!, turn, 0.75 + long * 0.25)
  p.line(HAND, 1.2, 1, { sharp: true })
  p.pop()
}
function foot(p: Pen, x: number, y: number, turn = 0): void {
  p.push(x, y, turn)
  p.line(SOLE, 1.4, 1)
  p.pop()
}
const SOLE = [-0.14, 0.03, 0.08, 0.13, 0.34, 0.04, 0.1, 0, -0.14, 0.03]

/** His head, its middle at the origin: helmet, ears, face, and whatever he has on. */
export function head(p: Pen, d: Doing, hats: readonly string[], riders: readonly string[], sway: number): void {
  const wide = d.eye === 'wide', kept = p.wiped
  // Whatever is on his head is on its head, and whoever sits on that as well: each a little farther over than the one below. They come first, and his ears and his helmet keep out of the lowest: all of it
  // drawn over all of it had been a tangle (a stranger, 2026-12-31).
  let y = 0.5, over = 0, n = 0
  for (const id of hats) { p.push(over, y, -sway * n * 0.05); const high = lid(p, id) * 0.96; if (!n) { p.wipe(0, 0.16, 0.42); p.wipe(0, Math.min(0.55, high * 0.6), Math.min(0.5, 0.2 + high * 0.3)) } p.pop(); y += high; over += sway * n++ * 0.03 }
  for (const id of riders) { p.push(over, y, -sway * n * 0.05); const high = sits(p, id) * 0.96; if (!n) p.wipe(0, 0.45, 0.6); p.pop(); y += high; over += sway * n++ * 0.03 }
  const bare = n === 0
  if (d.front) {
    // He looks at us: two ears, two eyes, a nose in the middle.
    for (const k of [-1, 1]) p.bow(k * 0.66, 0.52 + d.ears * 0.1, 0.44, k > 0 ? -1.4 : 0.5, k > 0 ? 2.65 : 4.55, 1.6)
    p.scribble(-0.42, 0.12, 0.84, 0.4, 7, 1.7, 0.42)
    p.line([-0.56, 0.05, -0.52, 0.36, -0.24, 0.58, 0.24, 0.58, 0.52, 0.36, 0.56, 0.05], 1.8)
    p.line([-0.62, 0.08, 0, -0.03, 0.62, 0.08], 1.7)
    p.line([-0.52, 0.02, -0.52, -0.28, -0.24, -0.5, 0, -0.54, 0.24, -0.5, 0.52, -0.28, 0.52, 0.02], 1.5)
    eyes(p, -0.24, -0.16, d.eye, 1)
    eyes(p, 0.18, -0.16, d.eye, 1)
    p.dot(0, -0.28, 0.09)
    if (d.mouth === 'open') p.bow(0, -0.41, 0.1, 0, 6.3, 1.2)
    else p.line([-0.2, -0.36, -0.09, -0.42, 0, -0.36, 0.09, -0.42, 0.2, -0.36], 1.1)
    p.line(BOLT_FRONT, 1.5, 1, { sharp: true })
  } else {
    // The far ear looks out behind the near one.
    if (bare) p.bow(0.16, 0.74 + d.ears * 0.06, 0.32, -0.1, 2.3, 1, 0.75)
    p.push(-0.34, 0.34, d.ears * 0.55)
    p.bow(-0.1, 0.36, 0.5, -0.5, 4.3, 1.7)
    if (bare) p.scribble(-0.36, 0.14, 0.42, 0.46, 6, 1.5, 0.4)
    p.pop()
    p.scribble(-0.42, 0.1, 0.84, 0.4, 7, 1.7, 0.42)
    p.line(DOME, 1.8)
    p.line(RIM, 1.8)
    p.line(BOLT, 1.6, 1, { sharp: true })
    p.line(FACE, 1.6)
    p.line(STRAP, 0.8, 0.7)
    p.dot(0.87, -0.17, 0.11)
    for (const w of WHISKERS) p.line(w, 0.5, 0.6)
    eyes(p, 0.27, -0.17, d.eye, wide ? 1.2 : 1)
    if (d.mouth === 'smile') { p.line(SMILE, 1); p.line(TOOTH, 0.8, 1, { sharp: true }) }
    else if (d.mouth === 'flat') p.line(FLAT, 1)
    else if (d.mouth === 'open') p.bow(0.62, -0.4, 0.17, 0.4, 6.5, 1.3, 1, 0.2)
    else {
      // Teeth: clenched, or the keys of a piano.
      const keys = d.mouth === 'keys', [x, y, w, h] = keys ? [0.3, -0.58, 0.7, 0.3] : [0.44, -0.45, 0.38, 0.17], n = keys ? 7 : 4
      p.line([x, y, x + w, y + 0.02, x + w, y + h, x, y + h, x, y], 1, 1, { sharp: true })
      for (let i = 1; i < n; i++) { p.line([x + (w * i) / n, y, x + (w * i) / n, y + h], keys && i % 3 ? 2 : 0.8, 1, { sharp: true }) }
    }
  }
  p.wiped = kept
}
const TOOTH = [0.72, -0.34, 0.71, -0.47, 0.61, -0.46, 0.61, -0.32], BOLT_FRONT = [0.06, 0.44, -0.07, 0.27, 0.07, 0.27, -0.04, 0.1]
function eyes(p: Pen, x: number, y: number, how: Doing['eye'], k: number): void {
  if (how === 'shut') p.bow(x, y - 0.04, 0.14, 0.2, 2.94, 1.5)
  else if (how === 'gone') { p.line([x - 0.13, y - 0.13, x + 0.13, y + 0.13], 1.7, 1, { sharp: true }); p.line([x - 0.13, y + 0.13, x + 0.13, y - 0.13], 1.7, 1, { sharp: true }) }
  else if (how === 'narrow') { p.line([x - 0.16, y + 0.06, x + 0.15, y - 0.01], 1.6, 1, { sharp: true }); p.dot(x + 0.05, y - 0.06, 0.07) }
  else {
    p.bow(x, y, 0.15 * k, 0, 6.4, 1.2, 1, 0.19 * k)
    p.dot(x + 0.05, y - 0.01, how === 'wide' ? 0.045 : 0.085)
  }
}

/** So high he is over the wheel, up to his ears; and how much of that is over the foot of his first hat. */
const TALL = 2.85, EARS = 0.75
/** All of him, from the ground up. `him`: what he has on, from the bottom up, who sits on that, and how it sways. `room`: how high the wall is there; what does not fit under its edge is pressed together. */
export function draws(p: Pen, d: Doing, hats: readonly string[], riders: readonly string[], sway = 0, room = Infinity): void {
  if (d.only === 'none') return
  p.push(d.along, d.up, d.tilt, d.wide, d.high)
  const top = 2 * (1 - d.flat * 0.28)
  if (d.only === 'eyes') {
    p.push(d.heX + 0.1, top + 1.5 + d.heY)
    eyes(p, -0.26, 0, d.eye, 1.3)
    eyes(p, 0.26, 0, d.eye, 1.3)
    p.pop()
    p.pop()
    return
  }
  if (d.wheel) {
    p.push(d.wheelX, (top / 2) * (1 - d.coin * 0.76) + d.wheelY, d.coin * 0.16 * Math.sin(d.stride), 1 + d.flat * 0.2, (top / 2) * (1 - d.coin * 0.78))
    wheel(p, d.turn, d.part)
    p.pop()
  }
  if (d.he) {
    const on = tower(hats, riders), over = TALL + Math.max(0, on - EARS) - Math.max(0, d.crouch) * 0.4, fits = Math.cos(d.tilt + d.heTurn) < 0.6 ? 1 : Math.max(0.16, Math.min(1, (room - d.up - (top + d.heY + d.off) * d.high) / (over * d.high)))
    p.push(d.heX, top + d.heY + d.off + (d.heTurn ? 0.9 : 0), d.heTurn, 1 + (1 - fits) * 0.45, fits)
    if (d.heTurn) p.push(0, -0.9)
    if (d.sheet > 0) sheet(p, d)
    else body(p, d, hats, riders, sway)
    if (d.heTurn) p.pop()
    p.pop()
  }
  p.pop()
}
function body(p: Pen, d: Doing, hats: readonly string[], riders: readonly string[], sway: number): void {
  const low = d.crouch * 0.34, hips = (d.legs === 'sits' ? 0.26 : d.legs === 'tiptoe' ? 0.6 : 0.44) - low
  legs(p, d, hips)
  p.push(0, hips, -d.bend, 1 + low * 0.25, 1 - low * 0.35)
  for (let i = 0; i < TAIL.length; i += 2) {
    const k = i / (TAIL.length - 2), lift = d.tail * k
    tail[i] = TAIL[i]! + (lift < 0 ? lift * 0.25 : -lift * 0.1)
    tail[i + 1] = TAIL[i + 1]! + lift * 0.55
  }
  p.line(tail, 1.7)
  reach(p, 0.22, 0.4, 0.27 * d.long, d.far[0]!, d.far[1]!, 1.1)
  hand(p, limb, d.far[0]! + d.far[1]!, d.long)
  p.line(BACK, 1.7)
  p.line(BELLY, 1.7)
  p.line(BIB, 0.8, 0.55)
  if (d.head) {
    p.push(0.1 + d.headX, 0.99 - low * 0.2 + d.headY, -d.nod + d.headTurn, 1.12 * d.headWide, 1.12)
    head(p, d, hats, riders, sway)
    p.pop()
  }
  reach(p, -0.04, 0.38, 0.3 * d.long, d.near[0]!, d.near[1]!, 1.7)
  hand(p, limb, d.near[0]! + d.near[1]!, d.long)
  p.pop()
}
/** Somebody has hung it out to dry, and now he is a ghost: a hem in folds, two bumps where his ears are, two eyes. It flies off backwards. */
function sheet(p: Pen, d: Doing): void {
  const off = 1 - d.sheet, w = Math.sin(d.stride) * 0.08
  if (off > 0) { p.push(-off * 3, off * 1.6, off * 1.2) }
  p.line([-0.62, 0.02 + w, -0.6, 0.9, -0.62, 1.5, -0.5, 2.2, -0.14, 2.3, 0.02, 1.96, 0.3, 2.06, 0.62, 1.7, 0.72, 1, 0.8, 0.06 - w], 2)
  p.line([-0.62, 0.02 + w, -0.4, 0.18, -0.2, -0.02, 0.06, 0.18 + w, 0.3, 0, 0.54, 0.2, 0.8, 0.06 - w], 1.8)
  p.line([-0.2, 0.3, -0.26, 0.9, -0.16, 1.2], 0.9, 0.5)
  p.line([0.34, 0.3, 0.4, 0.8], 0.9, 0.5)
  eyes(p, 0.06, 1.42, 'wide', 1)
  eyes(p, 0.46, 1.42, 'wide', 1)
  if (off > 0) p.pop()
}
function legs(p: Pen, d: Doing, high: number): void {
  const y = 0
  if (d.legs === 'blurs') {
    // So fast that there are no legs any more, only where they have been.
    for (let i = 0; i < 2; i++) p.bow(0.02, y + 0.16, 0.42 - i * 0.12, d.stride + i * 2, d.stride + i * 2 + 5.6, 1 - i * 0.2, 0.75, 0.2 - i * 0.05)
    foot(p, 0.36 * Math.cos(d.stride), y + 0.1 + 0.12 * Math.sin(d.stride))
    return
  }
  if (d.legs === 'sits') {
    for (const k of [0, 1]) { p.line([0.1, y + high - 0.12, 0.42 + k * 0.08, y + 0.2 + k * 0.05, 0.62 + k * 0.08, y + 0.04 + k * 0.08], 1.2); foot(p, 0.66 + k * 0.08, y + 0.06 + k * 0.08, 1) }
    return
  }
  for (const k of [0, 1]) {
    const a = d.stride + k * Math.PI, runs = d.legs === 'runs', hangs = d.legs === 'hangs', hip = k ? 0.14 : -0.12
    const x = hip + (runs ? Math.cos(a) * 0.34 : hangs ? (k ? 0.22 : -0.26) : k ? 0.08 : -0.06), lift = runs ? Math.max(0, Math.sin(a)) * 0.2 : hangs ? -0.12 + k * 0.1 : d.legs === 'tiptoe' ? 0.12 : 0
    p.line([hip, y + high - 0.2, (hip + x) / 2 + 0.1, y + lift + high * 0.35, x, y + lift + 0.05], 1.5)
    foot(p, x, y + lift, hangs ? -0.5 : d.legs === 'tiptoe' ? -0.9 : 0)
  }
}
/** Where he keeps other lines from going through him. */
export function wipes(p: Pen, d: Doing): void {
  if (d.only !== 'all') return
  p.push(d.along, d.up, d.tilt, d.wide, d.high)
  if (d.wheel && d.part === 1 && !d.coin) p.wipe(d.wheelX, 1 + d.wheelY, 1.03)
  if (d.he) {
    p.push(d.heX, 2.9 + d.heY + d.off, d.heTurn)
    p.wipe(0, -0.4 - d.crouch * 0.3, 0.55)
    p.wipe(0.12 + d.bend * 0.7, 0.62 - d.crouch * 0.4, 0.68)
    p.pop()
  }
  p.pop()
}
