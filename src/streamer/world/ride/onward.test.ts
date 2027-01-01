import { expect, it, vi } from 'vitest'
import { edge } from '../alp/height'
import { game } from '../games/alp'
import { buildNow } from '../land/build'
import { heightAt } from '../solid'
import type { Input, State, V3, Wheel } from '../types'
import { create, step } from './index'
import { wrap } from './tuning'

const w = buildNow(game.map)
vi.setConfig({ testTimeout: 60_000 })
type Ride = State & { ride: Wheel }
const begins = (x: number, z: number, yaw: number, y = heightAt(w.land, x, z)): Ride => create(w, { seed: 1, ride: 'wheel', at: { at: [x, y, z], yaw } }) as Ride
const goes = (s: Ride, i: Input, ticks: number, each: () => void = () => {}): void => { for (let t = 0; t < ticks; t++) { step(w, s, i); each() } }
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
/** Straight at the edge below the yard, over open meadow. */
const OUT = [17, 196, -Math.PI / 2] as const

// A stranger with the link, 2027-01-01: "W held, and he stands still before the edge for forty seconds."
it('with W held he stops before the edge, looks down, and rides on along it', () => {
  const s = begins(...OUT), said = new Set<string>()
  let [near, turned] = [Infinity, 0]
  goes(s, { drive: 1 }, 60 * 12, () => { near = Math.min(near, edge(s.ride.at[0], s.ride.at[2])); for (const m of s.moments) said.add(m.kind) })
  expect(said).toContain('peers')
  expect(near).toBeGreaterThan(0)
  const at = s.ride.at
  goes(s, { drive: 1 }, 120, () => { turned = Math.max(turned, Math.abs(wrap(s.ride.yaw - OUT[2]))) })
  expect(flat(s.ride.at, at)).toBeGreaterThan(4)
  expect(s.ride.at[1]).toBeGreaterThan(8)
})
it('whoever steers over the edge, or jumps, goes over it', () => {
  // To one side and to the other, as somebody does who means to go there.
  for (const how of [(t: number): Input => ({ drive: 1, lean: Math.floor(t / 10) % 2 ? 0.4 : -0.4 }), (): Input => ({ drive: 1, jump: true })]) {
    const s = begins(...OUT)
    let low = Infinity
    for (let t = 0; t < 60 * 8; t++) { step(w, s, how(t)); low = Math.min(low, s.ride.at[1], s.fall?.him.at[1] ?? Infinity) }
    expect(low).toBeLessThan(0)
  }
})
// The same one: "I am stuck on the post beside it, hold W, and he turns round by himself and rides away from it."
it('held against a fence he slides along it and never turns back', () => {
  // The hens' wire, from the path, a little aslant.
  const yaw = 1.9, s = begins(-152, 158, yaw), from = s.ride.at
  let most = 0
  goes(s, { drive: 1 }, 60 * 6, () => { most = Math.max(most, Math.abs(wrap(s.ride.yaw - yaw))) })
  expect(most).toBeLessThan(1.85)
  expect(flat(s.ride.at, from)).toBeGreaterThan(14)
})
it('S stops him from full speed within a second and a half, and holds him on a roof', () => {
  const s = begins(-60, -150, 1)
  s.ride.v = 8.4
  goes(s, { drive: -1 }, 90)
  expect(s.ride.v).toBeLessThan(0.3)
  const o = w.spots['hut.ridge']!.at, x = o[0] - 5, z = o[2] + 22, on = begins(x, z, 0.4, w.solid.under(x, o[1] + 1, z)!.y), at = on.ride.at
  // Nor is he taken for stuck there, after four and a half seconds, and set back (ride/safe.ts; an agent, 2027-01-01).
  goes(on, { drive: -1 }, 60 * 9)
  expect(flat(on.ride.at, at)).toBeLessThan(0.3)
})
// The same agent: with W held he was safe there, and letting go was the sure way down.
it('whoever lets go of everything before the edge stands there too', () => {
  const s = begins(...OUT)
  let near = Infinity
  Object.assign(s.ride, { at: begins(17, 205, 0).ride.at, yaw: OUT[2], v: 7 })
  goes(s, {}, 60 * 12, () => { near = Math.min(near, edge(s.ride.at[0], s.ride.at[2])) })
  expect(near).toBeGreaterThan(0)
  expect(s.fall).toBeFalsy()
})
// And everybody who had rung the bell on the hives stood for good on the lid of the next one.
it('with W held he comes down from the hives after their bell', () => {
  const s = begins(-182.09, 19.36, 5.296, 36.24), rules = (s.game = game.begin(s, w, 0, undefined)) as never
  let [rang, off] = [0, 0]
  for (let t = 1; t < 60 * 60 && !off; t++) {
    const i = game.input!(rules, s, w, { drive: 1 })
    step(w, s, i)
    game.step(rules, s, w, i)
    if ((rules as { bells: string[] }).bells.includes('hives')) rang ||= t
    if (rang && s.ride.at[1] < 45) off = t
  }
  expect(rang).toBeGreaterThan(0)
  expect((off - rang) / 60).toBeGreaterThan(0)
  expect((off - rang) / 60).toBeLessThan(25)
})
// The same agent: one tap to the side, even away from the edge, and nothing stopped him there any more.
it('a tap away from the edge does not take him over it', () => {
  const s = begins(...OUT)
  let near = Infinity
  for (let t = 0; t < 60 * 20; t++) {
    const e = edge(s.ride.at[0], s.ride.at[2]), x = s.ride.at[0], z = s.ride.at[2], out = Math.atan2(-(edge(x, z - 2) - edge(x, z + 2)), edge(x - 2, z) - edge(x + 2, z))
    step(w, s, { drive: 1, lean: t % 100 < 12 && e < 20 ? -Math.sign(wrap(s.ride.yaw - out)) || 1 : 0 })
    near = Math.min(near, e)
  }
  expect(near).toBeGreaterThan(0)
})
// He had stood before the closed car of the cableway for as long as somebody held W: it stops him, and what stops him he waits for (an agent, 2027-01-01).
it('what does not open he leaves after a while', () => {
  const { at, yaw } = w.spots['rocks.view']!, s = begins(at[0], at[2], yaw)
  goes(s, { drive: 1 }, 60 * 36)
  const there = s.ride.at
  expect(s.ride.v).toBeLessThan(0.3)
  goes(s, { drive: 1 }, 60 * 24)
  expect(flat(s.ride.at, there)).toBeGreaterThan(15)
})
// Between three beams of the trestle the ride by itself went to and fro for two hundred seconds: with W and S in turn nobody took him for stuck (an agent, 2027-01-01).
it('whoever goes to and fro between beams is lifted out, and whoever does so on a meadow is not', () => {
  const s = begins(235.4, 32.3, -1.56, 26.3), from = s.ride.at
  for (let i = 0; i < 24 && s.lost === undefined; i++) goes(s, { drive: i % 3 === 2 ? -1 : 1, lean: [1, -1, 0.4, -0.4][i % 4]! }, 45)
  expect(s.lost !== undefined || flat(s.ride.at, from) > 6).toBe(true)
  const [x, , z] = w.spots['meadow.view']!.at, free = begins(x, z, 0)
  for (let i = 0; i < 20; i++) goes(free, { drive: i % 2 ? -1 : 1 }, 60)
  expect(free.lost).toBeUndefined()
})
