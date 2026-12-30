import { add, atIn, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { cone } from '../../../roll/props/road'
import { duck } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { say } from '../../ride/moments'
import type { Input, Sink, State, V3, World } from '../../types'
import { BEAM, BEAM_HIGH, throwCone } from './cones'
import { pointAt, yawAt } from './course'
import { trackFor, type Track } from './cups'
import { fieldOf } from './field'
import { headOf } from './draw'
import type { Rally } from './state'

// The start. Nothing was made in time, so the three lights are three cones on the beam of the gate, and a duck who pushes them
// off, one a second. The third lands on number 1. That is the start.

/** The tick at which each comes down, how long it falls, and how long after the last W still counts as with it. */
const DOWN = [120, 180, 240] as const, FALLS = [60, 60, 50] as const, WITH = 15
export const GO = DOWN[2]
/** Thrown off like this it lies in front of the first row. */
const OFF = 3.4

/** Where it stands with the rod, metres right of the middle. */
export const ROD_OFF = -1.5
/** Where the beam is. It is as high as the gate of the place, if there is one. */
function beam(w: World, t: Track, off: number): V3 {
  const at = pointAt(t, 0, off), on = w.solid.under(at[0], at[1] + 13, at[2])
  return [at[0], on && on.y > at[1] + 5 ? on.y : at[1] + BEAM_HIGH, at[2]]
}
const coneOn = (w: World, i: number) => w.loose.findIndex((l) => l.kind.id === 'race.cone') + i

export function stepStart(r: Rally, s: State, w: World, raw: Input): void {
  const t = trackFor(w), c = s.ride
  const yaw = yawAt(t, 0), back: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)]
  for (const i of [0, 1, 2]) {
    if (r.t === DOWN[i] - FALLS[i]) {
      const from = add(beam(w, t, BEAM[i]), [0, 0.69, 0])
      if (i < 2) throwCone(s, coneOn(w, i), from, [back[0] * OFF, 0.6, back[2] * OFF], [1.5, 0.4, -2 + i * 3])
      else {
        // This one goes where it is wanted, and so it is no loose thing until he gets it off again.
        throwCone(s, coneOn(w, i), [from[0], -60, from[2]], [0, 0, 0], [0, 0, 0])
        s.loose.at(-1)!.quiet = 99
        fieldOf(s).ducks[0].hat = s.tick
      }
    }
    if (r.t === DOWN[i]) say(s, i < 2 ? 'light' : 'go', i < 2 ? 2 : 4, pointAt(t, 0, BEAM[i]), (i + 1) / 3)
  }
  // Before it goes W only makes the engine howl and the car rock.
  const down = (raw.drive ?? 0) > 0
  if (down && !r.w) r.pressed = r.t
  r.w = down
  if (c.kind !== 'car') return
  if (r.t < GO) {
    s.input = { ...s.input, drive: raw.drive ?? 0 }
    if (down) c.spin = [c.spin[0] + Math.sin(s.tick * 1.9) * 0.35, c.spin[1], c.spin[2] + Math.sin(s.tick * 1.3) * 0.12]
    return
  }
  if (r.t === GO) r.go = s.tick
  if (down && r.pressed >= GO - WITH && r.t <= GO + WITH && r.pressed > 0 && !r.flying) {
    r.flying = true
    c.v = 10
    c.push = Math.max(c.push, 0.8)
    say(s, 'launch', 3, c.at, 1, 'whoosh')
  }
}

// ---- what one sees of it

const walks = (r: Rally): { off: number; push: number; turn: number } => {
  // At the end it has the fishing rod, over the middle.
  if (r.done) return { off: ROD_OFF, push: 0, turn: 0 }
  // Behind each cone it stands, bows, and waddles on.
  for (const i of [0, 1, 2]) {
    const at = DOWN[i] - FALLS[i]
    if (r.t < at + 14) {
      const u = i ? clamp((r.t - (DOWN[i - 1] - FALLS[i - 1] + 14)) / 30) : 1
      const push = Math.max(0, 1 - Math.abs(r.t - at) / 13)
      return { off: mix(BEAM[Math.max(0, i - 1)], BEAM[i], ease(u)), push, turn: u > 0 && u < 1 ? 1 : 0 }
    }
  }
  return { off: BEAM[2], push: 0, turn: 0 }
}

export function drawStart(sink: Sink, r: Rally, s: State, w: World) {
  const t = trackFor(w), yaw = yawAt(t, 0)
  const { off, push, turn } = walks(r)
  const at = beam(w, t, off), ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
  // It faces the grid, and walks sideways like somebody on a ledge.
  const f = turned(add(at, ahead, 0.95 - push * 0.45), yaw + Math.PI, Math.sin(r.t * 0.5) * 0.12 * turn, -push * 0.42)
  const looks = r.go ? clamp((s.tick - r.go) / 30) : 0
  duck(sink, f, { style: 0, nod: -0.32 - push * 0.5 + looks * 0.3, look: looks * Math.sin(r.t * 0.03) * 0.9, flap: push * 0.5, quack: push, live: lives(s, r, 0) })
  // The third cone on its way from the beam to his head.
  const one = fieldOf(s).ducks[0]
  if (!one.hat) return
  const u = clamp((s.tick - one.hat) / FALLS[2]), head = headOf(one)
  if (u >= 1) return hatOn(sink, head)
  const from = add(beam(w, t, BEAM[2]), ahead, -0.3)
  const y = mix(from[1], head.o[1], u * u) + 0.5 * Math.sin(u * Math.PI)
  cone(sink, turned([mix(from[0], head.o[0], u), y, mix(from[2], head.o[2], u)], yaw, u * Math.PI * 2, 0), mix(1, HAT, u))
}
const HAT = 1.42
/** A cone over somebody's head, down to his beak. */
export function hatOn(sink: Sink, head: Frame, size = HAT, askew = 0.09) {
  const f = turned([0, 0, 0], 0.4, askew, askew)
  const g = { o: atIn(head, [-0.06, -0.12, 0]), x: atIn({ ...head, o: [0, 0, 0] }, f.x), y: atIn({ ...head, o: [0, 0, 0] }, f.y), z: atIn({ ...head, o: [0, 0, 0] }, f.z) }
  cone(sink, g, size)
}
