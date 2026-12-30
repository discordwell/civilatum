import { atIn, clamp, dot, mix3, sub, type V3 } from '../../../deadwatch/ending/mesh'
import { at } from '../../../roll/props/kit'
import { lineOf, onTop, playing } from '../../isle/lines'
import { DT, wrap } from '../../ride/tuning'
import type { Actor, State } from '../../types'
import { canopyFrame } from './desert'
import type { FamilyMe } from './family'
import { STOPS } from './line'
import { CANOPY } from './station'
import { frameOf, MATTRESS } from './tower'

// The roof of the filling station, second piece of the line of this place (line.ts): a strip leads round over it to where the family is going to stand, and there he waits for them.

/** The strip on it ends at its edge, right where they are going to stand. Until they do the rest of it lies there rolled up, higher than the middle of his cheese, and stops whoever comes with W
 * held; then it rolls out, over the gap and onto the mattress. */
export const ROLL = { x: -1.3, z: -4.9, rest: 9, half: [1.15, 0.6, 0.55] as V3 }
/** The gravel up there lets nobody go faster; and so much of it he is led round to the strip with W alone. */
const GRAVEL = { most: 4.2, takes: 12, leads: 0.07 }
/** Which piece of the line it is, counted from 0. */
export const ROOF_PIECE = 1
const them = (s: State): FamilyMe | undefined => s.cast.family as FamilyMe | undefined
/** They stand beside it and wait. */
const waits = (s: State): boolean => {
  const f = them(s)
  return !!f && Math.abs(f.v) < 0.5 && Math.hypot(f.at[0] - STOPS.canopy[0], f.at[2] - STOPS.canopy[1]) < 2.2
}
interface RollMe { out: number; lies: boolean }
export const roll: Actor<RollMe> = {
  id: 'exit.roll', at: canopyFrame.o, wakes: 90,
  begin: () => ({ out: 0, lies: false }),
  step(me, s) {
    const l = lineOf(s, 'exit')
    me.out = clamp(me.out + (waits(s) ? 1 / 40 : -1 / 20))
    me.lies = playing(l) && l!.on <= ROOF_PIECE && l!.got === ROOF_PIECE + 1 && me.out < 0.5
  },
  body: (me) => (me.lies ? [{ shape: 'box', f: at(canopyFrame, [ROLL.x, CANOPY.top + ROLL.half[1], ROLL.z]), half: ROLL.half, floor: 'cloth', gives: true }] : []),
  draw() {},
}
const rolled = (s: State): number => (s.cast['exit.roll'] as RollMe | undefined)?.out ?? 0
/** The strip: over the roof, and as far over to them as it has rolled out. */
export function overRoof(s: State): V3[] {
  const y = CANOPY.top + 0.03, out = rolled(s), f = them(s)
  const lies = onTop(canopyFrame, [[-8.2, 0.9], [-5.4, 0.6], [-3, -0.6], [-1.7, -2.4], [ROLL.x, ROLL.z + 0.2]], y)
  if (out < 0.02 || !f) return lies
  const edge = atIn(canopyFrame, [ROLL.x, y, -CANOPY.wide / 2 + 0.06]), over = atIn(frameOf(f), [MATTRESS.x + 0.2, MATTRESS.top + 0.02, MATTRESS.z + 1.3])
  return out < 0.5 ? [...lies, mix3(lies.at(-1)!, edge, out * 2)] : [...lies, edge, mix3(edge, over, out * 2 - 1)]
}
/** With W alone he goes along it: whoever steers goes where he likes. */
export function leads(s: State): void {
  const r = s.ride
  if (r.air || s.fall || s.rail) return
  if (r.v > GRAVEL.most) r.v = Math.max(GRAVEL.most, r.v - GRAVEL.takes * DT)
  if (s.input.drive <= 0 || s.input.lean) return
  const z = dot(sub(r.at, canopyFrame.o), canopyFrame.z)
  if (z < ROLL.z - 0.4) return
  const to = atIn(canopyFrame, [ROLL.x, 0, z > -2.2 ? -3.4 : -9])
  r.yaw = wrap(r.yaw + clamp(wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw), -1, 1) * GRAVEL.leads)
}
/** So much of it is still rolled up. */
export const rest = (s: State): number => ROLL.rest * (1 - rolled(s))
