import { box, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { machine } from '../../isle/machine'
import { find } from '../../isle/finds'
import { narrow } from '../../ride/narrow'
import { STUFF, type Site } from '../../types'
import { at } from './bake'
import { bankDoor } from './bank'
import { STREET } from './ground'
import { hotelFront } from './hotel'
import { store } from './store'
import { bank, bankSolid, canvas, gate, gateSolid, porch, PORCH, porchSolid, red, river, saloon, shed, SHED, shedSolid, undertaker, walkSolid, wallSolid, wheat, HIGH } from './town'
import { townEye } from './townEye'

// Where the town stands: one street, and everything in it looks at it.

/** The fence before the porch, ahead of it and to its right: thirty degrees to the street, or he would fly off it. */
const LEAD = { from: [10.4, 1.1], to: [4.4, -2.35] } as const
/** Out over the street from its north side and from its south side. */
export const NORTH = STREET.yaw + Math.PI / 2, SOUTH = STREET.yaw - Math.PI / 2
export const SPOTS = {
  gate: [-193, 99.8], hats: [-170, 81], pianos: [-165, 90], porch: [-167.4, 85.5], hotel: [-179, 81], bank: [-187, 86], undertaker: [-170, 97], saloon: [-178, 102], machine: [-201, 90.6],
} as const

export function* town(site: Site): Generator<void, void, void> {
  const on = ([x, z]: readonly [number, number], yaw: number): Frame => turned([x, site.land(x, z), z], yaw)
  const still = (draw: (s: Sink) => void, solid: (s: Sink) => void): void => {
    site.draw(draw, { seen: 500 })
    site.draw(solid, { solid: 'only', floor: 'wood' })
  }
  const along = STREET.yaw, back = STREET.yaw + Math.PI
  const g = on(SPOTS.gate, back)
  // On the river's side its wall reaches as far as the bank; on the other one gets out behind the saloon.
  still((s) => gate(s, g, [9, 2]), (s) => gateSolid(s, g, [9, 2]))
  yield
  const [h, p, porchF] = [on(SPOTS.hats, back), on(SPOTS.pianos, back), on(SPOTS.porch, back)]
  still((s) => shed(s, h, 'HATS'), (s) => shedSolid(s, h))
  yield
  still((s) => shed(s, p, 'PIANOS', river), (s) => shedSolid(s, p))
  yield
  still((s) => porch(s, porchF), (s) => porchSolid(s, porchF))
  // Out of a shed the eye comes behind him, and not through its side.
  for (const [x, z] of [SPOTS.hats, SPOTS.pianos]) narrow({ x, z, yaw: STREET.yaw, wide: 2 * SHED.wide, long: 2 * SHED.long, low: 4.3 })
  // Whoever comes in without looking is led round the porch, into the shed with the hats.
  const [from, to, n] = [LEAD.from, LEAD.to, 7]
  const fence = (k: number): Frame => at(porchF, [from[0] + (to[0] - from[0]) * k, 0, from[1] + (to[1] - from[1]) * k], Math.atan2(from[1] - to[1], to[0] - from[0]))
  const long = Math.hypot(from[0] - to[0], from[1] - to[1])
  still((s) => {
    for (let i = 0; i < n; i++) {
      const f = fence((i + 0.5) / n)
      box(s, at(f, [0, 0.75, 0], 0, 0, ((i * 3) % 4 - 1.5) * 0.02), [long / n / 2 - 0.03, 0.55, 0.09], i % 2 ? red : wheat, STUFF.matt)
      box(s, at(f, [long / n / 2, 0.6, 0]), [0.09, 1, 0.12], canvas)
    }
  }, (s) => box(s, at(fence(0.5), [0, 0.9, 0]), [long / 2, 1.2, 0.14], canvas))
  const [u, a, b] = [on(SPOTS.undertaker, SOUTH), on(SPOTS.saloon, SOUTH), on(SPOTS.bank, NORTH)]
  still((s) => undertaker(s, u), (s) => { wallSolid(s, u, HIGH.undertaker); walkSolid(s, u) })
  yield
  still((s) => saloon(s, a), (s) => { wallSolid(s, a, HIGH.saloon); walkSolid(s, a) })
  yield
  still((s) => bank(s, b), (s) => bankSolid(s, b))
  yield
  hotelFront(site, on(SPOTS.hotel, NORTH))
  bankDoor(site, b)
  store(site, { hats: h, pianos: p, porch: porchF }, along)

  townEye(site, SPOTS.porch)
  // It falls on him, twenty-five metres from the ring.
  find(site, 'cowboy', SPOTS.hats[0], SPOTS.hats[1], { y: 3.1 })
  // Outside the gate, on the right, the river behind it.
  const [x, z] = SPOTS.machine
  machine(site, 'trailWest', x, z, -Math.PI / 2)
  site.spot('machine', x, z + 8, Math.PI / 2)
}
