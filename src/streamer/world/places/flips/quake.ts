import { mix3, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { poise } from '../../ride/body'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site, type State, type Weather } from '../../types'
import type { BoxState } from './box'
import { givesAt } from './canvas'
import { edge, F, LIP, PINS } from './plan'
import { SPOT, type SkyCarState } from './sky-car'

// The bounce is far too high here, and nobody has touched the number since. So when the car that never came down lands on the canvas, the whole lot is one drum: a wave runs out from
// there, and whatever it comes by hops, the light things high and the heavy ones a little, one ring after the other, out to the crowd on the rim. Last of all it reaches the sun, which
// sits on the sea like a ball, and hops as well. It is a sight and no more: nobody is thrown, tipped or slowed by it. All of it is worked out from how long ago the car has landed.

export const WAVE = {
  /** Seconds after the car has touched the canvas, when that throws it up again; how fast the wave runs, m/s; how high something light hops beside the canvas, and how things fall. */
  begins: 0.13, fast: 26, high: 2, falls: 15,
  /** Metres at which nothing would be left of it, if the lot were that large; and the least that is left everywhere. */
  dies: 130, least: 0.55,
}
/** The sun: seconds until the wave is there, how high it goes (of the sky, 1 is overhead) and how it comes to rest. */
const SUN = { late: 2.75, hops: [[0.05, 1.05], [0.021, 0.68], [0.007, 0.4]] as const, squash: 0.55 }

export interface Beat { /** Seconds since the wave has begun. */ t: number; /** How hard it was: 1, and more the further somebody has turned up the box. */ much: number }
/** The wave as it is now. None: the car is not here, or he rides on it. */
export function beatOf(s: State): Beat | null {
  const car = s.cast['flips.car'] as SkyCarState | undefined
  if (!car || (!car.times && car.t < 60)) return null
  const box = s.cast['flips.box'] as BoxState | undefined
  return { t: car.t / 60 - WAVE.begins, much: 1 + ((givesAt(box?.dial ?? 12).canvas - 1.1) / 0.31) * 1.8 }
}

export interface Hop { up: number; /** How far in its hop, 0 to 1, and 1 to 2 in the little one after it. */ u: number; /** Pressed together by coming down, 1 and soon 0. */ lands: number }
const REST: Hop = { up: 0, u: 0, lands: 0 }
/** What the wave does with something at (x, z) that hops `light` times as high as a piece of popcorn, and `late` seconds after the ground did. */
export function hopAt(beat: Beat | null, x: number, z: number, light = 1, late = 0): Hop {
  if (!beat) return REST
  const far = Math.hypot(x - SPOT[0], z - SPOT[1]), since = beat.t - far / WAVE.fast - late
  if (since <= 0 || since > 3) return REST
  const g = WAVE.falls, v = Math.sqrt(2 * g * WAVE.high * light * beat.much * Math.max(WAVE.least, 1 - far / WAVE.dies)), air = (2 * v) / g
  if (since < air) return { up: since * (v - (g / 2) * since), u: since / air, lands: 0 }
  const again = since - air, w = v * 0.36, short = (2 * w) / g, lands = Math.exp(-again * 9)
  return again < short ? { up: again * (w - (g / 2) * again), u: 1 + again / short, lands: lands * 0.5 } : { up: 0, u: 0, lands }
}
/** In this very tick the wave comes by there, or what it has thrown up comes down again. */
export function passes(beat: Beat | null, x: number, z: number, after = 0): boolean {
  if (!beat) return false
  const since = beat.t - Math.hypot(x - SPOT[0], z - SPOT[1]) / WAVE.fast - after
  return since >= 0 && since < 1 / 60
}

/** The sun hops off the sea. */
export function evening(s: State, disc: V3): Partial<Weather> | null {
  const beat = beatOf(s)
  if (!beat) return null
  let t = beat.t - SUN.late, up = 0, flat = 0
  if (t < -0.16) return null
  // The sea goes down under it, and comes up.
  if (t < 0) flat = SUN.squash * Math.sin(((t + 0.16) / 0.16) * Math.PI)
  else for (const [high, long] of SUN.hops) {
    if (t < long) {
      const u = t / long
      up = 4 * high * u * (1 - u) * Math.sqrt(beat.much)
      flat = -0.3 * Math.abs(1 - 2 * u) * (high / 0.05)
      break
    }
    t -= long
    if (t < 0.09) { flat = SUN.squash * (high / 0.05) * Math.sin((t / 0.09) * Math.PI); break }
    t -= 0.09
  }
  return up || flat ? { disc: [disc[0], disc[1] + up, disc[2]], flat } : null
}

export interface QuakeState { /** How often he has been in one. */ n: number }
/** Four rows of pins, and what they sound like as they come down: never quite the same. */
const ROWS = [0, 1, 2, 3].map((row) => [PINS.x + row * PINS.row, PINS.z] as const)

export const quake: Actor<QuakeState> = {
  id: 'flips.quake', at: [SPOT[0], F, SPOT[1]], wakes: 170, seen: 170, sudden: true,
  begin: () => ({ n: 0 }),
  step(me, s) {
    const beat = beatOf(s), r = s.ride
    if (r.kind !== 'wheel') return
    const b = poise(r), [x, y, z] = r.at
    // He and his cheese go up with everything else, for the eye only: under him the ride goes on as if nothing had been.
    const here = beat && edge(x, z) < LIP + 1 && y < F + 14 && r.air < 3 && !s.fall && !s.held && !s.rail && !s.hang
    if (!here) delete b.hop
    else {
      const was = b.hop?.up ?? 0, up = hopAt(beat, x, z, 0.62).up
      if (up) b.hop = { up, tick: s.tick }
      else delete b.hop
      if (passes(beat, x, z)) {
        me.n++
        b.squashV -= 6
        b.glee = Math.max(b.glee, 0.45)
      }
      if (was > 0 && !up) (b.squashV += 7), (b.dentV += 9)
    }
    for (const [i, [px, pz]] of ROWS.entries()) if (passes(beat, px, pz, 0.78 + i * 0.04)) say(s, 'knock', 1, [px, F, pz], 0.24 + 0.05 * ((i * 7 + s.tick) % 3), 'pin')
  },
  draw(_me, sink, s) {
    const beat = beatOf(s)
    if (!beat || beat.t < 0) return
    // Where it is just now the dust jumps: a pale ring runs over the floor, two thin ones after it, and all are gone at the rim. Never as bright as he is.
    const r = beat.t * WAVE.fast, n = 72
    if (r < 7 || r > 84) return
    const c: RGB = mix3([0.72, 0.78, 0.92], [0.5, 0.58, 0.78], clamp(r / 64))
    for (const [behind, broad] of [[0, 1], [2.3, 0.42], [4.1, 0.2]] as const) {
      const q = r - behind, wide = (0.1 + 0.42 * Math.exp(-r / 40)) * broad
      if (q < 6.5) continue
      const p = (i: number, k: number): V3 => { const a = (i / n) * Math.PI * 2; return [SPOT[0] + Math.cos(a) * (q + k), F + 0.075, SPOT[1] + Math.sin(a) * (q + k)] }
      for (let i = 0; i < n; i++) {
        const m = p(i + 0.5, 0)
        if (edge(m[0], m[2]) < 0.2) sink.quad(p(i, -wide), p(i + 1, -wide), p(i + 1, wide), p(i, wide), [0, 1, 0], c, STUFF.paper)
      }
    }
  },
}
export const setQuake = (site: Site): void => site.actor(quake)
