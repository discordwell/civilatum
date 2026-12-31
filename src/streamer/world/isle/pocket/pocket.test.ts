import { describe, expect, it } from 'vitest'
import { box, Sink, turned } from '../../../deadwatch/ending/mesh'
import { choose } from '../../hats/works'
import { buildNow } from '../../land/build'
import { board, create, step } from '../../ride'
import { creature } from '../../noise/cast'
import { RATE } from '../../noise/dsp'
import type { GiftKind, Input, MapDef, Prop, State, Wheel, World } from '../../types'
import { fallIn, sky } from '../sky'
import { KINDS } from './all'
import { oneOf } from '../../draw/troupe'
import { lens } from '../../land/lens'
import { call, drawFlock } from './flock'
import { gift } from './home'
import { out, stick } from './rules'

const field = (build?: MapDef['build'], high = 0): World => buildNow({
  id: 'field', half: 60, land: () => high, paint: () => ({ floor: 'plate' }), sea: null, places: [], build, start: { at: [-30, 0, 0], yaw: 0 },
  weather: { top: [0, 0, 1], low: [1, 1, 1], sun: [0, 1, 0], glow: [1, 1, 1], shade: [0.5, 0.5, 0.5], haze: [90, 500], clouds: 0, rain: 0 },
})
const on = (w: World, hats: string[] = [], high = 0): State => create(w, { seed: 5, ride: 'wheel', at: { at: [-30, high, 0], yaw: 0 }, found: hats })
const run = (w: World, s: State, ticks: number, key: Input = { drive: 1 }): void => { for (let i = 0; i < ticks; i++) step(w, s, key) }
const has = (s: State, w: World, kind: GiftKind): void => stick(s, w, s.ride as Wheel, { kind, home: 'here', n: 0, tick: s.tick })

describe('the gap in the cheese', () => {
  it('bites whatever he comes near, wherever the gap is just then', () => {
    const w = field((site) => gift(site, 'brick', 0, 0.9))
    for (let k = 0; k < 8; k++) {
      const s = on(w)
      ;(s.ride as Wheel).turn = k * 0.8
      run(w, s, 420)
      expect(s.gifts?.in?.kind, `the wheel turned by ${k * 0.8}`).toBe('brick')
    }
  })

  it('goes on in a saved run as if it had never been saved, with every one of them', () => {
    const w = field()
    for (const kind of Object.keys(KINDS) as GiftKind[]) {
      const s = on(w, ['cowboy', 'storm'])
      run(w, s, 60)
      has(s, w, kind)
      run(w, s, 70, { drive: 1, jump: true, squeak: true })
      const saved = JSON.parse(JSON.stringify(s)) as State
      for (const it of [s, saved]) run(w, it, 200, { drive: 1, lean: 0.3 })
      expect(JSON.parse(JSON.stringify(saved)), kind).toEqual(JSON.parse(JSON.stringify(s)))
    }
  })
})

describe('the line of the marker', () => {
  /** All of its points, one after the other, and how far each is from the one before. */
  const line = (s: State): { at: number[]; far: number }[] => {
    const all = s.gifts!.ink!.flatMap((d) => Array.from({ length: (d.length - 1) / 3 }, (_, i) => d.slice(1 + i * 3, 4 + i * 3)))
    return all.map((at, i) => ({ at, far: i ? Math.hypot(at[0]! - all[i - 1]![0]!, at[2]! - all[i - 1]![2]!) : 0 }))
  }
  // The map in the pause, the grass under it and the clip about it take it for one line.
  it('is one line without a gap wherever he rolls, and all of it is still there a minute after he has lost the marker', () => {
    const w = field(), s = on(w)
    has(s, w, 'pen')
    run(w, s, 1500, { drive: 1, lean: 0.3 })
    const drawn = line(s)
    expect(drawn.reduce((sum, p) => sum + p.far, 0)).toBeGreaterThan(120)
    expect(Math.max(...drawn.map((p) => p.far))).toBeLessThan(1.6)
    out(s, w, s.ride as Wheel)
    run(w, s, 3600, {})
    expect(line(s).slice(0, drawn.length - 1)).toEqual(drawn.slice(0, -1))
  })

  // It lay on the lawn far below the rainbow, along the shadow of his way (2026-12-31).
  it('lies on what he rolls on, also on a rail in the air', () => {
    const w = field((site) => site.rail({ id: 'high', kind: 'wire', points: [[-20, 6, 0], [0, 6, 0], [30, 6, 0]], reach: 2 })), s = on(w)
    has(s, w, 'pen')
    board(w, s, 'high', 1)
    run(w, s, 120)
    expect(s.rail?.id).toBe('high')
    const heights = line(s).filter((p) => p.at[0]! > -16).map((p) => p.at[1]!)
    expect(heights.length).toBeGreaterThan(2)
    expect(Math.min(...heights)).toBeGreaterThan(5)
  })
})

describe('whoever comes along with him', () => {
  // The arrow took the meadow away under both of them. The mouse came back out of the sky, and the ox stood on the level of the sea ever after, under the ground (2026-12-31).
  it('falls through the same hole as he does, and out of the sky beside him', () => {
    for (const kin of ['herd', 'flock'] as const) {
      const w = field((site) => site.actor(sky), 4), s = on(w, kin === 'herd' ? ['cowboy'] : [], 4)
      w.map.sea = 0
      run(w, s, 5, {})
      if (kin === 'flock') has(s, w, 'duck')
      call(s, s.ride as Wheel, kin)
      run(w, s, 60, {})
      const it = s.gifts![kin]!.all[0]!
      expect(it.at[1], `${kin} on the ground`).toBeCloseTo(4, 0)
      s.cuts = [{ id: 'hole', at: [it.at[0], 0, it.at[2]], half: [3, 12, 3], yaw: 0, blue: 0, gone: true, floor: 4 }]
      run(w, s, 90, {})
      expect(it.at[1], `${kin} in the hole`).toBeLessThan(-3)
      fallIn(s, 10, 0, 60, 2)
      run(w, s, 30, {})
      expect(it.at[1], `${kin} in the sky`).toBeGreaterThan(20)
      run(w, s, 400, {})
      expect(s.fall).toBeNull()
      expect(it.at[1], `${kin} on the ground again`).toBeCloseTo(4, 0)
    }
  })

  // "Sweetest thing in the game for me" (whoever walked the island for the first time, 2026-12-31).
  it('thinks twice before water if he is an ox, jumps in all the same, and is out of it before him', () => {
    const w = buildNow({ ...field().map, sea: 0, land: (x) => (x < 0 ? 1.5 : Math.max(-6, 1.5 - x * 0.6)) })
    const s = on(w, ['cowboy'], 1.5), wet = (): boolean => (s.ride as Wheel).wet > 0.4, swims = (): boolean => ox.at[1] < 0.2 && ox.at[0] > 3
    s.saves = 99
    run(w, s, 5, {})
    call(s, s.ride as Wheel, 'herd')
    const ox = s.gifts!.herd!.all[0]!
    let [alone, together] = [0, 0]
    for (let i = 0; i < 700 && !together; i++) {
      run(w, s, 1)
      if (wet() && !swims()) alone++
      else if (wet()) together = s.tick
    }
    expect(alone, 'ticks he stands there while the other one swims').toBeGreaterThan(40)
    expect(together, 'and then he is in there with him').toBeGreaterThan(0)
    // Back to the beach.
    Object.assign(s.ride, { yaw: Math.PI, v: 0, ring: 1 })
    let first = 0
    for (let i = 0; i < 900 && wet(); i++) {
      run(w, s, 1)
      if (ox.at[1] > 0.2 && ox.v < 0.1) first++
    }
    expect(wet()).toBe(false)
    expect(first, 'ticks he has waited there for him').toBeGreaterThan(30)
  })

  // The road on a dam: whoever was to come up to him from beside it was shot five metres into the air; and at sea each went at his height in the air, up to the neck in it or over it (an agent who tried to break them, 2026-12-31).
  it('goes on the ground where he goes on the ground, and on the water where he swims', () => {
    const w = buildNow({ ...field().map, half: 90, sea: 0, land: (x, z) => (x > 24 ? -9 : Math.abs(z) < 3.2 ? 2 + 2.6 * Math.min(1, Math.max(0, (x + 22) / 12)) : 2) })
    const s = on(w, ['cowboy'], 2)
    s.saves = 99
    run(w, s, 5, {})
    for (let i = 0; i < 5; i++) call(s, s.ride as Wheel, 'herd')
    run(w, s, 90, {})
    let [high, low] = [0, 0]
    for (let i = 0; i < 1500 && s.ride.at[0] < 84; i++) {
      run(w, s, 1, { drive: 1 })
      const r = s.ride as Wheel
      for (const { at } of s.gifts!.herd!.all) {
        if (!r.air && !r.wet) high = Math.max(high, at[1] - Math.max(0, w.solid.under(at[0], at[1] + 1, at[2])?.y ?? 0))
        if (r.wet > 0.9 && at[0] > 28) low = Math.min(low, at[1])
      }
    }
    expect(s.ride.at[0], 'he got out there').toBeGreaterThan(50)
    expect(high, 'metres over the ground').toBeLessThan(3)
    expect(low, 'under the sea').toBeGreaterThan(-2)
  })

  // Three oxen out of five mooed every 0.7 s, and a moo lasts two seconds: a hum that never stopped, louder than the band (2026-12-30).
  it('is silent most of the time, also while he stands still', () => {
    const w = field()
    for (const [kind, sounds] of [['herd', 'moo'], ['flock', 'peep']] as const) {
      const s = on(w, kind === 'herd' ? ['cowboy'] : [])
      const pass = (ticks: number, rolls: boolean): number => {
        let said = 0
        for (let i = 0; i < ticks; i++) {
          // To and fro, or he is over the edge of the field with all of them.
          step(w, s, rolls ? { drive: i % 480 < 240 ? 1 : -1 } : {})
          said += s.moments.filter((m) => m.tick === s.tick && m.kind === sounds).length
        }
        return said
      }
      if (kind === 'flock') has(s, w, 'duck')
      pass(5, false)
      const long = creature(sounds).length / RATE
      for (const rolls of [false, true]) {
        for (let i = 0; i < 6; i++) call(s, s.ride as Wheel, kind)
        const said = pass(3600, rolls)
        expect(said, kind).toBeGreaterThan(1)
        expect(said * long, `${kind}: seconds of a minute`).toBeLessThan(24)
      }
    }
  })
})

// He had fallen over the edge of the world with him, came down out of the sky, and the ox was gone: "Where is the ox? Not in the picture" (a stranger's first ride, 2026-12-31).
// Third link, L3221 and L3341 (2026-12-31): fifteen seconds at a wall, and the backs of ducks before his face.
it('no duck is drawn between him and whoever looks on, wherever it stands', () => {
  const w = field(), s = on(w), { at } = s.ride
  has(s, w, 'duck')
  call(s, s.ride as Wheel)
  const d = s.gifts!.flock!.all[0]!, sink = new Sink(), shot = lens({ at: [at[0] - 7, at[1] + 2.6, at[2]], aim: [at[0], at[1] + 2, at[2]], up: [0, 1, 0], wide: 1 }, 1600, 900)
  for (const far of [1.5, 3, 4.5, 6]) for (const aside of [-0.9, -0.2, 0, 0.4]) for (const up of [0, 1.6]) {
    Object.assign(d, { at: [at[0] - 7 + far, at[1] + up, at[2] + aside], tick: s.tick - 100, leaves: 0 })
    sink.clear()
    s.tick += 60
    drawFlock(sink, s, shot)
    const { foot } = oneOf(sink.data, 0)!, head = shot.see([foot[0], foot[1] + 1.4, foot[2]])!, wheel = shot.see([at[0], at[1] + 1.9, at[2]])!, his = (900 / 2 / Math.tan(0.5) / 7) * 0.7
    // Beside him, or lower than his wheel.
    expect(Math.abs(head.x - 800) > his * 0.8 || head.y > wheel.y, `${far} ${aside} ${up}: ${head.x.toFixed(0)} ${head.y.toFixed(0)}`).toBe(true)
  }
})
it('the first ox finds him again, wherever he has got to, and stays as long as the hat is on his head at all', () => {
  const w = field(), s = on(w, ['cowboy', 'anvil'])
  call(s, s.ride as Wheel, 'herd')
  run(w, s, 60)
  const ox = () => s.gifts!.herd!.all[0]!
  ox().at = [ox().at[0], -200, ox().at[2]]
  run(w, s, 180)
  expect(Math.hypot(ox().at[0] - s.ride.at[0], ox().at[1] - s.ride.at[1], ox().at[2] - s.ride.at[2])).toBeLessThan(12)
  run(w, s, 600)
  expect(s.gifts!.herd!.all.length).toBe(1)
})

describe('the hat on top', () => {
  it('is the one he clicks, and asks nothing of the ride any more when it is under another', () => {
    const w = field()
    const s = on(w, ['anvil', 'crown'])
    run(w, s, 5)
    expect(s.carry).toBeUndefined()
    expect(choose(s, 'anvil')).toBe(true)
    run(w, s, 5)
    expect([s.hats, s.carry?.firm, s.sway.length, s.swayV.length]).toEqual([['crown', 'anvil'], true, 2, 2])
  })

  // His ice lies behind him, where nobody looks (a check, 2026-12-30: one hardly ever saw anybody slip).
  it('that freezes the road has somebody slip on it who goes by him, before the eye', () => {
    const w = field(undefined, 2)
    const s = on(w, ['storm'], 2)
    let ahead = -Infinity
    for (let i = 0; i < 420; i++) {
      run(w, s, 1, { drive: 1, squeak: true })
      const q = s.gifts?.slip
      if (q?.does === 'slides') ahead = Math.max(ahead, q.at[0] - s.ride.at[0])
    }
    expect(s.fall, 'he himself does not slip on it').toBeNull()
    expect(ahead, 'metres he gets before him, sliding').toBeGreaterThan(4)
  })
  // Half of the way of the second one had been behind a bush and a tree (2026-12-31).
  it('and he goes by on the side on which nothing stands before him', () => {
    const bush: Prop = { id: 'bush', draw: (s) => box(s, turned([0, 1, 0], 0), [1.4, 1, 1.4], [0, 1, 0]) }
    for (const side of [1, -1]) {
      const w = field((site) => { for (let x = -26; x < 50; x += 4) site.put(bush, x, 3.4 * side) }, 2), s = on(w, ['storm'], 2)
      for (let i = 0; i < 200 && !s.gifts?.slip; i++) run(w, s, 1, { drive: 1, squeak: true })
      expect(s.gifts?.slip?.side, `bushes to his ${side > 0 ? 'right' : 'left'}`).toBe(-side)
      // And ends before him on the road, not beside it among whatever grows there.
      for (let i = 0; i < 300 && s.gifts?.slip?.does !== 'lies'; i++) run(w, s, 1)
      expect(Math.abs(s.gifts!.slip!.at[2] - s.ride.at[2]), 'metres beside him').toBeLessThan(4)
    }
  })
})
