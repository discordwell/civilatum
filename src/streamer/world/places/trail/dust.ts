import { hex, WORLD, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { part, put } from './bake'

/** A cloud of dust, `u` from 0 to 1. */
export function dust(s: Sink, o: V3, u: number, wide: number, n = 9): void {
  if (u <= 0 || u >= 1) return
  const one = part('dust', (k) => puff(k, WORLD, [1, 1, 1], hex(0xffe6b0), 7))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (i % 2) * 0.3
    const r = wide * (0.35 + 0.65 * Math.sqrt(u)) * (0.8 + ((i * 5) % 4) * 0.1)
    const k = (0.5 + ((i * 3) % 4) * 0.17) * Math.sin(Math.min(1, u * 1.5 + 0.12) * Math.PI) * (0.5 + wide * 0.12)
    if (k > 0.02) put(s, one, { o: [o[0] + Math.cos(a) * r, o[1] + 0.3 + u * 1.1, o[2] + Math.sin(a) * r], x: [k, 0, 0], y: [0, k, 0], z: [0, 0, k] })
  }
}
