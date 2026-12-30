import { at, clamp, halfPi, tau, type Frame, type Sink, type View } from './paint'
import { show, type Mien } from './craft/figure'
import { DUCK } from './figures/duck'
import { party, shades } from './figures/gear'
import { aim, type Gaze } from './pose'
import { scorePaddle } from './paddle'

/** One of the three, as he sits: `body` and `head` look along their +x, as the duck does. `wings`: how far they are up, right and left, in radians. */
export function referee(s: Sink, body: Frame, head: Frame, model: number, { wings = [0, 0], mien = {} }: { wings?: readonly [number, number]; mien?: Mien } = {}) {
  const wing = (k: number, up: number) => at(body, [-0.08, 0.642, k * 0.56], 0, -k * up)
  show(s, DUCK, { body, head, jaw: at(head, [0.42, -0.17, 0], 0, 0, -(mien.open ?? 0) * 0.68), wingR: wing(1, wings[0]), wingL: wing(-1, wings[1]) },
    { seed: 7 + model * 3, brow: model === 2 ? -0.85 : undefined, ...mien })
  if (model === 0) party(s, head)
  if (model === 1) shades(s, head)
}

export interface Verdict extends View, Gaze {
  lift?: number
  score?: number
  judge?: number
  flip?: number
  wish?: number
  away?: number
  brow?: number
  hold?: number
  blown?: number
  ears?: number
}

export function judge(s: Sink, f: Frame, p: Verdict = {}) {
  const { score = 10, lift = 1, flip = 0, away = 0, brow = 0, hold = 0, blown = 0, ears = 0 } = p
  const i = Math.round(clamp(p.judge ?? 0, 0, 2))
  const base = at(f, [-blown * 2.68, 0.066 * hold + blown * 0.7 + Math.sin(blown * Math.PI) * (2 + i),
    (1 - i) * blown * 1.405], blown * (i - 1), 0, blown * 0.75 * tau)
  const g = at(base, [0, 0, 0], halfPi)
  const root = at(at(g, [0, 0, 0], -0.77), [0.365, 1.26, 0])
  const { yaw, pitch } = aim(root, p)
  const head = at(root, [0, 0, 0], yaw - (p.target ? 0 : 0.24), 0.11 * (i - 1),
    clamp(pitch, -0.55, 0.74) - 0.085)
  const crown = at(head, [0, i === 0 ? 0.975 : 0.618, 0])
  // They hold on to each other, or their ears.
  const reach = (k: number) => (ears ? 2.35 : hold && !(i === 0 && k === 1) && !(i === 2 && k === -1) ? 1.25 * hold : k > 0 ? 0.85 * lift : 0.12)
  referee(s, at(g, [0, 0, 0], -0.77), head, i, { wings: [reach(1), reach(-1)], mien: { ...(i === 2 && { brow: -0.85 + 1.5 * brow }) } })
  const grip = at(g, [-0.713 - hold * 0.161, 0.734, 0.565 + 0.23 * hold],
    0, (1 - lift) * 1.528, 0.101)
  // The flat of the board must actually touch his head, even as he looks round.
  const hand = ears ? at(head, [0, -0.81, 0.67], 0.133) : at(grip, [0, 0, 0], flip * Math.PI)
  if (away < 1) scorePaddle(s, hand, score, p.wish ?? 0, (1 - away) * (ears ? 0.383 : 1))
  return { crown, hand }
}

export function jury(s: Sink, f: Frame, p: Verdict & {
  left?: number, middle?: number, right?: number, a?: number, b?: number, c?: number
} = {}) {
  return [0, 1, 2].map(i => judge(s, at(f, [0, 0, (1 - i) * 2.619]), {
    ...p, judge: i, lift: [p.left, p.middle, p.right][i] ?? p.lift, score: [p.a ?? 10, p.b ?? 9, p.c ?? 0][i],
    flip: i === 2 ? p.flip : 0, away: i === 2 ? p.away : 0,
  }))
}
