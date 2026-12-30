import { describe, expect, it } from 'vitest'
import { choose } from '../../hats/works'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { GiftKind, Input, MapDef, State, Wheel, World } from '../../types'
import { KINDS } from './all'
import { gift } from './home'
import { stick } from './rules'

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
})
