import { ease, mix, TAU } from '../../roll/math'
import type { Fall, Quat, Tumbler, V3 } from '../types'

export const beats = ['Fall', 'Face plant', 'Seeing stars', 'Chase', 'Heave', 'Hop', 'Recovery']
const ticks = [17, 36, 55, 75, 98, 111]
function body(at: V3, pitch: number, roll: number): Tumbler {
  const a = Math.sin(pitch / 2), b = Math.cos(pitch / 2), c = Math.sin(roll / 2), d = Math.cos(roll / 2)
  const q: Quat = [a * d, -a * c, b * c, b * d]
  return { at, q, v: [0, 0, 0], w: [0, 0, 0] }
}

/** A little recorded route for the stand. The live game supplies both trajectories. */
export function route(name: string, t: number): Fall {
  const i = beats.indexOf(name)
  const up = 63, on = 120
  // Let the landing read before the next two-second take.
  const tick = i === 6 ? Math.min(on, Math.floor(t * 60) % 144) : ticks[i] + Math.round(3 * Math.sin(t * 6))
  const go = ease(tick / 33)
  const chase = ease((tick - up) / 22)
  const raise = ease((tick - 89) / 14)
  const hop = ease((tick - 103) / 17)
  const h = Math.sin(hop * Math.PI)
  const x = -1.75 * go + 1.06 * chase + 0.69 * hop
  const y = mix(2.64, 0.39, go) + 0.64 * Math.sin(Math.PI * go) + 0.25 * ease((tick - up + 4) / 9) + 2 * hop + 1.1 * h
  const him = body([x, y, go * (1 - hop) * 0.49], 0, -TAU * go)
  const settle = ease((tick - 6) / 35)
  const precess = 0.22 * Math.sin(tick * (0.21 + tick * 0.004)) * (1 - ease((tick - 35) / 43))
  const tilt = settle * (Math.PI / 2 - Math.abs(precess)) * (1 - raise)
  const spin = 1.25 + 7.7 * (1 - (1 - Math.min(1, tick / 87)) ** 2) - hop * 0.89
  const hub = go * (1.15 - raise * 0.26) - 0.89 * hop
  const thing = body([hub, Math.cos(tilt) + 0.48 * Math.sin(tilt), 0], tilt, -spin)
  return {
    tick, kind: 'tip', him, thing, up, on, still: 33, heave: 89, wet: false, from: { at: [0, 0, 0], yaw: 0 },
    alone: { yaw: 0, lean: 0, turn: 0, v: 0, coin: 33 },
  }
}
