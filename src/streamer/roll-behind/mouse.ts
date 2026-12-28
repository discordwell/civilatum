// The mouse: a round brown field mouse in a yellow crash helmet a size too big. It is calm. Built each frame from a
// pose; its own parts stand in a frame whose z is the way it faces and whose x is its left.
import { FLOATS, Sink, WORLD, add, along, atIn, ball, bend, clamp, dirIn, facing, hex, lerp, mix3, mul, rod, shade,
  smooth, stamp, sub, tube, turned, unit,
  within } from '../deadwatch/ending/mesh'
import type { Frame, RGB, Ring, V3 } from '../deadwatch/ending/mesh'
import { MADE } from './stage'

const FUR = hex(0x9a6238)
const FUR_DARK = hex(0x7a4a28)
const BELLY = hex(0xe8c79a)
const PINK = hex(0xf29a94)
const TAIL = hex(0xe08a80)
const YELLOW = hex(0xffd21f)
const TRIM = hex(0x2b2f38)
const STRIPE = hex(0xfff6e0)
const BLACK = hex(0x16110f)

export interface MousePose {
  /** Between its feet, its up, and the way it faces. */
  at: Frame
  /** Its trot: where in the step it is, and how big the steps are, 0 to 1. */
  step: number
  stride: number
  /** Flat on the wheel, 0 to 1. */
  crouch: number
  /** Its weight to its own left, -1 to 1. */
  tilt: number
  /** Arms out against a fall, 0 to 1, and where they are in it. */
  flail: number
  /** Paws on the helmet, legs hanging, 0 to 1. */
  air: number
  /** Lying back with its paws behind its helmet, 0 to 1. */
  recline: number
  /** Sitting on the ground, 0 to 1. */
  sit: number
  /** One paw up, as at the flag. */
  cheer: number
  /** Where it looks: to its left, and up. */
  look: readonly [number, number]
  blink: number
  /** The tail's way: to its left and up, from its root to its tip, lagging behind. */
  tail: readonly V3[]
  /** The helmet sits askew by this much: over to its left, and forward. */
  askew: readonly [number, number]
  dents: number
}

const once = <T>(make: () => T): (() => T) => {
  let it: T | null = null
  return () => (it ??= make())
}

/** The helmet's shell, a dome cut below the brow, with a stripe, a rubber edge, and a dent for every long fall. */
const helmets = new Map<number, Sink>()
const DENTS: readonly V3[] = [unit([-0.55, 0.62, -0.62]), unit([0.7, 0.55, -0.3]), unit([0.1, 0.8, -0.7]),
  unit([-0.7, 0.4, 0.4])]
function helmetPart(dents: number): Sink {
  const n = Math.min(dents, DENTS.length)
  const known = helmets.get(n)
  if (known) return known
  const s = new Sink()
  const [rows, segs] = [20, 64]
  const [rx, ry, rz] = [0.222, 0.212, 0.236]
  const at = (i: number, j: number): V3 => {
    const a = (j / segs) * 2 * Math.PI
    // Cut high over the brow and low in the neck.
    const t = (i / rows) * Math.PI * (0.515 - 0.085 * Math.cos(a))
    const d: V3 = [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)]
    let k = 1
    for (let q = 0; q < n; q++) {
      const c = d[0] * DENTS[q]![0] + d[1] * DENTS[q]![1] + d[2] * DENTS[q]![2]
      k -= 0.27 * smooth((c - 0.85) / 0.12)
    }
    return [d[0] * rx * k, d[1] * ry * k, d[2] * rz * k]
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < segs; j++) {
      // Darker where it is knocked in.
      const mid = at(i + 0.5, j + 0.5)
      const out = Math.hypot(mid[0] / rx, mid[1] / ry, mid[2] / rz)
      const tint = shade(Math.abs(mid[0]) < 0.034 ? STRIPE : YELLOW, 1 - 1.7 * (1 - out))
      const put = (p: number, q: number): void => {
        const o = at(p, q)
        const [a, b] = [add(at(p + 0.4, q), at(Math.max(0, p - 0.4), q), -1), add(at(p, q + 0.4), at(p, q - 0.4), -1)]
        let m = p === 0 ? ([0, 1, 0] as V3) : unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0]])
        if (m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0) m = [-m[0], -m[1], -m[2]]
        s.corner(o[0], o[1], o[2], m[0], m[1], m[2], tint, MADE.gloss)
      }
      s.room(6)
      for (const [p, q] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]] as const) put(p, q)
    }
  const edge = Array.from({ length: 33 }, (_, j) => at(rows, j * 2))
  tube(s, along(edge, () => 0.014, [0, 1, 0]), { c: TRIM, segs: 7, caps: false })
  helmets.set(n, s)
  return s
}

const earPart = once(() => {
  const s = new Sink()
  ball(s, WORLD, [0.105, 0.11, 0.026], FUR, MADE.fur, 18)
  ball(s, { ...WORLD, o: [0, -0.004, 0.012] }, [0.078, 0.083, 0.02], PINK, MADE.cloth, 16)
  return s
})

/** Tufts of fur: short cones lying down the body. */
function tuft(s: Sink, o: V3, d: V3, long: number, wide: number, c: RGB): void {
  const f = facing(o, d)
  tube(s, along([o, add(o, f.z, long * 0.5), add(o, f.z, long)], (u) => wide * (1 - u) + 0.0015, f.x),
    { c, stuff: MADE.fur, segs: 5, caps: false })
}

function limb(s: Sink, a: V3, knee: V3, b: V3, r0: number, r1: number, c: RGB): void {
  tube(s, along(bend(a, knee, b, 6, 0.6), (u) => lerp(r0, r1, u), [1, 0, 0]), { c, stuff: MADE.fur, segs: 9 })
}

/** Everything below is made for a mouse this much smaller. */
const SIZE = 1.18

export function drawMouse(s: Sink, p: MousePose): void {
  const big = p.at
  const start = s.n
  const f: Frame = { ...big, o: [0, 0, 0] }
  const tailAt = p.tail.map((q) => sub(q, big.o)).map((q) => mul(q, 1 / SIZE))
  const lie = p.recline
  const seat = Math.max(p.sit, lie)
  const bob = Math.abs(Math.sin(p.step)) * 0.028 * p.stride
  const hip = lerp(lerp(0.13, 0.06, p.crouch), 0.03, p.sit) + bob
  const lean = p.tilt * 0.3
  const fore = 0.1 * p.stride + 0.75 * p.crouch - 0.12 * p.sit - 1.15 * lie
  // The body stands in its own frame, nodded forward and tipped over with its weight.
  const body = within(f, turned([p.tilt * 0.035, hip + 0.02 * lie, -0.02 * p.stride - 0.03 * p.crouch], 0, fore, -lean))
  const squash = 1 + 0.16 * p.crouch
  const k = (y: number): number => y * lerp(1, 0.86, p.crouch)
  const spine = (y: number, r: number, z = 0, wide = 1): Ring => ({ o: atIn(body, [0, k(y), z]), x: body.x, z: body.z,
    rx: r * squash * wide, rz: r })
  tube(s, [spine(-0.03, 0.05, -0.01), spine(-0.015, 0.13, -0.01), spine(0.03, 0.182, -0.012), spine(0.1, 0.212, -0.012),
    spine(0.18, 0.21, -0.004),
    spine(0.26, 0.182), spine(0.33, 0.148, 0.008), spine(0.39, 0.115, 0.014), spine(0.43, 0.06, 0.016)],
      { c: FUR, stuff: MADE.fur, segs: 22 })
  ball(s, { ...body, o: atIn(body, [0, k(0.15), 0.062]) }, [0.15 * squash, 0.17, 0.158], BELLY, MADE.fur, 18)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const y = 0.02 + ((i * 7) % 26) / 26 * 0.3
    const r = 0.2 - Math.abs(y - 0.12) * 0.28
    const d: V3 = [Math.sin(a), 0, -Math.abs(Math.cos(a)) * 0.9]
    const o = atIn(body, [d[0] * r * squash, k(y), d[2] * r - 0.01])
    tuft(s, o, dirIn(body, unit([d[0], -0.9, d[2]])), 0.042, 0.021, shade(i % 3 ? FUR : FUR_DARK, 0.92 + (i % 5) * 0.05))
  }

  // Head: looks where it goes, or at you.
  const nod = -fore * 0.82 + p.look[1] - 0.2 * lie
  const neck = atIn(body, [0, k(0.43), 0.02 + 0.03 * p.crouch])
  const head = within({ ...body, o: neck }, turned([0, 0.075, 0.015], p.look[0], -nod * -1, lean * 0.75))
  ball(s, head, [0.166, 0.15, 0.17], FUR, MADE.fur, 20)
  for (const x of [-1, 1]) {
    ball(s, { ...head, o: atIn(head, [x * 0.072, -0.045, 0.085]) }, [0.078, 0.07, 0.085], mix3(FUR, BELLY, 0.55),
      MADE.fur, 14)
    const ear = within(head, turned([x * 0.186, 0.085, -0.03], x * 0.45, -0.1 + 0.5 * p.crouch,
      -x * (0.75 + 0.5 * p.crouch)))
    stamp(s, earPart(), ear)
    // Eyes half shut: nothing worries it.
    const eye = within(head, turned([x * 0.07, 0.012, 0.142], x * 0.4))
    ball(s, eye, [0.03, 0.036, 0.024], BLACK, MADE.gloss, 14)
    ball(s, { ...eye, o: atIn(eye, [0.009, 0.013, 0.021]) }, [0.007, 0.007, 0.004], [1, 1, 1], MADE.glow, 8)
    const shut = Math.max(0.36, p.blink)
    ball(s, within(eye, turned([0, 0.002, 0.001], 0, lerp(-1.35, 0.2, shut))), [0.0335, 0.0395, 0.0275], FUR_DARK,
      MADE.fur, 14, 0, 0.5)
    for (let w = 0; w < 3; w++) {
      const a = atIn(head, [x * 0.05, -0.04 - w * 0.012, 0.185])
      rod(s, a, add(a, dirIn(head, unit([x, 0.22 - w * 0.2, 0.12])), 0.15), 0.0024, [1, 0.97, 0.92], MADE.matte, 4)
    }
  }
  ball(s, { ...head, o: atIn(head, [0, -0.032, 0.15]) }, [0.058, 0.05, 0.07], BELLY, MADE.fur, 14)
  ball(s, { ...head, o: atIn(head, [0, -0.014, 0.216]) }, [0.024, 0.02, 0.018], PINK, MADE.gloss, 12)
  const cap = within(head, turned([p.askew[0] * 0.05, 0.056 + 0.016 * p.stride * Math.abs(Math.sin(p.step + 0.6)),
    -0.008], 0, 0.1 + p.askew[1], -p.askew[0]))
  stamp(s, helmetPart(p.dents), cap)
  const strap = [[0.19, -0.02, 0.02], [0.165, -0.1, 0.05], [0.07, -0.158, 0.085], [0, -0.166, 0.09],
    [-0.07, -0.158, 0.085], [-0.165, -0.1, 0.05],
    [-0.19, -0.02, 0.02]].map((q) => atIn(head, q as unknown as V3))
  tube(s, along(strap, () => 0.0095, dirIn(head, [0, 0, 1])), { c: TRIM, segs: 6 })

  // Legs and big pink feet, on the wheel or hanging.
  for (const x of [-1, 1]) {
    const phase = p.step + (x > 0 ? 0 : Math.PI)
    const root = atIn(body, [x * 0.095, 0.02, 0.0])
    const walk: V3 = [x * (0.1 + 0.06 * p.crouch), 0.02 + Math.max(0, Math.cos(phase)) * 0.075 * p.stride, 0.02 +
      Math.sin(phase) * 0.125 * p.stride]
    const hang: V3 = [x * 0.11, -0.05 + 0.03 * Math.sin(phase * 0.7), 0.06 + 0.05 * Math.sin(phase * 0.7 + 1)]
    const out: V3 = [x * 0.11, 0.045, 0.27]
    let foot = mix3(walk, hang, p.air)
    foot = mix3(foot, out, p.sit)
    let at = atIn(f, foot)
    // Lying back it crosses its legs.
    if (lie > 0) at = mix3(at, atIn(body, [x > 0 ? -0.03 : 0.05, x > 0 ? 0.12 : 0.02, 0.34 + (x > 0 ? 0.03 : 0)]), lie)
    const knee = add(mix3(root, at, 0.5), f.z, 0.07 + 0.05 * p.crouch)
    limb(s, root, knee, at, 0.058, 0.026, FUR_DARK)
    const toe = lie > 0.5 ? unit(add(body.y, body.z, 0.5)) : unit(add(f.z, f.y,
      seat > 0.5 ? 1.6 : 0.35 * p.air - 0.5 * Math.max(0, -Math.cos(phase)) * p.stride * 0.2))
    const sole = facing(at, toe, seat > 0.5 ? mix3(f.y, f.z, -1) : f.y)
    ball(s, { ...sole, o: atIn(sole, [0, 0, 0.035]) }, [0.042, 0.026, 0.078], PINK, MADE.cloth, 12)
    for (const t of [-1, 0, 1]) ball(s, { ...sole, o: atIn(sole, [t * 0.024, -0.002, 0.108 - Math.abs(t) * 0.008]) },
      [0.014, 0.014, 0.018], PINK, MADE.cloth, 8)

    // Arms: swing with the trot, go out against a fall, hold the helmet in the air.
    const arm = atIn(body, [x * 0.125, k(0.31), 0.02])
    const swing: V3 = [x * 0.19, k(0.2), 0.12 - Math.sin(phase) * 0.09 * p.stride]
    const wide: V3 = [x * 0.36, k(0.32) + Math.sin(p.step * 0.9 + x * 1.3) * 0.13 + x * p.tilt * -0.16, 0.02 +
      Math.cos(p.step * 0.9 + x) * 0.06]
    const low: V3 = [x * 0.2, 0.04, 0.17]
    let hand = mix3(mix3(swing, wide, clamp(p.flail + Math.abs(p.tilt) * 0.55)), low, p.crouch)
    let elbowOut = 0.07
    let hold = atIn(body, hand)
    const onCap = atIn(cap, [x * 0.2, 0.07, 0.05])
    const behind = atIn(cap, [x * 0.12, -0.04, -0.2])
    hold = mix3(hold, onCap, clamp(p.air * 1.2) * (1 - lie))
    hold = mix3(hold, behind, lie)
    if (x < 0) hold = mix3(hold, atIn(body, [-0.24, k(0.62), 0.06 + 0.03 * Math.sin(p.step)]), p.cheer)
    if (lie > 0.3) elbowOut = 0.2
    hand = hold
    limb(s, arm, add(mix3(arm, hand, 0.5), dirIn(body, [x, -0.25, -0.1]), elbowOut), hand, 0.042, 0.021, FUR)
    ball(s, { ...body, o: hand }, [0.03, 0.03, 0.03], PINK, MADE.cloth, 10)
  }

  // The tail goes its own way a moment later.
  const root = atIn(body, [0, 0.03, -0.19])
  tube(s, along([root, ...tailAt], (u) => lerp(0.026, 0.007, u), f.x), { c: TAIL, stuff: MADE.cloth, segs: 8 })
  for (let i = start; i < s.n; i += FLOATS) for (const k of [0, 1, 2] as const) s.data[i + k] = s.data[i + k]! * SIZE +
    big.o[k]
}
