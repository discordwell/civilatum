import { box, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { machine } from '../../isle/machine'
import { find } from '../../isle/finds'
import { STUFF, type Site } from '../../types'
import { at } from './bake'
import { bankDoor } from './bank'
import { STREET } from './ground'
import { hotelFront } from './hotel'
import { store } from './store'
import { bank, bankSolid, canvas, gate, gateSolid, porch, PORCH, porchSolid, red, river, saloon, shed, shedSolid, undertaker, walkSolid, wallSolid, wheat, HIGH } from './town'
import { townEye } from './townEye'

// Where the town stands: one street, and everything in it looks at it.

/** How the fence before the porch stands to the street. */
const LEADS = Math.atan2(3.5, -4.9)
/** Out over the street from its north side and from its south side. */
export const NORTH = STREET.yaw + Math.PI / 2, SOUTH = STREET.yaw - Math.PI / 2
export const SPOTS = {
  gate: [-193, 99.8], hats: [-170, 81], pianos: [-165, 90], porch: [-167.4, 85.5], hotel: [-179, 81], bank: [-187, 86], undertaker: [-170, 97], saloon: [-178, 102], machine: [-204, 91.5],
} as const

export function* town(site: Site): Generator<void, void, void> {
  const on = ([x, z]: readonly [number, number], yaw: number): Frame => turned([x, site.land(x, z), z], yaw)
  const still = (draw: (s: Sink) => void, solid: (s: Sink) => void): void => {
    site.draw(draw, { seen: 500 })
    site.draw(solid, { solid: 'only', floor: 'wood' })
  }
  const along = STREET.yaw, back = STREET.yaw + Math.PI
  const g = on(SPOTS.gate, back)
  still((s) => gate(s, g), (s) => gateSolid(s, g))
  yield
  const [h, p, porchF] = [on(SPOTS.hats, back), on(SPOTS.pianos, back), on(SPOTS.porch, back)]
  still((s) => shed(s, h, 'HATS'), (s) => shedSolid(s, h))
  yield
  still((s) => shed(s, p, 'PIANOS', river), (s) => shedSolid(s, p))
  yield
  still((s) => porch(s, porchF), (s) => porchSolid(s, porchF))
  // Whoever comes in without looking is led round the porch, into the shed with the hats.
  still((s) => {
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.5) / 5
      const f = at(porchF, [PORCH.long + 4.9 * (1 - k), 0, 1.9 - 3.5 * k], LEADS)
      box(s, at(f, [0, 0.75, 0], 0, 0, ((i * 3) % 4 - 1.5) * 0.02), [0.57, 0.6, 0.09], i % 2 ? red : wheat, STUFF.wood)
      box(s, at(f, [0.5, 0.6, -0.1]), [0.09, 1, 0.09], canvas)
    }
  }, (s) => box(s, at(porchF, [PORCH.long + 2.45, 0.9, 0.15], LEADS), [3.05, 1.2, 0.14], canvas))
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
