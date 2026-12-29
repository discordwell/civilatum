import { along, ball, box, hex, rod, tube, WORLD, type Frame, type RGB, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { gold, ink, lathe, line, pink, puff, sides, tau, teal, white } from '../../../roll/props/kit'
import { at, flip, part, put, sized } from './bake'

// The oxen of Trail West. They stand, walk, sit like a loaf of bread, lie flat with all four legs out, and look at things. On the
// wagon they sit on each other. An ox stands in the origin of his frame and faces +x; sitting, he lies on it.

interface Coat { hide: RGB; belly: RGB; dark: RGB; nose: RGB; blaze: RGB; belt?: RGB }
const cream = hex(0xffda99), coffee = hex(0x552035), rose = hex(0xff9982)
const coat = (hide: number, o: Partial<Coat> = {}): Coat => ({ hide: hex(hide), belly: cream, dark: coffee, nose: rose, blaze: cream, ...o })
/** The first is Greg's. */
export const COATS: readonly Coat[] = [
  coat(0xa64827),
  coat(0xe9973f, { belly: hex(0xffe9c0), blaze: hex(0xffe9c0) }),
  coat(0x5a3247, { belt: hex(0xfff0d2), belly: hex(0xfff0d2), blaze: hex(0x5a3247), nose: hex(0xf2a59b) }),
  coat(0xf4d9a4, { belly: hex(0xfff4dc), blaze: hex(0xfffaf0), dark: hex(0x8a4a35) }),
  coat(0x8a3a2c, { blaze: hex(0xfff0d2) }),
  coat(0xc9713f, { belt: hex(0xffefd0), blaze: hex(0xffefd0) }),
  coat(0x9a7f94, { belly: hex(0xeadfe6), blaze: hex(0xeadfe6) }),
]

/** Metres: how high his back is standing and sitting, and how far up the next one sits on him. */
export const OX = { back: 2.62, loaf: 1.62, on: 1.66, long: 4 } as const

export interface OxPose {
  /** Which of the COATS. */
  coat?: number
  /** 0 on his legs, 1 a loaf with his legs under him. */
  sit?: number
  /** 1: flat on his belly, legs out to all sides. Only a sitting one can. */
  flat?: number
  /** Where his head goes, in radians: to the left, nose up, and over to his right. */
  look?: number
  nod?: number
  tilt?: number
  /** 1: his head is down in the grass, or in the trough. */
  graze?: number
  /** -1 they hang, 0 as always, 1 up. */
  ears?: number
  /** How far his eyes are shut: 0.42 is how Greg looks at the world. */
  lids?: number
  /** Where his eyes go without his head: to his left, and up, -1 to 1. */
  gaze?: readonly [left: number, up: number]
  /** The jaw, 0 to 1 and back. */
  chew?: number
  /** Walking: where in his step he is (radians), and how long it is, 0 to 1. */
  step?: number
  stride?: number
  /** How far his tail swings, in radians. */
  tail?: number
  /** 1 as he is, 2 a ball. */
  fat?: number
  /** What only Greg has. */
  daisy?: boolean
  scarf?: boolean
}

// ---- his parts, each round its own joint

const ring = (x: number, y: number, up: number, wide: number, c?: RGB): Ring => ({ o: [x, y, 0], x: [0, 0, 1], z: [0, 1, 0], rx: wide, rz: up, c })

function body(s: Sink, c: Coat): void {
  const b = c.belt ?? c.hide
  tube(s, [ring(-1.93, 0.24, 0.1, 0.12), ring(-1.84, 0.18, 0.5, 0.5), ring(-1.5, 0.06, 0.95, 0.9), ring(-0.75, 0, 1.12, 1.07, b),
    ring(0.12, 0, 1.1, 1.08), ring(0.86, 0.05, 1.12, 1.02), ring(1.3, 0.09, 0.92, 0.86), ring(1.58, 0.14, 0.52, 0.5), ring(1.66, 0.14, 0.1, 0.1)],
  { c: c.hide, segs: 16, square: 2.3 })
  puff(s, at(WORLD, [-0.2, -0.46, 0]), [1.36, 0.77, 0.94], c.belly, 10)
}
/** From the hip down, 1.4 long. */
function leg(s: Sink, c: Coat): void {
  lathe(s, at(WORLD, [0, -1.4, 0]), [[0, 0.31, c.dark], [0.3, 0.26, c.belly], [0.5, 0.25], [1.4, 0.4]], c.hide, 8)
}
/** What one sees of a leg that is tucked under him: a hoof and a knee. */
function paw(s: Sink, c: Coat): void {
  puff(s, at(WORLD, [0, 0.27, 0]), [0.62, 0.3, 0.3], c.hide, 8)
  puff(s, at(WORLD, [0.6, 0.22, 0]), [0.24, 0.23, 0.29], c.dark, 7)
}
function tail(s: Sink, c: Coat): void {
  const p: V3[] = [[0, 0, 0], [-0.42, -0.24, 0], [-0.52, -0.9, 0], [-0.72, -1.06, 0]]
  tube(s, along(p, () => 0.085, [0, 0, 1]), { c: c.hide, segs: 5 })
  puff(s, at(WORLD, [-0.76, -1.12, 0], 0, 0, -0.7), [0.16, 0.27, 0.16], c.dark, 6)
}
function head(s: Sink, c: Coat): void {
  puff(s, WORLD, [0.85, 0.92, 0.94], c.hide, 14)
  puff(s, at(WORLD, [0.64, 0.3, 0]), [0.245, 0.56, 0.29], c.blaze, 8)
  puff(s, at(WORLD, [0.91, -0.32, 0]), [0.57, 0.44, 0.84], c.nose, 14)
  for (const side of sides) {
    const horn = [[0, 0.52, 0.48], [0, 0.6, 1.03], [0.17, 0.74, 1.44], [0.43, 1.03, 1.64], [0.6, 1.46, 1.7]]
      .map(([x, y, z]): V3 => [x!, y!, z! * side])
    tube(s, along(horn, (u) => 0.28 - u ** 1.6 * 0.24, [1, 0, 0]), { c: white, segs: 8 })
    puff(s, at(WORLD, [0.66, 0.17, side * 0.5], -0.6 * side), [0.21, 0.25, 0.22], white, 9)
    puff(s, at(WORLD, [1.416, -0.27, side * 0.32], -side * 0.32, side * 0.32), [0.048, 0.142, 0.089], coffee, 6)
  }
  lathe(s, at(WORLD, [1.464, -0.558, 0], 0, 0, -Math.PI / 2), [[-0.045, 0.224], [0.045, 0.224], [0.045, 0.139], [-0.045, 0.139]], gold, 10, 1, 'loop')
}
function pupil(s: Sink): void {
  puff(s, WORLD, [0.07, 0.15, 0.115], ink, 8)
  puff(s, at(WORLD, [0.055, 0.055, 0.04]), [0.025, 0.045, 0.035], white, 5, 3)
}
/** The upper half of a shell round the eye; turned forward about z it closes. */
const lid = (s: Sink, c: Coat): void => {
  ball(s, WORLD, [0.245, 0.275, 0.265], c.hide, 0, 8, 0, 0.5)
  box(s, at(WORLD, [0.02, 0.005, 0]), [0.24, 0.028, 0.262], c.dark)
}
/** Out to his right. */
function ear(s: Sink, c: Coat): void {
  puff(s, at(WORLD, [0, 0, 0.44]), [0.2, 0.25, 0.54], c.dark, 8)
  puff(s, at(WORLD, [0.125, 0, 0.46]), [0.114, 0.146, 0.38], pink, 6)
}
function jaw(s: Sink, c: Coat): void {
  puff(s, WORLD, [0.5, 0.235, 0.67], c.belly, 10)
  puff(s, at(WORLD, [0.024, 0.103, 0]), [0.51, 0.146, 0.66], coffee, 8)
}
/** One he never drops. It sticks out ahead. */
function daisy(s: Sink): void {
  line(s, WORLD, [0, 0, 0], [0.94, 0, 0], 0.036, teal)
  const flower = at(WORLD, [0.94, 0, 0], 1.22)
  for (let i = 0; i < 3; i++) puff(s, at(flower, [0, 0, 0], 0, 0, (i * tau) / 6), [0.3, 0.1, 0.046], white, 6)
  puff(s, at(flower, [0, 0, 0.05]), [0.11, 0.11, 0.08], gold, 6)
}
/** The scarf and the bell on it, round his neck, ahead being where it goes. */
function scarf(s: Sink): void {
  lathe(s, at(WORLD, [0, 0, 0], 0, 0, -Math.PI / 2), [[-0.16, 0.99], [0.24, 0.96]], teal, 14)
  lathe(s, at(WORLD, [0.12, -1.36, 0.3]), [[0, 0.28], [0.085, 0.28], [0.38, 0.16]], gold, 8, 1)
  puff(s, at(WORLD, [0.12, -1.37, 0.3]), [0.092, 0.12, 0.092], coffee, 6)
}

/** From far away: his outline and nothing in it. */
function plainBody(s: Sink, c: Coat): void {
  const b = c.belt ?? c.hide
  tube(s, [ring(-1.93, 0.15, 0.3, 0.3), ring(-0.8, 0, 1.1, 1.05, b), ring(0.2, 0, 1.1, 1.05), ring(1.2, 0.09, 0.95, 0.9), ring(1.62, 0.14, 0.3, 0.3)],
    { c: c.hide, segs: 7, square: 2.3 })
}
function plainHead(s: Sink, c: Coat): void {
  puff(s, WORLD, [0.87, 0.93, 0.95], c.hide, 7)
  puff(s, at(WORLD, [0.91, -0.36, 0]), [0.57, 0.5, 0.84], c.nose, 6)
  for (const side of sides) {
    tube(s, along([[0, 0.55, 0.5 * side], [0.1, 0.68, 1.4 * side], [0.6, 1.46, 1.7 * side]], (u) => 0.27 - u * 0.2, [1, 0, 0]), { c: white, segs: 4 })
    const eye = at(WORLD, [0.72, 0.17, side * 0.5], -0.6 * side)
    box(s, eye, [0.13, 0.2, 0.19], white)
    box(s, at(eye, [0.03, 0.12, 0]), [0.13, 0.1, 0.2], c.hide)
    box(s, at(eye, [0.04, -0.05, 0]), [0.12, 0.1, 0.09], ink)
  }
}
const plainLeg = (s: Sink, c: Coat): void => {
  rod(s, [0, 0, 0], [0, -1.05, 0], 0.32, c.hide, 0, 5)
  rod(s, [0, -1.05, 0], [0, -1.4, 0], 0.33, c.dark, 0, 5)
}

// ---- put together

const HIPS = [[-1.32, 0.6], [0.86, 0.58]] as const
const mix = (a: number, b: number, u: number): number => a + (b - a) * u

/** Where his head is: its middle, facing the way he looks. */
export function headOf(f: Frame, p: OxPose): Frame {
  const sit = p.sit ?? 0
  const low = Math.sin(p.step ?? 0) * 0.05 * (p.stride ?? 0)
  const [graze, nod] = [p.graze ?? 0, (p.nod ?? 0) - (p.graze ?? 0) * 0.95]
  const neck = at(f, [mix(0.92, 1.02, sit) + graze * 0.12, mix(1.95 + low, 1.2, sit) - (p.flat ?? 0) * 0.32 - graze * 0.42, 0], (p.look ?? 0) * 0.55, 0, nod * 0.6)
  return at(neck, [mix(0.86, 0.98, sit), mix(0.2, 0.22, sit), 0], (p.look ?? 0) * 0.45, p.tilt ?? 0, nod * 0.4)
}

/** An ox. `plain`: from more than 36 m away, a fifth of the triangles. */
export function ox(s: Sink, f: Frame = WORLD, p: OxPose = {}, plain = false): void {
  const n = (p.coat ?? 0) % COATS.length
  const c = COATS[n]!
  const get = (name: string, draw: (s: Sink, c: Coat) => void) => part(`ox ${name} ${n}`, (k) => draw(k, c))
  const [sit, flat, fat, stride, step] = [p.sit ?? 0, p.flat ?? 0, p.fat ?? 1, p.stride ?? 0, p.step ?? 0]
  // Sitting he is a loaf: lower, wider, his legs under him.
  const high = mix(1.5, 0.8 - flat * 0.24, sit) + Math.abs(Math.sin(step)) * 0.09 * stride + (fat - 1) * 0.3 * (1 - sit) + (fat - 1) * 0.72 * sit
  const mid = at(f, [-0.2, high, 0], 0, Math.sin(step) * 0.05 * stride)
  put(s, get(plain ? 'far' : 'body', plain ? plainBody : body),
    sized(mid, [mix(1, 1.02, sit), mix(1, 0.72 - flat * 0.2, sit) * mix(1, 1.05, fat - 1) * (fat > 1 ? mix(1, 1.5, fat - 1) : 1), mix(1, 1.14 + flat * 0.12, sit) * mix(1, 1.6, fat - 1)]))
  const down = 1 - Math.min(1, sit * 1.25)
  HIPS.forEach(([x, z], back) => {
    for (const side of sides) {
      // Two legs swing one way and two the other.
      const a = Math.sin(step + (back ? Math.PI : 0) + (side > 0 ? Math.PI : 0)) * 0.6 * stride
      const lift = Math.max(0, Math.cos(step + (back ? Math.PI : 0) + (side > 0 ? Math.PI : 0))) * 0.16 * stride
      if (down > 0.05) put(s, get(plain ? 'far leg' : 'leg', plain ? plainLeg : leg), sized(at(f, [x, 1.4 * down + lift, side * z * mix(1, 1.4, fat - 1)], 0, 0, a), [1, down, 1]))
      else if (flat > 0.5) put(s, get(plain ? 'far leg' : 'leg', plain ? plainLeg : leg), at(f, [x + (back ? 0.2 : -0.2), 0.36, side * 0.8], (back ? -0.5 : Math.PI + 0.5) * side * (back ? 1 : 1), 0, Math.PI / 2 - 0.12))
      else if (!plain) put(s, get('paw', paw), at(f, [back ? 1.02 : -0.75, 0, side * (back ? 0.5 : 1.06)], back ? 0 : side * -0.12))
    }
  })
  if (!plain) put(s, get('tail', tail), at(f, [-2.02, mix(1.95, 1.02, sit), 0], p.tail ?? 0, 0, sit * 0.35))

  const h = headOf(f, p)
  put(s, get(plain ? 'far head' : 'head', plain ? plainHead : head), h)
  if (plain) return
  const graze = p.graze ?? 0
  if (p.scarf) put(s, part('ox scarf', scarf), at(f, [mix(0.92, 1.12, sit), mix(1.95, 1.12, sit) - graze * 0.42, 0], (p.look ?? 0) * 0.55, 0, -0.27 + ((p.nod ?? 0) - graze) * 0.6))
  const [left, up] = p.gaze ?? [0, 0]
  const shut = p.lids ?? 0.42
  const ears = p.ears ?? 0
  for (const side of sides) {
    const eye = at(h, [0.66, 0.17, side * 0.5], -0.6 * side)
    put(s, part('ox pupil', pupil), side > 0 ? at(eye, [0.165, up * 0.08 - 0.02, -left * 0.09 - 0.03]) : at(eye, [0.165, up * 0.08 - 0.02, -left * 0.09 + 0.03]))
    put(s, get('lid', lid), at(eye, [0, 0.005, 0], 0, 0, mix(1.05, -1.0, shut)))
    const e = side > 0 ? h : flip(h)
    put(s, get('ear', ear), at(e, [-0.13, 0.2, 0.66], -0.22, -0.2 - ears * 0.45))
  }
  const chew = p.chew ?? 0
  const j = at(h, [0.85, -0.68 - chew * 0.13, chew * 0.14])
  put(s, get('jaw', jaw), j)
  if (p.daisy) put(s, part('ox daisy', daisy), at(j, [0.24, 0.14, 0.4], -0.72, 0, 0.26 - 0.49 * chew))
}
