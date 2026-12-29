import { at, box, clamp, halfPi, gold, ink, piece, puff, sides, tau, type Frame, type Sink, type View } from './paint'
import { duckBody, duckHead } from '../../roll/props/ramps'
import { duck } from './duck'
import { aim, type Gaze } from './pose'
import { scorePaddle } from './paddle'

const panel = [0, 1, 3].map(i => piece((s, g) => duckHead(s, g, i)))
const body = piece(duckBody)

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
  const { score = 10, lift = 1, far, flip = 0, away = 0, brow = 0, hold = 0, blown = 0, ears = 0 } = p
  const i = Math.round(clamp(p.judge ?? 0, 0, 2))
  const base = at(f, [-blown * 2.68, 0.066 * hold + blown * 0.7 + Math.sin(blown * Math.PI) * (2 + i),
    (1 - i) * blown * 1.405], blown * (i - 1), 0, blown * 0.75 * tau)
  const g = at(base, [0, 0, 0], halfPi)
  const root = at(at(g, [0, 0, 0], -0.77), [0.365, 1.26, 0])
  const { yaw, pitch } = aim(root, p)
  const head = at(root, [0, 0, 0], yaw - (p.target ? 0 : 0.24), 0.11 * (i - 1),
    clamp(pitch, -0.55, 0.74) - 0.085)
  const crown = at(head, [0, i === 0 ? 0.975 : 0.618, 0])
  if (far) duck(s, base, { far, style: i === 1 ? 3 : 0, target: p.target, look: p.look })
  else {
    body(s, g)
    panel[i](s, head)
    if (i === 2) for (const k of sides) {
      const up = k > 0 ? brow : 0
      const eye = at(head, [0.478, 0.128, k * 0.345], -0.64 * k)
      box(s, at(eye, [-0.052 * up, 0.146 + up * 0.17, 0], 0, k * (-0.49 + up)),
        [0.07, 0.053, 0.18], ink)
    }
    if (hold) for (const k of sides) {
      if ((i === 0 && k === 1) || (i === 2 && k === -1)) continue
      const wing = at(base, [0.08, 0.62, k * (0.59 + hold * 0.342)], 0, k * 0.045)
      puff(s, wing, [0.227, 0.195, 0.232 + hold * 0.242], gold)
    }
  }
  const grip = at(g, [-0.713 - hold * 0.161, 0.734, 0.565 + 0.23 * hold],
    0, (1 - lift) * 1.528, 0.101)
  // The flat of the board must actually touch his head, even as he looks round.
  const hand = ears ? at(head, [0, -0.81, 0.67], 0.133) : at(grip, [0, 0, 0], flip * Math.PI)
  if (ears) {
    puff(s, at(head, [0, -0.105, -0.619]), [0.32, 0.41, 0.155], gold)
    puff(s, hand, [0.173, 0.33, 0.124], gold)
  }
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
