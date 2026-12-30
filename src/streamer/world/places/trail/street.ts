import { box, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { block } from '../../../roll/props/kit'
import { machine } from '../../isle/machine'
import { find } from '../../isle/finds'
import { narrow } from '../../ride/narrow'
import { STUFF, type Site } from '../../types'
import { arrives } from './arrive'
import { at } from './bake'
import { bankDoor } from './bank'
import { dress } from './dress'
import { windWheel } from './fan'
import { WALK, walk } from './fronts'
import { wornFolder } from './folder'
import { down, GATE, type Along } from './ground'
import { hotelFront } from './hotel'
import { quay } from './quay'
import { fairyLights } from './lights'
import { lints } from './lint'
import { townRises } from './rise'
import { store } from './store'
import { canvas, gate, gateSolid, porch, porchSolid, red, river, shed, SHED, shedSolid, wheat } from './town'
import { townEye } from './townEye'
import { washing } from './washing'

// Where the town stands: one street, and everything in it looks at it.

/** How many posts the fort's wall has on the river's side of the gate and on the other. */
const WALLS = [3, 2] as const
/** Two fences before the porch, like the head of an arrow: whoever keeps to the middle of the street is turned aside into one of the sheds, and nobody gets in behind them. */
const LEAD = { tip: [7.6, 0.3], ends: [[4.2, -2.4], [4.2, 2.4]] } as const
/** Where everything stands: metres down the street and to its left, and which way it looks: up the street to whoever comes, or across it from its south or its north side. */
const PLAN = {
  bank: [6.6, 9.6, 'south'], machine: [13.4, 9.8, 'south'], saloon: [19.8, 9.6, 'south'], hotel: [28.6, 9.6, 'south'], undertaker: [28.4, -9.4, 'north'],
  hats: [39, -5.1, 'up'], porch: [39, 0, 'up'], pianos: [39, 5.1, 'up'], gate: [GATE.u, GATE.v, 'up'],
} as const
const LOOKS = { up: Math.PI, south: -Math.PI / 2, north: Math.PI / 2 } as const
const spotOf = (id: keyof typeof PLAN): Along => {
  const [u, v, looks] = PLAN[id], p = down(u, v)
  return { ...p, yaw: p.yaw + LOOKS[looks] }
}

export function* town(site: Site): Generator<void, void, void> {
  const on = (id: keyof typeof PLAN): Frame => {
    const { x, z, yaw } = spotOf(id)
    return turned([x, site.land(x, z), z], yaw)
  }
  const still = (draw: (s: Sink) => void, solid: (s: Sink) => void): void => {
    site.draw(draw, { seen: 500 })
    site.draw(solid, { solid: 'only', floor: 'wood' })
  }
  const along = down(PLAN.porch[0]).yaw
  const g = on('gate')
  still((s) => gate(s, g, WALLS), (s) => gateSolid(s, g, WALLS))
  yield
  const [h, p, porchF] = [on('hats'), on('pianos'), on('porch')]
  still((s) => shed(s, h, 'HATS'), (s) => shedSolid(s, h))
  yield
  still((s) => shed(s, p, 'PIANOS', river), (s) => shedSolid(s, p))
  yield
  still((s) => porch(s, porchF), (s) => porchSolid(s, porchF))
  // Out of a shed the eye comes behind him, and not through its side.
  for (const { x, z } of [spotOf('hats'), spotOf('pianos')]) narrow({ x, z, yaw: along, wide: 2 * SHED.wide, long: 2 * SHED.long, low: 4.3 })
  narrow({ x: g.o[0], z: g.o[2], yaw: spotOf('gate').yaw + Math.PI, wide: 8, long: 1.6, low: 5.4 })
  // Whoever comes in without looking is led round the porch.
  for (const end of LEAD.ends) {
    const [from, to, n] = [LEAD.tip, end, 4], long = Math.hypot(from[0] - to[0], from[1] - to[1])
    const fence = (k: number): Frame => at(porchF, [from[0] + (to[0] - from[0]) * k, 0, from[1] + (to[1] - from[1]) * k], Math.atan2(from[1] - to[1], to[0] - from[0]))
    still((s) => {
      for (let i = 0; i < n; i++) {
        const f = fence((i + 0.5) / n)
        block(s, at(f, [0, 0.75, 0], 0, 0, ((i * 3) % 4 - 1.5) * 0.02), [long / n / 2 - 0.03, 0.55, 0.09], i % 2 ? red : wheat, 0.04, STUFF.matt)
        block(s, at(f, [long / n / 2, 0.6, 0]), [0.09, 1, 0.12], canvas, 0.04)
      }
    }, (s) => box(s, at(fence(0.5), [0, 0.9, 0]), [long / 2, 1.2, 0.14], canvas))
  }
  const houses = { undertaker: on('undertaker'), saloon: on('saloon'), bank: on('bank'), hotel: on('hotel') }
  townRises(site, houses)
  hotelFront(site, houses.hotel)
  bankDoor(site, houses.bank)
  for (const [i, id] of (['undertaker', 'saloon'] as const).entries()) still((s) => walk(s, houses[id], 4, i + 1), (s) => box(s, at(houses[id], [WALK.out / 2 + 0.2, 0, 0]), [WALK.out / 2, WALK.high, 4], canvas))
  yield
  fairyLights(site, { ...houses, hats: h, pianos: p })
  washing(site, 4.5, -10.4)
  windWheel(site, -214.6, 106.4, 0.25)
  lints(site)
  yield
  yield* dress(site)
  wornFolder(site)
  yield
  quay(site)
  store(site, { hats: h, pianos: p, porch: porchF }, along)

  townEye(site, PLAN.porch[0])
  arrives(site)
  // It falls on him.
  find(site, 'cowboy', h.o[0], h.o[2], { y: 3.1 })
  // Between the bank and the saloon, where people have money.
  const m = spotOf('machine'), before = down(PLAN.machine[0], PLAN.machine[1] - 8)
  machine(site, 'trailWest', m.x, m.z, m.yaw)
  site.spot('machine', before.x, before.z, m.yaw + Math.PI)
}
