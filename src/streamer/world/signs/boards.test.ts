import { describe, expect, it } from 'vitest'
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { create, step } from '../ride'
import type { LooseKind, Prop, Site } from '../types'
import { board } from './boards'
import { INK } from './hand'
import { USUAL, type BoardKind } from './kinds'
import { title, type TitleKind } from './title'
import { street } from './yard'

// What the places rely on when they set a board down: where it is measured from, and that all of it can be read.

const KINDS = Object.keys(USUAL) as BoardKind[]
/** From the lowest to the highest corner of all that `take` lets through. */
function heights(p: Pick<Prop, 'draw'>, take: (d: Float32Array, i: number) => boolean = () => true): [low: number, high: number] {
  const s = new Sink()
  p.draw(s)
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < s.n; i += FLOATS) if (take(s.data, i)) [low, high] = [Math.min(low, s.data[i + 1]), Math.max(high, s.data[i + 1])]
  return [low, high]
}
const inked = (d: Float32Array, i: number) => INK.every((c, k) => Math.abs(d[i + 6 + k] - c) < 0.01)

describe('a board', () => {
  it.each(KINDS.filter((k) => k !== 'label' && k !== 'roll'))('%s without a foot has its middle at the origin', (kind) => {
    const [low, high] = heights(board('LOW BRIDGE', kind, { post: 0 }))
    expect(Math.abs(low + high)).toBeLessThan((high - low) * 0.16)
  })

  it.each(KINDS)('%s on a foot stands on the ground and keeps its lower edge where it was asked to', (kind) => {
    const b = board('LOW BRIDGE', kind, { post: 2 })
    expect(Math.abs(heights(b)[0])).toBeLessThan(0.1)
    // Of a till roll the black bars are the lowest ink, of the others the words.
    expect(heights(b, inked)[0]).toBeGreaterThan(kind === 'yellow' ? 1.9 : 2)
  })

  it.each(['card', 'wood', 'green', 'yellow', 'red', 'tape', 'note', 'file', 'paper'] as const)('%s keeps its own words free of a scrap below it', (kind) => {
    const alone = heights(board('JURY', kind, { post: 2 }), (d, i) => inked(d, i) && d[i] > 0.01 && d[i] < 0.06)
    const both = new Sink()
    board('JURY', kind, { post: 2, under: 'do not feed' }).draw(both)
    // The scrap hangs before the board: 0.12 m nearer to whoever reads.
    let top = -Infinity
    for (let i = 0; i < both.n; i += FLOATS) if (both.data[i] > 0.115) top = Math.max(top, both.data[i + 1])
    expect(top).toBeLessThan(alone[0] + 0.03)
  })
})

describe('a title', () => {
  const rowsOf = (text: string, kind: TitleKind) => {
    const stood: { k: LooseKind; x: number; y: number }[] = []
    const site = { land: () => 0, loose: (k: LooseKind, x: number, _: number, how: { y: number }) => stood.push({ k, x, y: how.y }), actor() {} } as unknown as Site
    const letters = title(site, text, kind, { x: 0, z: 0, yaw: -Math.PI / 2, wide: 24, tall: 9.4 })
    return { wide: Math.max(...letters.map((l) => Math.abs(l.at[0]) + l.kind.half[2])) * 2, high: Math.max(...letters.map((l) => l.at[1] + l.kind.half[1])), rows: Math.max(...letters.map((l) => l.row)) + 1 }
  }
  it.each(['cheese', 'card', 'dots', 'cones', 'hop', 'cases'] as const)('of %s breaks into rows that fit the room it has', (kind) => {
    const { wide, high, rows } = rowsOf('please do not feed the mouse', kind)
    expect(rows).toBeGreaterThan(1)
    expect(wide).toBeLessThan(26.5)
    expect(high).toBeLessThan(10.2)
  })

  // Of cones there were once more than the pile has room for (ride/pile.ts), and all numbers of the run were none from then on; and the small ones of a
  // long word were drawn up to 25 m only.
  it('of very many cones is seen from where he starts, flies apart when he hits it, and he rolls on', () => {
    const w = buildNow(street({ text: 'please do not feed the mouse because he has had enough cheese', kind: 'cones' }))
    const s = create(w, { ride: 'wheel', seed: 1, at: w.spots.start })
    const cones = w.loose.filter((l) => l.kind.id.startsWith('letter cone') && l.at[2] > w.spots.start.at[2] - 30)
    expect(cones.length).toBeGreaterThan(300)
    expect(cones[0].kind.seen).toBeGreaterThan(60)
    for (let i = 0; i < 480; i++) step(w, s, { drive: 1 })
    expect(s.loose.length).toBeGreaterThan(300)
    expect(s.loose.every((l) => [...l.at, ...l.q, ...l.v].every(Number.isFinite))).toBe(true)
    expect(s.ride.at[2]).toBeLessThan(w.spots.start.at[2] - 40)
  })
  it('goes even where he rolls through the gap between two of its words', () => {
    const w = buildNow(street({ text: 'HAA AAH', kind: 'dots', wide: 80 }))
    const s = create(w, { ride: 'wheel', seed: 1, at: w.spots.start })
    for (let i = 0; i < 300; i++) step(w, s, { drive: 1 })
    expect(s.moments.some((m) => m.kind === 'letter')).toBe(true)
  })
})
