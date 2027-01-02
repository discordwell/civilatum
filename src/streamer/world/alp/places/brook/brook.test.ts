import { expect, test } from 'vitest'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { waterAt } from '../../../ride/water'
import type { Wheel } from '../../../types'
import { heightAt } from '../../../solid'
import { BELLS, type BellMe } from '../../bells'
import { floraOf } from '../../flora/grows'
import { along, brook, middle } from '../../stream'
import { onLedge, parted } from './rocks'
import { offChannel } from './works'

// What somebody who changes the land, the round or the ride could take away here without seeing it. All else says brook.check.ts.

const w = buildNow(MAPS.alp!)

test('behind the fall one stands on a ledge, and the brook that runs over it is not water one is in', () => {
  const [x, y, z] = onLedge(269), s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, y, z], yaw: 0 } })
  expect(waterAt(w, x, z)).toBeGreaterThan(98)
  for (let i = 0; i < 90; i++) step(w, s, {})
  expect((s.ride as Wheel).wet).toBe(0)
  expect(Math.abs(s.ride.at[1] - y)).toBeLessThan(0.3)
})

test('W and nothing else takes him from the path down the channel, up in the wheel, and over the roof of the mill to its bell', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: w.spots['brook.pool']! }), was: string[] = []
  const rang = (): boolean => ((s.cast[`${BELLS}mill`] as BellMe | undefined)?.rang ?? 0) > 0
  for (let i = 0; i < 40 * 60 && !rang(); i++) {
    step(w, s, { drive: 1 })
    const on = s.held ?? s.rail?.id
    if (on && was.at(-1) !== on) was.push(on)
  }
  expect(was.slice(0, 2)).toEqual(['brook.channel', 'brook.wheel'])
  expect(rang()).toBe(true)
})

test('whoever has fallen in and touches no key is washed up on the gravel: he does not roll back as fast as the water pushes him', () => {
  for (const i of [110, 176, 242, 330]) {
    const m = middle(1, i), s = create(w, { seed: i, ride: 'wheel', at: { at: [m.x, m.y + 1, m.z], yaw: i } })
    let dry = 0
    for (; s.tick < 13 * 60 && dry < 20; ) { step(w, s, {}); dry = (s.ride as Wheel).wet < 0.4 && !s.fall ? dry + 1 : 0 }
    expect(dry, `at metre ${i}`).toBe(20)
  }
})

test('beside the brook there is ground, and not water with nothing under it', () => {
  const holes: string[] = []
  for (let x = 160; x < 300; x += 1.5) for (let z = -222; z < 80; z += 1.5) {
    const b = along(1, x, z, 16), level = b.d > b.wide + 0.1 && b.d < b.wide + 1 && offChannel(x, z) > 2.5 ? waterAt(w, x, z) : null
    if (level !== null && level - heightAt(w.land, x, z) > 0.6) holes.push(`${x}, ${z}`)
  }
  expect(holes).toEqual([])
})

test('nothing grows in the water, whoever sows what round about it', () => {
  const { side, cell, half } = w.land, { layers } = floraOf(w)
  let [water, grown] = [0, 0]
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const x = i * cell - half, z = j * cell - half, b = brook(x, z)
    if (b.d > b.wide - 1 || b.y - heightAt(w.land, x, z) < 0.3) continue
    water++
    grown += Number(layers[(j * side + i) * 4 + 1]! > 40)
  }
  expect(water).toBeGreaterThan(800)
  expect(grown / water).toBeLessThan(0.03)
})

test('where moss ends on a stone the triangle is cut: each piece is all on one side, and together they are as large as it was', () => {
  const at = (x: number, y: number, m: number) => ({ p: [x, y, 0] as const, n: [0, 0, 1] as const, c: [m, m, m] as const, m }), size = ([a, b, c]: readonly { p: readonly number[] }[]): number => ((b!.p[0]! - a!.p[0]!) * (c!.p[1]! - a!.p[1]!) - (b!.p[1]! - a!.p[1]!) * (c!.p[0]! - a!.p[0]!)) / 2
  for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]] as const) {
    let all = 0
    parted([at(0, 0, a), at(4, 0, b), at(0, 3, c)], 0.3, (piece, green) => {
      for (const { m } of piece) expect(green ? m >= 0.3 - 1e-9 : m <= 0.3 + 1e-9, `${a}${b}${c}`).toBe(true)
      // None is turned over: that one would be black.
      expect(size(piece)).toBeGreaterThan(0)
      all += size(piece)
    })
    expect(all).toBeCloseTo(6)
  }
})
