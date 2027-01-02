import { expect, it } from 'vitest'
import { atIn, FLOATS, hex, Sink, stamp, turned, WORLD, type V3 } from '../../../deadwatch/ending/mesh'
import { clouded, kept, uncut } from '../../draw/kept'
import '../figures'
import '../../alp/folk'
import { AT, HOLDS, NUMBERS } from './clay'
import { AFAR, FIGURES, sculpt, show, type Figure } from './figure'
import { fleshed, found, lengthOf } from './flesh'

const standing = (one: Figure) => Object.fromEntries(one.names.map((n) => [n, { ...WORLD, o: one.bones[n]! }]))

it('a figure goes through whatever is done to a sink, and the painter finds it where it was put', () => {
  const [one] = FIGURES, model = new Sink(), sink = new Sink()
  show(model, one, standing(one), { shut: 0.4, gaze: [0.5, -0.25], brow: -1, seed: 3, paints: [hex(0x336699)] })
  // Something plain before it, then stamped small and squashed, kept in a plan and falling through a hole.
  sink.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1], 0)
  const from = sink.n, f = turned([4, 5, -6], 0.7, 0.2, -0.4), k: V3 = [0.5, 0.3, 0.5]
  uncut(sink, () => kept(sink, () => stamp(sink, model, f, k)))
  expect(sink.n - from).toBe(lengthOf(one))
  const it_ = found(sink.data, from)!
  expect([it_.it.id, it_.also]).toEqual([one.id, 150])
  expect(it_.says.slice(0, 4).flat().map((v) => Number(v.toFixed(3)))).toEqual([0.4, 0, 0, 0.5, -0.25, 0, -1, 3, 0, 0.2, 0.4, 0.6])
  const p: V3 = [0.4, 1.3, 0.2], at = atIn(f, [p[0] * k[0], p[1] * k[1], p[2] * k[2]])
  for (let b = 0; b < one.names.length; b++) for (let a = 0; a < 3; a++) {
    const m = it_.bones.subarray(b * 12 + a * 4)
    expect(m[0]! * p[0] + m[1]! * p[1] + m[2]! * p[2] + m[3]!).toBeCloseTo(at[a]!, 4)
  }
})

it('what is made part of the storm that eats the world still says who it is', () => {
  const [one] = FIGURES, sink = new Sink()
  show(sink, one, standing(one))
  for (let i = FLOATS - 1; i < sink.n; i += FLOATS) sink.data[i] = clouded(sink.data[i]!)
  expect(found(sink.data, 0)).toMatchObject({ it: { id: one.id }, also: 150 })
})

it('where nobody looks for figures they are plain triangles, and everything else is as it was', () => {
  const [one] = FIGURES, sink = new Sink()
  sink.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1], 0)
  expect(fleshed(sink)).toBe(sink)
  show(sink, one, standing(one))
  sink.quad([9, 0, 0], [10, 0, 0], [10, 1, 0], [9, 1, 0], [0, 0, 1], [1, 1, 1], 7)
  const out = fleshed(sink, 0)
  expect(out.n / FLOATS).toBe(12 + sculptNow(one, 0).ix.length)
  expect([...out.data.subarray(0, 60)]).toEqual([...sink.data.subarray(0, 60)])
  expect([...out.data.subarray(out.n - 60, out.n)]).toEqual([...sink.data.subarray(sink.n - 60, sink.n)])
  for (let i = FLOATS - 1; i < out.n; i += FLOATS) expect(out.data[i]).toBeGreaterThanOrEqual(0)
})

function sculptNow(one: Figure, level: number) {
  const work = sculpt(one, level)
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}
// The ribbon of a hat came through its brim as a red thorn: the card leaves out a bone that holds a corner by next to nothing, and its share had been missing (an art director, 2027-01-02).
it('no corner of anybody is held by so little that the card would leave that out', () => {
  const less: string[] = []
  for (const one of FIGURES) {
    const { data } = sculptNow(one, 0)
    for (let i = AT.weights; i < data.length; i += NUMBERS) for (const share of [data[i + 1]!, 1 - data[i]! - data[i + 1]!]) if (share > 1e-6 && share <= HOLDS) less.push(one.id)
  }
  expect([...new Set(less)]).toEqual([])
})

it.each(FIGURES.map((f) => [f.id, f] as const))('%s: its nets are whole, and coarser from afar', (_, one) => {
  const nets = [0, 1, 2].map((level) => sculptNow(one, level)), foot = one.bones[one.names[0]!]!
  for (const { data, ix } of nets) {
    // No corner lies far off (one of a car did, 197 m away, as a red line into the sky).
    for (let i = 0; i < data.length; i += NUMBERS) expect(Math.hypot(data[i]! - foot[0], data[i + 1]! - foot[1], data[i + 2]! - foot[2])).toBeLessThan(one.reach * 1.6)
    expect(data.every(Number.isFinite)).toBe(true)
    expect(ix.length).toBeGreaterThan(0)
  }
  expect(nets[0]!.ix.length).toBeLessThan(nets[2]!.ix.length)
})
// The far net of the flamingos went from point to point in jumps, so nothing said which way its tubes ran, and they were as thin as nothing (2026-12-30): from sixty metres on no flamingo of the beach was to be seen, near by none threw a shadow.
it('every net of every figure has a skin, the one for afar too', () => {
  const thin: string[] = []
  for (const it of FIGURES) for (const level of it.afar ? [0, AFAR] : [0]) {
    const work = sculpt(it, level)
    let step = work.next()
    while (!step.done) step = work.next()
    const { data, ix } = step.value, long = data.length / (Math.max(...ix) + 1), at = (i: number): V3 => [data[ix[i]! * long]!, data[ix[i]! * long + 1]!, data[ix[i]! * long + 2]!]
    let skin = 0
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [at(i), at(i + 1), at(i + 2)], u = b.map((v, k) => v - a[k]!), v = c.map((w, k) => w - a[k]!)
      skin += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2
    }
    // A stick as long as it is large and a hundredth as thick has more.
    if (skin < it.reach * it.reach * 0.03) thin.push(`${it.id}, net ${level}: ${skin.toFixed(3)} square metres`)
  }
  expect(thin).toEqual([])
})
