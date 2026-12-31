import { press } from '../land/stage'
import { box, turned, WORLD } from '../../deadwatch/ending/mesh'
import { at, blue, gold, ink, lathe, line, metal, red, sides, white } from '../../roll/props/kit'
import { paperBall } from '../../roll/props/heap'
import { drawWheel } from './wheel'
import { scale } from './frame'
import { write } from '../signs/hand'
import type { Shot, Sink, State } from '../types'
import { hero, type HeroFrames } from './index'
import { expressions, mirror } from './mirror'
import { world } from './demo'

/** Items in the room play the parts that belong to the places. */
export function sample(m: Sink, s: State, shot: Shot, pose: string, frames: HeroFrames = {}) {
  const expression = expressions.find(e => e === pose)
  if (expression) return mirror(m, turned([0, 0.74, 0], 0), expression, s.tick)
  const from = m.n
  hero(m, s, world, shot, frames)
  if (s.act?.kind === 'sticker') press(m, from, world, s)
  if (frames.sign && frames.what) write(m, frames.sign, frames.what, { high: 0.36, wide: 1.02 })
  if (frames.carry) {
    const f = frames.carry
    box(m, at(f, [0, 0.3, 0]), [0.5, 0.29, 1.27], blue)
    box(m, at(f, [0, 0.58, 0]), [0.54, 0.1, 1.31], ink)
    box(m, at(f, [0, 0.69, 0]), [0.51, 0.07, 1.28], blue)
    for (const d of sides) {
      box(m, at(f, [0.554, 0.54, d * 0.86]), [0.044, 0.115, 0.112], gold)
      line(m, f, [0, 0.73, d * 0.33], [0, 0.96, d * 0.33], 0.059, ink)
    }
    line(m, f, [0, 0.96, -0.33], [0, 0.96, 0.33], 0.068, ink)
  }
  if (!s.foot) return
  switch (pose) {
    case 'ears':
      lathe(m, WORLD, [[0, 0.57], [0.69, 0.7, red], [0.73, 0.79], [0.87, 0.79, gold],
        [0.89, 0.71, ink], [0.88, 0.66], [0.15, 0.59]], blue, 24)
      break
    case 'wires': {
      const f = at(s.foot, [0, 0.42, 0])
      for (const d of sides) for (let i = -3; i <= 3; i++) {
        const k = i * 0.57, a = Math.max(-1.1, k - 1.1), b = Math.min(1.1, k + 1.1)
        line(m, f, [-0.13, a, d * (k - a)], [-0.13, b, d * (k - b)], 0.024, metal)
      }
      break
    }
    case 'climb':
      for (const d of sides) line(m, WORLD, [0.77, 0.53, d * 0.47], [0.77, 2.52, d * 0.47], 0.04, red)
      for (let i = 0; i < 5; i++)
        line(m, WORLD, [0.77, 0.63 + i * 0.43, -0.47], [0.77, 0.63 + i * 0.43, 0.47], 0.036, gold)
      break
    case 'paw':
    case 'pull': {
      const touch = pose === 'paw'
      const f = turned(touch ? [1.12, 0.44, 0] : [0.94, 0.55, 0], 0, 0, 0.4)
      drawWheel(m, s, f, touch ? 0.45 : 0.55)
      break
    }
    case 'push':
    case 'ball': {
      const k = pose === 'push' ? 0.68 : 0.57
      const center = turned([pose === 'push' ? 1.42 : 0, 0.86 * k, 0], 0, 0, -s.tick / 23)
      paperBall(m, scale(at(center, [0, -0.855 * k, 0]), k))
      break
    }
    case 'bucket':
      lathe(m, WORLD, [[0, 0.409], [0.1, 0.45], [0.65, 0.574, white], [0.73, 0.59, ink],
        [0.72, 0.513], [0.3, 0.442]], red, 22)
      break
    case 'hang':
      line(m, s.foot, [0.039, 1.67, -1.19], [0.039, 1.67, 1.19], 0.048, metal)
      break
    case 'buttons':
      for (const d of sides) lathe(m, turned([0, 0, d * 0.35], 0),
        [[0, 0.29], [0.11, 0.29, d === 1 ? red : gold], [0.21, 0.23]], ink)
  }
}
