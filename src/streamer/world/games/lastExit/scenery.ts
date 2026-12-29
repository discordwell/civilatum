// What moves beside the road and is not in the way: Mr. Hobbs, the kid on the way to the loo, and the wires the storm sucks in.
import { atIn, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { sides, tau } from '../../../roll/props/kit'
import { kid } from '../../cast'
import { loo } from '../../places/exit/station'
import { hang, pole, sideWire, wire } from '../../places/exit/wires'
import { hobbs } from '../../things'
import type { Car, State } from '../../types'
import { LOO, poleAt, POLES } from './desert'
import { hobbsAt } from './gossip'
import type { Trip } from './state'
import { HOBBS } from './street'
import { kidAt, WAIT } from './trip'
import { depth, faceAt } from './wall'
import { at as wayAt, beside, FROM } from './way'

/** What comes back is the end of the wire that the storm has between its lips. */
export function scenery(s: Sink, r: Trip, st: State): V3 | undefined {
  const c = st.ride as Car, { tick } = st
  if (r.way < FROM.bridge && r.phase !== 'pack') mows(s, tick)
  if (Math.abs(r.way - LOO.way) < 130) {
    const t = r.phase === 'wait' ? (tick - r.since) / 60 : 99
    const open = r.phase === 'wait' ? ease((t - 2.4) / 0.4) * (1 - ease((t - WAIT.in) / 0.14)) + ease((t - WAIT.comes) / 0.12) : r.stopped ? 1 : 0
    loo(s, turned(beside(LOO.way, LOO.off, 0), wayAt(LOO.way).yaw + tau / 4), open * 1.9)
    if (r.phase === 'wait' && t > WAIT.out && t < WAIT.back && !(t > WAIT.in && t < WAIT.comes)) {
      const p = kidAt(t), q = kidAt(t + 0.05)
      const f = turned(p, Math.atan2(p[2] - q[2], q[0] - p[0]), 0, 0)
      kid(s, f, { run: 1, step: t * 3.1, talk: 0.5, spin: t * 2 })
    }
  }
  return r.way > FROM.bridge - 60 && r.way < FROM.nothing + 80 ? wires(s, r, c.at, tick) : undefined
}

/** Behind his mower, up and down. */
function mows(s: Sink, tick: number) {
  const { at: p, back } = hobbsAt(tick)
  hobbs.pose(s, turned(p, wayAt(HOBBS).yaw + (back ? Math.PI : 0)), { time: tick / 60 })
}

/** From pole to pole. In the hairpins one sees it: the storm holds the end between its lips and sucks, and the poles hop towards it. */
function wires(s: Sink, r: Trip, me: V3, tick: number): V3 | undefined {
  const front = r.storm.x
  for (let i = 0; i < POLES.length; i++) {
    const a = poleAt(POLES[i]!), b = POLES[i + 1] === undefined ? null : poleAt(POLES[i + 1]!)
    if (Math.hypot(a[0] - me[0], a[2] - me[2]) > 240 || a[0] < front - 30) continue
    if (!b || POLES[i + 1]! - POLES[i]! > 60) continue
    const top = (p: V3): V3 => [p[0], p[1] + 9.5, p[2]]
    if (b[0] < front) continue
    // Taut, it hums.
    const sag = 1.1 - 0.7 * clamp(1 - (a[0] - front) / 60) + Math.sin(tick * 0.7 + i) * 0.03
    for (const k of sides) sideWire(s, top(a), top(b), k, sag)
  }
  if (r.way < FROM.climb + 60 || r.way > FROM.nothing) return undefined
  // The last ones: hop, hop, and in, one after the other, on the wire it has between its lips.
  const t = tick / 60, mouth = { back: depth(r.storm.deep).wall - 4, z: faceAt(r, me) }, tops: V3[] = []
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.3 + i / 4) % 1, v = u * u
    const x = front + 26 - v * (26 + mouth.back), z = mouth.z + (1 - v) * 9
    const hop = Math.abs(Math.sin(u * Math.PI * 6)) * 3.2 * (1 - v)
    const f = turned([x, 5.5 + hop + v * 3, z], 0, Math.sin(u * 19) * 0.16 * (1 - v), v * 1.35)
    pole(s, f, 9.5 * (1 - 0.35 * v))
    tops.push(atIn(f, [0, 9.3 * (1 - 0.35 * v), 0]))
  }
  tops.sort((a, b) => a[0] - b[0])
  for (const [i, p] of tops.entries()) {
    const q = tops[i - 1]
    if (q) wire(s, hang(p, q, 0.6 + 0.5 * Math.sin(t * 9 + i), 7), 0.13)
  }
  return tops[0]
}
