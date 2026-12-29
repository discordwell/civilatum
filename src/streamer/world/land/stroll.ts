import { add, atIn, turned, within, type Sink } from '../../deadwatch/ending/mesh'
import { cheese } from '../../roll/cheese'
import { create as climb } from '../../roll/engine'
import { mouse } from '../../roll/mouse'
import { toFrame, wheelFrame } from '../ride/turns'
import type { Eye, State, V3, World } from '../types'

// Stands in until the job `hero` has him and the job `ride` its eye: the mouse of the climb on his cheese, and a camera behind him.

const still = climb()

export function rider(sink: Sink, s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  still.tick = s.tick
  if (s.fall) {
    const { him, thing } = s.fall
    cheese(sink, toFrame(thing.q, thing.at))
    const f = toFrame(him.q, him.at)
    return mouse(sink, { ...f, o: atIn(f, [0, -0.6, 0]) }, still)
  }
  const hub = wheelFrame(s, r)
  cheese(sink, within(hub, turned([0, 0, 0], 0, 0, -r.turn)))
  mouse(sink, { ...hub, o: atIn(hub, [0, 0.98 - r.crouch * 0.2, 0]) }, still)
}

/** Behind him and round to one side. */
export function eyeOf(w: World, s: State): Eye {
  const { yaw, v } = s.ride
  const at = s.fall ? s.fall.him.at : s.ride.at
  const [far, side] = [8.6 + Math.abs(v) * 0.16, 0.5]
  const aim: V3 = add([at[0], at[1] + 2.4, at[2]], [Math.cos(yaw), 0, -Math.sin(yaw)], 2.6)
  const o: V3 = [at[0] - Math.cos(yaw + side) * far, at[1] + 4.1, at[2] + Math.sin(yaw + side) * far]
  const y = w.solid.under(o[0], o[1] + 3, o[2])?.y ?? -1e9
  return { at: [o[0], Math.max(o[1], y + 1.4), o[2]], aim, up: [0, 1, 0], wide: 0.86 }
}
