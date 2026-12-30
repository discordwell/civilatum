import { box, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, white } from '../../../roll/props/kit'
import { STUFF, type Site } from '../../types'
import { trackAt } from './line'

// Two stands along the straight. No people were ready, so the crowd is cones.

export const STEP = { high: 0.8, deep: 2, n: 4 } as const
/** Each from `s0` to `s1` along the road; its front is 11.5 m to the right of the middle. */
export const STANDS = [{ s0: -27, s1: 5 }, { s0: 26, s1: 42 }] as const
const FRONT = 11.5

/** Where each of the crowd stands, and the way the road lies from there. */
export const SEATS: readonly { at: V3; yaw: number; row: number; stand: number }[] = STANDS.flatMap(({ s0, s1 }, stand) =>
  Array.from({ length: STEP.n }, (_, row) => {
    const n = (s1 - s0) / 2
    return Array.from({ length: n }, (_, i) => {
      const p = trackAt(s0 + 1 + i * 2 + (row % 2) * 0.4 - 0.2, FRONT + 1 + row * STEP.deep)
      return { at: p.at, yaw: p.yaw + Math.PI / 2, row, stand }
    })
  }).flat())
/** Their feet, once the ground is known. */
export const seatHigh = (site: Site, stand: number, row: number): number => {
  const { s0, s1 } = STANDS[stand]
  const [x, , z] = trackAt((s0 + s1) / 2, FRONT).at
  return site.land(x, z) + STEP.high * (row + 1)
}

const PLANKS: readonly RGB[] = [[0.93, 0.66, 0.36], [0.88, 0.58, 0.3], [0.96, 0.73, 0.43]]
export function buildStands(site: Site): void {
  for (const [k, { s0, s1 }] of STANDS.entries()) {
    const { yaw } = trackAt((s0 + s1) / 2)
    const at = (side: number, y: number, s = (s0 + s1) / 2): Frame => {
      const [x, , z] = trackAt(s, side).at
      return turned([x, y, z], yaw)
    }
    const low = seatHigh(site, k, -1)
    const half = (s1 - s0) / 2
    site.draw((s) => {
      for (let row = 0; row < STEP.n; row++) {
        const top = low + STEP.high * (row + 1)
        const f = at(FRONT + 1 + row * STEP.deep, (top + low - 1.5) / 2)
        block(s, f, [half, (top - low + 1.5) / 2, STEP.deep / 2], PLANKS[row % 3], 0.05, STUFF.wood)
      }
      // A wall in front, and one behind so that nobody falls out.
      block(s, at(FRONT - 0.6, low + 0.35), [half + 0.3, 0.85, 0.16], white, 0.05, STUFF.wood)
      block(s, at(FRONT + STEP.n * STEP.deep + 0.12, low + 0.75), [half, 2.75, 0.12], PLANKS[1], 0.04, STUFF.wood)
    }, { solid: true, floor: 'wood', seen: 500 })
    site.draw((s) => {
      for (let i = 0; i < half; i++) box(s, at(FRONT - 0.78, low + 0.35, s0 + 1 + i * 2), [0.5, 0.6, 0.03], i % 2 ? [1, 0.376, 0.094] : [0.937, 0.153, 0.227], STUFF.wood)
    }, { seen: 260 })
  }
}
