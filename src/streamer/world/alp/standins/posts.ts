import { tube, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { Site } from '../../types'
import { bell, TWELVE } from '../bells'
import { ALP } from '../stuff'

// STAND-INS (job bells). A bell whose place has not hung it yet hangs here between two posts, low and beside the round, so that the whole of the game can be played. As soon as a place hangs its own there is none here: nobody has to take a line out.

export const WHERE: Readonly<Record<(typeof TWELVE)[number], readonly [x: number, z: number, yaw: number]>> = {
  yard: [16, 84, 0], garden: [178, 138, 0.6], hens: [-178, 130, 0.9], mill: [186, -72, 0.3], edge: [-2, 199, 0], fall: [158, -224, 1.2], tree: [-216, -34, 1.5], hives: [-208, -62, 1.1], wood: [-204, -186, 0.4], greg: [10, -212, 0], cairn: [138, -299, 0.6], hut: [16, -120, 0.4],
}
const HIGH = 5.5, APART = 1.72

function post(s: Sink, o: V3, high: number, seed: number): void {
  const rings: Ring[] = [0, 0.3, 0.55, 0.8, 0.97, 1].map((u, i) => ({ o: [o[0] + 0.05 * Math.sin(seed + u * 5), o[1] - 0.6 + (high + 0.6) * u, o[2] + 0.05 * Math.cos(seed * 2 + u * 4)], x: [Math.cos(seed + u * 0.2), 0, Math.sin(seed + u * 0.2)], z: [-Math.sin(seed + u * 0.2), 0, Math.cos(seed + u * 0.2)], rx: 0.23 - 0.05 * u - (i === 5 ? 0.06 : 0), rz: 0.2 - 0.04 * u - (i === 5 ? 0.05 : 0) }))
  tube(s, rings, { c: [0.48, 0.42, 0.35], stuff: ALP.beam, segs: 12, square: 3 })
}

export function posts(site: Site): void {
  TWELVE.forEach((id, i) => {
    const [x, z, yaw] = WHERE[id], y = site.land(x, z), [c, n] = [Math.cos(yaw), -Math.sin(yaw)]
    if (!bell(site, { id, at: [x, y + HIGH, z], note: i, yaw, size: 2.35 - i * 0.045 }, true)) return
    const feet = [-1, 1].map((k): V3 => { const p: [number, number] = [x + c * APART * k, z + n * APART * k]; return [p[0], site.land(...p), p[1]] })
    site.draw((s) => feet.forEach((o, k) => post(s, o, y + HIGH + 0.45 - o[1], i * 3 + k)), { solid: true, floor: 'wood' })
  })
}
