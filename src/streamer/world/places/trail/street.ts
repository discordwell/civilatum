import { turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { machine } from '../../isle/machine'
import { find } from '../../isle/finds'
import type { Site } from '../../types'
import { bankDoor } from './bank'
import { STREET } from './ground'
import { hotelFront } from './hotel'
import { store } from './store'
import { bank, bankSolid, gate, gateSolid, porch, porchSolid, river, saloon, shed, shedSolid, undertaker, walkSolid, wallSolid, HIGH } from './town'

// Where the town stands: one street, and everything in it looks at it.

/** Out over the street from its north side and from its south side. */
export const NORTH = STREET.yaw + Math.PI / 2, SOUTH = STREET.yaw - Math.PI / 2
export const SPOTS = {
  gate: [-188, 97], hats: [-170, 81], pianos: [-165, 90], porch: [-167.4, 85.5], hotel: [-179, 81], bank: [-187, 86], undertaker: [-170, 97], saloon: [-178, 102],
} as const

export function town(site: Site): void {
  const on = ([x, z]: readonly [number, number], yaw: number): Frame => turned([x, site.land(x, z), z], yaw)
  const still = (draw: (s: Sink) => void, solid: (s: Sink) => void): void => {
    site.draw(draw, { seen: 500 })
    site.draw(solid, { solid: 'only', floor: 'wood' })
  }
  const along = STREET.yaw, back = STREET.yaw + Math.PI
  const g = on(SPOTS.gate, back)
  still((s) => gate(s, g), (s) => gateSolid(s, g))
  const [h, p, porchF] = [on(SPOTS.hats, back), on(SPOTS.pianos, back), on(SPOTS.porch, back)]
  still((s) => shed(s, h, 'HATS'), (s) => shedSolid(s, h))
  still((s) => shed(s, p, 'PIANOS', river), (s) => shedSolid(s, p))
  still((s) => porch(s, porchF), (s) => porchSolid(s, porchF))
  const [u, a, b] = [on(SPOTS.undertaker, SOUTH), on(SPOTS.saloon, SOUTH), on(SPOTS.bank, NORTH)]
  still((s) => undertaker(s, u), (s) => { wallSolid(s, u, HIGH.undertaker); walkSolid(s, u) })
  still((s) => saloon(s, a), (s) => { wallSolid(s, a, HIGH.saloon); walkSolid(s, a) })
  still((s) => bank(s, b), (s) => bankSolid(s, b))
  hotelFront(site, on(SPOTS.hotel, NORTH))
  bankDoor(site, b)
  store(site, { hats: h, pianos: p, porch: porchF }, along)

  // It falls on him, twenty-five metres from the ring.
  find(site, 'cowboy', SPOTS.hats[0], SPOTS.hats[1], { y: 3.1 })
  // In front of the saloon, its rails coming from the street.
  const m = SPOTS.saloon
  machine(site, 'trailWest', m[0] - 9, m[1] + 4.6, SOUTH)
  site.spot('machine', m[0] - 9 + Math.cos(SOUTH) * 8, m[1] + 4.6 - Math.sin(SOUTH) * 8, NORTH)
}
