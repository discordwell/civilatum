import { add, along, atIn, cross, FLOATS, hex, mix3, mul, sub, tube, unit, turned, type Frame, type Ring, type Sink, type V3 }
  from '../../../deadwatch/ending/mesh'
import { face, ink, orange, puff, sides, tri, white } from '../../../roll/props/kit'
import { STUFF, type Prop } from '../../types'

// The plastic flamingo, in two pieces so that the heads can turn: everything up to the middle of the neck, and the crook
// with the head. At size 1 it is 2.85 m high, faces +x and stands on two wires. All of them have the same face.

const FLAT = turned([0, 0, 0], 0)
export const PINK = hex(0xff6087)
/** What the mould pressed into it. */
const SEAM = hex(0xe94c68)
const GLOSS = STUFF.gloss
const BLEACHED = hex(0xffb6c6)

/** Where the head's piece sits on the body, at size 1. */
export const JOINT: V3 = [0.43, 2.04, 0]
export const TALL = 2.85

const skin = (points: readonly (readonly [x: number, y: number, r: number, flat?: number])[]): Ring[] => {
  const rings = along(points.map(([x, y]): V3 => [x, y, 0]), () => 1, [0, 0, 1])
  // `x` of a ring is across it (z of the bird), its own z lies in the plane it is cut in.
  return rings.map((ring, i) => ({ ...ring, rx: points[i]![2] * (points[i]![3] ?? 1), rz: points[i]![2] }))
}

const TRUNK = skin([[-1.3, 1.5, 0.015], [-0.98, 1.36, 0.2, 0.75], [-0.52, 1.22, 0.42], [-0.05, 1.17, 0.47], [0.3, 1.25, 0.32], [0.56, 1.47, 0.18],
  [0.56, 1.76, 0.128], [0.43, 2.04, 0.112]])
// The last two rings meet the head on its axis of rotation. The joint stays closed even at a full turn.
const BODY = skin([
  [-1.3, 1.5, 0.012], [-1.16, 1.43, 0.1], [-0.98, 1.35, 0.2, 0.8], [-0.76, 1.26, 0.34],
  [-0.52, 1.2, 0.434], [-0.28, 1.17, 0.478], [-0.05, 1.17, 0.47], [0.16, 1.2, 0.398],
  [0.34, 1.28, 0.296], [0.48, 1.38, 0.213], [0.55, 1.5, 0.165], [0.566, 1.62, 0.14],
  [0.538, 1.75, 0.125], [0.476, 1.86, 0.116], [0.438, 1.96, 0.112], [0.43, 2.045, 0.112],
])
const NECK = skin([
  [0, -0.018, 0.112], [0, 0.083, 0.112], [-0.002, 0.18, 0.11], [0.002, 0.264, 0.109],
  [0.022, 0.347, 0.112], [0.071, 0.418, 0.119], [0.141, 0.474, 0.131], [0.228, 0.504, 0.15],
  [0.32, 0.512, 0.17],
])

// A single curved shell with three shallow lobes. Cut the two grooves into the shell itself so there's
// no hard dark edge when seen from below. The ends of each rib taper into the body.
function wing(s: Sink, side: number) {
  const surface = (u: number, v: number): V3 => {
    const w = Math.sin(u) * Math.cos(v), y = Math.sin(v)
    const x = 0.59 * w - 0.285
    const dome = Math.cos(u) * Math.cos(v)
    const ribs = Math.cos(3 * Math.PI * y)
    const z = 0.32 + 0.075 * w - 0.122 * w * w + dome * (0.243 + 0.021 * ribs)
    return [x, 1.22 - w * 0.138 + y * 0.34, side * z]
  }
  const point = (i: number, j: number) => {
    const u = (i / 7 - 0.5) * Math.PI, v = Math.asin((j / 6 - 1) * 0.999)
    const p = surface(u, v)
    const n = mul(unit(cross(sub(surface(u + 0.01, v), surface(u - 0.01, v)),
      sub(surface(u, v + 0.01), surface(u, v - 0.01)))), side)
    const c = mix3(PINK, BLEACHED, 0.22 + 0.13 * Math.cos(j * Math.PI / 2 - Math.PI) + 0.014 * j)
    return () => s.corner(...p, ...n, c, GLOSS)
  }
  const rows = Array.from({ length: 13 }, (_, j) => Array.from({ length: 8 }, (_, i) => point(i, j)))
  s.room(12 * 7 * 6)
  for (let j = 0; j < 12; j++) for (let i = 0; i < 7; i++) {
    const a = rows[j], b = rows[j + 1]
    for (const corner of [a[i], a[i + 1], b[i + 1], a[i], b[i + 1], b[i]]) corner()
  }
}
const legs = (s: Sink, segs: number): void => {
  for (const side of sides)
    tube(s, along([[0.17 * side - 0.18, -0.12, 0.09 * side], [-0.19 + 0.11 * side, 1.02, 0.09 * side]], () => 0.046, [0, 0, 1]), { c: ink, segs, caps: false })
}

export function trunk(s: Sink): void {
  tube(s, BODY, { c: PINK, stuff: GLOSS, segs: 16, caps: false })
  // A little flash of plastic along the mould line.
  const seam = (r: Ring, z: number) => add(add(r.o, r.z, r.rz + (z ? 0.001 : 0.009)), r.x, z)
  for (let i = 1; i < BODY.length; i++) {
    const a = BODY[i - 1], b = BODY[i]
    s.quad(seam(a, -0.009), seam(b, -0.009), seam(b, 0), seam(a, 0), a.z, SEAM, GLOSS)
    s.quad(seam(a, 0), seam(b, 0), seam(b, 0.009), seam(a, 0.009), b.z, BLEACHED, GLOSS)
  }
  legs(s, 8)
  for (const z of sides) wing(s, z)
}
const CROOK = skin([[0, -0.065, 0.112], [-0.02, 0.24, 0.106], [0.08, 0.43, 0.12], [0.3, 0.53, 0.17]])

/** The head's piece, with its own foot at the joint; it turns about its y. `eyes`: what is in them. */
export function crook(s: Sink, eyes: 'day' | 'night' = 'day'): void {
  tube(s, NECK, { c: PINK, stuff: GLOSS, segs: 16, caps: false })
  const start = s.n
  puff(s, { ...FLAT, o: [0.43, 0.46, 0] }, [0.37, 0.335, 0.31], PINK, 24, GLOSS, 11)
  for (let i = start; i < s.n; i += FLOATS) {
    const fade = Math.max(0, s.data[i + 1] - 0.285) * 1.95
    s.data.set(mix3(PINK, BLEACHED, fade), i + 6)
  }
  const beak = skin([[0.6, 0.41, 0.17], [0.75, 0.411, 0.18], [0.88, 0.375, 0.154],
    [0.959, 0.317, 0.132], [1.011, 0.232, 0.099], [1.033, 0.142, 0.065], [1.03, 0.026, 0.009]])
  beak[2].c = ink
  tube(s, beak, { c: orange, segs: 14, stuff: GLOSS, caps: false })
  // They look ahead, both of them, whatever stands there.
  for (const z of sides) {
    const f = eyeFrame(z)
    disc(s, f, 0.135, 24, eyes === 'day' ? white : hex(0xff2a18), eyes === 'day' ? STUFF.flat : STUFF.glow)
    if (eyes === 'day') {
      disc(s, { ...f, o: atIn(f, [0.022, -0.005, 0.009]) }, 0.075, 20, ink, STUFF.flat)
      disc(s, { ...f, o: atIn(f, [0.047, 0.022, 0.013]) }, 0.022, 12, white, STUFF.flat)
    }
  }
}
function eyeFrame(z: number): Frame {
  // Turned out by 38 degrees from the way it looks, and up a little.
  const a = 0.78 * z
  const n: V3 = [Math.cos(a) * 0.97, 0.24, Math.sin(a) * 0.97]
  const x: V3 = [-Math.sin(a) * z, 0, Math.cos(a) * z]
  const y: V3 = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]
  const up: V3 = y[1] < 0 ? [-y[0], -y[1], -y[2]] : y
  return { o: [0.43 + n[0] * 0.355, 0.5 + n[1] * 0.3, n[2] * 0.305], x, y: up, z: n }
}
function disc(s: Sink, f: Frame, r: number, n: number, c: V3, stuff: number): void {
  const p = (k: number): V3 => atIn(f, [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r, 0])
  for (let k = 1; k < n - 1; k++) tri(s, p(0), p(k), p(k + 1), f.z, c, stuff)
}

const FAR_TRUNK = [0, 1, 2, 3, 4, 5, 7].map((i) => TRUNK[i]!)
const FAR_CROOK = [CROOK[0]!, CROOK[2]!, { ...CROOK[3]!, o: [0.42, 0.48, 0] as V3, rx: 0.28, rz: 0.3 }, { ...CROOK[3]!, o: [0.78, 0.36, 0] as V3, rx: 0.12, rz: 0.12, c: orange }]
const farTrunk = (s: Sink): void => {
  tube(s, FAR_TRUNK, { c: PINK, stuff: GLOSS, segs: 6, caps: false })
  face(s, [-0.24, 0, 0], [-0.14, 0, 0], [-0.14, 1, 0], [-0.24, 1, 0], ink)
  face(s, [-0.19, 0, 0.06], [-0.19, 0, -0.06], [-0.19, 1, -0.06], [-0.19, 1, 0.06], ink)
}
const farCrook = (s: Sink): void => tube(s, FAR_CROOK, { c: PINK, stuff: GLOSS, segs: 5 })
/** From far away the eyes are all one sees of the face: a little larger than they are. */
const farEyes = (s: Sink): void => {
  for (const z of sides) {
    const f = eyeFrame(z)
    disc(s, { ...f, o: atIn(f, [0, 0, 0.03]) }, 0.17, 5, white, STUFF.flat)
    disc(s, { ...f, o: atIn(f, [0.02, -0.01, 0.05]) }, 0.085, 3, ink, STUFF.flat)
  }
}

/** Metres at which one of them is three pixels high. The whole beach is 45,000 triangles, and nobody on the other shore misses it. */
const SEEN = 330
export const TRUNKS: Prop = { id: 'coast-trunk', draw: trunk, far: farTrunk, plain: 14, seen: SEEN }
export const HEADS: Prop = { id: 'coast-head', draw: (s) => crook(s), far: (s) => {
  farCrook(s)
  farEyes(s)
}, plain: 14, seen: SEEN }
/** At night. */
export const REDS: Prop = { id: 'coast-red', draw: (s) => crook(s, 'night'), far: (s) => {
  farCrook(s)
  for (const z of sides) disc(s, eyeFrame(z), 0.17, 4, hex(0xff2a18), STUFF.glow)
}, plain: 14, seen: SEEN }
