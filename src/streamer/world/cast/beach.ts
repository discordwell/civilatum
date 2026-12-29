import { at, block, box, gold, halfPi, honey, ink, lathe, line, metal, oak, piece, pink, puff, red, sides,
  tau, teal, wheat, white, type Frame, type Sink } from './paint'
import { write } from '../signs'

// Striped canvas in a folding wooden frame.
export const chair = piece((s, f) => {
  const sling = at(f, [-0.21, 0.581, 0], 0, 0, 0.504)
  for (let i = -3; i <= 3; i++) {
    box(s, at(sling, [0, 0.93, i * 0.177]), [0.046, 0.947, 0.089], i % 2 ? teal : white)
    box(s, at(f, [0.218, 0.592, i * 0.177]), [0.439, 0.045, 0.089], i % 2 ? teal : white)
  }
  for (const k of sides) {
    const z = k * 0.657
    line(s, sling, [0, -0.014, z], [0, 1.933, z], 0.071, honey)
    line(s, f, [-1.11, 0.056, z], [0.623, 1.027, z], 0.068, honey)
    line(s, f, [0.705, 0.056, z], [-0.473, 1.028, z], 0.068, honey)
    block(s, at(f, [0.059, 1.046, z]), [0.633, 0.057, 0.116], wheat)
    puff(s, at(f, [0.012, 0.632, z]), [0.106, 0.104, 0.103], gold)
  }
  for (const y of [0.066, 1.874]) line(s, sling, [0, y, -0.657], [0, y, 0.657], 0.076, honey)
})

export const ring = piece((s, f) => {
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    const g = at(f, [0, 0, 0], a)
    puff(s, at(g, [0.743, 0, 0]), [0.293, 0.248, 0.347], i % 6 < 3 ? white : red, 7, 1)
  }
})

export const sign = piece((s, f) => {
  box(s, at(f, [0, 0.699, 0]), [0.074, 0.714, 0.067], oak)
  const front = at(f, [0.072, 0.944, 0], halfPi, 0, -0.116)
  block(s, front, [0.929, 0.347, 0.069], white)
  write(s, at(front, [0, 0, 0.077]), 'NO FLAMINGOS', { high: 0.217, wide: 1.712, lines: 1, colour: ink })
})
export const hammer = piece((s, f) => {
  line(s, f, [0, -0.111, 0], [0, 0.754, 0], 0.063, honey)
  block(s, at(f, [0, 0.746, 0]), [0.267, 0.123, 0.153], ink, 0.055)
  box(s, at(f, [0.261, 0.746, 0]), [0.048, 0.114, 0.127], metal)
})

export function knitting(s: Sink, f: Frame, t: number) {
  const click = Math.sin(t * tau)
  for (const k of sides) {
    const needle = at(f, [0.784, 0.327 + 0.067 * k * click, 0.417 * k], 0, k * (0.253 + click * 0.11))
    line(s, needle, [0, 0, k * 0.384], [0, 0, -k * 0.717], 0.034, metal)
    puff(s, at(needle, [0, 0, k * 0.387]), [0.069, 0.069, 0.069], gold, 6)
  }
  const scarf = at(f, [0.782, 0.384, 0], 0, click * 0.076, -0.088)
  for (let i = 0; i < 7; i++)
    block(s, at(scarf, [0, -0.114 * i, 0]), [0.064, 0.067, 0.36], i % 3 ? pink : white, 0.028)
  for (let j = -2; j <= 2; j++) line(s, scarf, [0, -0.709, j * 0.131], [0, -0.88, j * 0.132], 0.032, pink)
  puff(s, at(f, [0.48, 0.029, 0.628]), [0.218, 0.218, 0.218], pink)
  line(s, f, [0.48, 0.029, 0.628], [0.783, 0.328, 0.284], 0.029, pink)
}
