import { expect, test } from 'vitest'
import { Sink, type V3 } from '../../deadwatch/ending/mesh'
import { create } from '../ride'
import { buildNow } from '../land/build'
import { write } from '../signs'
import type { Site, World } from '../types'
import { viewOf } from './eye'
import { joined, reads, writings, type Writing } from './reading'

// One sign at a time can be read, and it has to be one that can: the lamp over the belt has a 3 on both sides, they were taken for one that looks away from him, and he had a blank red square beside him (2026-12-31).
const on = (s: Sink, text: string, o: V3, towards: 1 | -1, high = 1): void => void write(s, { o, x: [0, 0, towards], y: [0, 1, 0], z: [-towards, 0, 0] }, text, { high })
const all = (draw: (s: Sink) => void): Writing[] => { const s = new Sink(); draw(s); return joined(writings(s.data, 0, s.n), 0.35) }

test('what is written on both sides of a board is two writings, and two lines on one side are one', () => {
  expect(all((s) => { on(s, '3', [0, 0, 0], 1); on(s, '3', [0.4, 0, 0], -1) })).toHaveLength(2)
  expect(all((s) => { on(s, 'BEST JUMP', [0, 1, 0], 1); on(s, 'BUCKET', [0, -0.4, 0], 1) })).toHaveLength(1)
  expect(all((s) => { on(s, 'SOUP', [0, 0, 0], 1); on(s, 'KNEES', [0, 0, 9], 1) })).toHaveLength(2)
})

test('of several signs in sight the largest that looks at him is read, and never one that looks away', () => {
  const w: World = buildNow({ id: 'flat', half: 40, start: { at: [0, 0, 0], yaw: 0 }, land: () => 0, paint: () => ({ floor: 'grass' }), roads: [], places: [], weather: { top: [0, 0, 1], low: [1, 1, 1], sun: [0, 1, 0], glow: [1, 1, 1], shade: [1, 1, 1], haze: [40, 400], clouds: 0, rain: 0 }, build: function* (_: Site) {} } as never)
  const s = create(w, { seed: 1, ride: 'wheel' }), view = viewOf({ at: [-9, 4, 0], aim: [3, 2, 0], up: [0, 1, 0], wide: 0.9 }, 16 / 9)
  const signs = all((m) => { on(m, 'BACK', [8, 3, 3], -1, 2); on(m, 'small', [8, 3, -3], 1, 0.8); on(m, 'LARGE', [8, 3, 8], 1, 1.8) })
  expect(reads(w, s, view, () => signs).now?.mid[2]).toBeCloseTo(8, 0)
})
