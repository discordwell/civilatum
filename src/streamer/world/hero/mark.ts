import { add, atIn, hex, mix3, WORLD } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { tau, white } from '../../roll/props/kit'
import { bodiesNear } from '../ride/bodies'
import { groundAt } from '../ride/ground'
import { skinAt } from '../ride/water'
import { UNCUT } from '../draw/kept'
import { STUFF, type RGB, type Sink, type State, type V3, type World } from '../types'
import { ground } from './frame'

const core = hex(0x2a213e), edge = hex(0x68547d)
/** It is a sign and no thing, and throws no shadow. */
const SIGN = STUFF.arrow + UNCUT

/** What is painted on the ground lies up to a hand's breadth over it. So much of the way to the eye the ring stands nearer than it seems: over all of that, and in the picture in the same place. */
const NEARER = 0.03

/** A soft spot with a fine paper edge. Append before the sticker so it casts no shadow of its own. */
export function mark(sink: Sink, at: V3, up: V3, size: number, eye?: V3) {
  if (size <= 0) return
  const f = ground(at, 0, up)
  f.o = add(f.o, f.y, 0.026)
  if (eye) f.o = mix3(f.o, eye, NEARER)
  const n = 36, wide = eye ? size * (1 - NEARER) : size
  const point = (a: number, r: number) => atIn(f, [wide * Math.sin(a) * r, 0, wide * Math.cos(a) * r])
  const put = (p: V3, c: RGB) => sink.corner(...p, ...f.y, c, SIGN)
  sink.room(n * 15)
  for (let i = 0; i < n; i++) {
    const a = tau * i / n, b = tau * (i + 1) / n
    const inner = point(a, 0.64), next = point(b, 0.64)
    const mid = mix3(core, edge, 0.24)
    put(f.o, core)
    put(inner, mid)
    put(next, mid)
    const x = point(a, 0.946), y = point(b, 0.946)
    put(inner, mid)
    put(x, edge)
    put(y, edge)
    put(inner, mid)
    put(y, edge)
    put(next, mid)
    sink.quad(x, point(a, 1), point(b, 1), y, f.y, white, SIGN)
  }
}

// The ride starts a jump with a few ticks of air already on the clock to prevent a second takeoff.
function timeAloft(s: State) {
  if (s.foot && s.act && ['fly', 'sail', 'dive'].includes(s.act.kind)) return s.tick - s.act.tick
  if (s.fall) return s.tick < s.fall.still ? s.tick - s.fall.tick : 0
  const { air } = s.ride
  if (air <= 30) return air
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const { kind, tick } = s.moments[i]
    if (s.tick - tick >= air) break
    if (kind === 'jump' || kind === 'boing' || kind === 'ringUp' || kind === 'off') return s.tick - tick
  }
  return air
}

/** Project vertically, including over a wave, a moving platform or a bridge. */
export function landing(m: Sink, s: State, w: World, eye?: V3) {
  const r = s.ride, f = s.fall
  const air = timeAloft(s)
  if (air <= 30) return
  const [x, y, z] = s.foot?.o ?? f?.him.at ?? r.at
  const floor = groundAt(w, bodiesNear(w, s), x, y, z)
  const water = skinAt(w, s, x, z)
  const sea = water !== null && water < y && (!floor || water > floor.y)
  if (!floor && !sea) return
  const level = sea ? water : floor!.y
  if (y - level < 0.12) return
  const radius = f || s.foot ? 0.66 : r.kind === 'car' ? 1.93 : r.radius
  mark(m, [x, level, z], sea ? WORLD.y : floor!.n, radius * clamp((air - 30) / 6), eye)
}
