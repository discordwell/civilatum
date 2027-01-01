import { expect, test } from 'vitest'
import { box, dot, FLOATS, Sink, sub, turned, unit, type V3 } from '../../deadwatch/ending/mesh'
import { hero } from '../hero'
import { cheeseOf, framesOf } from '../hero/bones'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, step } from '../ride/engine'
import { eyeOf } from '../ride/eye'
import { park } from '../ride/park'
import type { Eye, Input, State } from '../types'
import { NEAR, viewOf } from './eye'
import { begins, seenOf, strips, thins, type Strip } from './strip'

const SHAPE = 1.6
const w = buildNow({ ...park, id: 'small', half: 60, sea: null, level: { grass: () => 0 }, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], start: { at: [0, 0, 0], yaw: 0 } })
interface Moment { s: State; e: Eye; drawn: Sink; parts: Strip[] }
/** A ride with these keys, every fourth tick of it. */
function* ride(ticks: number, keys: (tick: number) => Input): Generator<Moment> {
  const s = create(w, { seed: 1, ride: 'wheel' })
  for (let t = 1; t <= ticks; t++) {
    step(w, s, keys(t))
    if (t % 4) continue
    const e = eyeOf(w, s, SHAPE), drawn = new Sink()
    hero(drawn, s, w, lens(e, 1600, 1000))
    const parts = strips(e, seenOf(s, drawn), SHAPE)
    if (parts) yield { s, e, drawn, parts }
  }
}
/** Where a point is, from the middle of the picture in halves of its height. */
const at = (e: Eye, p: V3): [x: number, y: number, far: number] => { const v = viewOf(e, SHAPE), d = sub(p, e.at), far = dot(d, v.ahead); return [dot(d, v.right) / far / v.high, dot(d, v.up) / far / v.high, far] }
const leans = (t: number): Input => ({ drive: 1, lean: t > 90 ? 1 : 0 }), jumps = (t: number): Input => ({ drive: 1, jump: t % 90 > 60 })

// In the yard of the alp he tipped over behind a wall, and the edge of the place that was free before him went right through his face (2027-01-01): that place stood upright over his cheese, and he was beside it.
test('he is free from his ears to his soles, also as he tips over, falls and jumps', () => {
  let falls = 0
  for (const keys of [leans, jumps]) for (const { s, e, drawn, parts } of ride(560, keys)) {
    const bones = framesOf(drawn)!, { free } = parts.at(-1)!
    // Head, ears, chest and soles; his helmet may fly off. And his cheese, as long as he is beside it.
    const his = [0, 2, 3, 4, 7, 8].map((i) => bones[i]!.o), cheese = cheeseOf(drawn)!.o
    if (!s.fall) his.push(cheese)
    falls += +!!s.fall
    for (const p of his) expect(thins(free!, ...(at(e, p).slice(0, 2) as [number, number]))).toBe(0)
  }
  expect(falls).toBeGreaterThan(3)
})

// A boulder before him had a hole in it with four corners and edges as sharp as those of a cardboard box (2027-01-01).
test('what stands before him has no edge where it makes way: it is all there again before that part of the picture ends, and comes back bit by bit', () => {
  let [least, step] = [1, 0]
  for (const { parts } of ride(200, leans)) for (const { free, left, right, low, top } of parts.slice(1)) for (let i = 0; i <= 20; i++) {
    const [x, y] = [left + ((right - left) * i) / 20, low + ((top - low) * i) / 20]
    for (const [inside, px, py] of [[left > -1, left, y], [right < 1, right, y], [low > -1, x, low], [top < 1, x, top]] as const) if (inside) least = Math.min(least, thins(free!, px * SHAPE, py))
    // From one two-hundredth of the picture's height to the next.
    for (let n = -160; n < 160; n++) step = Math.max(step, Math.abs(thins(free!, n / 100, y) - thins(free!, (n + 1) / 100, y)))
  }
  expect(least).toBeGreaterThan(0.999)
  expect(step).toBeLessThan(0.15)
})

// In the game all that moves is drawn before him into the same sink: where he begins was counted wrong, nobody found his bones, and the free place was a ball over his cheese, beside him as soon as he leant (2027-01-01).
test('he is found behind all that is drawn before him', () => {
  for (const { s, drawn } of ride(160, leans)) {
    const all = new Sink()
    for (let i = 0; i < 3; i++) box(all, turned([i * 3, 0, 9], 0), [1, 1, 1], [1, 1, 1])
    const hero = all.n / FLOATS
    all.data = Float32Array.from([...all.data.subarray(0, all.n), ...drawn.data.subarray(0, drawn.n)])
    all.n += drawn.n
    expect(seenOf(s, all, hero)).toEqual(seenOf(s, drawn))
    expect(seenOf(s, drawn).balls.length).toBeGreaterThan(5)
  }
})

// He tipped head first over the rail of the bridge, and as his head hung lower than his soles the rail before his face was taken for a floor and stayed (2027-01-01).
test('nothing that is as high as his head is a floor, also where he hangs lower than he rolls', () => {
  const [{ s, drawn }] = [...ride(8, () => ({}))] as [Moment], over: State = { ...s, ride: { ...s.ride, at: [s.ride.at[0], s.ride.at[1] + 4, s.ride.at[2]] } as State['ride'] }
  expect(seenOf(over, drawn).floor).toBeLessThan(framesOf(drawn)![0]!.o[1] - 0.4)
  expect(seenOf(s, drawn).floor).toBe(s.ride.at[1])
})

test('the floor he rolls on is whole up to the lens', () => {
  let least = 1
  for (const { s, e, parts } of ride(90, () => ({ drive: 1 }))) {
    const { free, near } = parts.at(-1)!
    for (let back = 0; back < 12; back += 0.25) for (const side of [-1, 0, 1]) {
      const d = unit([e.at[0] - s.ride.at[0], 0, e.at[2] - s.ride.at[2]]), p: V3 = [s.ride.at[0] + d[0] * back - d[2] * side, s.ride.at[1], s.ride.at[2] + d[2] * back + d[0] * side], [x, y, far] = at(e, p)
      if (far < near && far > NEAR && y > -1) least = Math.min(least, thins(free!, x, y, p[1]))
    }
  }
  expect(least).toBe(1)
})

test('what begins farther off, or ends before him, is as far away as in the whole picture', () => {
  const view = viewOf({ at: [0, 3, 0], aim: [10, 2, 1], up: [0, 1, 0], wide: 0.9 }, SHAPE)
  const deep = (vp: Float32Array, far: number, [a, b]: readonly [number, number] = [0, 1]): number => {
    const p = [0, 1, 2].map((k) => view.at[k]! + view.ahead[k]! * far), row = (r: number) => vp[r]! * p[0]! + vp[4 + r]! * p[1]! + vp[8 + r]! * p[2]! + vp[12 + r]!
    return a + ((row(2) / row(3) + 1) / 2) * (b - a)
  }
  for (const [near, until] of [[2, Infinity], [1.5, 4], [NEAR, 6]] as const) {
    const part = begins(view, near, until)
    for (const far of [near, (near + Math.min(until, 30)) / 2, Math.min(until, 200)]) expect(deep(part.vp, far, [part.from, part.to])).toBeCloseTo(deep(view.vp, far), 5)
  }
})

// Old snow rises towards the lens beside the path: the corner of it that was higher than where he stood had been left out, and through the hole one saw black earth (2027-01-01).
test('the floor under the lens is whole down to the foot of the picture, also where it is higher than the one he is on', () => {
  let n = 0
  for (const { e, s, drawn } of ride(120, leans)) for (const under of [0.3, 0.8, 1.6]) {
    const open = { ...e, open: 1 }, v = viewOf(open, SHAPE), falls = -v.ahead[1] + v.high * v.up[1]
    if (falls <= 0.05) continue
    // So far ahead the lowest line of the picture meets that floor.
    for (const { near, free } of strips(open, seenOf(s, drawn), SHAPE, e.at[1] - under)!.filter((p) => !p.free || p.free.w > 10)) { n++; expect(near - (free ? 0 : 0.001)).toBeLessThanOrEqual(Math.max(NEAR, under / falls)) }
  }
  expect(n).toBeGreaterThan(20)
})
