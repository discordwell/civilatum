// Where you watch from: the front row, a little above. It leads the way you roll, keeps in sight the ledge you want and
// the one you would land on, steps back when you fall, and comes close when you have made it.
import { clamp, lerp, smooth, type V3 } from '../../deadwatch/ending/mesh'
import { FLAG, LONG, placeAt } from '../course'
import { wheelAt } from '../state'
import type { RollState } from '../types'
import { pull, spring } from './acting'

const FAR = 31
export interface Camera {
  x: ReturnType<typeof spring>
  y: ReturnType<typeof spring>
  z: ReturnType<typeof spring>
  tall: ReturnType<typeof spring>
  lead: number
  shake: number
  age: number
  set: boolean
}
export const createCamera = (): Camera => ({
  x: spring(),
  y: spring(),
  z: spring(),
  tall: spring(),
  lead: 0,
  shake: 0,
  age: 0,
  set: false,
})

export function watch(
  c: Camera,
  s: RollState,
  dt: number,
  width: number,
  height: number,
  near = 0,
): { eye: V3; at: V3; tall: number; roll: number } {
  c.age += dt
  const aspect = width / Math.max(1, height)
  const f = s.fall
  const w = f ? f.mouse : wheelAt(s)
  const p = placeAt(s.s)
  const goal = s.phase === 'goal'
  // It lies there and the wheel is on its way: closer, that is the joke.
  const down = f !== null && f.stage !== 'tumble'
  const speed = f ? 0 : s.u * p.tx
  c.lead = lerp(c.lead, clamp(speed * 0.55, -2.6, 2.6), clamp(dt * 1.6))
  // The whole climb, from the ledge below you up to the flag; a small window comes closer, so that the mouse stays a mouse.
  const wide = lerp(12, 16.4, clamp((height - 240) / 260)) * clamp(1.5 / aspect, 1, 1.35)
  const tallTo = goal
    ? 7.8
    : down
      ? wide * 0.7
      : f
        ? wide + 1
        : wide + clamp(Math.abs(s.u) - 4, 0, 2) * 0.5 - (s.held !== null ? 0.7 : 0) + (s.ground ? 0 : 0.6)
  const half = (tallTo * aspect) / 2
  const room = Math.max(0, LONG / 2 + 3.4 - half)
  const xTo = goal ? w.x + 0.6 : clamp(w.x + c.lead, LONG / 2 - room, LONG / 2 + room)
  const yTo = goal ? FLAG.height + 2.5 : Math.max(tallTo * 0.37, w.y + 1.9)
  const zTo = w.z
  if (!c.set) {
    Object.assign(c.x, { x: xTo })
    Object.assign(c.y, { x: yTo })
    Object.assign(c.z, { x: zTo })
    Object.assign(c.tall, { x: tallTo })
    c.set = true
  }
  pull(c.x, xTo, goal ? 6 : 11, goal ? 5 : 6.4, dt)
  pull(c.y, yTo, f ? 26 : goal ? 6 : 15, f ? 9.6 : goal ? 5 : 7.4, dt)
  pull(c.z, zTo, 8, 5.6, dt)
  pull(c.tall, tallTo, down ? 34 : goal ? 4 : 9, down ? 11 : goal ? 4 : 6, dt)
  c.shake = Math.max(0, c.shake - dt * 2.6)
  // It opens on the whole climb, flag and all, and comes down to the mouse.
  const open = 1 - smooth(c.age / 2.6)
  const all = Math.max(19, 33 / aspect)
  const q = c.shake * c.shake * 0.35
  const at: [number, number, number] = [
    lerp(c.x.x, LONG / 2, open) + q * Math.sin(c.age * 71),
    lerp(c.y.x, 7, open) + q * Math.cos(c.age * 63),
    lerp(c.z.x, -4, open),
  ]
  const [yaw, pitch] = [-(at[0] - LONG / 2) * 0.006 - 0.05, 0.175]
  if (near) Object.assign(at, [w.x, w.y + 0.7, w.z])
  const eye: V3 = [
    at[0] + FAR * Math.sin(yaw) * Math.cos(pitch),
    at[1] + FAR * Math.sin(pitch),
    at[2] + FAR * Math.cos(yaw) * Math.cos(pitch),
  ]
  return { eye, at, tall: near || lerp(c.tall.x, all, open), roll: q * 0.05 * Math.sin(c.age * 50) }
}
