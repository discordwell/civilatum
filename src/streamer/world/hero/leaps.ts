import { clamp, ease } from '../../roll/math'
import { pair, toward, type Pose } from '../../roll/pose'
import { bodyOf as poise } from '../ride/body'
import { lastSaid } from '../ride/moments'
import type { State, V3, Wheel } from '../types'
import { holds } from './arms'
import { FACES } from './faces'

// Off the ground: four pictures and not one. Drawn out long; a star at the top; down there it is, feet first; and flat on it, all in the first tick.

/** Ticks since that was said last. */
export function age(s: State, kind: string, heavy = 0) {
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const e = s.moments[i]!
    if (e.kind === kind && e.weight >= heavy) return s.tick - e.tick
  }
  return Infinity
}

/** How long he has been up, in ticks, and how much of a jump it is: 0.2 a hop, 0.8 all he has, 1 on the thunk or out of a cannon. The ride begins to count at ten. */
function flight(s: State, r: Wheel) {
  const jumped = age(s, 'jump'), thrown = Math.min(age(s, 'boing'), age(s, 'shot'), age(s, 'boost'), age(s, 'ringUp'))
  const since = Math.min(jumped, thrown, r.air)
  if (age(s, 'thunk', 3) <= since + 1 || thrown <= since) return { since, big: 1 }
  const own = jumped <= r.air ? lastSaid(s, 'jump')!.power : 0
  return { since, big: Math.max(0.16 + 0.66 * own, clamp((r.air - 26) / 40)) }
}

export function leaps(p: Pose, s: State, r: Wheel, eye: number, pitch: number) {
  const { since, big } = flight(s, r), t = s.tick / 60, kick = Math.sin(t * 21)
  // He begins to look down when he hardly rises any more, not when he already falls.
  const grand = ease((big - 0.35) / 0.4), sinks = ease((2.4 - r.vy) / 4)
  // Out long, away from the ground.
  toward(p, ease(since / 2), {
    ...(grand > 0.5 ? FACES.glad : FACES.hop), yaw: eye * 0.18, turn: eye * 0.48, roll: -0.1, nod: 0.24 * big, up: 1.1 + 0.42 * big, coil: 0, gaze: [5, 4, 0],
    hands: pair(-0.34, -0.42, 0.62), feet: [[-0.26, 0.34 * big + 0.1, -0.2], [-0.06, 0.24 * big + 0.1, 0.2]], toes: [-0.9, -0.7], ears: -0.8, curl: 0.2, lift: -0.5, shell: 0, splay: 0.2,
  })
  // At the top he hangs, a star, and looks at you: the bigger the jump the more of the rest of him has turned to you as well.
  const top = ease((since - 4) / 6)
  toward(p, top * (1 - grand), {
    yaw: eye * 0.24, turn: eye * 0.54, nod: 0.02 + pitch, you: 1, up: 1.08 + 0.3 * big, hands: pair(0.05, 0.12 + 0.05 * kick, 1.06), feet: [[-0.16, 0.34 * (0.4 + big), -0.3], [0.2, 0.3 * (0.4 + big), 0.3]],
    toes: [-0.4, 0.3], ears: 0.5, curl: 0.5, lift: -0.2, splay: 0.6,
  })
  toward(p, top * grand, {
    ...(big >= 1 ? FACES.joy : FACES.glad), yaw: eye * 0.97, hips: eye * 0.8, turn: 0, nod: 0.02 + pitch, cock: 0.08 * Math.sign(eye), roll: 0.1, up: 1.42,
    hands: pair(0.3, 0.98 + 0.06 * kick, 1.36), arms: 1.3, feet: [[0.05, 0.5 + 0.1 * kick, -0.66], [0.05, 0.5 - 0.1 * kick, 0.66]], toes: [0.2, 0.2],
    ears: 0.8, splay: 1, curl: 0.6, lift: 0.15, you: 1,
  })
  // And down: he looks for it and reaches for it with his feet; his helmet stays up there a moment longer.
  toward(p, sinks, {
    ...FACES.aims, yaw: eye * 0.18, hips: 0, turn: eye * 0.46, roll: -0.16, nod: -0.24, cock: 0, up: 1.06 + 0.12 * big, gaze: [0.9, -0.4, 0], you: 0,
    feet: [[0.2 + 0.1 * kick, 0.06 + 0.05 * kick, -0.27], [-0.02 - 0.1 * kick, 0.08 - 0.05 * kick, 0.27]], toes: [0.32, 0.2], ears: 1, splay: 0.8, curl: 0.25, lift: 0.3,
    shell: 0.03 + 0.03 * clamp(-r.vy, 0, 11) * (0.5 + big),
  })
  // He rows with his arms, the harder the faster he falls.
  const rows = (0.12 + 0.04 * clamp(-r.vy, 0, 8)) * Math.sin(t * 31)
  holds(p, sinks, eye, { left: 0.45 + rows, right: 0.45 - rows, far: 1, back: 0.1, tilt: r.lean })
  if (r.twirl != null) runs(p, r.twirl, s.tick)
}

/** The cheese is whirling round under him, and he runs on nothing until it is back. */
function runs(p: Pose, u: number, tick: number) {
  const much = ease(Math.min(u, 1 - u) * 5), a = tick * 0.62
  const foot = (i: 0 | 1): V3 => [0.62 * Math.sin(a + i * Math.PI), 0.5 + 0.3 * Math.max(0, Math.cos(a + i * Math.PI)), (i * 2 - 1) * 0.24]
  toward(p, much, { ...FACES.alarm, up: 1.42, roll: -0.12, nod: -0.05, feet: [foot(0), foot(1)], hands: [[0.3 * Math.sin(a), 0.16, -1.12], [-0.3 * Math.sin(a), 0.16, 1.12]], ears: 0.9, gaze: [1, -1, 0] })
}

/** Down on it: flat in the very first picture, helmet over his eyes, arms out; and up again past where he was. And in between whatever else presses him together (ride/body.ts). */
export function lands(p: Pose, s: State) {
  const { squash } = poise(s), since = age(s, 'land'), last = lastSaid(s, 'land')
  const hit = last && last.what === undefined && s.ride.kind === 'wheel' && !s.ride.air ? (0.5 + 0.5 * last.power) * (1 - ease(since / 11)) : 0
  const flat = clamp(Math.max(squash, hit))
  if (flat > 0) {
    toward(p, flat, { coil: 0.72, up: 0.38, roll: -0.24, ears: -0.7, hands: pair(0.16, -0.2, 0.98), splay: 0.8, feet: pair(0.03, 0.075, 0.34), toes: [0, 0] })
    toward(p, ease(hit * 2 - 0.3), { ...FACES.ouch, nod: -0.08 })
  } else p.up -= squash * 0.42
  if (!last || since > 21) return
  // The helmet comes down on him a moment later, and jumps.
  p.slip -= 0.3 * hit
  p.shell += (0.06 + 0.2 * last.power) * Math.sin(Math.PI * clamp((since - 3) / 11)) + 0.05 * last.power * Math.sin(Math.PI * clamp((since - 14) / 7))
}
