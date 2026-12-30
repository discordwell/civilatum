import { hex, WORLD, type Sink } from '../../deadwatch/ending/mesh'
import { lathe, line, puff, white } from '../../roll/props/kit'
import { hat, pos } from './millinery'

// A white glove with one finger up: what an arrow turns into when there is something to click. Only it has one, and whoever gets away from it.

const seam = hex(0x15131f), blue = hex(0x1b5cff), shade = hex(0xe9ecf4)
const HIGH = 1.62

export const glove = hat('glove', HIGH, 0.5, (s: Sink) => {
  // The cuff, with a blue hem, stands on the head.
  lathe(s, WORLD, [[0, 0.44, seam], [0.05, 0.47, blue], [0.15, 0.47, seam], [0.19, 0.42, white], [0.3, 0.36]], white, 16)
  // As the hand on every screen: the finger at one side of it, three knuckles beside that, each lower than the one before, and the thumb away on the other side.
  puff(s, pos(0, 0.56, 0.16), [0.26, 0.36, 0.5], white, 12)
  // The finger, right over the middle of the head, so that the next hat sits on its tip.
  lathe(s, WORLD, [[0.5, 0.185, white], [1.3, 0.18], [1.44, 0.165], [1.54, 0.12], [1.6, 0.06], [HIGH, 0.02]], white, 12)
  for (const [i, z] of [0.3, 0.52, 0.71].entries()) {
    puff(s, pos(0.05, 0.86 - i * 0.11, z), [0.25, 0.17, 0.125], i % 2 ? shade : white, 9)
    line(s, WORLD, [0.27, 0.62 - i * 0.05, z - 0.11], [0.27, 0.84 - i * 0.1, z - 0.11], 0.02, seam, 4)
  }
  line(s, WORLD, [0, 0.42, -0.2], [0.04, 0.78, -0.56], 0.13, white, 8)
  puff(s, pos(0.04, 0.8, -0.58), [0.14, 0.15, 0.14], white, 8)
})
