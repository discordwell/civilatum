import { expect, it, vi } from 'vitest'
import { newWheel } from '../../ride/state'
import { standsOn } from '../../hero/rolls'
import type { State, Wheel } from '../../types'
import type { GL } from '../gpu'
import { alpAir, ALP, FLOATS } from './block'

const EAGLE = [41, 42, 43, 44] as const
vi.mock('../../alp/places/rocks/eagle', () => ({ eagleAt: () => EAGLE }))

/** Where each name of the block begins, in floats, as the card reads it: all of it is made of vec4. */
function places(): Record<string, number> {
  const out: Record<string, number> = {}
  let at = 0
  for (const [, name, many] of ALP.slice(0, ALP.indexOf('};')).matchAll(/vec4 (\w+)(?:\[(\d+)\])?;/g)) { out[name!] = at; at += 4 * Number(many ?? 1) }
  return { ...out, all: at }
}

// The third lantern had been written over by the shadow of the eagle when both had been put into the block on one evening, each at the place that was free before the other came (2027-01-01).
it('what the block holds lies where its name says', () => {
  let sent = new Float32Array()
  const gl = { UNIFORM_BUFFER: 1, DYNAMIC_DRAW: 2, getExtension: () => ({}), createBuffer: () => ({}), bindBuffer() {}, bufferData() {}, bindBufferBase() {}, bufferSubData: (_: number, __: number, d: Float32Array) => { sent = d.slice() } } as unknown as GL
  const s = { ride: newWheel({ at: [5, 6, 7], yaw: 0.3 }), fall: null, cast: {} } as unknown as State, air = alpAir(gl), at = places()
  air.stands(s)
  air.lamps(0.95, [{ at: [1, 2, 3], much: 0.9 }, { at: [4, 5, 6], much: 0.8, tin: { turn: 0.4, over: 1, under: 2 } }], [], [])
  air.own(0.95, [0, 30, 0], [5, 6, 7], [])
  air.back(0.5, [11, 12, 13])
  air.set(0.95, 10, [0, 30, 0], 1, [0.25, 0.125])
  const has = (name: string, many = 4): number[] => [...sent.slice(at[name]!, at[name]! + many)].map((v) => Math.round(v * 1e3) / 1e3)
  const { at: [x, , z], long } = standsOn(s, s.ride as Wheel)
  expect(at.all).toBe(FLOATS)
  expect(has('alpLamps', 16)).toEqual([1, 2, 3, 0.9, -9, 0.05, 0, 1e4, 4, 5, 6, 0.8, 0.4, 1, 2, 0])
  expect(has('alpNight', 1)).toEqual([1])
  expect(has('alpOwn')[3]).toBe(1)
  expect(has('alpStands')).toEqual([x, z, long, 1].map((v) => Math.round(v * 1e3) / 1e3))
  expect(has('alpEagle')).toEqual([...EAGLE])
  expect(has('alpBack')).toEqual([0.5, 11, 12, 13])
  expect(has('alpSize', 2)).toEqual([0.25, 0.125])
})
