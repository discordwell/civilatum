import { STUFF } from '../../../types'
import { at, atIn, clamp, gold, hex, ink, line, mix3, partOf, puff, sides, stamp, WORLD, tri, white, type RGB, type Frame, type Sink, type V3 } from '../../../cast/paint'
import { aim } from '../../../cast/pose'

// What is left of the storm: a small cloud with a bolt for a tail, and it wags.

const body = hex(0x7a74b8), dark = hex(0x524e8c), light = hex(0xa49fdc), hot = hex(0xffedab), blush = hex(0xe58ac0), tongue = hex(0xff6882)
/** Where its lumps are, how large, and 0 its own colour, 1 lighter, 2 darker. */
const LUMPS: readonly (readonly [x: number, y: number, z: number, r: number, c: 0 | 1 | 2])[] = [
  [-0.85, 0.5, 0.42, 0.62, 0], [-0.78, 0.42, -0.5, 0.6, 2], [-0.1, 0.82, 0, 0.66, 1], [-0.35, 0.62, 0.72, 0.46, 1], [-0.3, 0.6, -0.76, 0.46, 0],
  [-1.32, 0.06, 0.1, 0.52, 2], [-0.95, -0.06, 0.82, 0.44, 0], [-0.95, -0.06, -0.82, 0.44, 2], [0.12, 0.1, 0.98, 0.42, 0], [0.12, 0.1, -0.98, 0.42, 0], [0.5, 0.62, 0.36, 0.42, 1], [0.5, 0.62, -0.36, 0.42, 1],
]
export interface Pup {
  /** Seconds. */
  t: number
  near?: boolean
  /** What it looks at. */
  target?: V3
  /** 0 it sits there and hopes, 1 somebody has come. */
  glad: number
  /** It thunders a little, for joy: 1 to 0. */
  flash?: number
  /** Nobody comes: it sleeps. */
  sleeps?: number
  /** It is going to sneeze, 0 to 1; and it has, 1 to 0. */
  ah?: number
  choo?: number
}
// A single ball for every lump of the same shade. Scale the round part uniformly so the normals
// stay spherical. Only the flash and the changing expressions need the kit's indexed, tintable ball.
const colours = [body, light, dark]
function wool(n: number) {
  return colours.map(c => partOf(s => puff(s, WORLD, [1, 0.9, 1], c, n, STUFF.fur)))
}
const soft = wool(20), plain = wool(10)
const bolt = partOf(s => tailOf(s, WORLD))

/** About 3 m long, its middle in the origin, facing +x. */
export function pup(s: Sink, f: Frame, { t, target, near = false, glad, flash = 0, sleeps = 0, ah = 0, choo = 0 }: Pup): void {
  const bob = Math.sin(t * (5 + 5 * glad)) * (0.05 + 0.09 * glad)
  const g = at(f, [0, bob, 0], 0, 0, 0.06 * Math.sin(t * 9) * glad * (1 - ah) - 0.1 * sleeps + 0.5 * ah - 0.55 * choo)
  const shut = Math.max(0.85 * sleeps, Math.min(1, ah * 1.6 - 0.5), choo > 0.1 ? 0.95 : 0)
  const [b, d, l] = [mix3(body, hot, flash), mix3(dark, hot, flash * 0.7), mix3(light, white, flash)]
  // Lumps all round, so that it is a cloud from every side; below it is flat and dark, for that is where the rain is.
  const cotton = (f: Frame, r: V3, c: RGB, n: number) =>
    puff(s, f, r, c, near ? n + 8 : n, STUFF.fur)
  cotton(at(g, [0, 0.1, 0]), [1.2, 0.84, 0.98], b, 14)
  cotton(at(g, [-0.1, -0.36, 0]), [1.34, 0.34, 1.12], d, 12)
  for (const [x, y, z, r, c] of LUMPS) {
    const atLump = at(g, [x, y + 0.03 * Math.sin(t * 6 + x * 9 + z * 5), z])
    if (flash) puff(s, atLump, [r, r * 0.9, r], c === 0 ? b : c === 1 ? l : d, near ? 20 : 10, STUFF.fur)
    else stamp(s, (near ? soft : plain)[c], atLump, r)
  }
  // It pants, and with each breath two paws come out under it.
  const step = Math.sin(t * 13) * glad
  for (const k of sides) {
    cotton(at(g, [0.62, -0.66 + 0.1 * step * k, 0.52 * k]), [0.34, 0.27, 0.27], l, 9)
    cotton(at(g, [-0.66, -0.64 - 0.1 * step * k, 0.5 * k]), [0.32, 0.26, 0.27], d, 9)
    // Two tufts for ears, up when it is glad.
    cotton(at(g, [0.24, 0.9 + 0.2 * glad, 0.62 * k], 0, 0.5 * k, 0), [0.25, 0.3 + 0.12 * glad, 0.24], l, 9)
  }
  // Its tail.
  const wag = Math.sin(t * (4 + 15 * glad)) * (0.2 + 0.75 * glad)
  const tail = at(g, [-1.2, 0.75, 0], wag, 0.5 * wag, -0.75)
  stamp(s, bolt, tail)
  // Its face.
  const look = target ? aim(at(g, [0.8, 0.3, 0]), { target }) : { yaw: 0, pitch: 0 }
  const head = at(g, [0.42, 0.18, 0], clamp(look.yaw, -0.7, 0.7) * 0.8, 0, clamp(look.pitch, -0.6, 0.5) * 0.7)
  for (const k of sides) {
    const eye = at(head, [0.86, 0.28, 0.37 * k], -0.24 * k)
    puff(s, eye, [0.16, 0.33 * (1 - 0.88 * shut), 0.27], shut > 0.6 ? ink : white, near ? 22 : 12, 3)
    if (shut < 0.6) {
      puff(s, at(eye, [0.12, 0.02, -0.03 * k]), [0.08, 0.21, 0.17], ink, near ? 20 : 10)
      puff(s, at(eye, [0.19, 0.11, 0.03]), [0.03, 0.065, 0.055], white, near ? 16 : 6, 3)
    }
    // Brows that hope for the best.
    line(s, eye, [0.1, 0.37 + 0.09 * glad, -0.2 * k], [0.04, 0.33 - 0.02 * glad, 0.2 * k], 0.05, ink)
    puff(s, at(head, [0.86, -0.1, 0.66 * k], -0.5 * k), [0.06, 0.1, 0.17], blush, near ? 18 : 8)
  }
  puff(s, at(head, [1.02, 0.08, 0]), [0.13, 0.09, 0.13], ink, near ? 18 : 8, 1)
  const open = Math.max(glad * (0.75 + 0.25 * Math.sin(t * 13)) * (1 - sleeps) * (1 - ah), 0.9 * ah, 2.1 * choo)
  puff(s, at(head, [0.9, -0.2, 0]), [0.1, 0.05 + 0.16 * open, 0.3], ink, near ? 22 : 12)
  if (open > 0.2 && !ah && !choo) puff(s, at(head, [0.99, -0.3 - 0.06 * open, 0], 0, 0, -0.25), [0.07, 0.17 * open, 0.17], tongue, near ? 19 : 9)
}

function tailOf(s: Sink, tail: Frame) {
  const p = (x: number, y: number, z = 0): V3 => atIn(tail, [x, y, z])
  for (const side of sides) {
    const n: V3 = [tail.z[0] * side, tail.z[1] * side, tail.z[2] * side]
    const z = 0.09 * side
    for (const [a, c, e] of [[[0.1, -0.16], [0.1, 0.2], [-0.72, 0.42]], [[0.1, -0.16], [-0.72, 0.42], [-0.62, 0.02]], [[-0.36, 0.1], [-0.42, 0.62], [-1.5, 1.02]]] as const)
      tri(s, p(a[0], a[1], z), p(c[0], c[1], z), p(e[0], e[1], z), n, gold, 3)
  }
}
