import { expect, test } from 'vitest'
import { Sink, type V3 } from '../../deadwatch/ending/mesh'
import { bubble } from '../isle/bubble'
import { lens } from '../land/lens'
import { speech } from '../places/exit/speak'
import type { State } from '../types'
import { himOn } from './room'

// An art director's picture 19 (2026-12-31): the kid in the car behind him asked for Grandma, and the tail of the sheet went down through his helmet and out of his chest. And in 06 what somebody thought of was cut off by
// the edge of the picture.

const s = { tick: 60, seed: 1, ride: { kind: 'wheel', at: [0, 0, 0], yaw: 0, v: 0 }, fall: null } as unknown as State
const shot = lens({ at: [-9, 4.2, 0], aim: [0, 2.2, 0], up: [0, 1, 0], wide: 0.9 }, 1600, 900)
const corners = (m: Sink): { x: number; y: number }[] => Array.from({ length: m.n / 10 }, (_, i) => shot.see([m.data[i * 10]!, m.data[i * 10 + 1]!, m.data[i * 10 + 2]!])!)

test('neither the sheet nor its tail lies over him, wherever whoever speaks is', () => {
  const him = himOn(s, shot)!
  for (let z = -9; z <= 9; z += 1.5) for (const x of [3, 8, 16]) for (const y of [1, 3.5]) {
    // Each on its own: nobody else's sheet is still there.
    s.tick += 100
    const m = new Sink(), line = { text: "Where's Grandma?", tick: s.tick - 30 }
    speech(m, [x, y, z] as V3, shot, line, s)
    const all = corners(m)
    expect(all.length).toBeGreaterThan(0)
    // Each triangle of it, by its box: the tail is one long one.
    const over: { x: number; y: number }[] = []
    for (let i = 0; i < all.length; i += 3) for (let k = 0; k <= 12; k++) for (let j = 0; j <= 12 - k; j++) {
      const [a, b, c] = [all[i]!, all[i + 1]!, all[i + 2]!], [u, v] = [k / 12, j / 12], p = { x: a.x + (b.x - a.x) * u + (c.x - a.x) * v, y: a.y + (b.y - a.y) * u + (c.y - a.y) * v }
      if (p.x > him.x + 4 && p.x < him.x + him.w - 4 && p.y > him.y + 4 && p.y < him.y + him.h - 4) over.push(p)
    }
    expect(over, `spoken from ${[x, y, z]}`).toEqual([])
  }
})

test('what somebody thinks of is all in the picture, or not there at all', () => {
  let shown = 0
  for (let z = -16; z <= 16; z += 1) for (const x of [2, 10, 20]) {
    const m = new Sink()
    bubble(m, [x, 3, z], shot, () => {}, 1, 0, 0.45, [0, 1.8, 0])
    if (m.n) shown++
    for (const p of corners(m)) expect(p.x >= 0 && p.x <= shot.w && p.y >= 0 && p.y <= shot.h, `thought at ${[x, z]}`).toBe(true)
  }
  expect(shown).toBeGreaterThan(20)
})
