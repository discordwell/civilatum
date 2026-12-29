import { along, atIn, box, mul, Sink, stamp, tube, WORLD, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { at, block, line, puff, sides } from '../../../../roll/props/kit'
import { TINT } from '../course'

// An ox for 240 by 150 points: every part of him that counts is a quarter of a metre or more. His back is flat enough to
// sit on. His feet, or sitting his belly, are at the origin; he faces +x.

export interface OxPose {
  coat: number
  /** 0 he stands, 1 he sits like a loaf. */
  sit: number
  /** Round which his legs go, and how far. */
  gait: number
  stride: number
  /** Legs straight out in front and behind: 1 is a leap. */
  out: number
  /** Sitting, he throws himself flat: his legs out to all four sides, his chin down. The caller presses him as well. */
  flat: number
  /** His head: to the left, up, and over to the right. */
  turn: number
  nod: number
  tilt: number
  chew: number
  /** Eyes: 0 shut, 1 as always, 2 wide open. */
  eyes: number
  ears: number
  daisy: boolean
  /** 1 as he is, 2 a ball. */
  fat: number
  fish: number
  tongue?: boolean
}
export const calm = (coat: number): OxPose => ({
  coat, sit: 0, gait: 0, stride: 0, out: 0, flat: 0, turn: 0, nod: 0, tilt: 0, chew: 0, eyes: 1, ears: 0, daisy: false, fat: 1, fish: 0,
})

interface Coat { hide: RGB; belly: RGB; nose: RGB; spots?: RGB }
/** Greg is the first. */
export const COATS: readonly Coat[] = [
  { hide: TINT.red, belly: TINT.rose, nose: TINT.rose },
  { hide: TINT.orange, belly: TINT.yellow, nose: TINT.rose },
  { hide: TINT.grey, belly: TINT.white, nose: TINT.rose },
  { hide: TINT.rose, belly: TINT.white, nose: TINT.red },
  { hide: TINT.brown, belly: TINT.yellow, nose: TINT.rose },
  { hide: TINT.white, belly: TINT.white, nose: TINT.rose, spots: TINT.black },
  { hide: TINT.umber, belly: TINT.grey, nose: TINT.rose },
  { hide: TINT.yellow, belly: TINT.white, nose: TINT.rose },
  // From here on the machine has run out of browns.
  { hide: TINT.sky, belly: TINT.ice, nose: TINT.rose },
  { hide: TINT.purple, belly: TINT.rose, nose: TINT.rose },
  { hide: TINT.lime, belly: TINT.white, nose: TINT.yellow },
  { hide: TINT.black, belly: TINT.umber, nose: TINT.grey },
]
const BACK = 1.5

const bodies = new Map<number, Sink>()
/** The barrel of him, from y 0 to 1.5. */
function body(coat: number): Sink {
  let s = bodies.get(coat)
  if (s) return s
  bodies.set(coat, s = new Sink())
  const { hide, belly, spots } = COATS[coat]!
  const ring = (x: number, low: number, high: number, wide: number) =>
    ({ o: [x, (low + high) / 2, 0] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: (high - low) / 2, rz: wide })
  tube(s, [ring(-1.86, 0.5, 1.2, 0.5), ring(-1.72, 0.2, 1.42, 0.86), ring(-1.3, 0.02, BACK, 1.04), ring(0.9, 0.02, BACK, 1.04), ring(1.42, 0.12, 1.46, 0.92), ring(1.62, 0.4, 1.3, 0.6)],
    { c: hide, segs: 16, square: 3.6 })
  block(s, at(WORLD, [-0.1, 0.2, 0]), [1.55, 0.24, 1.07], belly, 0.1)
  if (spots) for (const [x, z, k] of [[-0.9, 0.98, 0.55], [0.5, 0.98, 0.4], [-0.2, -0.98, 0.6], [1, -0.96, 0.36], [-1.4, -0.9, 0.3]] as const)
    puff(s, at(WORLD, [x, 0.95, z]), [k, k * 0.75, 0.12], spots, 8)
  if (spots) puff(s, at(WORLD, [-0.4, BACK - 0.02, 0.2]), [0.7, 0.06, 0.5], spots, 8)
  return s
}

const heads = new Map<number, Sink>()
/** Skull, horns and ears; the origin is where the neck holds it. */
function skull(coat: number): Sink {
  let s = heads.get(coat)
  if (s) return s
  heads.set(coat, s = new Sink())
  const { hide, nose, spots } = COATS[coat]!
  block(s, at(WORLD, [0.35, 0.18, 0]), [0.52, 0.56, 0.6], hide, 0.18)
  if (spots) block(s, at(WORLD, [0.36, 0.3, 0.32]), [0.54, 0.46, 0.31], spots, 0.12)
  block(s, at(WORLD, [0.98, -0.12, 0]), [0.36, 0.38, 0.56], nose, 0.16)
  for (const side of sides) {
    box(s, at(WORLD, [1.35, -0.02, side * 0.26]), [0.02, 0.12, 0.09], TINT.black)
    const horn = ([[0.2, 0.55, 0.42], [0.2, 0.68, 0.86], [0.28, 0.92, 1.12], [0.36, 1.28, 1.16]] as const).map(([x, y, z]): V3 => [x, y, z * side])
    tube(s, along(horn, (u) => 0.19 - u * 0.12, [1, 0, 0]), { c: TINT.white, segs: 7 })
  }
  return s
}

const leg = (s: Sink, f: Frame, a: V3, b: V3, c: RGB, hoof: RGB): void => {
  const way: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const k = 0.76
  const knee: V3 = [a[0] + way[0] * k, a[1] + way[1] * k, a[2] + way[2] * k]
  line(s, f, a, knee, 0.27, c, 7)
  line(s, f, knee, b, 0.29, hoof, 7)
}

export function ox(s: Sink, f: Frame, p: OxPose, press = 0): void {
  const { hide, belly } = COATS[p.coat]!
  const up = 1.2 * (1 - p.sit)
  const wide = 1 + press * 0.35
  const trunk = at(f, [0, up, 0])
  const more = p.fat - 1
  stamp(s, body(p.coat), at(trunk, [0, -0.35 * more * (1 - p.sit), 0]), [wide * (1 + 0.1 * more), (1 - press) * (1 + 0.75 * more), wide * (1 + 0.85 * more)])
  const limbs = (x: number, z: number, i: number): void => {
    const [front, side] = [x > 0, Math.sign(z)]
    // A rug.
    if (p.flat > 0.12) return leg(s, f, [x, 0.42, z], [x + (front ? 1.05 : -1.05) * p.flat, 0.3 - 0.12 * p.flat, z + side * (0.4 + 1.5 * p.flat)], belly, TINT.black)
    if (p.sit > 0.5 && p.out < 0.3) {
      // A loaf: only his hooves look out.
      if (front) block(s, at(f, [1.75, 0.2, side * 0.55]), [0.32, 0.2, 0.25], TINT.black, 0.08)
      else {
        puff(s, at(f, [-0.95, 0.55, side * 1.02 * wide]), [0.72, 0.52, 0.24], hide, 9)
        block(s, at(f, [-0.25, 0.17, side * 1.12 * wide]), [0.34, 0.17, 0.2], TINT.black, 0.07)
      }
      return
    }
    const swing = Math.sin(p.gait + (i === 0 || i === 3 ? 0 : Math.PI)) * p.stride
    const lift = Math.max(0, Math.cos(p.gait + (i === 0 || i === 3 ? 0 : Math.PI))) * p.stride * 0.5
    const down: V3 = [x + swing * 0.75, lift, z]
    const flat: V3 = [x + (front ? 1.35 : -1.35), up + 0.35, z * 1.15]
    const foot: V3 = [down[0] + (flat[0] - down[0]) * p.out, down[1] + (flat[1] - down[1]) * p.out, down[2] + (flat[2] - down[2]) * p.out]
    leg(s, f, [x, up + 0.45, z], foot, belly, TINT.black)
  }
  ;[[1.1, -0.62], [1.1, 0.62], [-1.2, -0.62], [-1.2, 0.62]].forEach(([x, z], i) => limbs(x!, z!, i))
  // His tail hangs down behind him, or out with his legs.
  const wag = Math.sin(p.gait * 0.7 + p.chew * 3) * 0.25
  line(s, trunk, [-1.8, 1.1, 0], [-2.2 - p.out * 0.6, 0.55 + p.out * 0.8, wag], 0.09, hide, 5)
  puff(s, at(trunk, [-2.25 - p.out * 0.6, 0.42 + p.out * 0.8, wag]), [0.17, 0.26, 0.17], TINT.black, 6)

  head(s, at(trunk, [1.62 + 0.25 * p.flat, 1.02 * (1 - press * 0.5) - 0.42 * p.flat, 0], p.turn, p.tilt, p.nod), p)
}

/** His head is too big for him, and that is where his face is. */
const HEAD = 1.22
function head(s: Sink, neck: Frame, p: OxPose): void {
  const h: Frame = { o: neck.o, x: mul(neck.x, HEAD), y: mul(neck.y, HEAD), z: mul(neck.z, HEAD) }
  const { hide, nose } = COATS[p.coat]!
  stamp(s, skull(p.coat), h)
  block(s, at(h, [0.9 + 0.03 * p.chew, -0.52 - 0.07 * p.chew, 0.1 * p.chew]), [0.36, 0.13, 0.42], nose, 0.08)
  for (const side of sides) {
    const eye = at(h, [0.8, 0.36, side * 0.4])
    if (p.eyes < 0.3) box(s, at(eye, [0.08, -0.05, 0]), [0.06, 0.06, 0.2], TINT.black)
    else {
      const k = p.eyes > 1.4 ? 1.35 : 1
      block(s, eye, [0.13, 0.21 * k, 0.19 * k], TINT.white, 0.06)
      box(s, at(eye, [0.13, -0.03, -side * 0.02]), [0.03, 0.11, 0.08], TINT.black)
    }
    const flap = at(h, [0.12, 0.36 + 0.12 * p.ears, side * 0.78], 0, -side * (0.35 - 0.75 * p.ears))
    block(s, flap, [0.14, 0.13, 0.32], hide, 0.07)
  }
  if (p.tongue) block(s, at(h, [1.2, -0.78, 0.2]), [0.12, 0.3, 0.16], TINT.rose, 0.06)
  if (p.daisy) {
    const stem = at(h, [1.12, -0.42, 0.36], -0.7, 0, 0.2 - 0.12 * p.chew)
    line(s, stem, [0, 0, 0], [0.95, 0, 0], 0.07, TINT.lime, 5)
    const flower = at(stem, [1, 0, 0])
    for (let i = 0; i < 4; i++) box(s, at(flower, [0, 0, 0], 0, 0, (i * Math.PI) / 4), [0.36, 0.1, 0.1], TINT.white)
    puff(s, flower, [0.16, 0.16, 0.2], TINT.yellow, 6)
  }
  for (let i = 0; i < p.fish; i++) fish(s, at(h, [0.3, 0.86 + i * 0.3, 0], 0.5 + i * 1.7), 0.7)
}

/** A fish on its side, its middle at the origin. */
export function fish(s: Sink, f: Frame, k = 1, flap = 0): void {
  puff(s, f, [0.62 * k, 0.2 * k, 0.3 * k], TINT.ice, 8)
  const tail = at(f, [-0.62 * k, 0, 0], flap)
  const [a, b, c] = [atIn(tail, [0.12 * k, 0, 0]), atIn(tail, [-0.42 * k, 0, -0.34 * k]), atIn(tail, [-0.42 * k, 0, 0.34 * k])]
  s.room(6)
  for (const [n, order] of [[f.y, [a, b, c]], [[-f.y[0], -f.y[1], -f.y[2]] as V3, [a, c, b]]] as const) for (const q of order) s.corner(...q, ...n, TINT.ice, 0)
  for (const side of sides) box(s, at(f, [0.36 * k, 0.1 * k, side * 0.16 * k]), [0.06 * k, 0.09 * k, 0.05 * k], TINT.black)
}
