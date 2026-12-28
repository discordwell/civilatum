// The mouse: round, brown, and calm, in a yellow crash helmet a size too big. Drawn from a pose; acting.ts decides the pose.
import {
  add,
  along,
  atIn,
  ball,
  bend,
  clamp,
  cross,
  dirIn,
  dot,
  hex,
  mix3,
  mul,
  smooth,
  sub,
  tube,
  unit,
  within,
  type Frame,
  type RGB,
  type Sink,
  type V3,
} from '../../deadwatch/ending/mesh'
import { block, drum, put } from './kit'
import { STUFF } from './shaders'

const FUR = hex(0x9c6a40)
const DARK = hex(0x7f5230)
const BELLY = hex(0xf0d3ab)
const PINK = hex(0xf49a9a)
const NOSE = hex(0xe85f74)
const BLACK = hex(0x1b1416)
const WHITE = hex(0xffffff)
const HELMET = hex(0xffdd1c)
const STRIPE = hex(0xf2f2ee)
const STRAP = hex(0x3b3340)
const WOOD = hex(0xa9713e)
const BOARD = hex(0xfff3d6)

/** The head, against the body: large, as on anything one wants to pick up. */
const HEAD = 1.14

export interface Pose {
  /** Between the feet; which way is up for the body, and where it looks. */
  at: V3
  up: V3
  ahead: V3
  feet: readonly [V3, V3]
  hands: readonly [V3, V3]
  /** 0 standing, 1 flat on its belly. */
  low: number
  /** The head: nodded down, turned, tipped. */
  nod: number
  turn: number
  tip: number
  /** The helmet slides about on it. */
  hat: readonly [number, number]
  dents: number
  /** Ears: 0 up, 1 flat back. Eyes: 1 open, 0 shut. */
  ears: number
  eyes: number
  tail: readonly V3[]
  /** Squeezed flat (below 1) or drawn long. */
  tall: number
}

/** The frame of a body that stands at `at`, its top towards `up`, its face towards `ahead`. */
export function bodyFrame(at: V3, up: V3, ahead: V3): Frame {
  const y = unit(up)
  const x = unit(cross(y, ahead))
  return { o: at, x, y, z: cross(x, y) }
}

export function drawMouse(s: Sink, p: Pose): void {
  const f = bodyFrame(p.at, p.up, p.ahead)
  const L = p.low
  const k = p.tall
  // Hips to neck: upright it is a pear, flat it lies along the cheese.
  const hip = atIn(f, [0, (0.36 - 0.12 * L) * k, -0.06 - 0.2 * L])
  const chest = atIn(f, [0, (0.68 - 0.34 * L) * k, 0.02 + 0.06 * L])
  const neck = atIn(f, [0, (0.9 - 0.48 * L) * k, 0.06 + 0.2 * L])
  const spine = bend(add(hip, sub(hip, chest), 0.42), mix3(hip, chest, 0.5), neck, 16, 0.8)
  const fat = [0.06, 0.24, 0.335, 0.365, 0.355, 0.325, 0.28, 0.22, 0.12, 0.12]
  const girth = (u: number): number => {
    const i = Math.floor(u * 8)
    return fat[i]! + (fat[i + 1]! - fat[i]!) * smooth(u * 8 - i)
  }
  const wide = 1 / Math.sqrt(k)
  tube(
    s,
    along(spine, (u) => girth(u) * wide, f.x),
    { c: FUR, stuff: STUFF.fur, segs: 28 },
  )
  const bellyAt = add(mix3(hip, chest, 0.45), f.z, 0.1 * (1 - L))
  ball(
    s,
    { ...f, o: bellyAt, y: unit(sub(chest, hip)), z: unit(cross(f.x, unit(sub(chest, hip)))) },
    [0.26 * wide, 0.32 * k, 0.29],
    BELLY,
    STUFF.fur,
    30,
  )

  // Legs and feet.
  for (const i of [0, 1] as const) {
    const side = i ? 1 : -1
    const from = add(add(hip, f.x, 0.16 * side), f.y, -0.02)
    const to = add(p.feet[i], f.y, 0.06)
    const knee = add(mix3(from, to, 0.5), f.z, 0.13)
    tube(
      s,
      along(bend(from, knee, to, 5, 0.7), (u) => 0.12 - 0.055 * u, f.x),
      { c: FUR, stuff: STUFF.fur, segs: 9 },
    )
    const toe = { ...f, o: add(add(p.feet[i], f.y, 0.045), f.z, 0.07) }
    ball(s, toe, [0.095, 0.055, 0.17], PINK, STUFF.fur, 10)
    for (const t of [-1, 0, 1])
      ball(
        s,
        { ...f, o: atIn(toe, [t * 0.055, -0.005, 0.135 - 0.02 * Math.abs(t)]) },
        [0.036, 0.04, 0.06],
        PINK,
        STUFF.fur,
        6,
      )
  }

  // The tail, wherever it has swung to.
  if (p.tail.length > 2)
    tube(
      s,
      along(p.tail, (u) => 0.055 * (1 - 0.78 * u), f.x),
      { c: PINK, stuff: STUFF.fur, segs: 8 },
    )

  const head = headFrame(p, neck, f)
  drawHead(s, p, head)

  // Arms last: a hand on the helmet lies on top of it.
  for (const i of [0, 1] as const) {
    const side = i ? 1 : -1
    const from = add(add(mix3(chest, neck, 0.55), f.x, 0.22 * side), f.z, 0.02)
    const to = p.hands[i]
    const reach = Math.sqrt(dot(sub(to, from), sub(to, from)))
    const elbow = add(
      add(mix3(from, to, 0.5), f.x, side * clamp(0.5 - reach, 0, 0.3) * 0.7),
      f.y,
      -clamp(0.55 - reach, 0, 0.4) * 0.4,
    )
    tube(
      s,
      along(bend(from, elbow, to, 6, 0.75), (u) => 0.088 - 0.03 * u, f.y),
      { c: FUR, stuff: STUFF.fur, segs: 9 },
    )
    ball(s, { ...f, o: to }, [0.068, 0.068, 0.068], PINK, STUFF.fur, 9)
  }
}

/** Nobody there: a board on a stick, kept upright by nobody. The words on it are the page's. Gives back the middle of its face. */
export function drawSign(s: Sink, p: Pose): V3 {
  const f = bodyFrame(p.at, p.up, [0, 0, 1])
  block(s, within(f, put(0, 0.5, 0)), [0.055, 0.5, 0.045], WOOD, STUFF.wood, 0.015)
  block(s, within(f, put(0, 1.22, 0.05)), [0.98, 0.45, 0.05], BOARD, STUFF.wood, 0.03)
  for (const x of [-1, 1]) ball(s, within(f, put(x * 0.88, 1.56, 0.1)), [0.035, 0.035, 0.03], STRAP, STUFF.enamel, 8)
  return atIn(f, [0, 1.22, 0.1])
}

export function headFrame(p: Pose, neck: V3, f: Frame): Frame {
  const g = within(f, put(0, 0, 0, p.turn, p.nod, p.tip))
  const big = (v: V3): V3 => mul(v, HEAD)
  return { o: add(add(neck, g.y, 0.22), g.z, 0.05), x: big(g.x), y: big(g.y), z: big(g.z) }
}

function drawHead(s: Sink, p: Pose, h: Frame): void {
  ball(s, h, [0.335, 0.3, 0.325], FUR, STUFF.fur, 20)
  // Muzzle, nose, two teeth.
  ball(s, { ...h, o: atIn(h, [0, -0.085, 0.24]) }, [0.185, 0.14, 0.2], BELLY, STUFF.fur, 14)
  for (const x of [-1, 1])
    ball(s, { ...h, o: atIn(h, [x * 0.15, -0.09, 0.17]) }, [0.13, 0.12, 0.14], FUR, STUFF.fur, 10)
  ball(s, { ...h, o: atIn(h, [0, -0.02, 0.435]) }, [0.062, 0.05, 0.048], NOSE, STUFF.enamel, 10)
  block(s, within(h, put(0, -0.21, 0.36, 0, -0.15)), [0.042, 0.045, 0.014], WHITE, STUFF.enamel, 0.01)
  // Eyes: black and shiny, with a lid that is never quite up. It is calm. You are not.
  for (const x of [-1, 1]) {
    const e = within(h, put(x * 0.16, -0.005, 0.262, x * 0.42))
    ball(s, e, [0.08, 0.097, 0.055], BLACK, STUFF.enamel, 12)
    ball(s, { ...e, o: atIn(e, [0.024, 0.036, 0.046]) }, [0.026, 0.028, 0.014], WHITE, STUFF.flat, 7)
    const lid = clamp(1 - p.eyes)
    if (lid > 0.02)
      ball(
        s,
        within(e, put(0, 0.012 - 0.012 * lid, 0, 0, 0.35 - 1.15 * lid)),
        [0.091, 0.105, 0.07],
        DARK,
        STUFF.fur,
        12,
        0,
        0.42,
      )
  }
  // Whiskers.
  for (const x of [-1, 1])
    for (const w of [0, 1, 2])
      tube(
        s,
        along(
          [atIn(h, [x * 0.15, -0.09 + 0.02 * w, 0.32]), atIn(h, [x * (0.47 + 0.02 * w), -0.16 + 0.1 * w, 0.27])],
          () => 0.006,
          h.y,
        ),
        { c: STRAP, segs: 4, stuff: STUFF.flat },
      )
  // Ears, out from under the helmet to both sides.
  for (const x of [-1, 1]) {
    const back = p.ears
    const e = within(
      h,
      put(
        x * (0.37 - 0.05 * back),
        0.03 - 0.1 * back,
        -0.05 - 0.1 * back,
        x * (0.35 + 0.9 * back),
        -0.25 * back,
        -x * (0.5 + 0.5 * back),
      ),
    )
    ball(s, { ...e, o: atIn(e, [0, 0.08, 0]) }, [0.19, 0.2, 0.05], FUR, STUFF.fur, 16)
    ball(s, { ...e, o: atIn(e, [0, 0.075, 0.03]) }, [0.14, 0.15, 0.035], PINK, STUFF.fur, 14)
  }
  drawHelmet(s, within(h, put(0, 0.135, -0.03, 0, p.hat[0] - 0.13, p.hat[1])), p.dents)
  for (const x of [-1, 1])
    tube(
      s,
      along(
        bend(atIn(h, [x * 0.325, 0.1, 0.06]), atIn(h, [x * 0.33, -0.2, 0.1]), atIn(h, [0, -0.285, 0.12]), 6, 0.7),
        () => 0.02,
        h.x,
      ),
      { c: STRAP, stuff: STUFF.cloth, segs: 6 },
    )
}

/** Where it has been hit, by direction from its middle, one more after each long fall. */
const HITS: readonly V3[] = [
  unit([0.35, 0.75, 0.62]),
  unit([-0.62, 0.7, 0.3]),
  unit([0.55, 0.6, -0.5]),
  unit([-0.2, 0.9, -0.45]),
]

export function drawHelmet(s: Sink, f: Frame, dents: number): void {
  const R = 0.43
  const [segs, rows] = [26, 11]
  const hits = HITS.slice(0, Math.min(HITS.length, dents))
  const point = (a: number, b: number): V3 => {
    const d: V3 = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]
    let r = R
    for (const h of hits) r -= 0.12 * smooth(1 - Math.sqrt(Math.max(0, 1 - dot(d, h))) / 0.36)
    return [d[0] * r * 1.02, d[1] * r * 1.02 + 0.02, d[2] * r * 1.1]
  }
  const e = 0.03
  const corner = (a: number, b: number): void => {
    const q = point(a, b)
    const n = unit(
      cross(
        sub(point(a, b + e), point(a, Math.max(0.001, b - e))),
        sub(point(a - e, Math.max(0.05, b)), point(a + e, Math.max(0.05, b))),
      ),
    )
    const out = dot(n, q) < 0 ? mul(n, -1) : n
    const line: RGB = Math.abs(q[0]) < 0.075 ? STRIPE : HELMET
    s.corner(...atIn(f, q), ...dirIn(f, out), line, STUFF.enamel)
  }
  const end = 1.56
  s.room(segs * rows * 6)
  for (let i = 0; i < segs; i++)
    for (let k = 0; k < rows; k++) {
      const [a, b, p, q] = [(i / segs) * 6.2832, ((i + 1) / segs) * 6.2832, (k / rows) * end, ((k + 1) / rows) * end]
      for (const [x, y] of [
        [a, p],
        [b, p],
        [b, q],
        [a, p],
        [b, q],
        [a, q],
      ] as const)
        corner(x, y)
    }
  // The rim, and a peak too long for the head under it.
  const rim = Array.from({ length: 27 }, (_, i): V3 => atIn(f, point((i / 26) * 6.2832, end)))
  tube(
    s,
    along(rim, () => 0.026, f.y),
    { c: STRAP, stuff: STUFF.rubber, segs: 6, caps: false },
  )
  const peak = within(f, put(0, 0.05, 0.42, 0, 0.1))
  ball(s, { ...peak, o: atIn(peak, [0, 0.02, 0.06]) }, [0.3, 0.035, 0.2], HELMET, STUFF.enamel, 16)
  drum(s, atIn(f, [0, R - 0.01, 0]), atIn(f, [0, R + 0.045, 0]), 0.05, STRAP, STUFF.enamel, 10, 0.02)
}
