import { clamp, ease, mix } from '../../roll/math'
import { pair, toward, type Pose } from '../../roll/pose'
import { bodyOf as poise } from '../ride/body'
import { lastSaid } from '../ride/moments'
import type { State, V3, Wheel } from '../types'
import { holds } from './arms'
import { FACES } from './faces'

// Off the ground: five pictures and not one. Drawn out long; running on nothing; knees up or a star at the top; down there it is, feet first; and flat on it, all in the first tick.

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

/** Off it: his knees, his arms, his ears and his tail each do something, and none of them stands still, or he is a doll that somebody holds up (an art director saw one pose with straight legs for 0.6 s, 2026-12-31).
 * All of it goes by how fast he rises and falls, so that a hop and a flight out of the cannon have the same beginning, middle and end. `soon`: on the alp, seconds until he is down. There he reaches for the ground when it comes, and not as soon as he falls fast: off a roof he had hung there in one pose for half a second, over a wheel
 * that turned (two art directors, 2027-01-02). */
export function leaps(p: Pose, s: State, r: Wheel, eye: number, pitch: number, soon?: number) {
  const { since, big } = flight(s, r), t = s.tick / 60, near = Math.sign(-eye) || 1
  // He is at the top a moment after he hardly rises any more, and looks down only when he falls.
  const grand = ease((big - 0.35) / 0.4), tops = ease((4.6 - r.vy) / 2.4), sinks = ease((0.3 - r.vy) / 2.6), reaches = soon === undefined ? ease((-3.4 - r.vy) / 3) : 1 - ease((soon - REACHES.all) / (REACHES.from - REACHES.all))
  // Away from the ground, drawn out long: one knee up, the other leg behind him, both arms thrown up from below, ears and tail still down there.
  const throws = ease(since / 5)
  toward(p, ease(since / 2), {
    ...(grand > 0.5 ? FACES.glad : FACES.hop), yaw: eye * 0.2, turn: eye * 0.48, roll: -0.16, nod: 0.24 * big, up: 1.02 + 0.3 * big, coil: 0, gaze: [5, 4, 0],
    hands: pair(mix(-0.4, 0.2, throws), mix(-0.5, 0.42 + 0.26 * big, throws), 1), feet: [[-0.42, 0.26 + 0.1 * big, -0.17], [0.24, 0.62 + 0.16 * big, 0.2]], toes: [-1.1, 0.1], ears: -0.9, curl: 0.12, lift: -0.65, wag: 0.2, shell: 0, splay: 0.2,
  })
  // On the way up his legs run on, on nothing, and his arms beat like wings that do not carry; the tail goes round behind him.
  const runs = ease((since - 5) / 5), a = t * 17, beat = Math.sin(t * 25)
  const treads = (i: 0 | 1, long: number, high: number): V3 => [0.12 + long * Math.cos(a + i * Math.PI), high + long * 0.62 * Math.sin(a + i * Math.PI), (2 * i - 1) * 0.21]
  toward(p, runs, {
    up: 0.98 + 0.14 * big, roll: -0.06 + 0.05 * beat, feet: [treads(0, 0.27, 0.5), treads(1, 0.27, 0.5)], toes: [0.5 * Math.sin(a), -0.5 * Math.sin(a)], hands: pair(-0.04 - 0.1 * beat, 0.16 + 0.44 * beat, 1.02 - 0.1 * Math.abs(beat)),
    ears: -0.35 - 0.3 * beat, curl: 0.5, lift: 0.15 + 0.5 * Math.sin(t * 13), wag: 0.9, splay: 0.8, turn: eye * 0.52, nod: 0.04 + pitch * 0.6, you: 0.8,
  })
  // At the top: a small one he spends looking at you, knees drawn up, ears and tail floating. In a great one he has turned round to you with all he has, a star; and clicks his heels.
  toward(p, tops * (1 - grand), {
    yaw: eye * 0.24, turn: eye * 0.54, nod: 0.02 + pitch, you: 1, up: 0.94, roll: 0.06, hands: pair(0.14, 0.34 + 0.08 * beat, 1.05), feet: [[0.26, 0.56 + 0.05 * beat, -0.24], [0.14, 0.6 - 0.05 * beat, 0.24]],
    toes: [0.5, 0.25], ears: 0.45, curl: 0.75, lift: 0.1, splay: 0.6, arch: 0.6,
  })
  const click = clamp((3.4 - r.vy) / 4.4), shut = Math.sin(Math.PI * click) ** 2 * grand, heel = (i: 0 | 1): V3 => {
    const d = 2 * i - 1, wide: V3 = [0.05, 0.56 + 0.12 * beat * d, d * 0.66]
    // Both to the side one sees, together, and apart again.
    return [mix(wide[0], 0.1, shut), mix(wide[1], 0.66 + 0.05 * d * near, shut), mix(wide[2], near * 0.52 + d * mix(0.3, 0.1, ease(shut * 2 - 1)), shut)]
  }
  toward(p, tops * grand, {
    ...(big >= 1 ? FACES.joy : FACES.glad), yaw: eye * 0.97, hips: eye * 0.8, turn: 0, nod: 0.02 + pitch, cock: 0.1 * Math.sign(eye) - 0.16 * near * shut, side: -0.22 * near * shut, roll: 0.1, up: 1.28 - 0.1 * shut,
    hands: pair(0.3, mix(0.98 + 0.12 * beat, 0.66, shut), 1.3), arms: 1.3, feet: [heel(0), heel(1)], toes: [0.2 + 0.6 * shut, 0.2 + 0.6 * shut],
    ears: 0.8 - 0.5 * shut, splay: 1, curl: 0.6 + 0.4 * shut, lift: 0.15 + 0.3 * shut, you: 1,
  })
  // And down: he runs to be there sooner, looks for it, and at the last moment reaches for it with both feet. His ears stand up like two sails, the tail stands over him, and his helmet stays up there a moment longer.
  const legs = (i: 0 | 1): V3 => { const [x, y, z] = treads(i, 0.3, 0.46); return [mix(x, i ? 0.02 : 0.16, reaches), mix(y, i ? 0.05 : 0.11, reaches), z * 1.2] }
  toward(p, sinks, {
    ...FACES.aims, yaw: eye * 0.18, hips: 0, turn: eye * 0.46, side: 0.05 * beat, roll: mix(-0.3, -0.12, reaches), nod: -0.24, cock: 0, up: mix(0.98, 0.78, reaches), gaze: [0.9, -0.4, 0], you: 0,
    feet: [legs(0), legs(1)], toes: [mix(0.5 * Math.sin(a), 0.4, reaches), mix(-0.5 * Math.sin(a), 0.3, reaches)], ears: 1 - 0.12 * Math.abs(beat), splay: 0.8, curl: 0.3, lift: 1.05, wag: 0.9,
    shell: 0.03 + 0.03 * clamp(-r.vy, 0, 11) * (0.5 + big),
  })
  // He rows with his arms, the harder the faster he falls.
  const rows = (0.16 + 0.05 * clamp(-r.vy, 0, 8)) * Math.sin(t * 31)
  holds(p, sinks, eye, { left: 0.45 + rows, right: 0.45 - rows, far: 1, back: 0.1, tilt: r.lean })
  if (soon !== undefined) falls(p, sinks * (1 - reaches) * ease((soon - FALLS.long) / 0.3), t, eye, r.lean)
  if (r.twirl != null) whirls(p, r.twirl, s.tick)
}

/** So many seconds before he is down his legs begin to go out towards the ground, and have got there. */
const REACHES = { from: 0.22, all: 0.07 } as const
/** A long way down, on the alp: he draws up his knees and is thrown open again by the wind, mills with his arms, rocks from side to side and looks for a place to land, and none of it for a quarter of a second; arms after legs, and the tail after those. From above and behind one sees his helmet and little else, so all of him has to go. */
const FALLS = { every: 0.46, knees: 0.34, opens: 0.4, arms: 0.95, later: 0.9, rocks: 0.34, looks: 0.5, /** Nothing of it where he is down in so many seconds: out of a jump he had pitched forward for it and was upright again in the next picture. */ long: 0.3 } as const
function falls(p: Pose, much: number, t: number, eye: number, tilt: number) {
  if (much <= 0) return
  const a = (t / FALLS.every) * Math.PI, legs = Math.sin(a), arms = Math.sin(a - FALLS.later), tail = Math.sin(a - 2 * FALLS.later), slow = Math.sin(a * 0.53 + 0.8)
  p.feet = p.feet.map(([x, y, z], i): V3 => [x + much * (i ? 1 : -1) * FALLS.opens * Math.max(0, -legs), y + much * FALLS.knees * Math.max(0, legs) * (i ? 1 : 0.6), z * (1 + much * Math.max(0, -legs))]) as Pose['feet']
  p.roll += 0.3 * much * legs
  p.side += FALLS.rocks * much * slow
  p.turn += FALLS.looks * much * Math.sin(a * 0.53)
  p.cock -= 0.5 * FALLS.rocks * much * slow
  p.up += 0.08 * much * arms
  p.lift += 0.5 * much * tail
  holds(p, much, eye, { left: 0.3 + FALLS.arms * arms, right: 0.3 - FALLS.arms * arms, far: 1.1, back: 0.25 * legs, tilt: tilt + p.side })
}

/** The cheese is whirling round under him, and he runs on nothing until it is back. */
function whirls(p: Pose, u: number, tick: number) {
  const much = ease(Math.min(u, 1 - u) * 5), a = tick * 0.62
  const foot = (i: 0 | 1): V3 => [0.62 * Math.sin(a + i * Math.PI), 0.5 + 0.3 * Math.max(0, Math.cos(a + i * Math.PI)), (i * 2 - 1) * 0.24]
  toward(p, much, { ...FACES.alarm, up: 1.42, roll: -0.12, nod: -0.05, feet: [foot(0), foot(1)], hands: [[0.3 * Math.sin(a), 0.16, -1.12], [-0.3 * Math.sin(a), 0.16, 1.12]], ears: 0.9, gaze: [1, -1, 0] })
}

/** On the alp one sees that he has come down (two art directors, 2027-01-02: with the sound off one wants to tap along): so much of it in the first picture, the most after so many ticks (all of it, and his legs were gone), his hips are back after so many, and go past that for as long. */
const SINKS = { first: 0.66, most: 0.8, in: 5, out: 20, over: 15 } as const
/** Down on it: flat in the very first picture, helmet over his eyes, arms out; and up again past where he was. And in between whatever else presses him together (ride/body.ts). */
export function lands(p: Pose, s: State, heavy = false) {
  const { squash } = poise(s), since = age(s, 'land'), last = lastSaid(s, 'land'), down = last && last.what === undefined && s.ride.kind === 'wheel' && !s.ride.air ? 0.5 + 0.5 * last.power : 0
  const hit = down * (heavy ? mix(SINKS.first, SINKS.most, ease(since / SINKS.in)) * (1 - ease((since - SINKS.in) / (SINKS.out - SINKS.in))) : 1 - ease(since / 11))
  const flat = clamp(Math.max(squash, hit))
  if (flat > 0) {
    toward(p, flat, { coil: 0.72, up: 0.38, roll: -0.24, ears: -0.7, hands: pair(0.16, -0.2, 0.98), splay: 0.8, feet: pair(0.03, 0.075, 0.34), toes: [0, 0] })
    toward(p, ease(hit * 2 - 0.3), { ...FACES.ouch, nod: -0.08 })
  } else p.up -= squash * 0.42
  if (heavy && down) {
    // Up past where he was, his arms after his hips and his tail after his arms.
    const after = (from: number): number => down * Math.sin(Math.PI * clamp((since - from) / SINKS.over))
    p.up += 0.15 * after(SINKS.out - 5)
    p.hands = p.hands.map(([x, y, z]): V3 => [x, y + 0.5 * after(SINKS.out - 1), z]) as Pose['hands']
    p.lift += 0.7 * after(SINKS.out + 5)
  }
  if (!last || since > 21) return
  // The helmet comes down on him a moment later, and jumps.
  p.slip -= 0.3 * hit
  p.shell += (0.06 + 0.2 * last.power) * Math.sin(Math.PI * clamp((since - 3) / 11)) + 0.05 * last.power * Math.sin(Math.PI * clamp((since - 14) / 7))
}
