import { expect, it } from 'vitest'
import { Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { cliff } from './cliff'

// The land falls a hundred metres over four of its points, and seen from outside that was one row of points pulled down (two art directors, 2027-01-02).
/** A round pasture, 20 m over the clouds, that ends at 270 m, with a gap cut into its edge in the south as places/edge has one. */
const land = (x: number, z: number): number => {
  // (Where the gap comes out to the edge the corner has been rounded by the weather, as anywhere.)
  const rim = 270 - Math.hypot(x, z), gap = Math.max(Math.abs(x - 20) - 9, 246 - z), e = -5 * Math.log(Math.exp(-rim / 5) + Math.exp(-gap / 5))
  return e < -14 ? NaN : 20 - 66 * rise(0, 9, -e)
}
const puts: { prop: Prop; at: V3 }[] = []
for (const _ of cliff({ land, put: (prop: Prop, x: number, z: number, how: { y: number }) => void puts.push({ prop, at: [x, how.y, z] }) } as unknown as Site)) void _
const corners = (draw: (s: Sink) => void, o: V3): V3[] => { const s = new Sink(), out: V3[] = []; draw(s); for (let i = 0; i < s.n; i += 10) out.push([s.data[i]! + o[0], s.data[i + 1]! + o[1], s.data[i + 2]! + o[2]]); return out }

it('there is rock before the land wherever it ends, in the gap too', () => {
  const rock = puts.filter(({ prop }) => prop.id.startsWith('cliff.upper')).flatMap(({ prop, at }) => corners(prop.draw, at))
  // Seen from above, a degree at a time: where the land is five metres down a column of rock stands a little farther out.
  const near = (x: number, z: number): boolean => rock.some(([a, , c]) => (a - x) ** 2 + (c - z) ** 2 < 3.2 ** 2)
  const bare: string[] = []
  for (let a = -40; a < 200; a += 2) { const c = Math.cos((a * Math.PI) / 180), n = Math.sin((a * Math.PI) / 180); let r = 300; while (!(land(c * r, n * r) > 15)) r -= 0.25; if (!near(c * r, n * r)) bare.push(`${a}`) }
  for (const z of [250, 256, 262]) for (const x of [11, 29]) if (!near(x, z)) bare.push(`gap ${x},${z}`)
  expect(bare).toEqual([])
})

it('no corner of it is behind the land, where one would see that and not the rock', () => {
  const behind = puts.filter(({ prop }) => !prop.id.startsWith('cliff.roots')).flatMap(({ prop, at }) => corners(prop.draw, at)).filter(([x, y, z]) => { const h = land(x, z); return y < 17 && y > -20 && h === h && h > y + 1.5 })
  expect(behind).toEqual([])
})

// (The ball round a shape with one corner that is no number is none either: then all of it is drawn everywhere, at its finest.)
it('every corner of it is somewhere, in every shape in which it is drawn', () => {
  const nowhere = puts.flatMap(({ prop, at }) => [prop.draw, prop.between?.draw, prop.far].flatMap((draw) => (draw ? corners(draw, at) : []))).filter((p) => !p.every(Number.isFinite))
  expect(nowhere).toEqual([])
})
