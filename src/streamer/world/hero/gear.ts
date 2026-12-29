import { box, FLOATS, hex, stamp, turned, WORLD } from '../../deadwatch/ending/mesh'
import { at, gold, ink, lathe, line, metal, oak, red, sides, tau, wheat, white } from '../../roll/props/kit'
import { write } from '../../roll/strokes'
import type { CarModel, Frame, Sink } from '../types'
import { part } from './frame'

const cowboy = part(m => {
  lathe(m, WORLD, [[0.04, 1.06], [0.121, 1.11]], wheat, 20)
  for (let i = 0; i < m.n; i += FLOATS) {
    const z = m.data[i + 2]
    m.data[i + 1] += 0.34 * z ** 4
    m.data[i + 2] *= 0.92
  }
  lathe(m, WORLD, [[0.1, 0.651, oak], [0.3, 0.626], [0.69, 0.52, wheat], [0.745, 0.47]], hex(0xe68d3e), 12)
  box(m, turned([0.633, 0.232, 0], 0), [0.036, 0.105, 0.14], gold)
})

const carton = part(m => {
  const paper = hex(0xd58d4c)
  box(m, turned([-0.09, 0.61, 0], 0), [0.71, 0.048, 0.65], wheat)
  box(m, turned([-0.09, 0.66, 0], 0), [0.71, 0.013, 0.123], white)
  box(m, turned([-0.75, 0.18, 0], 0), [0.049, 0.46, 0.654], paper)
  write(m, turned([-0.803, 0.22, 0], -tau / 4), ['MOUSE'], 0.037, ink)
  for (const d of sides) {
    box(m, turned([-0.07, 0.18, d * 0.618], 0), [0.69, 0.438, 0.049], paper)
    box(m, turned([0.58, 0.027, d * 0.607], 0), [0.043, 0.164, 0.051], paper)
  }
  // Leave two holes right through the front.
  box(m, turned([0.58, 0.38, 0], 0), [0.042, 0.191, 0.628], wheat)
  box(m, turned([0.58, 0.054, 0], 0), [0.042, 0.14, 0.173], paper)
  box(m, turned([0.58, -0.184, 0], 0), [0.045, 0.077, 0.62], paper)
})

function frames(goggles: boolean) {
  return part(m => {
    const r = goggles ? 0.261 : 0.226
    for (const d of sides) {
      const lens = turned([0.546, 0.017, d * 0.425], -d * 0.61, 0, -tau / 4)
      lathe(m, lens, [[-0.06, r], [0.048, r, goggles ? metal : ink], [0.055, r - (goggles ? 0.075 : 0.038)],
        [-0.061, r - 0.04]], ink, 13, 0, 'loop')
      line(m, WORLD, [0.39, 0.05, d * 0.6], [-0.44, 0.22, d * 0.52], goggles ? 0.061 : 0.028, ink)
      if (goggles) box(m, at(lens, [-0.04, 0.079, 0.19 * d]), [0.067, 0.034, 0.067], red)
    }
    line(m, WORLD, [0.665, 0.014, -0.24], [0.665, 0.014, 0.24], goggles ? 0.052 : 0.027, ink)
  })
}
const glasses = frames(false), goggles = frames(true)

export function gear(m: Sink, kind: CarModel | null, head: Frame, lid: Frame, helmet: Sink, swell = 1) {
  if (kind === 'card') stamp(m, carton, head, swell)
  else if (kind === 'wagon') stamp(m, cowboy, lid)
  else {
    stamp(m, helmet, lid)
    if (kind === 'family' || kind === 'stunt') stamp(m, kind === 'family' ? glasses : goggles, head)
  }
}
