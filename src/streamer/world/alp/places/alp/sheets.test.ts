import { beforeAll, expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { buildNow } from '../../../land/build'
import { cornersOf, STRIDE } from '../../../land/blocks'
import { heightAt } from '../../../solid'
import type { Site, World } from '../../../types'
import { alp } from '../../map'
import { earth } from '../garden/earth'
import { from, G, PATH, path } from '../garden/lay'

// The ground is one: whatever grows or lies on it is its own (draw/alp/land.ts). A sheet of moss had been laid under the flags of the yard, a finger above the land, and where it ended it lay across the path as if cut with a ruler (an art director, 2027-01-01: the first thing wrong in two of 44 pictures).
let w: World
beforeAll(() => { w = buildNow(alp) }, 60_000)
it('lays no sheet over a path', () => {
  const road = { ...w.land, y: w.land.road! }, sheets = new Map<string, number>()
  for (const b of w.blocks) {
    const d = cornersOf(b)
    for (let i = 0; i + 2 < b.n; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => d.subarray((i + k) * STRIDE, (i + k) * STRIDE + 3)) as [Float32Array, Float32Array, Float32Array]
      const ux = q[0]! - p[0]!, uz = q[2]! - p[2]!, vx = r[0]! - p[0]!, vz = r[2]! - p[2]!, area = Math.abs(ux * vz - uz * vx) / 2
      if (area < 0.4) continue
      if (heightAt(road, (p[0]! + q[0]! + r[0]!) / 3, (p[2]! + q[2]! + r[2]!) / 3) > -0.7) continue
      if (![p, q, r].every((c) => { const over = c[1]! - heightAt(w.land, c[0]!, c[2]!); return over > 0 && over < 0.12 })) continue
      const place = w.map.places[b.place]?.id ?? 'nowhere'
      sheets.set(place, (sheets.get(place) ?? 0) + area)
    }
  }
  // (A stone in the path, a board, the foot of a step: a few square metres.)
  expect([...sheets].filter(([, area]) => area > 25)).toEqual([])
})
// What is a net of its own goes under the land where it ends, and nobody sees that it does: the beds had ended in the air, up to 1.7 metres over the land, like trays (2027-01-01).
it('lets the beds of the garden begin under the ground, beside the path and at the fence', () => {
  const sink = new Sink(), land = (x: number, z: number): number => heightAt(w.land, x, z), over: number[] = []
  for (const _ of earth({ land, draw: (f: (s: Sink) => void) => f(sink) } as unknown as Site)) continue
  for (let i = 0; i < sink.n; i += FLOATS) {
    const [x, y, z] = [sink.data[i]!, sink.data[i + 1]!, sink.data[i + 2]!], [s, t] = from(x, z)
    if (Math.abs(s) > G.s - 0.01 || Math.abs(t) > G.t - 0.01 || Math.abs(t - path(s)) < PATH + 0.37) over.push(y - land(x, z))
  }
  expect(over.length).toBeGreaterThan(300)
  expect(Math.max(...over)).toBeLessThan(0)
})
