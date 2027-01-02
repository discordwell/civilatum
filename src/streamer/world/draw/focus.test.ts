import { expect, test } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { framesOf } from '../hero/bones'
import { figureOf } from '../film/figure'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create } from '../ride'
import { game } from '../games/alp'
import type { Eye, V3, Wheel } from '../types'
import { viewOf } from './eye'
import { focusOf, opened, softly } from './focus'

// Regression (2027-01-02): in the nearest portrait of the film his eyes and his mouth were soft, and his ears and the grass beside him sharp: what was held sharp was his middle.
test('in a portrait his eyes, his nose and his paws are sharp, and what lies a wheel behind him is not', () => {
  const w = buildNow(game.map), s = create(w, { seed: 1, ride: 'wheel', at: w.spots['meadow.view']! }), r = s.ride as Wheel, soft = 2.2, seen: number[] = []
  for (const round of [0.3, 0.64, 1]) for (const far of [3.4, 4.4, 5.6]) {
    const a = r.yaw + round, at: V3 = [r.at[0] + Math.cos(a) * far, r.at[1] + 2.6, r.at[2] - Math.sin(a) * far], on: V3 = [r.at[0], r.at[1] + 2, r.at[2]], eye: Eye = { at, aim: on, up: [0, 1, 0], wide: 0.72, on, soft }, sink = new Sink()
    figureOf(w, s, lens(eye, 1600, 900), sink)
    const view = viewOf(eye, 16 / 9), head = framesOf(sink)![0]!, numbers = opened(900, view.high, Math.hypot(...on.map((v, k) => v - at[k]!)), soft, false, focusOf(view, eye, s, sink)), deep = ([x, y, z]: V3): number => [0, 1, 2].reduce((n, k) => n + (head.o[k]! + head.x[k]! * x + head.y[k]! * y + head.z[k]! * z - at[k]!) * view.ahead[k]!, 0)
    seen.push(...([[0.55, 0, 0.36], [0.55, 0, -0.36], [0.96, -0.1, 0], [0.9, -0.3, 0]] as V3[]).map((p) => softly(numbers, deep(p))))
    expect(softly(numbers, far + 4)).toBeGreaterThan(2)
  }
  expect(Math.max(...seen)).toBe(0)
})
