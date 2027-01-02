import { beforeAll, describe, expect, it } from 'vitest'
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import type { State, World } from '../../../types'
import { COTE, HOIST, LANES, laneOn, PILE, roofAt, TRUNK, WALL } from './plan'

// What a stranger had broken in the hut (2027-01-01), and what must not come back unseen.

describe('the hut', () => {
  let w: World
  beforeAll(() => { w = buildNow(MAPS.alp!) }, 60000)
  const at = (spot: string, v = 3): State => { const s = create(w, { seed: 2, ride: 'wheel', at: w.spots[spot]! }); s.ride.v = v; s.saves = 99; return s }

  it('shuts nobody in between the logs of the wood pile', () => {
    for (const fallen of [false, true]) {
      const s = at('hut.pile')
      for (let i = 0; i < 30; i++) step(w, s, {})
      // Tipped over the outer edge of the upper way: he had rolled to and fro in there for ever.
      Object.assign(s.ride, { at: [PILE.inner - 1.4, fallen ? laneOn(20) - 1 : PILE.foot + 0.2, 20], v: 0, air: fallen ? 9 : 0 })
      for (let i = 0; i < 20; i++) step(w, s, { drive: 1 })
      expect(s.ride.at[0]).toBeGreaterThan(PILE.inner - 0.2)
      expect(s.ride.at[0]).toBeLessThan(LANES.wall + 1.6)
    }
  })

  it('leads whoever comes over the wedge and only pushes on to the ridge, and not into the run', () => {
    const s = at('hut.gate')
    for (let i = 0; i < 1000; i++) { step(w, s, { drive: 1 }); expect(s.rail?.id ?? '').not.toBe('hut.run') }
    expect(s.ride.at[2]).toBeGreaterThan(-40)
  })

  it('rings the bell for whoever passes it beside the trunk, on the shingles', () => {
    for (const x of [-1.8, 0, 1.8]) {
      const s = at('hut.bell', 5)
      for (let i = 0; i < 5; i++) step(w, s, {})
      Object.assign(s.ride, { at: [x, x ? roofAt(x) + 0.6 : TRUNK.y, COTE.z - 12], v: 5 })
      for (let i = 0; i < 150; i++) step(w, s, { drive: 1 })
      expect((s.cast['bell.hut'] as { rang: number }).rang).toBeGreaterThan(0)
    }
  })

  it('takes nobody through a wall of the house, neither from the wood nor behind the clogs on the balcony', () => {
    // D held on the lower way in the wood: he had hung from an edge on the far side of the wall. A held along the balcony: a clog had pushed him through.
    for (const [spot, v, from, lean] of [['hut.pile', 3, 300, 1], ['hut.pile', 3.7, 340, 1], ['hut.balcony', 4, 0, -1], ['hut.balcony', 5.5, 0, -1]] as const) {
      const s = at(spot, v)
      for (let i = 0; i < 900; i++) {
        step(w, s, { drive: 1, lean: i >= from && i < from + 700 ? lean : 0 })
        const [x, y, z] = s.fall?.him.at ?? s.ride.at
        expect(Math.abs(x) < WALL.x - 1 && Math.abs(z) < WALL.z - 1 && y < WALL.back - 2, `${spot} at ${x} ${y} ${z}`).toBe(false)
      }
    }
  })

  it('leaves whoever stands on the ridge looking along it, whatever the wind does', () => {
    const s = at('hut.bell', 0), { yaw } = s.ride
    for (let i = 0; i < 900; i++) step(w, s, {})
    expect(Math.abs(s.ride.yaw - yaw)).toBeLessThan(0.1)
    expect(s.ride.at[1]).toBeGreaterThan(TRUNK.y - 0.3)
  })

  it('throws nobody out of the gutter who has never been in it', () => {
    const s = at('hut.hoist', 0), z = s.ride.at[2]
    for (let i = 0; i < 5; i++) step(w, s, {})
    expect(Math.abs(s.ride.at[2] - z)).toBeLessThan(0.3)
  })

  it('turns his wheel on the hoist as far as it rolls and no farther', () => {
    // Going up 47 metres the print on it had gone round fifteen times on the same board (two art directors, 2027-01-02).
    const s = at('hut.hoist', 3)
    Object.assign(s.ride, { at: [HOIST.x, HOIST.low + 0.06, HOIST.z + 2.6], yaw: Math.PI / 2 })
    let [rolled, turned, up] = [0, 0, 0]
    for (let i = 0; i < 700 && s.ride.kind === 'wheel' && up < 45; i++) {
      const { at: [x, y, z], turn } = s.ride
      step(w, s, { drive: 1 })
      if (s.rail?.id !== 'hut.hoist') continue
      rolled += Math.hypot(s.ride.at[0] - x, s.ride.at[2] - z)
      turned += (s.ride.turn - turn) * s.ride.radius
      up += s.ride.at[1] - y
    }
    expect(up).toBeGreaterThan(45)
    expect(Math.abs(turned - rolled)).toBeLessThan(0.5)
  })

  it('lets whoever falls off the rail of the balcony roll on within five seconds', () => {
    const s = at('hut.rail')
    for (let i = 0; i < 30; i++) step(w, s, { drive: 1 })
    for (let i = 0; i < 420; i++) step(w, s, { drive: 1, lean: -1 })
    expect(s.ride.at[1]).toBeLessThan(40)
    expect(s.fall).toBeNull()
  })

  it('has its shingles look at the sky, from near as from far: lit from below the roof was black in the sun', () => {
    const roofs = w.copies.map((c) => c.prop).filter((p) => p.id.startsWith('hut.shingles.'))
    expect(roofs.length).toBeGreaterThan(20)
    for (const { id, draw, far } of roofs) for (const [name, make] of Object.entries({ draw, far: far! })) {
      const s = new Sink()
      make(s)
      // What of it looks up lies over what looks down: its thickness, if its normals are right, and less than nothing if they look into the house.
      let thick = 0
      for (let i = 0; i < s.n; i += FLOATS * 3) {
        const at = (k: number, j: number): number => s.data[i + k * FLOATS + j]!, [a, b] = [1, 2].map((k) => [0, 1, 2].map((j) => at(k, j) - at(0, j))) as [number[], number[]]
        thick += Math.abs(a[2]! * b[0]! - a[0]! * b[2]!) * Math.sign(at(0, 4) + at(1, 4) + at(2, 4)) * (at(0, 1) + at(1, 1) + at(2, 1))
      }
      expect(thick, `${id} ${name}`).toBeGreaterThan(0)
    }
  })
})
