import { courseOf, floor, nextGap, sectionAt } from './course'
import { flockOf } from './flock'
import { clamp, ease } from './math'
import { above } from './shape'
import { dice, dt, gravity, has, NEVER, record, slow, still } from './state'
import { PACE, T } from './tuning'
import type { Course, State } from './types'

// What the bugs change in the rules, a piece each: engine.ts calls every one where it belongs. glitches.ts draws them.

const O = T.odd
const seconds = (s: State, tick: number) => (s.tick - tick) * dt
/** So near an edge that nothing new may begin. */
const nearEdge = (s: State, room: number) => {
  const g = nextGap(courseOf(s), s.x)
  return g !== undefined && s.x > g.from - room
}

/** Every tick, in a fall too. */
export function mischief(s: State) {
  eye(s, 'controlsFlip')
  eye(s, 'cameraInside')
  if (has(s, 'carLoose')) drive(s)
  if (has(s, 'flamingos')) flutter(s)
}

/**
 * The two of the camera come and go by themselves, never just before an edge or the goal, and they are over when he is up:
 * that is when he looks at you. With both on they take turns.
 */
function eye(s: State, bug: 'controlsFlip' | 'cameraInside') {
  if (!has(s, bug)) return
  const flips = bug === 'controlsFlip'
  const [o, k, other] = flips ? [s.odd.over, O.over, s.odd.inside] : [s.odd.inside, O.inside, s.odd.over]
  const age = seconds(s, o.tick)
  // Upside down one can still see where to jump. From inside the cheese hardly: it is over before he gets there.
  const room = flips ? 7 : k.on * s.feel.speed * 0.8
  const busy = other.on || s.fall || s.air || s.goal || nearEdge(s, room) || s.x > courseOf(s).goal - room
  if (o.on ? age < k.on && !s.goal : age < (o.tick ? k.off : k.first) || busy) return
  Object.assign(o, { on: !o.on, tick: s.tick })
  record(s, flips ? 'whip' : 'swell', 1, 1)
}

// ---- the cheese

/** It gets smaller with every metre. A fall gives it back its size (engine.ts, falling). */
export function shrink(s: State, dx: number) {
  if (has(s, 'cheeseShrinks')) s.radius -= ((s.radius - O.shrink.to) * Math.abs(dx)) / O.shrink.over
}

// ---- the balance

/** cannotFall: it goes to flat on its side and stays there, and the other key only has it flop over. */
export function sprawl(s: State, steer: number) {
  const o = s.odd
  const { lie, fall, flop } = O.flat
  if (Math.abs(s.lean) < 0.03 && Math.abs(s.omega) < 0.3) s.omega += 0.5 * o.side
  const in_ = s.lean / lie
  s.omega += (steer * s.feel.pull * 1.7 + s.lean * fall * (1 - in_ * in_) - T.damping * s.omega) * dt
  s.lean += s.omega * dt
  if (Math.abs(s.lean) >= lie) {
    if (Math.abs(s.omega) > flop) {
      record(s, 'flop', 1, clamp(Math.abs(s.omega) / 5))
      s.landed = s.tick
    }
    s.lean = Math.sign(s.lean) * lie
    s.omega *= -0.25
  }
  s.peril = false
  o.flat = Math.abs(s.lean) > 1.6 ? o.flat + dt : 0
  // Flat on its face it turns like a record, as fast as it slides, and back when his helmet comes against the junk.
  const { wide } = sectionAt(courseOf(s), s.x)
  if (o.flat) {
    const want = Math.sign(o.whirl || s.lean) * (0.35 + Math.abs(s.speed) * 0.42)
    o.whirl += (want - o.whirl) * 2.5 * dt
    const reach = s.z + Math.sign(s.lean) * Math.cos(o.way) * 2.8
    const out = -Math.sin(o.way) * o.whirl * Math.sign(s.lean)
    if (reach < -wide - 1 && out < 0 && !s.loose && s.course !== 'test' && s.x < courseOf(s).shape.tower) {
      o.whirl *= -1
      record(s, 'bonk', 1, 0.4)
    }
    o.way += o.whirl * dt
  } else {
    o.whirl *= 0.9
    o.way -= Math.sin(o.way) * 5 * dt
  }
  s.z += ((T.steer * clamp(s.lean, -1, 1) * 0.5 - s.z * 0.55) * Math.abs(s.speed) * dt) / PACE
  s.z = clamp(s.z, -wide + 0.3, wide - 0.3)
}

/**
 * tipsAlone: whoever stands for a moment keels over like a goat, lies there, and is up again. The first time comes with
 * Play, whatever he presses. True while it has him.
 */
export function faint(s: State) {
  const o = s.odd
  if (!has(s, 'tipsAlone')) return false
  const { wait, down, up, last } = O.faint
  if (o.faint === null) {
    const first = s.tick < 90 && s.x < 2
    o.stood = !s.air && (Math.abs(s.speed) < 0.7 || (first && o.stood > 0)) ? o.stood + dt : 0
    if (o.stood < (first ? 0.35 : wait) || has(s, 'cannotFall')) {
      if (has(s, 'cannotFall') && o.stood > wait) Object.assign(s, { omega: -Math.sign(s.lean || 1) * 7 }), o.stood = 0
      return false
    }
    o.faint = 0
    o.stood = 0
    o.side = -o.side as 1 | -1
    s.speed = s.charge = s.omega = 0
    s.wait = null
    record(s, 'timber', 1, 1)
  }
  const was = o.faint
  o.faint += dt
  const { faint: t } = o
  // Slowly, and then all at once; a small bounce; and up again with a swing over the middle.
  s.lean = o.side * O.flat.lie * (t < down ? (t / down) ** 3
    : t < up ? 1 - 0.1 * Math.abs(Math.sin((t - down) * 13)) * Math.exp(-(t - down) * 9)
      : Math.cos(clamp((t - up) / (last - up)) * Math.PI * 0.5) - 0.12 * Math.sin(clamp((t - up) / (last - up)) * Math.PI))
  if (was < down && t >= down) {
    s.landed = s.tick
    record(s, 'land', 1, 1)
  }
  if (t < last) return true
  o.faint = null
  s.lean = -0.12 * o.side
  return false
}

// ---- the jump

/** The sign at a plank is in the picture. */
export const signNear = (s: State) => courseOf(s).things.some((t) => t.kind === 'plank' && t.x > s.x - 3 && t.x < s.x + 10)
/** jumpGone: no jump, and a sign instead. */
export function refuse(s: State) {
  s.odd.told = s.odd.nope !== NEVER
  s.odd.nope = s.tick
  record(s, 'nope', 1, s.charge)
}
/** How far his sign is up, 0 to 1: it is there at once, a little too big, and goes when it has been read. */
export function holds(s: State) {
  const age = seconds(s, s.odd.nope)
  if (!has(s, 'jumpGone') || age > 2.5 || s.fall || s.goal) return 0
  return ease(age / 0.14) * (1 + 0.24 * Math.exp(-age * 7) * Math.sin(age * 26)) * (1 - ease((age - 2.25) / 0.25))
}
/** moonJump: up, and up, and slowly down again. */
export function lift(s: State) {
  if (!has(s, 'moonJump')) return
  s.odd.moon = true
  s.odd.from = s.height
  s.vy = Math.min(s.vy * O.moon.more, O.moon.most * slow(s))
  record(s, 'moon', 1, clamp(s.vy / O.moon.most))
}
export const weight = (s: State) => gravity(s) / (s.odd.moon ? O.moon.light : 1)

/** In the sky nothing tips. Over the next turn of the way he comes down on that one. */
export function drift(s: State) {
  const c = courseOf(s)
  s.lean *= 0.985
  s.omega = 0
  s.z *= 0.972
  s.odd.twist *= 0.96
  // He would come down in a gap, or too near to it to jump again: he hurries a little, and nobody notices.
  const gap = nextGap(c, s.x)
  if (gap && s.vy < 0) {
    const high = Math.max(0, s.height - floor(c, gap.to))
    const time = (s.vy + Math.sqrt(s.vy * s.vy + 2 * weight(s) * high)) / weight(s)
    const lands = s.x + s.speed * time
    if (time > 0.1 && lands > gap.from - 3.5 && lands < gap.to + 0.5) s.speed += clamp((gap.to + 0.8 - s.x) / time - s.speed, -7 * dt, 7 * dt)
  }
  const up = above(c.shape, s.x)
  if (s.vy > 0 || c.shape.tower === Infinity || up > c.goal - 1 || s.height < floor(c, up) + 0.4) return
  s.z += c.shape.rad(s.x) - c.shape.rad(up)
  s.odd.twist = s.x - up
  s.x = up
}

// ---- who else is on the way

/** How high something must jump at x that drives along by itself. */
export function hop(c: Course, x: number) {
  let y = 0
  const over = (from: number, to: number, high: number) => {
    const u = (x - from) / (to - from)
    if (u > 0 && u < 1) y = Math.max(y, high * 4 * u * (1 - u))
  }
  for (const g of c.gaps) over(g.from - 1.5, g.to + 2, 1.1 + (g.to - g.from) * 0.18)
  for (const t of c.things) {
    if (t.kind === 'bar') over(t.x - 1.8, t.x + 2.3, 1)
    if (t.kind === 'car') over(t.x - 4.5, t.x + t.long + 4.5, 4)
    if (t.kind === 'wagon') over(t.x - 6, t.x + t.long + 6, 9.5)
  }
  return y
}

/** carLoose: the box car comes down the way at him, over everything, and honks. */
function drive(s: State) {
  const c = courseOf(s)
  const { car: k } = O
  if (!s.car) {
    const x = Math.min(s.x + 23, c.goal - 3)
    if (s.tick < s.odd.next || x - s.x < 13) return
    s.car = { ...still(), x }
  }
  const l = s.car
  const old = l.x
  l.vx = k.speed * slow(s)
  l.x -= l.vx * dt
  l.a += l.vx * dt / 0.67
  l.vy = hop(c, l.x)
  l.y = l.vy
  const off = l.x - s.x
  if (off > 1 && off < 15 && Math.floor(old / 4.6) !== Math.floor(l.x / 4.6)) {
    l.va = s.tick
    record(s, 'honk', 1, 0.4)
  }
  if (off > -15 && l.x > -3) return
  s.car = null
  s.odd.next = s.tick + 60 * (k.every[0] + dice(s) * (k.every[1] - k.every[0]))
}

/** The car takes him on its bonnet and throws him up, and drives on under him. */
export function rammed(s: State) {
  const l = s.car
  const { car: k } = O
  if (!l || seconds(s, l.hit) < 0.8 || Math.abs(s.z) > k.wide + 0.5) return
  const off = s.x - l.x
  if (off < -k.long / 2 - 0.8 || off > k.long / 2) return
  const over = s.height - floor(courseOf(s), s.x) - l.y
  if (over > 1.9 || over < -1.2) return
  l.hit = s.tick
  record(s, 'honk', 1, 1)
  s.vy = k.toss * slow(s)
  s.air = dt
  s.on = -1
  s.jumping = true
  s.boost = s.odd.moon = false
  s.launch = s.tick
  s.speed = nearEdge(s, 5) ? -1.5 : Math.min(s.speed, 2.2)
  s.omega += (Math.sign(s.lean) || (dice(s) < 0.5 ? 1 : -1)) * 0.5
}

/** The flamingos that were hit fly off; the others shake. */
function flutter(s: State) {
  const flock = flockOf(s)
  while (s.odd.flock.length < flock.length) s.odd.flock.push(still())
  for (const l of s.odd.flock) {
    if (!l.vy || l.gone) continue
    l.vy -= T.gravity * dt
    l.x += l.vx * dt
    l.y += l.vy * dt
    l.z += l.vz * dt
    l.a += l.va * dt
    if (l.y < -9) l.gone = true
  }
}

/** One he rolls into squeaks and flies, some of them onto his helmet; one at the edge squeaks and pushes him back in. */
export function squeak(s: State) {
  if (!has(s, 'flamingos') || s.odd.flock.length === 0) return
  const over = s.height - floor(courseOf(s), s.x)
  flockOf(s).forEach((b, i) => {
    const l = s.odd.flock[i]
    if (Math.abs(b.x - s.x) > 0.7 || Math.abs(b.z - s.z) > (b.loose ? 0.8 : 0.55) || over > b.y + b.size * 1.6 || over < b.y - 0.5) return
    if (l.vy || seconds(s, l.hit) < 0.6) return
    l.hit = s.tick
    record(s, 'squeak', 1, 1)
    if (!b.loose) {
      s.omega -= Math.sign(b.z) * 1.6
      return
    }
    s.omega += Math.sign(s.z - b.z || 1) * T.cone * 0.7
    if (s.odd.birds < 4 && dice(s) < 0.45) {
      s.odd.birds++
      l.gone = true
    } else Object.assign(l, { vx: s.speed * 1.1 + 1.5, vy: 6 + dice(s) * 2, vz: 1.5 - dice(s), va: 8 + dice(s) * 6 })
  })
}

// ---- off the wheel

/** mouseWalks: he goes ahead on foot, and the cheese comes after him like a dog: it jumps where he jumps, and when he stands
 * it bumps into him. */
export function heel(s: State, walking: boolean) {
  s.walking = clamp(s.walking + (walking ? 1 : -1) * dt * 2)
  if (!walking) {
    s.loose = null
    return
  }
  s.peril = false
  const c = courseOf(s)
  const w = (s.loose ??= { x: s.x, z: s.z, height: s.height, angle: s.angle, speed: 0 })
  const stands = Math.abs(s.speed) < 0.6
  const want = (s.x - (stands ? 1.2 : 2.1) - w.x) * 9 - (w.speed - s.speed) * 3.4
  w.speed += clamp(want, -26, 26) * dt
  w.x += w.speed * dt
  w.angle += (w.speed * dt) / s.radius
  w.height = floor(c, w.x) + hop(c, w.x)
  const near = s.x - w.x < 1.65
  if (!near || w.speed < 0.7 || !stands || s.air) return
  record(s, 'nudge', 1, clamp(w.speed / 3))
  w.speed = -2.2
  if (!nearEdge(s, 4) && s.x < c.goal - 1) s.speed = 1.3
}
