import { CANVAS, F } from '../../places/flips/plan'
import { say } from '../../ride/moments'
import type { Car, Input, State } from '../../types'
import type { Press } from './boing'
import { juryOf } from './jury'
import type { Evening } from './state'

// What is broken about Flip Lot. Most of it is the engine's (ride/carbugs.ts), which hears of a hard landing only when it does
// the landing itself; here the floor and the canvas do it, so they pass it on.

export const has = (s: State, bug: string): boolean => s.bugs.includes(bug)

/** 2, 4, 8, 16, 32 metres: then the car is gone for a while, and it begins anew. */
const DOUBLES = { times: 2, most: 46, gone: 40 }

/** It comes down hard: what this turns the bounce into. `turned`: it has gone over or round since it left the ground. */
export function landing(s: State, c: Car, hard: number, up: number, turned: boolean): number {
  const b = c.bug
  if (has(s, 'bounceDoubles') && !b.tame) {
    // From 45 m and more it does not come back the same: once flat, and it is a car again.
    if (b.high) {
      delete b.high
      return 3
    }
    up = Math.min(DOUBLES.most, Math.max(up, hard * DOUBLES.times))
    if (up > DOUBLES.gone) b.high = 1
  }
  if (has(s, 'landingExplodes') && !b.apart && hard > 5) {
    b.apart = 1
    say(s, 'apart', 4, c.at)
  }
  if (turned && has(s, 'spinForever') && !b.top) {
    b.top = 210
    say(s, 'spins', 3, c.at)
  }
  if (turned && has(s, 'gravityQuits')) b.light = 1
  return up
}

/** Before the engine's tick: the keys, without the car as with it. */
export function twisted(s: State, key: Input): Input {
  return s.fall && has(s, 'steerInverted') ? { ...key, lean: -(key.lean ?? 0) } : key
}

/** After it. */
export function oddities(r: Evening, s: State, press: Press | null): void {
  const c = s.ride as Car, b = c.bug
  if (has(s, 'gravityQuits') && b.light && !b.free && c.air === 9 && !press && c.vy > 3) {
    delete b.light
    b.free = 330
    say(s, 'floats', 4, c.at)
  }
  // Once the sun is on the sea it all comes down and stays down, and the floor stays where it is: else his last go never ends.
  if (!r.left) {
    delete b.light
    if (b.free) b.free = Math.min(b.free, 60)
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'gone')) delete b.hole
    b.tame = b.spent = 1
  } else if (b.tame) {
    delete b.tame
    delete b.spent
  }
  // Slowly up. Letters are light too.
  if (b.free && b.free > 60 && c.air) c.vy += (4.6 - c.vy) * 0.05
  if (b.free && b.free > 60) for (const l of r.letters) if (l.mode === 'down' && Math.hypot(l.at[0] - c.at[0], l.at[2] - c.at[2]) < 20) l.v = [l.v[0], Math.min(3, l.v[1] + 0.32), l.v[2]]
  // Space stops the top.
  if (b.top && s.input.jump) b.top = Math.min(b.top, 2)
  // Out of the hole in the floor he comes down again onto the canvas.
  if (s.moments.some((m) => m.tick === s.tick && m.kind === 'sky')) Object.assign(c, { at: [CANVAS.x - 3, F + 34, CANVAS.z], v: 0, side: 0 })
  const me = juryOf(s)
  if (has(s, 'hornStuck') && me) for (const d of me.ducks) if (d.act === 'sit' && !d.toUp) d.act = 'ears'
}

/** Which of them one can see in the picture now. */
export function showing(r: Evening, s: State): string[] {
  if (r.phase === 'title') return []
  const c = s.ride as Car, b = c.bug, now = s.tick
  const lately = (kind: string, ticks: number) => s.moments.some((m) => m.kind === kind && now - m.tick < ticks)
  const goes = Math.hypot(c.v, c.side) > 2
  const seen: Record<string, boolean> = {
    fallThrough: !!b.hole || lately('sky', 120),
    wheelsOff: c.lost.length > 0,
    hornStuck: r.t > 60,
    steerInverted: (s.input.lean ?? 0) !== 0 && (goes || !!s.fall),
    cameraStuck: r.t > 240,
    reverseOnly: !s.fall && (s.input.drive ?? 0) > 0 && c.v < -2,
    hugeCar: !s.fall,
    iceRoad: !s.fall && Math.abs(c.side) > 2.5 && !c.air,
    bounceDoubles: !!b.high || (c.air > 30 && c.at[1] > F + 18),
    gravityQuits: !!b.free,
    spinForever: !!b.top,
    scoreNegative: !!r.last || !!r.go?.words.length,
    everythingKickflip: !!r.go?.words.length || (!!r.last && now - r.last.tick < 200),
    landingExplodes: c.burst > 0.1,
  }
  return s.bugs.filter((id) => seen[id])
}
