import type { Live } from './craft/alive'
import { dummied } from './figures/dummy'
import { at, tau, type Frame, type Sink, type View } from './paint'

export function dummy(s: Sink, f: Frame, p: View & { slide?: number, spin?: number, bonk?: number, live?: Live } = {}) {
  const { slide = 0, bonk = 0, spin = 0, live } = p
  dummied(s, at(f, [slide * 1.69, 0, 0], spin * tau), bonk * Math.PI, -0.39 * bonk, live)
}
