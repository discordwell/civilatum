// ?only=world-draw&materials=1. The same board, block and ball in the same light.
// The front of the shelf shows a cut edge. The wear layer lies over the samples as it does on the island.
import { ball, box, hex, Sink, turned } from '../../deadwatch/ending/mesh'
import { BEVEL } from '../land/blocks'
import { STUFF, type Eye } from '../types'
import { blockOf } from './sample'

const samples = [
  ['gloss', 0xdd2734], ['card', 0xbd9166], ['folder', 0xffbe20], ['crumple', 0xf4ecdf],
  ['wood', 0xd89556], ['tape', 0xab6836], ['metal', 0x6b88ad], ['cloth', 0x398e9a],
  ['sand', 0xf7cd90], ['road', 0x68606c], ['stone', 0x9e8982], ['paper', 0xfdf2de],
] as const

export const sampleEye: Eye = { at: [0, 47, 15], aim: [0, 45, 0], on: [0, 45, 0.7], wide: 0.73, up: [0, 1, 0] }

export function swatches() {
  const s = new Sink()
  s.bevel = BEVEL
  box(s, turned([0, 45, -0.45], 0), [15, 10, 0.1], hex(0x343443))
  for (const [i, [name, tint]] of samples.entries()) {
    const x = (i % 4 - 1.5) * 4.65, y = 45 + (1 - Math.floor(i / 4)) * 3.4
    const c = hex(tint), k = STUFF[name]
    box(s, turned([x, y, 0], 0), [2.26, 1.64, 0.09], c, k)
    box(s, turned([x, y - 1.42, 0.86], 0), [2.26, 0.11, 0.77], c, k)
    box(s, turned([x + 0.95, y - 0.68, 0.98], -0.35), [0.72, 0.63, 0.52], c, k)
    ball(s, turned([x - 0.93, y - 0.59, 0.92], 0), [0.72, 0.72, 0.72], c, k, 32)
    if (name === 'wood') {
      for (let j = 0; j < 5; j++) box(s, turned([x + (j - 2) * 0.82, y - 1.44, 1.64], 0), [0.4, 0.14, 0.1], c, k)
    }
  }
  return blockOf(s)
}
