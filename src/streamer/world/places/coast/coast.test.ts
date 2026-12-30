import { expect, it } from 'vitest'
import { Sink } from '../../../deadwatch/ending/mesh'
import { found, lengthOf } from '../../cast/craft/flesh'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { heightAt } from '../../solid'
import type { State, V3 } from '../../types'
import { flockOf } from './flock'
import { nearby, twins } from './mice'
import { ON } from './plan'
import { down, posts } from './row'

const island = MAPS.island!
const w = buildNow({ ...island, places: island.places.filter((p) => p.id === 'coast' || !p.rx) })
const land = (x: number, z: number): number => heightAt(w.land, x, z)
const put = (x: number, z: number, yaw: number, seed = 1): State => create(w, { seed, ride: 'wheel', at: { at: [x, land(x, z) + 0.2, z], yaw } })

// He was looked for in the row by how far along his way he was: in the bend by the water that is nine birds off, and he rolled through it.
it('the row falls wherever he rolls across it, from either side', () => {
  const through: string[] = []
  for (const [i, { at, yaw, s: along }] of posts({ land }).entries()) for (const side of [1, -1]) {
    if (i % 3 || along > ON.foot - 4) continue
    const go = yaw + (side * Math.PI) / 2
    const s = put(at[0] - Math.cos(go) * 3.5, at[2] + Math.sin(go) * 3.5, go)
    for (let t = 0; t < 150 && !flockOf(s)?.row.runs.length; t++) step(w, s, { drive: 1 })
    if (!flockOf(s)?.row.runs.length) through.push(`${i} ${side}`)
  }
  expect(through).toEqual([])
})

// Between two planks of the ramp his helmet was caught, for up to nine seconds, and then he was dropped from the sky.
it('nobody is caught under the foot of the pier who comes along the water with an unsteady hand', () => {
  for (const [z, seed] of [[-260, 7], [-261, 10], [-262, 9]] as const) {
    const s = put(16, z, Math.PI, seed)
    let longest = 0
    for (let t = 0; t < 600; t++) {
      step(w, s, { drive: 1, lean: Math.sin(t * 0.021 + seed) > -0.3 ? Math.sign(Math.sin(t * 0.05 + seed * 1.7)) : 0 })
      if (s.ride.kind === 'wheel' && s.ride.at[1] > -0.6) longest = Math.max(longest, s.ride.stuck)
    }
    expect(longest).toBeLessThan(150)
    expect(s.lost).toBeUndefined()
  }
})

// Two bugs of the third check (2026-12-29). He touched the bird right before the front, and all that lay stood up again and stayed so;
// and the doors and ladders of the third row stood where they had first been drawn, upright among the birds that fell.
it('what lies in the row lies, until all of it gets up', () => {
  for (const seed of [1, 2, 3, 4]) {
    const s = create(w, { seed, ride: 'wheel', at: w.spots['coast.gate']! })
    const lies = new Set<number>()
    for (let t = 0; t < 60 * 40; t++) {
      step(w, s, { drive: 1 })
      const row = flockOf(s)?.row
      if (!row || row.up) break
      for (const i of lies) expect(down(row, i), `bird ${i}, seed ${seed}, tick ${t}`).toBe(true)
      for (let i = 0; i < 272; i++) if (down(row, i)) lies.add(i)
    }
    expect(lies.size).toBeGreaterThan(20)
  }
})

// There is room for so many who look back. The first in the list got it, and the one right beside his wheel was the crudest of all; and whoever had just come near was missing for a few ticks.
it('of the mice the nearest to him are drawn from near, and nobody is missing or there twice', () => {
  const at = Array.from({ length: 100 }, (_, i) => (i === 80 ? [2, 0, 0] : [15, 0, i * 0.05])), n = at.length, me = {}, s = put(0, -222, 0)
  const picture = (him: V3): { drawn: number[]; left: number } => {
    const sink = new Sink(), trunks = Float32Array.from(at.flatMap((o) => [...o, 1, 0, 0, 0, 1, 0, 0, 0, 1]))
    twins(sink, me, s)
    const drawn: number[] = []
    for (let i = 0; i < sink.n;) {
      const f = found(sink.data, i)!
      drawn.push(Math.round(f.bones[3]!))
      i += lengthOf(f.it)
    }
    return { drawn, left: nearby(me, trunks, trunks.slice(), n, him) }
  }
  expect(picture([0, 0, 0])).toEqual({ drawn: [], left: n })
  for (const him of [[0, 0, 0], [0, 0, 0], [-300, 0, 0], [0, 0, 0]] as const) {
    const { drawn, left } = picture(him)
    expect(drawn.length + left).toBe(n)
  }
  expect(picture([0, 0, 0]).drawn).toContain(2)
})

// They listened only round the middle of the beach (2026-12-30): whoever squeaked where one comes onto it, before the first of the row, or at the end of the pier was looked at by nobody.
it('all heads turn wherever on the beach he squeaks', () => {
  for (const spot of ['coast.row', 'coast.boats', 'coast.giant']) {
    const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[spot]! })
    for (let t = 0; t < 30; t++) step(w, s, {})
    const quiet = flockOf(s)!.from
    for (let t = 0; t < 3; t++) step(w, s, { squeak: true })
    expect(flockOf(s)!.from, spot).toBeGreaterThan(quiet)
  }
})
