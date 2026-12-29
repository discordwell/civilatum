import { at, box, halfPi, gold, ink, line, piece, puff, white, type Frame, type Sink, type View } from './paint'
import { duck as juror, paddle } from '../../roll/props/ramps'
import { duck } from './duck'

const panel = [0, 1, 2].map(i => piece((s, g) => juror(s, g, 0, 0, i)))
interface Verdict extends View {
  lift?: number
  score?: number
  judge?: number
}
export function judge(s: Sink, f: Frame, p: Verdict = {}) {
  const { judge = 0, score = 10, lift = 1, far } = p
  const g = at(f, [0, 0, 0], halfPi)
  if (!far) {
    panel[judge](s, g)
    puff(s, at(g, [-0.74, 0.764, 0.534]), [0.146, 0.143, 0.178], gold, 6)
  } else duck(s, f, { far })
  // Lower the score out in front, so even a zero has a full arc to travel.
  const hand = at(g, [-0.713, 0.734, 0.565], 0, (1 - lift) * 1.528, 0.101)
  if (far) {
    line(s, hand, [0, 0, 0], [0, 1.843, 0], 0.097, ink, 4)
    box(s, at(hand, [0, 2.3, 0]), [0.693, 0.7, 0.074], white)
  } else paddle(s, hand, Math.round(score))
}
export function jury(s: Sink, f: Frame, p: View & {
  left?: number, middle?: number, right?: number, a?: number, b?: number, c?: number
} = {}) {
  for (let i = 0; i < 3; i++) judge(s, at(f, [0, 0, (1 - i) * 2.619]), {
    judge: i, far: p.far, lift: [p.left, p.middle, p.right][i], score: [p.a ?? 10, p.b ?? 9, p.c ?? 0][i],
  })
}
