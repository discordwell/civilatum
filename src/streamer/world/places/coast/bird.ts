import { add, along, atIn, hex, tube, turned, type Frame, type Ring, type Sink, type V3 }
  from '../../../deadwatch/ending/mesh'
import { face, ink, orange, puff, sides, tri, white } from '../../../roll/props/kit'
import { STUFF, type Prop } from '../../types'

// The plastic flamingo, in two pieces so that the heads can turn: everything up to the middle of the neck, and the crook
// with the head. At size 1 it is 2.85 m high, faces +x and stands on two wires. All of them have the same face.

const FLAT = turned([0, 0, 0], 0)
export const PINK = hex(0xff4594)
/** What the mould pressed into it. */
const SEAM = hex(0xe41f76)
const GLOSS = STUFF.gloss
const BLEACHED = hex(0xff77ae)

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
const legs = (s: Sink, segs: number): void => {
  for (const side of sides)
    tube(s, along([[0.17 * side - 0.18, -0.12, 0.09 * side], [-0.19 + 0.11 * side, 1.02, 0.09 * side]], () => 0.046, [0, 0, 1]), { c: ink, segs, caps: false })
}

export function trunk(s: Sink): void {
  tube(s, TRUNK, { c: PINK, stuff: GLOSS, segs: 8, caps: false })
  // The flash where the two sides of the blow mould met. Ring.z points along the back.
  const seam = (r: Ring, z: number) => add(add(r.o, r.z, r.rz + 0.003), r.x, z)
  for (let i = 0; i < TRUNK.length - 1; i++) {
    const a = TRUNK[i], b = TRUNK[i + 1]
    s.quad(seam(a, -0.011), seam(b, -0.011), seam(b, 0), seam(a, 0), a.z, SEAM, GLOSS)
    s.quad(seam(a, 0), seam(b, 0), seam(b, 0.011), seam(a, 0.011), b.z, BLEACHED, GLOSS)
  }
  legs(s, 4)
  // A wing, moulded on: three feathers on each side.
  for (const z of sides) for (const [x, y, long] of [[-0.02, 1.36, 0.62], [-0.1, 1.2, 0.56], [-0.2, 1.05, 0.42]] as const) {
    const out = (px: number, py: number): V3 =>
      [px, py, z * (0.504 - 0.53 * (py - 1.17) ** 2 - 0.35 * Math.max(0, -px - 0.12) ** 1.7)]
    const [a, b, c] = [out(x, y + 0.03), out(x - long, y + 0.13), out(x - 0.05, y - 0.05)]
    const ridge = add(out(x - long * 0.37, y + 0.032), [0, 0, z], 0.027)
    tri(s, a, b, ridge, [0, 0.62, z], BLEACHED, GLOSS)
    tri(s, ridge, b, c, [0, -0.52, z], SEAM, GLOSS)
    tri(s, c, a, ridge, [0.7, 0, z], PINK, GLOSS)
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const inner = (p: V3): V3 => add(p, [0, 0, z], -0.2)
      s.quad(u, v, inner(v), inner(u), [0, -0.5, z], PINK, GLOSS)
    }
  }
}
const CROOK = skin([[0, -0.065, 0.112], [-0.02, 0.24, 0.106], [0.08, 0.43, 0.12], [0.3, 0.53, 0.17]])

/** The head's piece, with its own foot at the joint; it turns about its y. `eyes`: what is in them. */
export function crook(s: Sink, eyes: 'day' | 'night' = 'day'): void {
  tube(s, CROOK, { c: PINK, stuff: GLOSS, segs: 6, caps: false })
  puff(s, { ...FLAT, o: [0.43, 0.46, 0] }, [0.37, 0.335, 0.31], BLEACHED, 7, GLOSS, 4)
  const beak = along([[0.62, 0.42, 0], [0.97, 0.37, 0], [1.03, 0.02, 0]], (u) => 0.2 - u * u * 0.185, [0, 0, 1])
  beak[1]!.c = ink
  tube(s, beak, { c: orange, segs: 5, caps: false })
  // They look ahead, both of them, whatever stands there.
  for (const z of sides) {
    const f = eyeFrame(z)
    disc(s, f, 0.135, 7, eyes === 'day' ? white : hex(0xff2a18), eyes === 'day' ? STUFF.flat : STUFF.glow)
    if (eyes === 'day') disc(s, { ...f, o: atIn(f, [0.02, -0.005, 0.012]) }, 0.062, 5, ink, STUFF.flat)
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
export const TRUNKS: Prop = { id: 'coast-trunk', draw: trunk, far: farTrunk, seen: SEEN }
export const HEADS: Prop = { id: 'coast-head', draw: (s) => crook(s), far: (s) => {
  farCrook(s)
  farEyes(s)
}, seen: SEEN }
/** At night. */
export const REDS: Prop = { id: 'coast-red', draw: (s) => crook(s, 'night'), far: (s) => {
  farCrook(s)
  for (const z of sides) disc(s, eyeFrame(z), 0.17, 4, hex(0xff2a18), STUFF.glow)
}, seen: SEEN }
