import { box, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, white } from '../../../roll/props/kit'
import { INK, write } from '../../signs'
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
    // Behind it: what holds it up, and what is stuck on it. The race is always today.
    site.draw((s) => {
      const out = FRONT + STEP.n * STEP.deep + 0.26
      for (let i = 0; i * 4 + 2 < s1 - s0; i++) {
        const f = at(out + 0.75, low + 1, s0 + 2 + i * 4)
        block(s, { ...f, o: [f.o[0], site.land(f.o[0], f.o[2]) + 1.25, f.o[2]], y: [f.y[0] * 0.86 - f.z[0] * 0.5, 0.86, -f.z[2] * 0.5], z: [f.z[0] * 0.86, 0.5, f.z[2] * 0.86] }, [0.11, 1.75, 0.11], PLANKS[0], 0.03, STUFF.wood)
      }
      const put = (along: number, y: number, tilt: number, wide: number, high: number, c: RGB, text: string, big: number, ink: RGB): void => {
        const g = at(out, low + y, s0 + along), [c0, s1_] = [Math.cos(tilt), Math.sin(tilt)]
        const f: Frame = { o: g.o, x: [g.x[0] * c0, s1_, g.x[2] * c0], y: [-g.x[0] * s1_, c0, -g.x[2] * s1_], z: g.z }
        block(s, f, [wide, high, 0.02], c, 0.01, STUFF.paper)
        write(s, { ...f, o: [f.o[0] + g.z[0] * 0.03, f.o[1], f.o[2] + g.z[2] * 0.03] }, text, { high: big, wide: wide * 1.8, colour: ink, seed: along, wobble: 0.6, fat: 0.6 })
      }
      const ORANGE: RGB = [1, 0.376, 0.094], RED: RGB = [0.937, 0.153, 0.227]
      // Each between two of the struts, or one stands before its words.
      put(4, 1.75, 0.04, 1.3, 0.95, white, 'RACE\ntoday', 0.62, RED)
      put(8, 1.6, -0.06, 1.3, 0.95, ORANGE, 'RACE\ntoday', 0.62, INK)
      if (s1 - s0 > 20) {
        put(16, 1.85, 0.02, 1.8, 0.7, white, 'no standing (they stand)', 0.42, INK)
        put(24, 1.6, 0.07, 1.3, 0.95, white, 'RACE\nstill', 0.62, RED)
        put(28, 1.8, -0.03, 1.6, 0.8, [0.98, 0.78, 0.14], 'lost: my ear. a cone', 0.36, INK)
      }
    }, { seen: 130 })
    site.draw((s) => {
      for (let i = 0; i < half; i++) box(s, at(FRONT - 0.78, low + 0.35, s0 + 1 + i * 2), [0.5, 0.6, 0.03], i % 2 ? [1, 0.376, 0.094] : [0.937, 0.153, 0.227], STUFF.wood)
    }, { seen: 260 })
  }
}
