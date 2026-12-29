import { box, mul, type Frame, type RGB, type Sink } from '../../../../deadwatch/ending/mesh'
import { at, lathe, line, puff, sides } from '../../../../roll/props/kit'
import { TINT } from '../course'

// A viewer: a wooden peg with a hat, one colour, two dots for eyes. No arms. He faces +x.

export const COLOURS: readonly RGB[] = [TINT.rose, TINT.yellow, TINT.lime, TINT.orange, TINT.ice, TINT.white, TINT.sky, TINT.grey]

/** He is a size larger than on the island: at 240 by 150 he has to be eight dots high. */
const SIZE = 1.28
const sized = (f: Frame, k: number): Frame => ({ o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })

export function peg(s: Sink, foot: Frame, who: number, o: { fear?: number; blink?: boolean; squash?: number } = {}): void {
  const f = sized(foot, SIZE)
  const c = COLOURS[who % COLOURS.length]!
  const k = 1 - (o.squash ?? 0)
  lathe(s, f, [[0, 0.34], [0.14 * k, 0.36], [0.6 * k, 0.24], [0.74 * k, 0.2]], c, 9)
  const head = at(f, [0, 1.02 * k, 0])
  puff(s, head, [0.36, 0.36, 0.36], c, 10)
  for (const side of sides) {
    const big = o.fear ? 1.5 : 1
    box(s, at(head, [0.31, 0.04, side * 0.15]), [0.06, (o.blink ? 0.03 : 0.1) * big, 0.065 * big], TINT.black)
  }
  hat(s, at(f, [0, 1.3 * k + (o.fear ?? 0) * 0.16, 0]), who)
}

/** Each has another one. */
function hat(s: Sink, f: Frame, who: number): void {
  switch (who % 8) {
    case 0: // a top hat
      lathe(s, f, [[0, 0.46], [0.08, 0.46]], TINT.black, 9)
      return lathe(s, f, [[0.08, 0.3], [0.52, 0.32]], TINT.black, 9)
    case 1: // an engine driver's cap
      lathe(s, f, [[-0.04, 0.38], [0.2, 0.42], [0.24, 0.3]], TINT.sky, 9)
      return box(s, at(f, [0.38, 0, 0]), [0.2, 0.05, 0.28], TINT.sky)
    case 2: // a slice of bread
      box(s, at(f, [0, 0.24, 0]), [0.09, 0.28, 0.3], TINT.yellow)
      return box(s, at(f, [0, 0.24, 0]), [0.11, 0.2, 0.22], TINT.white)
    case 3: // two slices
      for (const x of [-0.14, 0.14]) box(s, at(f, [x, 0.24, 0]), [0.08, 0.28, 0.3], TINT.brown)
      return box(s, at(f, [0, 0.2, 0]), [0.07, 0.26, 0.32], TINT.lime)
    case 4: // a headscarf's knot
      puff(s, at(f, [-0.08, -0.12, 0]), [0.4, 0.34, 0.42], TINT.red, 8)
      return
    case 5: // a saucepan
      lathe(s, f, [[-0.05, 0.4], [0.3, 0.42]], TINT.grey, 9)
      return line(s, f, [-0.38, 0.2, 0], [-0.95, 0.26, 0], 0.07, TINT.umber)
    case 6: // a straw hat, far too wide
      lathe(s, f, [[0, 0.78], [0.07, 0.72]], TINT.yellow, 10)
      return lathe(s, f, [[0.07, 0.32], [0.3, 0.26]], TINT.yellow, 9)
    default: // an umbrella on his head
      lathe(s, f, [[0.18, 0.7], [0.34, 0.45], [0.46, 0.04]], TINT.rose, 8)
      return line(s, f, [0, -0.05, 0], [0, 0.3, 0], 0.05, TINT.black)
  }
}
