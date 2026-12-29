import { describe, expect, it } from 'vitest'
import { box, turned } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { heightAt } from '../solid'
import type { MapDef, State, V3, Wheel } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { COURSE, LEAPS, park } from './park'
import { person } from './people'

// What the stream relies on: a run is its seed and its keys, it can be put away and taken out again at any tick, and who
// lets go of the keys is safe.

const w = buildNow(park)
const route = { points: COURSE, leaps: LEAPS, loop: true }

/** A shore that turns into a steep bank, and a board from the top of it down over the shore: it closes in on whoever rolls in under it. */
const shore: MapDef = {
  ...park, id: 'shore', half: 30, sea: null, waters: [], roads: [], build: undefined,
  land: (_x, z) => Math.max(0, Math.min(1, z * 0.45), Math.min(5, 1 + (z - 2.2) * 1.8)),
  paint: () => ({ floor: 'sand' }),
  places: [{
    id: 'board', file: 'board', x: 0, z: 0, rx: 30, rz: 30,
    build: (site) => site.draw((s) => box(s, turned([0, 2.3, 0], Math.PI / 2 + 0.3, 0, -0.14), [6, 0.1, 1.2], [1, 1, 1]), { solid: true, floor: 'wood' }),
  }],
}

describe('the ride', () => {
  it('goes on the same after it was saved: in a fall, in the air, on a rail, in the water', () => {
    const seen = new Set<string>()
    for (const [spot, ticks] of [['park.kerbs', 6000], ['park.loop', 400], ['park.pond', 900]] as const) {
      const start = (): State => create(w, { seed: 3, ride: 'wheel', at: w.spots[spot]! })
      let [one, other] = [start(), start()]
      const [a, b] = [person('beginner', 3, route), person('beginner', 3, route)]
      for (let i = 0; i < ticks; i++) {
        step(w, one, spot === 'park.kerbs' ? a(one) : { drive: 1, lean: i > 150 && spot === 'park.pond' ? 1 : 0 })
        if (i % 7 === 0) other = JSON.parse(JSON.stringify(other)) as State
        step(w, other, spot === 'park.kerbs' ? b(other) : { drive: 1, lean: i > 150 && spot === 'park.pond' ? 1 : 0 })
        const r = one.ride as Wheel
        if (one.fall) seen.add('fall')
        if (r.air) seen.add('air')
        if (one.rail) seen.add('rail')
        if (r.wet) seen.add('water')
        if (i % 200 === 0) expect(JSON.parse(JSON.stringify(other))).toEqual(JSON.parse(JSON.stringify(one)))
      }
    }
    expect([...seen].sort()).toEqual(['air', 'fall', 'rail', 'water'])
  })
  it('never lets anybody fall who has let go of the keys, wherever he stands in the park', () => {
    for (const [name, at] of Object.entries(w.spots)) for (let seed = 1; seed <= 3; seed++) {
      const s = create(w, { seed, ride: 'wheel', at })
      for (let i = 0; i < 1200; i++) step(w, s, {})
      expect(s.moments.filter((m) => m.kind === 'fall'), `${name}, seed ${seed}`).toEqual([])
    }
  })
  it('sets whoever goes over the edge of the world down on it again, whatever he holds', () => {
    for (const [x, z, yaw] of [[-150, 0, Math.PI], [150, 0, 0], [0, 150, -Math.PI / 2]] as const) for (const lean of [0, 1]) {
      const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, 0, z], yaw } })
      let [over, down] = [0, 0]
      for (let i = 0; i < 60 * 60 && !down; i++) {
        // Straight out until he falls, and then W, or W and D, for good.
        step(w, s, { drive: 1, lean: over ? lean : 0 })
        if (s.held) over ||= s.tick
        else if (over) down = s.tick - over
      }
      expect(down, `from ${x}, ${z}, holding ${lean ? 'W and D' : 'W'}`).toBeGreaterThan(0)
      expect(down).toBeLessThan(60 * 10)
    }
  })
  it('pushes nobody through a bank, whatever is over his head', () => {
    const w = buildNow(shore)
    for (let k = 0; k < 20; k++) {
      // From both sides along the water, and then up the shore.
      const side = k % 2 ? 1 : -1
      const [x, z] = [side * 6, (k % 10) * 0.5 - 3]
      const s = create(w, { seed: k, ride: 'wheel', at: { at: [x, heightAt(w.land, x, z), z], yaw: k % 2 ? Math.PI : 0 } })
      for (let i = 0; i < 400; i++) {
        step(w, s, { drive: 1, lean: s.ride.at[2] < 3 ? -side * (k % 3) * 0.5 : 0 })
        const { at } = s.ride
        expect(heightAt(w.land, at[0], at[2]) - at[1], `rider ${k}, tick ${i}: so far under the land`).toBeLessThan(0.7)
      }
    }
  })
  it('jumps off the log he swims on', () => {
    const s = create(w, { seed: 1, ride: 'wheel', at: w.spots['park.pond']! })
    for (let i = 0; i < 900 && (s.ride as Wheel).wet < 0.95; i++) step(w, s, { drive: 1 })
    const from = s.ride.at[1]
    let top = from
    for (let i = 0; i < 80; i++) {
      step(w, s, { drive: 1, jump: i < 30 })
      top = Math.max(top, s.ride.at[1])
    }
    expect((s.ride as Wheel).wet).toBeGreaterThan(0)
    expect(top - from).toBeGreaterThan(0.6)
  })
  // One long run of somebody who falls a lot, for three things that must never be seen in it.
  it('takes nobody through a wall when he falls, lifts the cheese before he is on it, and never leaves a wall before the eye', () => {
    let [falls, heaves, hid] = [0, 0, 0]
    for (let seed = 1; seed <= 6; seed++) {
      const s = create(w, { seed, ride: 'wheel', at: w.spots['park.kerbs']! })
      const who = person('beginner', seed, route)
      let last: V3 | null = null
      for (let i = 0; i < 3600; i++) {
        const before = s.fall
        const lay = before && { on: before.on, y: before.thing.at[1], wet: before.wet }
        step(w, s, who(s))
        if (lay && !s.fall && !lay.wet) {
          heaves++
          expect(lay.y - s.ride.at[1], `seed ${seed}, tick ${s.tick}: it stands when he is on it`).toBeGreaterThan(0.9)
        }
        const him = s.fall && !s.held ? s.fall.him.at : null
        if (him && !last) falls++
        const wall = him && last && w.solid.ray(last, him)
        expect(wall && Math.abs(wall.n[1]) < 0.5 ? wall.at : null, `seed ${seed}, tick ${s.tick}`).toBeNull()
        last = him
        const { at } = eyeOf(w, s)
        const heart: V3 = him ?? [s.ride.at[0], s.ride.at[1] + 2, s.ride.at[2]]
        // Somebody the eye cannot see from three sides at once stands behind something wide.
        const [dx, dz] = [heart[2] - at[2], at[0] - heart[0]]
        const wide = 1.5 / (Math.hypot(dx, dz) || 1)
        hid = !s.held && [-1, 0, 1].every((k) => w.solid.ray(at, [heart[0] + dx * wide * k, heart[1] + 0.3, heart[2] + dz * wide * k])) ? hid + 1 : 0
        expect(hid, `seed ${seed}, tick ${s.tick}: ticks behind a wall`).toBeLessThan(24)
      }
    }
    expect(falls).toBeGreaterThan(5)
    expect(heaves).toBeGreaterThan(5)
  })
})
