import { atIn, FLOATS, hex, Sink, stamp, WORLD, type Frame, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { at, tau, tri, white } from '../../roll/props/kit'
import { STUFF, type Hat, type HatMove } from '../types'

// Work at roll/mouse scale. The island mouse is 1.3 m tall. Both ends of a hat touch the axis
// at fixed heights, even with the moving parts out, so the rider can just walk up by 'tall'.
export const scale = 0.65
type Motion = (s: Sink, t: number, m: HatMove) => void
const work = new Sink()
const still = {}

export function hat(id: string, height: number, weight: number, sew: (s: Sink) => void, animate?: Motion): Hat {
  let shape: Float32Array | undefined
  return {
    id, weight, tall: height * scale,
    draw(s, t = 0, move = still) {
      if (!shape) {
        work.clear()
        sew(work)
        shape = work.data.slice(0, work.n)
        for (let i = 0; i < shape.length; i += FLOATS) {
          shape[i] *= scale
          shape[i + 1] *= scale
          shape[i + 2] *= scale
        }
      }
      s.room(shape.length / FLOATS)
      s.data.set(shape, s.n)
      s.n += shape.length
      if (animate) {
        work.clear()
        animate(work, t, typeof move === 'number' ? { speed: move } : move)
        stamp(s, work, WORLD, scale)
      }
    },
  }
}

export const cherry = hex(0xc51746), navy = hex(0x242138), mint = hex(0x42eacf), lemon = hex(0xffed64)
export const pos = (x: number, y: number, z: number) => at(WORLD, [x, y, z])

// Applied to the local +z face, like a badge.
export function star(s: Sink, f: Frame, r: number, tint: RGB = white, points = 4) {
  const p = (i: number): V3 => {
    const a = i * tau / (2 * points), d = i % 2 ? r * (points === 4 ? 0.28 : 0.51) : r
    return atIn(f, [Math.sin(a) * d, Math.cos(a) * d, 0])
  }
  for (let i = 0; i < 2 * points; i++) tri(s, f.o, p(i), p(i + 1), f.z, tint, 3)
}
/** Eight thin rays of light over whatever shines, on its +z face: every other one is short. */
export function flare(s: Sink, f: Frame, r: number, c: RGB): void {
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8, l = i % 2 ? r * 0.5 : r
    const p = (b: number, k: number): V3 => atIn(f, [Math.sin(b) * k, Math.cos(b) * k, 0])
    tri(s, p(a - 1.4, 0.045), p(a, l), p(a + 1.4, 0.045), f.z, c, STUFF.glow)
  }
}
