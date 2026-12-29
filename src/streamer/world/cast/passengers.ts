import { at, box, clamp, halfPi, hex, ink, lathe, orange, piece, pink, puff, red, sides, tau, teal, wheat, white,
  type Frame, type Sink, type View } from './paint'
import { write } from '../signs'
import { duckling, type Walk } from './duckling'
import { dummy } from './dummy'

export function duckStack(s: Sink, f: Frame, p: Walk & { count?: number, lean?: number } = {}) {
  const { count = 5, lean = 0, step = 0, call = 0 } = p
  const heads = []
  let perch = f
  for (let i = 0; i < Math.round(clamp(count, 1, 5)); i++) {
    const bird = at(perch, [0, 0, 0], (i % 2 ? -1 : 1) * 0.497, -lean * 0.129)
    const pose = duckling(s, bird, { ...p, step: 0.039 + i * 0.5, index: 0, jump: 0,
      call: call * Math.max(0, Math.cos(step * tau - i * 1.26)), look: (p.look ?? 0) - lean * 0.431 })
    heads.push(pose)
    perch = { ...perch, o: at(pose.crown, [-0.12, -0.071, 0]).o }
  }
  return heads
}

const layers = [0, 1, 2].map(i => piece((s, f) => {
  const r = 1.093 - i * 0.266
  lathe(s, f, [[0, r - 0.025, pink], [0.079, r], [0.211, r, red], [0.275, r], [0.482, r, white],
    [0.497, r + 0.03, white], [0.558, r + 0.03, white], [0.606, r - 0.072, white]], wheat, 20)
  for (let j = 0; j < 12; j++) {
    const g = at(f, [0, 0, 0], j * tau / 12)
    puff(s, at(g, [r - 0.034, 0.482, 0]), [0.081, j % 2 ? 0.085 : 0.153, r * 0.152], white, 6)
    if (j % 2) puff(s, at(g, [r - 0.119, 0.621, 0]), [0.107, 0.126, 0.111], red, 7, 1)
  }
}))
export function cake(s: Sink, f: Frame, p: View & {
  bottom?: number, middle?: number, top?: number, slide?: number, point?: number
} = {}) {
  const { slide = 0, point = 0 } = p
  lathe(s, f, [[0, 1.187], [0.107, 1.307, white], [0.16, 1.32]], teal, 20)
  let tier = at(f, [0, 0.16, 0])
  for (const [i, shift] of [p.bottom ?? slide * 0.16, p.middle ?? -slide * 0.396, p.top ?? slide * 0.543].entries()) {
    tier = at(tier, [0.39 * shift, i ? 0.606 : 0, shift])
    if (p.far) lathe(s, tier, [[0, 1.08 - i * 0.266], [0.606, 1.08 - i * 0.266, white]], wheat, 9)
    else layers[i](s, tier)
  }
  const wick = at(tier, [0, 0.604, 0], point)
  lathe(s, wick, [[0, 0.085], [0.15, 0.085, white], [0.263, 0.085], [0.438, 0.085]], pink, 8)
  puff(s, at(wick, [0.138, 0.597, 0], 0, 0, -0.785), [0.122, 0.287, 0.125], orange, 9, 3)
  puff(s, at(wick, [0.043, 0.526, 0]), [0.095, 0.151, 0.1], white, 7, 3)
  return { wick }
}

const carton = piece((s, f) => {
  const kraft = hex(0xcb824d)
  box(s, at(f, [-0.496, 1.608, 0]), [0.059, 1.61, 1.91], kraft)
  box(s, at(f, [-0.421, 1.67, 0]), [0.026, 1.386, 1.79], teal)
  for (const k of sides) {
    box(s, at(f, [0, 1.601, k * 1.846]), [0.496, 1.602, 0.067], kraft)
    box(s, at(f, [0.51, 1.641, k * 1.838]), [0.054, 1.575, 0.091], wheat)
    box(s, at(f, [0, 1.611 + 1.556 * k, 0]), [0.506, 0.061, 1.844], kraft)
    box(s, at(f, [0.513, 1.701 + 1.418 * k, 0]), [0.058, 0.11, 1.822], wheat)
    for (let i = 0; i < 2; i++)
      box(s, at(f, [0.527, 2.491 - 0.127 * i, k * 1.261 + 0.151 * i], 0, -0.536),
        [0.007, 0.412, i ? 0.023 : 0.049], white, 3)
  }
  box(s, at(f, [0.543, 0.291, 0]), [0.038, 0.284, 1.951], kraft)
  const label = at(f, [0.599, 0.291, 0], halfPi, 0, 0.042)
  box(s, label, [1.017, 0.206, 0.012], white)
  write(s, at(label, [0, 0, 0.016]), '1x HUMAN', { high: 0.261, colour: ink })
})

export function packedDummy(s: Sink, f: Frame, p: View & { bonk?: number } = {}) {
  carton(s, f)
  dummy(s, at(f, [0, 0.329, 0]), p)
}
