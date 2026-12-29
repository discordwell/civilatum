import { mul, Sink, stamp, turned, within, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'

// Shapes are made once and set down many times: an ox out of ready parts costs a tenth of an ox made anew each picture.

const made = new Map<string, Sink>()

/** The part of this name, drawn the first time somebody wants it. */
export function part(name: string, draw: (s: Sink) => void): Sink {
  let s = made.get(name)
  if (!s) {
    s = new Sink()
    draw(s)
    s.data = s.data.slice(0, s.n)
    made.set(name, s)
  }
  return s
}

export const at = (f: Frame, o: V3, yaw = 0, pitch = 0, roll = 0): Frame => within(f, turned(o, yaw, pitch, roll))
/** The other side of it: what is on its right is on its left. */
export const flip = (f: Frame): Frame => ({ ...f, z: mul(f.z, -1) })
/** Bigger or smaller, or stretched along its axes. */
export const sized = (f: Frame, k: number | V3): Frame => {
  const [x, y, z] = typeof k === 'number' ? [k, k, k] : k
  return { o: f.o, x: mul(f.x, x), y: mul(f.y, y), z: mul(f.z, z) }
}
export const put = (s: Sink, p: Sink, f: Frame): void => stamp(s, p, f)
export const tinted = (c: RGB, k: number): RGB => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]
/** A point as somebody in this frame sees it: ahead, up, and to his right. The frame stands upright. */
export const into = (f: Frame, p: V3): V3 => {
  const [x, y, z] = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  return [x * f.x[0] + z * f.x[2], y, x * f.z[0] + z * f.z[2]]
}
