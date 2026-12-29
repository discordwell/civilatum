import { add, atIn, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, wrap } from '../../../roll/math'
import { at, lathe, puff } from '../../../roll/props/kit'
import { quatOf } from '../../ride/loose'
import { say } from '../../ride/moments'
import type { Actor, Body, Site, State } from '../../types'
import { CANNON, CANVAS, F } from './plan'
import { C } from './shapes'

// The cannon. In at the round door at its back, or from above into its mouth. The door shuts, a second of nothing, BANG.

export const BARREL = { long: 9, inside: 1.8, tilt: (55 * Math.PI) / 180, pivot: 2.1 }
const HOLDS = 60
/** Who flies falls like this: he alone, and a car. */
const FALLS = { him: 13, car: 16 }

export interface CannonState {
  yaw: number
  /** Where whoever it shoots shall come down, and so many metres short of it: the rest is steering. */
  to: V3
  short: number
  load: { tick: number; who: 'him' | 'car' | 'wheel'; from: V3 } | null
  /** The tick of the last shot. */
  fired: number
}
const PIVOT: V3 = [CANNON.x, F + BARREL.pivot, CANNON.z]
export const barrelOf = (me: CannonState): Frame => turned(PIVOT, me.yaw, 0, BARREL.tilt)
export const mouthOf = (me: CannonState): V3 => atIn(barrelOf(me), [BARREL.long, 0, 0])
/** Aims it, from a game's own rules. */
export function aimCannon(s: State, to: V3, short = 5): void {
  const me = s.cast[cannon.id] as CannonState | undefined
  if (me) Object.assign(me, { to, short })
}

/** How fast it has to be to come down there. */
function speed(from: V3, to: V3, short: number, g: number): number {
  const far = Math.max(4, Math.hypot(to[0] - from[0], to[2] - from[2]) - short)
  const [c, t] = [Math.cos(BARREL.tilt), Math.tan(BARREL.tilt)]
  return clamp(Math.sqrt((g * far * far) / (2 * c * c * Math.max(0.5, far * t - (to[1] - from[1])))), 12, 40)
}

export const cannon: Actor<CannonState> = {
  id: 'flips.cannon', at: [CANNON.x, F, CANNON.z], wakes: 400,
  begin: () => ({ yaw: Math.PI * 0.7, to: [CANVAS.x, F + CANVAS.high, CANVAS.z], short: 0, load: null, fired: -999 }),
  body(me): readonly Body[] {
    const f = barrelOf(me)
    return [{ shape: 'ball', f: turned(PIVOT, 0), half: [2.3, 2.3, 2.3], floor: 'metal' },
      { shape: 'box', f: { ...f, o: atIn(f, [5.2, 0, 0]) }, half: [3.4, 1.9, 1.9], floor: 'metal' }]
  },
  step(me, s) {
    if (me.load) return loaded(me, s)
    const want = Math.atan2(-(me.to[2] - PIVOT[2]), me.to[0] - PIVOT[0])
    me.yaw = wrap(me.yaw + clamp(wrap(want - me.yaw), -0.02, 0.02))
    if (s.held) return
    if (s.fall) {
      // Into its mouth, which draws him in.
      if (s.tick >= s.fall.up) return
      const { him } = s.fall, m = mouthOf(me)
      const d: V3 = [m[0] - him.at[0], m[1] - him.at[1], m[2] - him.at[2]]
      const far = Math.hypot(...d)
      if (far > 3.4 || s.tick - me.fired < 90) return
      him.v = add(him.v, d, 0.5)
      if (far < 1.5) take(me, s, 'him', him.at)
      return
    }
    // In at the back.
    const r = s.ride
    const [c, n] = [Math.cos(me.yaw), -Math.sin(me.yaw)]
    const [dx, dz] = [r.at[0] - PIVOT[0], r.at[2] - PIVOT[2]]
    const [along, side] = [dx * c + dz * n, dz * c - dx * n]
    const long = r.kind === 'car' ? 5.2 : 3.6
    if (along > -1.5 || along < -long || Math.abs(side) > 1.5 || r.at[1] > F + 1 || Math.abs(wrap(r.yaw - me.yaw)) > 0.9 || r.v < 0.5) return
    take(me, s, r.kind, r.at)
  },
  draw(me, sink, s) { paint(sink, me, s) },
}

function take(me: CannonState, s: State, who: 'him' | 'car' | 'wheel', from: V3): void {
  me.load = { tick: s.tick, who, from }
  s.held = cannon.id
  say(s, 'loaded', 3, from, 1, cannon.id)
}

function loaded(me: CannonState, s: State): void {
  const load = me.load!, t = s.tick - load.tick
  const f = barrelOf(me), m = mouthOf(me)
  const inside = atIn(f, [load.who === 'him' ? BARREL.long - 0.75 : 2, 0, 0])
  const u = ease(t / 14)
  const p: V3 = [0, 1, 2].map((k) => load.from[k] + (inside[k] - load.from[k]) * u) as unknown as V3
  const him = load.who === 'him' && s.fall ? s.fall.him : null
  if (him) Object.assign(him, { at: p, v: [0, 0, 0], w: [0, 0, 0], q: quatOf(turned(p, me.yaw)) })
  else s.ride.at = p
  if (t < HOLDS) return
  const v = speed(m, me.to, me.short, him ? FALLS.him : FALLS.car)
  if (him) Object.assign(him, { at: m, v: [f.x[0] * v, f.x[1] * v, f.x[2] * v], w: [f.z[0] * -3, 0, f.z[2] * -3] })
  else Object.assign(s.ride, { at: m, yaw: me.yaw, pitch: BARREL.tilt * 0.6, v: v * Math.cos(BARREL.tilt), side: 0, vy: v * Math.sin(BARREL.tilt), air: 14 })
  if (s.fall) s.fall.tick = s.tick
  me.load = null
  me.fired = s.tick
  s.held = null
  say(s, 'bang', 5, m, clamp(v / 35), cannon.id)
}

function paint(s: Sink, me: CannonState, state: State): void {
  const f = barrelOf(me)
  const t = state.tick - me.fired
  // It kicks back, and its mouth swells as the shot goes through.
  const kick = t < 40 ? Math.exp(-t / 7) * 1.1 : 0
  const swell = me.load && state.tick - me.load.tick > HOLDS - 12 ? 0.12 * Math.sin((state.tick - me.load.tick) * 1.7) : 0
  const g = at(f, [-kick, 0, 0], 0, 0, -Math.PI / 2)
  const r = BARREL.inside
  puff(s, at(f, [-kick, 0, 0]), [2.25, 2.25, 2.25], C.ink, 14, 1)
  lathe(s, g, [[0.4, 2.2], [1.2, 2.25, C.red], [1.7, 2.25, C.ink], [4.9, 2.05, C.white], [5.3, 2.05, C.ink], [7.9, 2 + swell], [8.1, 2.45 + swell, C.orange], [8.9, 2.5 + swell, C.orange],
    [9, r + swell, C.dark], [5.5, r, C.dark], [5.4, 0.01]], C.ink, 18, 1, 'none')
  // The door at its back, which claps shut behind him.
  const open = me.load ? 1 - ease((state.tick - me.load.tick) / 10) : 1
  const back = turned(PIVOT, me.yaw)
  lathe(s, at(back, [-1.7, -0.5, 0], 0, 0, Math.PI / 2), [[0, 1.75], [0.55, 1.7], [0.6, 1.4, C.dark], [0.2, 1.38, C.dark], [0.2, 0.01]], C.yellow, 16, 1, 'none')
  lathe(s, at(back, [-2.3 - open * 0.2, -0.5, -1.55 * open], open * 1.9, 0, Math.PI / 2), [[-0.12, 1.4], [0.12, 1.4], [0.2, 1.1]], C.yellow, 16, 1)
}

export function setCannon(site: Site): void {
  site.actor(cannon)
  site.draw((s) => {
    const o = turned([CANNON.x, F, CANNON.z], 0)
    lathe(s, o, [[-0.2, CANNON.turn], [0.1, CANNON.turn], [0.16, CANNON.turn - 0.4, C.white], [0.17, CANNON.turn - 0.9, C.deep], [0.17, 0.01]], C.white, 32, 0, 'none')
  }, { solid: true, floor: 'metal' })
}
