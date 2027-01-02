import { cubeHigh, GIANT, tumbled } from './odd'
import { age } from './leaps'
import { size } from './frame'
import { grown } from './splat'
import { lies } from './rind'
import { onBall, STANDS, STEPS, tipped, waits } from './over'
import { clamp, ease, mix, wrap } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import { T } from '../../roll/tuning'
import type { State, Wheel } from '../types'

export const spread = 1.16, squash = 0.45

/** Radians before and after the middle of the gap from which on he is off it, seconds that takes at the least; how high his feet go; and he himself a little higher, or they would be in his belly. */
const HOP = { wide: 0.62, lasts: 0.18, feet: 0.36, body: 0.4 }

// Eight footprints in the cheese's own frame. Skip the ninth where the slice
// is missing. During stance the same point on the rind stays under the heel.
// `steps`: on the alp he steps over the gap (over.ts); else he hops over it, as on the island.
export function stride(p: Pose, s: State, r: Wheel, t: number, backwards: boolean, steps = false) {
  const pace = clamp(Math.abs(r.v) / 1.8)
  const push = clamp((9 - Math.abs(r.v)) / 5)
  const a = wrap(r.turn - Math.PI)
  const walks = s.bugs.includes('mouseWalks')
  const block = !walks && s.bugs.includes('cubeWheel')
  const big = !walks && s.bugs.includes('mouseGiant')
  const whole = walks || block || r.whole
  const step = 2 * Math.PI / (whole ? 8 : 9)
  // Phase 0 is the instant the gap is straight up. The two steps on
  // either side take an extra half beat to make the reach.
  const dist = Math.abs(a)
  const phase = whole ? a / step
    : Math.sign(a) * (dist < 1.5 * step ? dist / (1.5 * step) : dist / step - 0.5)
  // The one on either side of it lies on its edge when he steps over it.
  const edges = steps && !whole && !big
  const mark = (i: number) => { const n = i + 0.5 + (whole ? 0 : 0.5 * Math.sign(i + 0.5)); return edges && Math.abs(n) === 1 ? (n > 0 ? STEPS.toes : -STEPS.heel) : step * n }
  const j = Math.floor(phase)
  const u = phase - j
  // Over the gap the one foot is down a little before the other goes up.
  const swings = !edges || (j !== 0 && j !== -1) ? u : clamp(j ? u / (1 - STEPS.both) : (u - STEPS.both) / (1 - STEPS.both))
  const weight = Math.abs(j) % 2
  const { beside, splits } = edges && (j === 0 || j === -1) ? waits(a, r.v) : { beside: 0, splits: 0 }
  // The cheese in his own measure: only so a sole stays where it stands.
  const radius = r.radius / (size * grown(s))
  const across = whole ? 0 : ease((1.17 - dist) / 0.48)
  // What sticks in the gap fills it: he bounds over that as over the gap, but does not sink.
  const notch = whole || s.gifts?.in ? 0 : Math.max(0, T.wedge - dist)
  const stance = walks ? 0.25 : clamp(radius * 0.46, 0.123, steps ? STANDS.apart : 0.25)
  // At speed he bounds over the missing slice, both knees up: a third of a metre, and an eighth of a second at the least, or it is no hop but a foot that hangs in the air (an art director, 2026-12-31).
  // At a standstill he can still balance across its two corners.
  // Just down from a jump his own weight holds him: both feet stay where they are, or he hovers over it.
  const sticks = r.air ? 0 : 1 - ease((age(s, 'land') - 12) / 8)
  const wide = Math.max(HOP.wide, (Math.abs(r.v) / r.radius) * HOP.lasts * 0.5)
  const hop = whole || big || steps ? 0 : clamp(1 - (dist / wide) ** 2) * ease((Math.abs(r.v) - 1.5) / 0.5) * clamp(r.radius / size - 0.46) * (1 - sticks)
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1
    const plant = i === weight
    const at = plant ? mark(j) : mix(mix(mix(mark(j - 1), mark(j + 1), ease(swings)), mark(j) + STANDS.behind * Math.sign(mark(j)), beside), mark(-1 - j), splits)
    const amount = mix(pace, 1, across)
    // All but over, the one foot that is not thrown out stays down; but over the gap it takes both.
    const high = plant ? 0 : Math.sin(Math.PI * swings) * amount * (1 - 0.85 * sticks) * (steps ? mix(1 - ease(r.danger * 7), 1, across) * (1 - beside) * (1 - splits) : 1)
    const reach = 1 - 0.59 * hop - high * across * 0.24
    const angle = (a - at) * amount * reach * (backwards ? -1 : 1) + (steps ? STANDS.behind * 0.5 * side * (1 - amount) : 0)
    // Out at the rim where the gap is: how near this foot is to a footprint beside it.
    const edge = edges ? 1 - clamp(Math.abs(Math.abs(at) - STEPS.heel) / step) : 0, out = mix(stance, STEPS.out * radius, edge)
    // On its way down to where it stands it does not go through what is there.
    const rests = whole || big || s.gifts?.in ? null : lies(a - angle, (side * out) / radius, backwards ? -1 : 1), ball = edges ? onBall(-angle) * across : 0, stands = (1 - clamp(hop * 5)) * (1 - high) * (1 - ball)
    const lift = 0.067 + high * (steps ? mix(STEPS.runs, STEPS.over, across) : 0.37) + hop * HOP.feet - (rests ? rests.down * radius * stands : 0)
    let x = radius * Math.sin(angle)
    let y = radius * (Math.cos(angle) - Math.cos(notch * 0.68))
    let slope = -angle + (rests ? rests.tilt * stands : 0)
    if (walks) {
      x = Math.sin(angle) * 1.27
      y = 0.019
      slope = 0
    } else if (block) {
      // Whichever of the two top faces is under this heel.
      const turn = tumbled(r), q = Math.PI / 2
      const roll = turn - q * Math.round(turn / q)
      const c = Math.cos(roll), d = Math.sin(roll), h = cubeHigh(r, 0) / size
      const top = (h - x * d) / c
      const corner = (h + Math.sign(d) * x * c) / Math.max(0.001, Math.abs(d))
      y = Math.min(top, corner) + 0.02 - cubeHigh(r, turn) / size
      slope = (corner < top ? Math.sign(d) * q : 0) - roll
    }
    if (big) {
      x *= spread / GIANT
      y *= squash / GIANT
      slope = Math.atan2(squash * Math.sin(slope), spread * Math.cos(slope))
    }
    p.feet[i] = [x - lift * Math.sin(slope), y + lift * Math.cos(slope), side * out]
    if (ball) ({ at: p.feet[i], slope } = tipped(p.feet[i], slope, ball))
    p.toes[i] = slope - high * 0.53 * (1 - ball)
    const swing = clamp(angle, -0.4, 0.4)
    // Paws at his hips, and away from them.
    p.hands[i] = [0.16 - swing * 1.1, -0.1 - swing * 0.5 + hop * 0.24, side * (0.7 + hop * 0.2)]
    // His toes lie over the edge behind the gap as he faces; before it that is his heel, and he goes off over his toes.
    if (!steps) continue
    ;(p.curls ??= [0, 0])[i] = edges && at * (backwards ? -1 : 1) > 0 ? ease(edge * 4 - 3) * (1 - high) * (1 - 0.6 * ball) : 0
    ;(p.bears ??= [0, 0])[i] = clamp(1 - high * 4) * (1 - ball)
  }
  p.up += 0.04 * Math.sin(t * 4) + 0.125 * pace * (steps ? mix(Math.sin(Math.PI * u), 0.72, across) : Math.sin(Math.PI * u)) + hop * HOP.body
  // (Standing he is as high as at a trot.)
  if (steps) p.up += STANDS.higher + 0.09 * (1 - pace)
  p.roll = -pace * (0.21 + push * 0.11)
  p.fore = 0.1 * pace
  p.nod = 0.1 - p.roll
  // They flap in his run, once for every two steps; the faster, the flatter the wind has them.
  p.ears = pace * (0.28 * Math.sin((weight + u) * Math.PI + 0.8) * clamp((13 - Math.abs(r.v)) / 5) - 0.05)
  p.curl = 0.77 - 0.21 * pace
  p.wag = 0.4 + 0.26 * pace
}
