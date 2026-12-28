// A mouse on a cheese wheel, rolling up the Heap. Pure: no browser, no clock, its own dice. One step is 1/60 s, and the
// same seed and keys give the same run.
//
// Two rules make the balance. The wheel rolls out from under the mouse when it speeds up, slows down or is driven
// faster than the mouse's legs go. And a key pushes the wheel to its side, so pressing the way the mouse is falling puts
// the wheel back under it. Letting go is always safe, unless it is late.
import { balance } from './balance'
import { cones } from './cones'
import {
  FLAG,
  NOTHING,
  RIVER,
  SHELVES,
  TOTAL,
  alongAt,
  kindAt,
  middleAt,
  placeAt,
  slopeAt,
  solid,
  startOf,
} from './course'
import { stepFall, throwOff } from './fall'
import { gapAt, note, rand, thunkIn } from './state'
import { GRIP, JUMP, LEAN, TICK, WHEEL } from './tuning'
import type { Moment, RollInput, RollState } from './types'

export { create } from './state'

const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

/**
 * What the held key means on the path: on (1), back (-1) or nothing. On a shelf it is what the screen shows. In a turn left
 * and right say little, so either key leads on round it. A key held out of a turn never changes its meaning under the
 * finger: it still leads on for a moment, and then does nothing until it is let go.
 */
function pushOf(s: RollState, move: number): number {
  const p = placeAt(s.s)
  if (move === 0) {
    s.grip = null
    return 0
  }
  if (p.bend) {
    const on = s.u > -0.3 || Math.abs(p.tx) < 0.3 ? 1 : move * Math.sign(p.tx)
    s.grip = { move, left: GRIP }
    return on
  }
  const plain = move * p.tx
  if (s.grip?.move !== move || plain > 0) {
    s.grip = null
    return plain
  }
  s.grip.left -= TICK
  return s.grip.left > 0 && s.u > 0 ? 1 : 0
}

function takeOff(s: RollState, power: number, onThunk: boolean): void {
  const slope = s.ground ? slopeAt(s.s) : 0
  const canvas = s.ground && kindAt(s.s) === 'canvas'
  const base = JUMP.low + (JUMP.high - JUMP.low) * power
  const up = canvas ? Math.max(base, JUMP.canvasJump) : base * (onThunk ? JUMP.thunk : 1)
  s.vy = up + (s.ground ? Math.max(0, s.u * Math.sin(slope)) * 0.7 : 0)
  s.ground = false
  s.aired = JUMP.coyote
  s.waiting = null
  s.jumps++
  note(s, 'jump', 1, up)
  if (onThunk) {
    s.thunkJumps++
    note(s, 'thunk', power > 0.6 ? 3 : 2, up)
  }
  if (canvas) note(s, 'boing', 3, up)
}

function letGo(s: RollState): void {
  const power = clamp((s.held ?? 0) / JUMP.charge, 0, 1)
  s.held = null
  if (!s.ground && s.aired >= JUMP.coyote) {
    s.waiting = { power, left: JUMP.buffer }
    return
  }
  const quick = Math.abs(s.u) > JUMP.thunkSpeed && !s.breaks.includes('walks')
  if (quick && s.ground && s.thunked <= JUMP.late) return takeOff(s, power, true)
  if (quick && s.ground && thunkIn(s) <= JUMP.early) {
    s.waiting = { power, left: JUMP.early + 0.05 }
    return
  }
  takeOff(s, power, false)
}

function roll(s: RollState, push: number): number {
  const slope = slopeAt(s.s)
  const before = s.u
  const low = s.held !== null ? 0.72 : 1
  const walks = s.breaks.includes('walks')
  let a = -WHEEL.gravity * WHEEL.slope * Math.sin(slope)
  if (push !== 0) {
    const along = push * s.u >= 0
    const top = walks ? 3.4 : WHEEL.top
    // A mouse that is saving itself has little left to brake with, so a save does not cost the run-up.
    const brake = Math.abs(s.lean) > LEAN.edge ? WHEEL.brake * 0.4 : WHEEL.brake
    a += push * (along ? WHEEL.drive * low * Math.max(0, 1 - (s.u / top) ** 2) : brake)
    if (walks) a += push * 14
  } else {
    a -= s.u * WHEEL.drag + Math.sign(s.u) * WHEEL.rub
    // Nobody trots: the mouse holds it when it rolls back down the way it came, and on the flat it comes to rest.
    if (s.u < -WHEEL.creep && slope > 0) a -= (s.u + WHEEL.creep) * 3
    if (Math.abs(s.u) < 0.12 && Math.abs(slope) < 0.12) a = -s.u / TICK
  }
  if (s.scramble > 0 && Math.abs(slope) < 0.2) {
    // Up and over the edge: from here at a trot, not at the speed that got it up.
    s.u = clamp(s.u, -WHEEL.legs, WHEEL.legs)
    s.scramble = 0
  }
  // Round a turn it goes as fast as the legs can, so that nobody comes out of one in trouble.
  if (placeAt(s.s).bend) a -= Math.sign(s.u) * Math.max(0, Math.abs(s.u) - WHEEL.legs) * WHEEL.turn
  if (s.phase === 'goal') a = -s.u * 4
  s.u += a * TICK
  if (walks) s.u = clamp(s.u, -3.4, 3.4)

  // On along the slope, and the ground bends under it.
  const step = s.u * Math.cos(slope) * TICK
  const next = clamp(s.s + step, 0.98, TOTAL - 1)
  if (next === s.s + step) {
    const [h0, h1] = [middleAt(s.s), middleAt(next)]
    const ahead = slopeAt(next)
    const rise = (h1 - h0) / Math.max(1e-6, Math.abs(step))
    if (solid(h1) && rise > 2.6 && s.scramble === 0) return bonk(s, before)
    const falls = s.u * Math.sin(slope)
    if (!solid(h1) || falls - s.u * Math.sin(ahead) > 0.75 + WHEEL.gravity * TICK || h0 - h1 > 0.2) {
      s.vy = falls
      s.u *= Math.cos(slope)
      s.s = next
      s.y = Math.max(s.y + s.vy * TICK, solid(h1) ? h1 : NOTHING)
      s.ground = false
      s.aired = 0
      return s.u - before
    }
    const turned = Math.abs(ahead - slope)
    if (turned > 0.55 && s.scramble === 0) s.u *= Math.cos(Math.min(1.2, turned))
    s.s = next
    s.y = h1
  } else {
    s.s = next
    // The end of the line, where there is nothing to hit: it only turns back.
    s.u *= -WHEEL.bonk
  }
  // What tips the mouse is a change of speed that somebody made: not a slope's own pull, nor pushing against one.
  const [gained, own] = [s.u - before, s.u - before + WHEEL.gravity * WHEEL.slope * Math.sin(slope) * TICK]
  return gained * own <= 0 ? 0 : Math.abs(gained) < Math.abs(own) ? gained : own
}

function bonk(s: RollState, before: number): number {
  if (Math.abs(before) > 1) note(s, 'bonk', 1, Math.abs(before))
  if (Math.abs(before) > WHEEL.over && !placeAt(s.s).bend && !s.breaks.includes('walks')) {
    throwOff(s, 'over')
    return 0
  }
  s.u = -WHEEL.bonk * before
  return clamp((s.u - before) * 0.75, -5.4, 5.4)
}

function overRiver(s: RollState): boolean {
  const d = s.s - startOf(RIVER.shelf)
  return d > RIVER.from && d < RIVER.to
}

function fly(s: RollState, push: number): void {
  const p = placeAt(s.s)
  s.aired += TICK
  s.u += push * WHEEL.air * TICK * (push * s.u > WHEEL.top * 0.95 ? 0 : 1)
  s.vy -= WHEEL.gravity * TICK
  const was = s.y
  const [s0, s1] = [s.s, clamp(s.s + s.u * TICK, 0.98, TOTAL - 1)]
  s.y += s.vy * TICK
  // Another shelf, in front or behind: only its top is solid, so the way up is open from below.
  let [under, back] = [solid(middleAt(s0)) ? middleAt(s0) : overRiver(s) ? RIVER.level : NOTHING, 0]
  if (under > s.y + 0.1) under = NOTHING
  if (!p.bend) {
    const [x0, x1] = [placeAt(s0).x, placeAt(s1).x]
    for (let k = SHELVES - 1; k >= 0; k--) {
      if (k === p.shelf) continue
      const [a, b] = [alongAt(k, x0), alongAt(k, x1)]
      if (a === null || b === null) continue
      const [ha, hb] = [middleAt(a), middleAt(b)]
      // It drifts to the shelf that will catch it, so that you see where you come down.
      if (solid(hb) && hb < s.y + 0.1 && hb > under) [under, back] = [hb, placeAt(b).z - p.z]
      if (!solid(hb) || s.y > hb || was < (solid(ha) ? ha : hb) - 0.02 || s.vy > 0) continue
      const flip = (k % 2 === 0) === (p.shelf % 2 === 0) ? 1 : -1
      const z = p.z + s.off
      s.s = b
      s.off = z - placeAt(b).z
      s.u *= flip
      s.turn *= flip
      s.lean *= flip
      s.leanV *= flip
      s.look = (s.look * flip) as 1 | -1
      return land(s)
    }
  }
  s.off += (back - s.off) * 6 * TICK
  const here = middleAt(s0)
  const there = middleAt(s1)
  if (solid(there) && s.y <= there) {
    if (solid(here) && there - here > 0.12 && was < there - 0.35) {
      // Into something's side.
      const before = s.u
      s.u = -WHEEL.bonk * before
      s.leanV += clamp(before * 0.5, -2, 2)
      note(s, 'bonk', 1, Math.abs(before))
      return
    }
    s.s = s1
    if (s.vy <= 0) return land(s)
    // Still going up: it slides over the edge.
    s.y = there
    s.u *= 0.985
  }
  s.s = s1
  if (overRiver(s) && s.y < RIVER.level + 0.45) {
    note(s, 'splash', 3, Math.abs(s.vy))
    return throwOff(s, 'wet')
  }
  if (s.y < -5) throwOff(s, 'slip')
}

function land(s: RollState): void {
  const slope = slopeAt(s.s)
  const into = s.u * Math.sin(slope) - s.vy * Math.cos(slope)
  let along = s.u * Math.cos(slope) + s.vy * Math.sin(slope)
  // Just short, on the very edge: it scrambles up.
  const way = Math.sign(s.u)
  if (slope * way > 0.5 && Math.abs(s.u) > 0.25) {
    const more = Math.max(0, middleAt(s.s + way * 1.05) - middleAt(s.s))
    along = way * Math.max(Math.abs(s.u) * 0.7, 1.2 + Math.sqrt(2 * WHEEL.gravity * WHEEL.slope * more))
    s.scramble = 0.5
  } else if (Math.abs(slope) > 0.5) along *= 0.4
  const lost = along - s.u
  const canvas = kindAt(s.s) === 'canvas'
  s.y = middleAt(s.s)
  if (canvas && s.waiting) {
    s.ground = true
    return takeOff(s, s.waiting.power, false)
  }
  if (!canvas && s.stood - (s.y - 1) > WHEEL.splat) {
    note(s, 'land', 2, into)
    return throwOff(s, 'splat')
  }
  if (canvas && into > 1.5) {
    s.vy = Math.max(JUMP.canvas, into * 0.75)
    s.u = Math.sign(s.u || 1) * Math.max(JUMP.canvasOn, Math.abs(s.u))
    s.aired = 0
    s.leanV += (rand(s) - 0.5) * 1.6
    note(s, 'boing', 2, into)
    return
  }
  s.ground = true
  s.vy = 0
  s.u = along
  // It helps a little: a clean landing only shakes a mouse that was leaning already.
  if (s.scramble === 0) s.leanV -= clamp(lost, -3, 3) * LEAN.jolt * 0.6
  s.leanV += LEAN.land * into * clamp(s.lean * 2 + (rand(s) - 0.5) * 0.7, -1, 1) * (s.held !== null ? 0.5 : 1)
  s.aired = 0
  note(s, into > 6 && kindAt(s.s) === 'car' ? 'honk' : 'land', into > 6 && kindAt(s.s) === 'car' ? 2 : 1, into)
  if (s.waiting) takeOff(s, s.waiting.power, false)
}

/** One tick. Changes the state, and gives back what happened in it. */
export function step(s: RollState, input: RollInput): Moment[] {
  const seen = s.moments.length ? s.moments[s.moments.length - 1] : null
  s.tick++
  s.t = s.tick * TICK
  s.thunked += TICK
  s.helped = Math.max(0, s.helped - TICK)
  s.scramble = Math.max(0, s.scramble - TICK)
  if (s.phase === 'fall') stepFall(s, input)
  else ride(s, s.phase === 'goal' ? { move: 0, jump: false } : input)
  cones(s)
  const at = seen ? s.moments.lastIndexOf(seen) : -1
  return s.moments.slice(at + 1)
}

function ride(s: RollState, input: RollInput): void {
  const push = pushOf(s, input.move)
  if (push !== 0) s.look = push > 0 ? 1 : -1
  else if (Math.abs(s.u) > 0.8) s.look = s.u > 0 ? 1 : -1
  if (input.jump) s.held = (s.held ?? 0) + TICK
  else if (s.held !== null) letGo(s)
  const gapWas = gapAt(s)
  let gained = 0
  if (s.phase === 'fall') return
  if (s.ground) {
    s.off *= 1 - 6 * TICK
    gained = roll(s, push)
  } else fly(s, push)
  if ((s.phase as RollState['phase']) === 'fall') return
  s.turnV = s.ground ? s.u : s.turnV + (s.u - s.turnV) * TICK
  s.turn += s.turnV * TICK
  if (s.ground && !s.breaks.includes('walks')) {
    const g = gapAt(s)
    if (gapWas < 0 && g >= 0 && g < 1 && Math.abs(s.u) > 0.5) {
      s.thunked = 0
      note(s, 'gap', 1, Math.abs(s.u))
      s.leanV += LEAN.thunk * s.u * (0.8 + 0.4 * rand(s))
      s.u *= 0.97
      if (s.waiting) takeOff(s, s.waiting.power, true)
    }
  }
  if (s.waiting) {
    s.waiting.left -= TICK
    if (s.waiting.left <= 0) {
      if (s.ground) takeOff(s, s.waiting.power, false)
      s.waiting = null
    }
  }
  balance(s, push, gained)
  s.height = Math.max(0, s.y - 1)
  if (s.ground) s.stood = s.height
  s.best = Math.max(s.best, s.stood)
  if (s.phase === 'ride' && Math.abs(s.lean) > LEAN.end) return throwOff(s, 'slip')
  if (s.phase === 'ride' && s.ground && s.s >= startOf(FLAG.shelf) + FLAG.at - 0.4) {
    s.phase = 'goal'
    s.goalAt = s.t
    note(s, 'goal', 5, s.height)
  }
}
