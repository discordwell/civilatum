import { describe, expect, it } from 'vitest'
import { buildNow } from '../land/build'
import { box, turned, WORLD } from '../../deadwatch/ending/mesh'
import { weather } from '../draw/light'
import { islandEye } from '../isle/eyes'
import { find } from '../isle/finds'
import { heightAt } from '../solid'
import type { Actor, Fall, MapDef, Site, State, V3, Wheel } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { narrow } from './narrow'
import { beginFall } from './fall'
import { COURSE, LEAPS, park } from './park'
import { person } from './people'

// What the stream relies on: a run is its seed and its keys, it can be put away and taken out again at any tick, and who
// lets go of the keys is safe.

const w = buildNow(park)
const route = { points: COURSE, leaps: LEAPS, loop: true }

/** 80 m of grass, in the park's air. */
const small = (how: Partial<MapDef>): MapDef =>
  ({ ...park, id: 'small', half: 40, sea: null, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], start: { at: [0, 0, 0], yaw: 0 }, ...how })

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

/** A brick as long as a car, two metres over the ground: lower than he is tall. */
const beam: MapDef = {
  ...small({ id: 'beam' }),
  places: [{ id: 'beam', file: 'beam', x: 0, z: 0, rx: 30, rz: 30, build: (site) => site.draw((s) => box(s, turned([0, 2.5, 0], 0), [1, 0.5, 3.5], [1, 1, 1]), { solid: true, floor: 'rubber' }) }],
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
  it('holds nobody whose head has come up into a beam from below', () => {
    const under = buildNow(beam)
    for (let k = 0; k < 8; k++) {
      const s = create(under, { seed: 1, ride: 'wheel', at: { at: [0.2, 0, 0.4], yaw: (k * Math.PI) / 4 } })
      let out = 0
      for (let i = 0; i < 300 && !out; i++) {
        step(under, s, { drive: 1 })
        if (Math.hypot(s.ride.at[0], s.ride.at[2]) > 6) out = i
      }
      expect(out, `facing ${k * 45} degrees`).toBeGreaterThan(0)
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
  // A toy car on the ring road had met him head on and shoved him before it for as long as he held W (2026-12-31).
  it('goes round whoever drives slowly at him, with W alone', () => {
    const cart: Actor<{ x: number }> = {
      id: 'cart', at: [8, 0, 0], wakes: 90, begin: () => ({ x: 8 }), step(me) { me.x -= 1.6 / 60 }, draw() {},
      body: (me) => [{ shape: 'box', f: { ...WORLD, o: [me.x, 1.2, 0] }, half: [1.6, 1.2, 1.1], floor: 'metal', v: [-1.6, 0, 0] }],
    }
    const field = buildNow(small({ places: [{ id: 'cart', file: 'cart', x: 0, z: 0, rx: 30, rz: 30, build: (site) => site.actor(cart) }] })), s = create(field, { seed: 1, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
    s.saves = 99
    for (let i = 0; i < 240; i++) step(field, s, { drive: 1 })
    // It has driven on, and he is not before it any more.
    expect(Math.abs(s.ride.at[2])).toBeGreaterThan(3)
  })
  // One long run of somebody who falls a lot, for three things that must never be seen in it.
  it('takes nobody through a wall when he falls, lifts the cheese before he is on it, and never leaves a wall before the eye', () => {
    let [falls, heaves, hid] = [0, 0, 0]
    for (let seed = 1; seed <= 10; seed++) {
      const s = create(w, { seed, ride: 'wheel', at: w.spots['park.kerbs']! })
      // Nobody helps this one (ride/flow.ts `gentle`): he is to fall.
      s.saves = 99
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
  // Four walls of cardboard with nothing in them but a sign: on 2026-12-29 whoever tipped over beside one of them was inside.
  it('takes neither him nor the cheese through a wall that somebody has put up, on whichever side of it he falls', () => {
    const wall: Actor = {
      id: 'wall', at: [0, 0, 0], begin: () => null, step: () => {}, draw: () => {},
      body: () => [{ shape: 'box', f: turned([0, 3, 0], 0), half: [0.125, 3, 9], floor: 'card' }],
    }
    const field = buildNow(small({ land: () => 0, build: (site) => site.actor(wall) }))
    for (const kind of ['tip', 'bonk', 'squash'] as const) for (const x of [0.65, 1.1, 2]) for (let yaw = 0; yaw < 6; yaw += 0.5) for (const lean of [-0.9, 0.9]) {
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [x, 0, 0], yaw } })
      step(field, s, {})
      Object.assign(s.ride, { at: [x, 0, 0], v: 7, lean })
      beginFall(field, s, kind)
      const over = (): boolean => Math.min(s.ride.at[0], s.fall?.him.at[0] ?? 1, s.fall?.thing.at[0] ?? 1, s.fall?.show?.at[0] ?? 1) < 0
      let through = over()
      for (let i = 0; i < 400 && s.fall; i++) {
        step(field, s, {})
        through ||= over()
      }
      expect([through, s.fall], `${kind}, ${x} m from it, facing ${yaw}, leaning ${lean}`).toEqual([false, null])
    }
  })
  // The cheese is 2 m high and rolls in under a bridge as low as that; he on top of it stood in the bridge, and so did the eye (2026-12-29).
  it('shows him a cheese that slides on when he falls, through no wall, and is where the rules have it before he is on it', () => {
    const wall: MapDef = {
      ...small({ id: 'wall' }),
      places: [{ id: 'wall', file: 'wall', x: 0, z: 0, rx: 30, rz: 30, build: (site) => site.draw((s) => box(s, turned([4, 1.5, 0], 0), [0.4, 1.5, 12], [1, 1, 1]), { solid: true, floor: 'card' }) }],
    }
    for (const [map, from] of [[small({}), -20], [wall, 1.2]] as const) for (const side of [1, -1]) {
      const field = buildNow(map), s = create(field, { seed: 1, ride: 'wheel', at: { at: [from, 0, 0], yaw: 0 } })
      Object.assign(s.ride, { v: 9, lean: 1.2 * side, leanV: side })
      beginFall(field, s, 'tip')
      let [far, seen]: [number, Fall | null] = [0, null]
      for (let i = 0; i < 200 && s.fall; i++) {
        step(field, s, {})
        if (!s.fall) break
        seen = s.fall
        far = Math.max(far, s.fall.show!.at[0] - from)
      }
      expect(s.fall, 'he is on it again').toBeNull()
      expect(Math.hypot(...[0, 1, 2].map((k) => seen!.show!.at[k]! - seen!.thing.at[k]!))).toBeLessThan(0.02)
      if (map.id === 'wall') expect(from + far).toBeLessThan(3.4)
      else expect(far).toBeGreaterThan(2.6)
    }
  })
  it('sets him up again beside a low bridge that his cheese has rolled under, and not inside it', () => {
    const low = (site: Site) => site.draw((o) => box(o, turned([0, 2.5, 0], 0), [1, 0.5, 20], [1, 1, 1]), { solid: true })
    const field = buildNow(small({ land: () => 0, build: low }))
    for (const from of [-2.2, 1.6, 3]) for (const under of [-0.9, 0, 0.6]) for (const yaw of [0.3, 1.5, 3, 4.6]) {
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [from, 0, 0], yaw } })
      step(field, s, {})
      beginFall(field, s, 'tip')
      s.fall!.thing.at = [under, 1, 1]
      for (let i = 0; i < 400 && s.fall; i++) step(field, s, {})
      const { at } = s.ride
      expect(s.fall).toBeNull()
      expect(field.solid.ray([at[0], 0.1, at[2]], [at[0], 3.3, at[2]]), `he fell at ${from}, facing ${yaw}, it lay at ${under}: he stands at ${at[0]}`).toBeNull()
    }
  })
  it('goes on past a hill that is too steep for whoever holds W and nothing else', () => {
    // Head on he rolled up it and back down on one spot, for good.
    const up = (d: number, steep: number): number => Math.max(0, Math.min(9, d * steep))
    const lands = { mound: (x: number, z: number) => up(20 - Math.hypot(x - 28, z), 1), bank: (x: number) => up(x - 8, 1.1),
      corner: (x: number, z: number) => Math.max(up(x - 8, 1.1), up(z - 6, 1.1)) }
    for (const [name, land] of Object.entries(lands)) for (const yaw of [0, 0.5, -0.3]) {
      const field = buildNow(small({ land }))
      const s = create(field, { seed: 3, ride: 'wheel', at: { at: [0, 0, 0], yaw } })
      let [mark, since, most] = [s.ride.at, 0, 0]
      for (let i = 0; i < 1200 && Math.max(Math.abs(s.ride.at[0]), Math.abs(s.ride.at[2])) < 36; i++) {
        step(field, s, { drive: 1 })
        if (Math.hypot(s.ride.at[0] - mark[0], s.ride.at[2] - mark[2]) > 5) [mark, since] = [s.ride.at, i]
        most = Math.max(most, i - since)
      }
      expect(most / 60, `${name}, yaw ${yaw}: seconds within five metres`).toBeLessThan(6)
      expect(s.moments.filter((m) => m.kind === 'fall' || m.kind === 'lost'), `${name}, yaw ${yaw}`).toEqual([])
    }
  })
  // He divided by no metres at all, was nowhere, and came down out of the sky at Last Exit (2026-12-29).
  it('waits for the cheese when it comes down right over his head, and gets on', () => {
    const field = buildNow(small({ land: () => 0 }))
    const s = create(field, { seed: 1, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
    beginFall(field, s, 'bonk')
    let over = 0
    for (let i = 0; i < 900 && s.fall; i++) {
      const f: Fall = s.fall
      // So it is where there is no room beside him: straight down, and it is still in the air when he is on his feet.
      if (s.tick === f.up - 1) Object.assign(f, { came: true, thing: { ...f.thing, at: [f.him.at[0], 9, f.him.at[2]], v: [0, 0, 0] }, alone: { ...f.alone, v: 0, coin: 1e9 } })
      if (s.tick >= f.up && f.thing.at[1] > 3) over++
      step(field, s, {})
      expect([...s.ride.at, ...(s.fall ? s.fall.him.at : [])].every(Number.isFinite), `tick ${i}`).toBe(true)
    }
    expect(over).toBeGreaterThan(3)
    expect(s.fall).toBeNull()
    expect(s.lost).toBeUndefined()
  })
  it('sees him all the way through a gate of the island, however he steers in it', () => {
    const gate = (site: Site): void => {
      narrow({ x: 0, z: 0, yaw: 0, wide: 8, long: 2 })
      site.draw((o) => { for (const k of [-1, 1]) box(o, turned([0, 5, k * 9], 0), [1, 6, 5], [1, 1, 1], 0) }, { solid: true })
    }
    const field = buildNow(small({ half: 60, land: () => 0, build: gate }))
    let ways = 0
    for (let from = 60; from <= 200; from += 20) for (const hold of [0, 15, 35, 60, -15, -35, -60]) {
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [-26, 0, 0], yaw: 0 } })
      const r = s.ride as Wheel
      r.v = 8
      let [hid, through] = [0, false]
      for (let i = 0; i < 380; i++) {
        step(field, s, { drive: 1, lean: i >= from && i < from + Math.abs(hold) ? Math.sign(hold) : 0 })
        through ||= Math.abs(s.ride.at[0]) < 1 && Math.abs(s.ride.at[2]) < 4
        const { at } = eyeOf(field, s, 1.78, false, (own) => islandEye(field, s, own))
        hid = !s.fall && field.solid.ray(at, [s.ride.at[0], s.ride.at[1] + 2.3, s.ride.at[2]]) ? hid + 1 : 0
        // Whoever turns off beside it is seen again soon: the eye had stayed in it for two seconds.
        expect(hid, `D or A for ${hold} from tick ${from}, tick ${s.tick}: ticks behind the gate`).toBeLessThan(through ? 12 : 45)
      }
      if (through) ways++
    }
    expect(ways).toBeGreaterThan(20)
  })
  // On a steep shore the eye went after him through the rock, and lay along the water with its edge across his face; and the light of the water came one picture after the eye (2026-12-31).
  it('goes under water after him from one picture to the next, never through the ground, and has the light of the water with the first of them', () => {
    for (const steep of [0.13, 0.3, 1.3]) {
      const field = buildNow(small({ half: 90, sea: 0, land: (x) => Math.max(-7, Math.min(2, -x * steep)) }))
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [-22, 2, 0], yaw: 0 }, found: ['fish'] })
      let [under, over] = [0, 0]
      for (let i = 0; i < 1300; i++) {
        step(field, s, { drive: i < 700 ? 1 : -1 })
        const [x, y, z] = eyeOf(field, s, 1.78, false, (own) => islandEye(field, s, own)).at, when = `slope ${steep}, tick ${s.tick}: the eye at ${x.toFixed(1)}, ${y.toFixed(2)}`
        expect(Math.abs(y), when).toBeGreaterThan(0.3)
        expect(y - heightAt(field.land, x, z), when).toBeGreaterThan(0.3)
        expect(weather(field, [x, y, z], {}, 0, s).haze[1] < 60, when).toBe(y < 0)
        // The cheese is under before the eye is; and when his nose is, the eye has gone after him, unless there is no room for it behind him.
        if (y < 0) expect(s.ride.at[1] + 2, when).toBeLessThan(0)
        else if (steep < 0.2) expect(s.ride.at[1] + 2.8, when).toBeGreaterThan(0)
        if (y < 0) under++
        else if (under) over++
      }
      expect(under, `slope ${steep}`).toBeGreaterThan(120)
    }
  })
  // Whoever wins one may be anywhere by then: the glove hung over the plate, and only somebody within 130 m of it ever got it (2026-12-30).
  it('gives him a prize when it is won, wherever he is, and never for rolling past where it hangs', () => {
    const at: V3 = [0, 0, 0]
    let won = false
    const field = buildNow(small({ half: 240, land: () => 0, build: (site) => find(site, 'duck', 0, 0, { given: () => (won ? at : null) }) }))
    const s = create(field, { seed: 1, ride: 'wheel', at: { at: [-8, 0, 0], yaw: 0 } })
    for (let i = 0; i < 240; i++) step(field, s, { drive: 1 })
    expect((s.ride as Wheel).at[0]).toBeGreaterThan(3)
    expect(s.hats).toEqual([])
    won = true
    s.ride.at = [220, 0, 0]
    step(field, s, {})
    expect(s.hats).toEqual(['duck'])
  })
  it('gives him a hat he has to climb to only when he stands up there with it', () => {
    const crate = (site: Site) => {
      site.draw((o) => box(o, { ...WORLD, o: [0, 1.6, 0] }, [1, 1.6, 1], [1, 1, 1]), { solid: true })
      find(site, 'dad', 0, 0, { y: 3.2, abs: true, climb: true })
    }
    const field = buildNow(small({ land: () => 0, build: crate }))
    const beside = create(field, { seed: 1, ride: 'wheel', at: { at: [-1.6, 0, 0], yaw: Math.PI / 2 } })
    for (let i = 0; i < 120; i++) step(field, beside, {})
    expect(beside.hats).toEqual([])
    const on = create(field, { seed: 1, ride: 'wheel', at: { at: [0.3, 3.2, 0], yaw: Math.PI / 2 } })
    for (let i = 0; i < 30; i++) step(field, on, {})
    expect(on.hats).toEqual(['dad'])
  })
  it('keeps the eye out of a wagon that drives where it is', () => {
    // As large as the one in places/exit, which drives past him on every side and right through where the eye is when he stands.
    const half: V3 = [4, 5, 2]
    for (const yaw of [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6]) for (const aside of [4, 6, 9]) {
      const at = (x: number): V3 => [x, 5, aside]
      const wagon = (site: Site) => site.actor<{ x: number }>({
        id: 'wagon', at: [0, 0, 0], begin: () => ({ x: -36 }), draw: () => {}, step(me) { me.x += 7 / 60 },
        hides: (me) => [{ shape: 'box', f: { ...WORLD, o: at(me.x) }, half, floor: 'metal', v: [7, 0, 0] }],
      })
      const field = buildNow(small({ land: () => 0, build: wagon }))
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [0, 0, 0], yaw } })
      let inside = 0
      for (let i = 0; i < 600; i++) {
        step(field, s, {})
        const eye = eyeOf(field, s).at, mid = at((s.cast.wagon as { x: number }).x)
        if (eye.every((v, k) => Math.abs(v - mid[k]!) < half[k]!)) inside++
      }
      expect(inside, `he looks ${yaw}, it passes ${aside} m beside him: ticks in it`).toBeLessThan(10)
    }
  })
  it('brings him his cheese when it has rolled off to where he cannot get, also under a roof; and soon on a hill', () => {
    const roof = (site: Site) => site.draw((o) => o.quad([-20, 7, -20], [20, 7, -20], [20, 7, 20], [-20, 7, 20], [0, -1, 0], [1, 1, 1], 0), { solid: true })
    const cliff = (x: number) => (x > 12 ? -30 : 0)
    for (const [what, land, build] of [['cliff', cliff, undefined], ['roof', cliff, roof], ['hill', (x: number) => -0.17 * x, undefined]] as const) {
      const field = buildNow(small({ land, build }))
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
      for (let i = 0; i < 60; i++) step(field, s, { drive: 1 })
      beginFall(field, s, 'tip')
      if (what !== 'hill') s.fall!.thing.at = [16, 1, 0]
      const from = s.tick
      while (s.fall && s.tick - from < 900) step(field, s, {})
      expect((s.tick - from) / 60, what).toBeLessThan(what === 'hill' ? 4 : 5)
    }
  })
  it('gets whoever pushes against a steep bank out of the sea', () => {
    // As steep as the cape of the race track, and as high.
    const coast = buildNow(small({ half: 160, land: (x) => Math.max(-7, Math.min(6, -x * 1.25)), sea: -0.5 }))
    // He swims at it; the log has just thrown him, right before it (that turned him along the coast for good, 2026-12-29); in his ring he swims past it.
    for (const [how, x, yaw] of [['at it', 4, Math.PI], ['thrown', 4, Math.PI - 0.6], ['past it', 6, Math.PI / 2 - 0.05]] as const) {
      const s = create(coast, { seed: 1, ride: 'wheel', at: { at: [x, 0, 0], yaw } })
      let ticks = 0
      while (((s.ride as Wheel).at[1] < 5.5 || (s.ride as Wheel).air) && ticks < 1800) {
        if (how !== 'at it' && ticks === 110) beginFall(coast, s, 'splash')
        step(coast, s, { drive: 1 })
        ticks++
      }
      expect(ticks / 60, how).toBeLessThan(20)
    }
  })
  // What one hears, the name on arriving and what a place lends him all go by `s.place`.
  it('does not take him for somebody under the map because he stands above it', () => {
    const at = { x: 0, z: 0, build: () => {} }
    const field = buildNow(small({ land: () => 0, places: [{ ...at, id: 'plate', file: '', rx: 10, rz: 10 }, { ...at, id: 'under', file: '', rx: 20, rz: 20, y: [1500, 1700] }] }))
    const s = create(field, { seed: 1, ride: 'wheel', at: { at: [-30, 0, 0], yaw: 0 } })
    const places = new Set<string | null>()
    for (let i = 0; i < 600; i++) {
      step(field, s, { drive: 1 })
      places.add(s.place)
    }
    expect([...places]).toEqual([null, 'plate'])
    s.ride.at = [0, 1600, 0]
    s.place = 'under'
    for (let i = 0; i < 20; i++) step(field, s, {})
    expect(s.place).toBe('under')
  })
  it('is heard by whoever drives about where he is now, and not where he set out', () => {
    // One has a body, the other only says where he is. Both set out from the middle, 20 m/s to the east.
    const drives = (id: string, how: Partial<Actor<{ x: number; heard: number }>>): Actor<{ x: number; heard: number }> =>
      ({ id, at: [0, 0, 0], begin: () => ({ x: 0, heard: 0 }), step: (me) => { me.x = Math.min(100, me.x + 1 / 3) }, draw: () => {}, heard: (me) => { me.heard++ }, ...how })
    const [van, dog] = [drives('van', { body: (me) => [{ shape: 'box', f: turned([me.x, 1, 0], 0), half: [2, 1, 1], floor: 'metal' }] }), drives('dog', { where: (me) => [me.x, 0, 0] })]
    const field = buildNow(small({ half: 160, land: () => 0, build: (site) => { site.actor(van); site.actor(dog) } }))
    for (const [x, heard] of [[90, 1], [0, 0]] as const) {
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [x, 0, 0], yaw: Math.PI / 2 } })
      for (let i = 0; i < 330; i++) step(field, s, {})
      step(field, s, { squeak: true })
      expect(['van', 'dog'].map((id) => (s.cast[id] as { heard: number }).heard), `he is at ${x}, they at 100`).toEqual([heard, heard])
    }
  })
  it('gets whoever pushes against a boat into it, from every side', () => {
    const boat: Actor<{ tick: number }> = {
      id: 'boat', at: [0, 0, 0], begin: () => ({ tick: 0 }), draw: () => {},
      step: (me, s) => { me.tick = s.tick },
      body: (me) => [{ shape: 'box', f: turned([0, 0.3 + Math.sin(me.tick / 40) * 0.35, 0], 0.4), half: [2.75, 0.16, 1.02], floor: 'wood' }],
    }
    const pond = buildNow(small({ land: () => -5, sea: 0, build: (site) => site.actor(boat) }))
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + 0.1
      const s = create(pond, { seed: k + 1, ride: 'wheel', at: { at: [Math.cos(a) * 7, 0, -Math.sin(a) * 7], yaw: a + Math.PI } })
      let ticks = 0
      while (((s.ride as Wheel).air || s.ride.at[1] < 0.05 || s.ride.floor !== 'wood') && ticks < 1200) {
        step(pond, s, { drive: 1 })
        ticks++
      }
      expect(ticks / 60, `from ${Math.round((a * 180) / Math.PI)} degrees`).toBeLessThan(10)
      expect(s.moments.some((m) => m.kind === 'lost')).toBe(false)
    }
  })
})
