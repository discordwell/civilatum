import { atIn, turned, within, type Sink } from '../../deadwatch/ending/mesh'
import { cheese } from '../../roll/cheese'
import { create as climb } from '../../roll/engine'
import { mouse } from '../../roll/mouse'
import { toFrame, wheelFrame } from '../ride/turns'
import type { State } from '../types'

// Stands in until the job `hero` has him: the mouse of the climb on his cheese.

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
