import { hex, Sink, stamp, turned, type V3 } from '../deadwatch/ending/mesh'
import { courseOf, floor, slope, width } from './course'
import { hop } from './faults'
import { oldCar } from '../world/cast'
import { sized } from '../world/cast/paint'
import { sees } from './heap/folk'
import { flockOf } from './flock'
import { along, ease, TAU } from './math'
import { place, point, stand } from './model'
import { flamingo, missingMouse } from './props/bugs'
import { plank } from './props/trail'
import { has } from './state'
import { write } from './strokes'
import { bend } from './things'
import { at } from './toys'
import type { Course, Shot, State, Thing } from './types'

// What the bugs leave lying about on the Heap: planks over the gaps and signs beside them, the old car, the flamingos.

const made = (build: (m: Sink) => void) => {
  const part = new Sink()
  build(part)
  return part
}
const board = made((m) => plank(m))
const bird = made((m) => flamingo(m))
const HIGH = 1.42
const notice = made((m) => {
  const post = made((k) => missingMouse(k))
  stamp(m, post, turned([0, 0, 0], 0), [1.12, HIGH, 1.12])
  const face = turned([0, 1.975 * HIGH, 0.17 * 1.12 + 0.02], 0)
  write(m, face, ['no jump.', 'use plank.', 'claude'], 0.07, hex(0x302035), 0.45, 9)
})

/** Boards across, none of them quite straight, bending under him; and the sign beside where they begin. */
function plankOver(m: Sink, s: State, c: Course, t: Thing, n: number) {
  const count = Math.max(2, Math.round(t.long / 0.93))
  const wheel = !s.fall && !s.air && Math.abs(s.z - t.z) < t.wide ? s.x : -99
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count) * t.long
    const y = (x: number) => along(t.tops!, x) - bend(t, t.x + x, wheel)
    const grade = slope(c, t.x + u) + (y(Math.min(t.long, u + 0.4)) - y(Math.max(0, u - 0.4))) / 0.8
    const odd = (k: number) => Math.sin((n * 7 + i) * k)
    stamp(m, board, at(place(c, t.x + u, y(u) - 0.235, t.z + odd(5.1) * 0.12, grade), [0, 0, 0], TAU / 4 + odd(3.7) * 0.045),
      [(t.wide + 0.12) / 1.5, 1, (t.long / count) * 1.09])
  }
}

/** Clear of the junk, and of him. */
const beside = (c: Course, x: number) => Math.min(-1.25, 1.2 - width(c, x))
/** One where the planks begin. It hops when he tries to jump. */
function signs(m: Sink, s: State, c: Course, near: (p: V3) => boolean) {
  const age = (s.tick - s.odd.nope) / 60
  c.things.forEach((t, n) => {
    if (t.kind !== 'plank') return
    const x = t.x - 0.6
    const up = age < 0.9 && x > s.x - 1 && x < s.x + 9 ? Math.abs(Math.sin(age * 9)) * 0.7 * Math.exp(-age * 3) : 0
    // Low enough to be read whole from far off, where the way has climbed.
    const f = stand(c, x, up - 0.85, beside(c, x), -0.24)
    if (near(f.o)) stamp(m, notice, at(f, [0, 0, 0], 0, 0, Math.sin(n * 5) * 0.06 + up * 0.1), 1.05)
  })
}

/** The old car, a little smaller than it was, its nose down the way. */
function loose(m: Sink, s: State, c: Course) {
  const l = s.car!
  const age = (s.tick - l.hit) / 60
  const sag = age < 0.9 ? Math.max(0, Math.exp(-age * 5) * Math.cos(age * 16)) : 0
  const honk = Math.max(age < 0.7 ? 1 - ease((age - 0.45) / 0.25) : 0, l.va ? 1 - ease(((s.tick - l.va) / 60 - 0.28) / 0.14) : 0)
  const x = l.x
  const grade = slope(c, x) + (hop(c, x + 0.3) - hop(c, x - 0.3)) / 0.6
  const f = turned(point(c, x, floor(c, x) + l.y + Math.abs(Math.sin(l.a * 2)) * 0.05), c.shape.bearing(x), 0, Math.atan(grade))
  oldCar(m, sized(at(f, [0, 0, 0], Math.PI, 0, Math.sin(l.a * 1.3) * 0.02), 0.8), { turn: -l.a, honk, hit: sag, live: sees(s, 1) })
}

/** All of them look at him, wherever he is. */
function flamingos(m: Sink, s: State, c: Course, him: V3, eye: V3, near: (p: V3) => boolean) {
  flockOf(s).forEach((b, i) => {
    const l = s.odd.flock[i]
    if (l?.gone) return
    const f = stand(c, b.x + (l?.x ?? 0), b.y + (l?.y ?? 0), b.z + (l?.z ?? 0))
    // Those behind the mountain nobody sees. Behind the tower there is only sky.
    if (!near(f.o) || (c.id !== 'test' && b.x < c.shape.tower && Math.abs(b.x - s.x) > 16 && f.o[0] * eye[0] + f.o[2] * eye[2] < 1)) return
    const age = l ? (s.tick - l.hit) / 60 : 9
    const shake = age < 1 && !l?.vy ? Math.sin(age * 34) * 0.35 * Math.exp(-age * 4) : 0
    const yaw = Math.atan2(-(him[2] - f.o[2]), him[0] - f.o[0])
    const squeeze = age < 0.25 ? 1 - 0.35 * Math.sin((age / 0.25) * Math.PI) : 1
    stamp(m, bird, turned(f.o, yaw, 0, shake + (l?.a ?? 0)), [b.size, b.size * squeeze, b.size])
  })
}

/** Everything of theirs that is in the picture. */
export function litter(m: Sink, s: State, shot: Shot) {
  const c = courseOf(s)
  const near = (p: V3) => Math.abs(p[1] - shot.aim[1]) < shot.size * 0.75 + 3
  const him = point(c, s.x, s.height + 2, s.z)
  if (has(s, 'jumpGone')) {
    c.things.forEach((t, i) => {
      if (t.kind === 'plank' && near(point(c, t.x, floor(c, t.x)))) plankOver(m, s, c, t, i)
    })
    signs(m, s, c, near)
  }
  if (s.car && has(s, 'carLoose')) loose(m, s, c)
  if (has(s, 'flamingos')) flamingos(m, s, c, him, shot.eye, near)
}
