import { describe, expect, it } from 'vitest'
import { Sink, box, turned } from '../../deadwatch/ending/mesh'
import type { Land } from '../types'
import { Shell, solidOf } from './index'

// Everybody stands on this, so what it promises is held here: from which height one asks, holes, and the way out.

/** 40 m square, rising 1 in 4 to the east, with a hole at (6, 6). */
function slope(): Land {
  const side = 21
  const y = new Float32Array(side * side)
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) y[j * side + i] = (i * 2 - 20) / 4
  y[13 * side + 13] = NaN
  return { half: 20, side, cell: 2, y, floor: new Uint8Array(side * side).fill(1), tint: new Float32Array(3 * side * side),
    place: new Uint8Array(side * side) }
}
const bridge = (airy = false): Shell => {
  const s = new Sink()
  box(s, turned([0, 5, 0], 0.4), [6, 0.25, 2], [1, 1, 1])
  const shell = new Shell()
  shell.add(s, 'wood', undefined, 0, airy)
  return shell
}

describe('solid', () => {
  const solid = solidOf(slope(), bridge())
  it('gives the ground that is not above whoever asks: on the bridge, and under it', () => {
    expect(solid.under(0, 9, 0)).toMatchObject({ y: 5.25, floor: 'wood' })
    expect(solid.under(0, 4, 0)).toMatchObject({ y: 0, floor: 'grass' })
    expect(solid.under(0, 5, 0)!.y).toBe(0) // inside the board one is not on its underside
    expect(solid.under(0, -1, 0)).toBeNull()
  })
  it('follows the slope of the land', () => {
    const g = solid.under(-7.3, 99, 3.1)!
    expect(g.y).toBeCloseTo(-7.3 / 4, 5)
    expect(g.n[0]).toBeCloseTo(-0.2425, 3)
  })
  it('has a hole where a height is missing, and nothing off the map', () => {
    expect(solid.under(6.5, 99, 6.5)).toBeNull()
    expect(solid.touch([6.5, 1.6, 6.5], 0.4)).toHaveLength(0)
    expect(solid.under(25, 99, 0)).toBeNull()
  })
  it('pushes a ball back to the side its middle is on, the deepest first', () => {
    const over = solid.touch([0, 5.75, 0], 0.6)
    expect(over[0]!.n[1]).toBeCloseTo(1)
    expect(over[0]!.deep).toBeCloseTo(0.1)
    const below = solid.touch([0, 4.3, 0], 0.6)
    expect(below[0]!.n[1]).toBeCloseTo(-1)
  })
  it('has a wall that leans as far away as it is at the height of whoever asks', () => {
    // 3 up for 1 along, from (0, 0) to (4, 12), one triangle: he is a metre above it, and so a third of one beside it.
    const shell = new Shell()
    const s = new Sink()
    s.room(3)
    for (const [x, y, z] of [[0, 0, -9], [0, 0, 9], [4, 12, 0]] as const) s.corner(x, y, z, 0, 1, 0, [1, 1, 1], 0)
    shell.add(s, 'wood')
    const { wall } = solidOf(slope(), shell).touch([2, 7, 0], 0.6).find((c) => c.wall)!
    expect(wall!.far).toBeCloseTo(1 / 3)
    expect(wall!.n[0]).toBeCloseTo(-1)
  })
  it('cuts the ground along a wheel, without a seam', () => {
    const pieces = [...solid.cut([-7, 0, 3], 1, 0, 1, 9)].sort((a, b) => a.d0 - b.d0)
    expect(pieces[0]!.d0).toBeCloseTo(-1)
    expect(pieces.at(-1)!.d1).toBeCloseTo(1)
    pieces.slice(1).forEach((p, i) => expect(p.d0).toBeCloseTo(pieces[i]!.d1))
    expect(pieces[0]!.y0).toBeCloseTo(-2)
  })
  it('sees the first thing on a line', () => {
    const c = solid.ray([0, 10, 0], [0, -10, 0])!
    expect(c.at[1]).toBeCloseTo(5.25)
    expect(solid.ray([15, 9, 0], [15, -9, 0.1])!.at[1]).toBeCloseTo(3.75, 1)
    expect(solid.ray([-12, 6, -12], [-12, 6, 12])).toBeNull()
  })
  it('lets the eye look through what is airy, and nobody else', () => {
    const airy = solidOf(slope(), bridge(true))
    expect(airy.ray([0, 10, 0], [0, -10, 0], false, true)!.at[1]).toBeCloseTo(0)
    expect(airy.ray([0, 10, 0], [0, -10, 0])!.at[1]).toBeCloseTo(5.25)
    expect(solid.ray([0, 10, 0], [0, -10, 0], false, true)!.at[1]).toBeCloseTo(5.25)
  })
  it('is entered from outside only: who is in the bridge, or under the land, gets out', () => {
    expect(solid.ray([0, 9, 0], [0, 5, 0], true)!.at[1]).toBeCloseTo(5.25)
    expect(solid.ray([0, 5, 0], [0, 9, 0], true)).toBeNull()
    expect(solid.ray([0, 5, 0], [0, 1, 0], true)).toBeNull()
    expect(solid.ray([0, 1, 0], [0, 5, 0], true)!.at[1]).toBeCloseTo(4.75)
    expect(solid.ray([0, 2, 0], [0, -2, 0], true)!.at[1]).toBeCloseTo(0)
    expect(solid.ray([0, -2, 0], [0, 2, 0], true)).toBeNull()
  })
})
