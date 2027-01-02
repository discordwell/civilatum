import { expect, it } from 'vitest'
import { FLOATS } from '../../../../deadwatch/ending/mesh'
import { unpacked } from '../../../land/blocks'
import { buildNow } from '../../../land/build'
import { PACKED } from '../../../draw/gpu'
import { leaned } from '../../../draw/still'
import { create, step } from '../../../ride'
import { putBack } from '../../../ride/safe'
import type { State, Wheel } from '../../../types'
import { alp } from '../../map'
import { ALP } from '../../stuff'
import { KIN, type MarmotsMe } from './marmots'
import { PATH, ROOF } from './plan'

const w = buildNow(alp), begins = (spot: string | { at: readonly [number, number, number]; yaw: number }): State & { ride: Wheel } => create(w, { ride: 'wheel', seed: 1, at: typeof spot === 'string' ? w.spots[spot]! : spot }) as State & { ride: Wheel }

it('takes the snow off again with the cheese as large as it was, also for whoever is put back with snow on it', () => {
  const s = begins({ at: [93.8, w.solid.under(93.8, 107, -275.6)!.y, -275.6], yaw: 0.66 }) // twelve metres before the snow
  for (let i = 0; i < 60 * 20 && !((s.ride.snow ?? 0) > 0.4); i++) step(w, s, { drive: 1 })
  expect(s.ride.radius).toBeCloseTo(1 + s.ride.snow!, 5)
  // (He had kept it: three times put back, and it was two and a half metres for good.)
  putBack(w, s)
  for (let i = 0; i < 60; i++) step(w, s, {})
  expect(s.ride.radius).toBeCloseTo(1 + (s.ride.snow ?? 0), 5)
  expect(s.ride.radius).toBeLessThan(1.1)
})

it('lets nobody in under the snow at the ends of the roof of ice', () => {
  // (What one stands on there has the snow on it already: asked for the snow over that, he was under it where he rode on top.)
  const over = (x: number, y: number, z: number): number => (w.solid.under(x, 400, z)?.y ?? y) - y
  for (const at of [20, 24, 68, 72]) for (const turn of [0.6, 1, 1.5]) for (const back of [0, Math.PI]) {
    const { x, z, way } = PATH.at(at), s = begins({ at: [x, w.solid.under(x, 107, z)!.y, z], yaw: Math.atan2(-way[1], way[0]) + back + (back ? -turn : turn) })
    let under = 0
    for (let i = 0; i < 60 * 8; i++) {
      step(w, s, { drive: 1 })
      const [px, py, pz] = s.ride.at, p = PATH.near(px, pz)
      if (p.aside < -9.5 && over(px, py, pz) > 2) under++
    }
    expect(under, `${at} m along, turned by ${turn}`).toBeLessThan(40)
  }
})

it('has a roof of ice that looks down over his head and up into the sun', () => {
  // (It had been inside out: nobody saw why its top never had any sun, and the look into it ran the wrong way. And where the face of an end ran out to nothing it had corners that were nowhere.)
  const looks = { down: 0, up: 0, wrong: 0, nowhere: 0 }
  for (const b of w.blocks) {
    const d = unpacked(b)
    for (let i = 0; i < d.length; i += FLOATS) {
      if (d[i + 9] !== ALP.snow) continue
      const { s, aside } = PATH.near(d[i]!, d[i + 2]!)
      if (Number.isNaN(s)) looks.nowhere++
      if (!(s > ROOF.from + 4 && s < ROOF.to - 4 && Math.abs(aside) < 2)) continue
      const { x, z } = PATH.at(s), top = d[i + 1]! - w.solid.under(x, 107, z)!.y > 9.4, up = d[i + 4]!
      if (top ? up > 0.5 : up < 0) looks[top ? 'up' : 'down']++
      else looks.wrong++
    }
  }
  expect(looks).toMatchObject({ wrong: 0, nowhere: 0 })
  expect(Math.min(looks.down, looks.up)).toBeGreaterThan(500)
})

// On weak machines black pieces stood in the white of it: each of its tiles had been made leaner by itself, and where two of them meet they had gone apart (two art directors, 2027-01-01).
it('has no hole in it on a weaker machine', () => {
  const tiles = w.blocks.map((b) => b.packed).filter((p) => { for (let i = 19; i < p.length; i += PACKED * 3) if (p[i] === ALP.snow) return true; return false })
  /** Metres of edges of the snow that only one triangle has. */
  const open = (all: readonly Uint8Array[]): number => {
    const edges = new Map<string, number>()
    for (const p of all) {
      const at = new Float32Array(p.buffer, p.byteOffset, p.byteLength / 4), corner = (i: number): string => [0, 1, 2].map((a) => Math.round(at[(i * PACKED) / 4 + a]! * 50)).join()
      for (let t = 0; t < p.length / PACKED; t += 3) if (p[t * PACKED + 19] === ALP.snow) for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) { const [a, b] = [corner(t + i), corner(t + j)], k = a < b ? `${a}|${b}` : `${b}|${a}`; if (a !== b) edges.set(k, (edges.get(k) ?? 0) + 1) }
    }
    let metres = 0
    for (const [k, n] of edges) if (n === 1) { const [a, b] = k.split('|').map((c) => c.split(',').map(Number)) as [number[], number[]]; metres += Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) / 50 }
    return metres
  }
  const whole = open(tiles)
  expect(tiles.length).toBeGreaterThan(20)
  for (const grain of [0.3, 0.8]) expect(open(tiles.map((p) => leaned(p, grain, 1, true) ?? p)), `corners ${grain} m apart are one`).toBeLessThan(whole * 1.02)
})

// Seven of them had stood in a row, all alike, until he was there (an art director, 2027-01-01). Who notices when hangs on how near he is, on the whistle and on the sledge, and no picture shows that it is wrong.
it('the marmots notice him one after the other, and only the one who digs goes before the whistle', () => {
  const s = begins({ at: [68, w.solid.under(68, 400, -233)!.y, -233], yaw: 2 }), me = (): MarmotsMe => s.cast['rocks.marmots'] as MarmotsMe, saw = new Set<number>(), digs = KIN.findIndex((k) => k.does === 'digs')
  for (let i = 0; i < 60 * 12 && !(me()?.sang > 0); i++) { step(w, s, { drive: 1 }); me().saw.forEach((t) => t && saw.add(t)) }
  const turns = [...saw].sort((a, b) => a - b)
  expect(turns.length).toBe(5)
  for (let i = 1; i < 5; i++) expect(turns[i]! - turns[i - 1]!).toBe(18)
  expect(me().up.map((u, i) => (u > 0.9 ? i : -1)).filter((i) => i >= 0)).toEqual([0, 1, 2, 3, 4].filter((i) => i !== digs))
})
