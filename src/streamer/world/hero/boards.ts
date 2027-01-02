import { clamp, ease, mix } from '../../roll/math'
import { between, pair, toward, type Pose } from '../../roll/pose'
import { lastSaid } from '../ride/moments'
import type { Frame, State, V3, Wheel } from '../types'
import { LOW } from './balance'
import { FACES, turnsInto } from './faces'
import { relative } from './frame'

// Somebody jumps onto his head (isle/lift.ts): the helmet dips under it and so does all of him, he looks up at once to see who it is, and is pleased. All of it out of the moment alone.

/** On the alp his eyes are with whoever wants to get on before that one sets out, go along with him through the air, and after whoever jumps off: so one sees who it is about (two art directors, 2027-01-02: "nobody looks at either of them"). So near he has to wait, in metres, and no farther round than that; and his head comes so many seconds after his eyes and goes so far. */
const SEES = { near: 7.5, ahead: -0.1, off: 40, head: 0.08, turns: 0.4 } as const
export function awaits(p: Pose, s: State, r: Wheel, foot: Frame): void {
  let [best, much, t]: [V3 | null, number, number] = [null, 0, 0]
  for (const m of Object.values(s.cast) as { does?: string; since?: number; at?: V3; nth?: number; q?: unknown; rode?: number }[]) {
    // (Whoever wants a lift has all of these; others do things, too.)
    if (!m?.does || !m.at || m.nth === undefined || !m.q || m.since === undefined) continue
    const gone = s.tick - m.since, [x, , z] = relative(foot, m.at), far = Math.hypot(m.at[0] - r.at[0], m.at[2] - r.at[2])
    const now = m.does === 'hops' ? 1 : m.does === 'leaves' ? 0.96 : m.does === 'there' && gone < SEES.off ? 0.9 * (1 - gone / SEES.off) : m.does === 'comes' ? 0.9 : m.does === 'waits' && far < SEES.near && x / (Math.hypot(x, z) || 1) > SEES.ahead ? 0.8 * ease((SEES.near - far) / 1.2) : 0
    if (now > much) [best, much, t] = [m.at, now, gone / 60]
  }
  const free = much * (1 - clamp(r.danger * 5))
  if (!best || free <= 0) return
  const to = relative(foot, [best[0], best[1] + 0.4, best[2]]), way = clamp(Math.atan2(-to[2], to[0]), -1.6, 1.6), high = Math.atan2(to[1] - 1.5, Math.hypot(to[0], to[2]))
  toward(p, free, { gaze: to, you: 0, mine: 1, ears: 0.6 })
  toward(p, free * ease((t - SEES.head) / 0.16), { turn: mix(p.turn, way - p.yaw, SEES.turns), nod: p.nod + 0.3 * clamp(high, -0.5, 0.8) * (s.hats.length ? 0.5 : 1) })
}

/** Seconds since somebody has got on, and how heavy he is: a duckling 0.3, Grandma 1. */
function since(s: State): [t: number, heavy: number] {
  const m = lastSaid(s, 'lift-on')
  return m && !s.fall ? [(s.tick - m.tick) / 60, clamp(0.25 + 0.4 * m.power, 0.3, 1)] : [Infinity, 0]
}
/** Down in the first picture, and back up past where it was: 1, and soon 0. */
const sinks = (t: number): number => (t < 0.05 ? 0.7 + 6 * t : Math.exp(-(t - 0.05) * 8) * Math.cos((t - 0.05) * 15))

/** How flat that makes the cheese (Poise.dent). `level`: on the alp, where it gives little, one sees it under whoever weighs nothing too. */
export const boarded = (s: State, level = false): number => {
  const [t, heavy] = since(s)
  return t < 0.6 ? (level ? 0.7 + 0.3 * heavy : 0.9 * heavy) * sinks(t) : 0
}

export function welcomes(p: Pose, s: State, r: Wheel, eye: number) {
  const [t, heavy] = since(s)
  if (t > 1.9) return
  // Whoever is about to fall over has other things to do.
  const free = (1 - clamp(r.danger * 5)) * (r.air ? 0.4 : 1), down = sinks(t) * (0.5 + 0.5 * heavy)
  p.up -= 0.3 * down
  p.shell -= 0.1 * down
  // Flat back under a duckling; under Grandma they stay out of the way of her shoes.
  p.ears = mix(p.ears, mix(-0.8, 0.9, clamp((heavy - 0.45) * 3)), clamp(down))
  if (free <= 0) return
  // Eyes shut under it, then up at it, and then at you: did you see who that is?
  toward(p, free * (1 - ease((t - 0.08) / 0.07)), { ...FACES.ouch, nod: -0.1 })
  const looks = free * between(t, 0.1, 1.7, 0.12), us = ease((t - 0.6) / 0.14)
  // With somebody heavy up there he cannot throw his head back, or her shoe is in his ear: only his eyes go up. And from right behind him one would see nothing but the lid. On the alp they sit on his hats, and with his
  // head thrown back he had their brim over both his eyes (2027-01-02).
  const back = mix(0.76, 0.2, clamp((heavy - 0.45) * 3)) * (s.map === 'alp' && s.hats.length ? 0.18 : 1) * (1 - 0.8 * clamp((Math.abs(eye) - 2.4) / 0.4))
  if (!looks) return
  const near = Math.sign(eye) || 1
  toward(p, looks, {
    ...turnsInto(FACES.whistles, FACES.glad, Math.max(us, ease((t - 0.38) / 0.18) * 0.6)), yaw: eye * mix(0.4, 0.34, us), hips: 0, turn: eye * mix(0.2, 0.5, us), nod: mix(back, 0.1, us), roll: mix(back * 0.25, 0, us),
    cock: 0.16 * near * us, slip: mix(back * 0.25, 0.05, us), ears: 0.9, gaze: [1.5, 9, 0], you: us, lift: LOW, splay: 0.4,
  })
  // Both hands go up beside his head, and hold on to nothing yet.
  toward(p, looks * (1 - us) * 0.9, { hands: pair(-0.02, 0.62 + 0.05 * Math.sin(t * 19), 1.12) })
}
