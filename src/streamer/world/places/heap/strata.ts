import { oldCar } from '../../cast'
import { fleshed } from '../../cast/craft/flesh'
import { atIn, box, dice, FLOATS, hex, mul, Sink, stamp, turned } from '../../../deadwatch/ending/mesh'
import * as P from '../../../roll/props'
import { Distant } from '../../../roll/props/kit'
import { STUFF, type Floor, type Prop, type Put, type RGB, type Site, type V3 } from '../../types'
import { WAY } from './down'
import { wagon } from './far'
import { snow } from './snow'
import { clearOfTea } from './foot'
import { bear, layerAt, LAYERS, outAt, slopeAt, TERRACE, type Layer } from './shape'

// What the mountain is made of: six layers of what he threw away, the oldest at the bottom. Large pieces, half sunk and leaning
// down the hill, then a gap, then small ones along the road.

type Make = (s: Sink, f?: ReturnType<typeof turned>, ...args: number[]) => void
/** `size` is how many times as large as in the climb, `r` how much room it takes, `sunk` how much of it is in the mountain. */
interface Large {
  make: Make
  solid?: (s: Sink) => void
  plain?: Make
  args?: number[]
  n: number
  size: number
  r: number
  sunk: number
  lean: readonly [number, number]
  floor: Floor
  front?: 'z'
}

/** The old red car, asleep. What is dyed has to be plain triangles, and it is stood on as well: so its coarsest net does. */
const wreck: Make = (s, f = turned([0, 0, 0], 0)) => {
  const part = new Sink()
  oldCar(part, f, { tired: 1 })
  stamp(s, fleshed(part, 0), turned([0, 0, 0], 0))
}
/** An umbrella and a surfboard from far away, where eight sides and one plank do. */
const parasol: Make = (s, f = turned([0, 0, 0], 0)) => {
  if (!(s instanceof Distant)) return P.umbrella(s, f)
  box(s, { ...f, o: atIn(f, [0, 1.6, 0]) }, [0.09, 1.6, 0.09], hex(0x302035), STUFF.metal)
  const rim = (i: number): V3 => atIn(f, [2.4 * Math.cos((i * Math.PI) / 4), 2.0, 2.4 * Math.sin((i * Math.PI) / 4)])
  s.room(48)
  for (let i = 0; i < 8; i++) for (const [a, b, up] of [[i + 1, i, 1], [i, i + 1, -1]] as const) for (const p of [atIn(f, [0, 3.41, 0]), rim(a), rim(b)])
    s.corner(p[0], p[1], p[2], f.y[0] * up, f.y[1] * up, f.y[2] * up,
      i % 2 ? hex(0xffbd17) : hex(0xef273a), STUFF.cloth)
}
const board: Make = (s, f = turned([0, 0, 0], 0)) => {
  box(s, { ...f, o: atIn(f, [0, 0.14, 0]) }, [2.55, 0.13, 1], hex(0xfff5d7), STUFF.gloss)
  box(s, { ...f, o: atIn(f, [0, 0.28, 0]) }, [2.55, 0.01, 0.25], hex(0xef273a), STUFF.gloss)
}

// An umbrella is in it down to its rim: nobody gets under one, where no eye finds him.
const LARGE: Record<Layer['id'], readonly Large[]> = {
  plate: [
    { make: P.carton, solid: P.cartonSolid, n: 14, size: 4.2, r: 5.4,
      sunk: 0.45, lean: [0.1, 0.5], floor: 'card', front: 'z' },
    ...[0, 1, 2, 3, 4].map((c): Large => ({ make: P.brick, args: [c], n: 4, size: 3.4, r: 5, sunk: 0.35, lean: [-0.2, 0.5], floor: 'plate' })),
  ],
  trail: [
    { make: P.coveredWagon, plain: wagon, n: 2, size: 1.7, r: 7.6, sunk: 0.3, lean: [0.5, 0.75], floor: 'wood' },
    { make: P.barrel, n: 16, size: 2.9, r: 3.2, sunk: 0.4, lean: [0.2, 0.9], floor: 'wood' },
    { make: P.wagonWheel, n: 14, size: 3, r: 3.4, sunk: 0.42, lean: [0.1, 0.5], floor: 'wood', front: 'z' },
  ],
  rally: [
    { make: P.tyre, n: 20, size: 3.2, r: 3.4, sunk: 0.3, lean: [0.2, 1.3], floor: 'rubber' },
    { make: P.roadside, solid: P.cone, plain: P.cone, n: 13, size: 4, r: 2.6,
      sunk: 0.3, lean: [0.15, 0.7], floor: 'rubber' },
    ...[0, 1, 2].map((c): Large => ({ make: P.roadSign, args: [c], n: 3, size: 2.3, r: 2.6, sunk: 0.38, lean: [0.1, 0.5], floor: 'metal', front: 'z' })),
    { make: wreck, plain: P.boxCar, n: 1, size: 1.5, r: 5, sunk: 0.25, lean: [0.5, 0.7], floor: 'metal' },
  ],
  coast: [
    { make: P.umbrella, plain: parasol, n: 8, size: 2, r: 5, sunk: 0.62, lean: [0.2, 0.6], floor: 'cloth' },
    { make: P.surfboard, plain: board, n: 9, size: 2.4, r: 3.4, sunk: 0.2, lean: [1, 1.35], floor: 'wood' },
    ...[0, 1].map((c): Large => ({ make: P.deckChair, args: [c], n: 5, size: 2.2, r: 2.6, sunk: 0.35, lean: [0.1, 0.5], floor: 'cloth' })),
  ],
  flips: [
    { make: P.strut, solid: P.strutSolid, n: 16, size: 3, r: 3.6, sunk: 0.38,
      lean: [0.1, 0.6], floor: 'metal', front: 'z' },
    { make: P.kicker, n: 5, size: 2.6, r: 5, sunk: 0.35, lean: [0.2, 0.7], floor: 'rubber' },
  ],
  exit: [
    ...[0, 1, 2].map((c): Large => ({ make: P.suitcase, solid: s =>
      P.suitcaseSolid(s, c), args: [c], n: 5, size: 3.4, r: 3, sunk: 0.42,
        lean: [0.1, 0.6], floor: 'cloth', front: 'z' })),
    { make: P.tent, n: 4, size: 2.4, r: 4.6, sunk: 0.4, lean: [0.1, 0.4], floor: 'cloth' },
    { make: P.mattress, solid: P.mattressSolid, n: 5, size: 2.1, r: 4, sunk: 0.3, lean: [0.2, 0.8], floor: 'cloth' },
  ],
}
/** The small ones, along both edges of the road. */
const SMALL: Record<Layer['id'], readonly (readonly [Make, number[], number])[]> = {
  plate: [[P.brick, [0], 1.1], [P.brick, [1], 1.1], [P.brick, [2], 1.1], [P.carton, [], 1.2]],
  trail: [[P.barrel, [], 1.2], [P.plank, [], 1.5], [P.wagonWheel, [], 1.1]],
  rally: [[P.cone, [], 1.5], [P.tyre, [], 1.3], [P.roadSign, [1], 1]],
  // No flamingos: two dozen that are alive stand there (life.ts), and these stood in the middle of them.
  coast: [[P.deckChair, [1], 1.1], [P.surfboard, [], 0.9], [parasol, [], 0.62]],
  flips: [[P.strut, [], 1.1], [P.bunting, [], 1.1], [P.cone, [], 1.1]],
  exit: [[P.suitcase, [0], 1.3], [P.suitcase, [1], 1.2], [P.suitcase, [2], 1.4]],
}

/** Colour is for what one can touch: what is stuck in the mountain keeps a little more than half of its own. */
const KEPT = 0.6
function dyed(make: Make, args: readonly number[], tint: RGB): (s: Sink) => void {
  return (s) => {
    const part = s instanceof Distant ? new Distant() : new Sink()
    make(part, undefined, ...args)
    for (let i = 0; i < part.n; i += FLOATS) for (let k = 0; k < 3; k++)
      part.data[i + 6 + k] = part.data[i + 6 + k]! * KEPT + tint[k]! * (1 - KEPT)
    stamp(s, part, turned([0, 0, 0], 0))
  }
}

/** Where the great faces of the mountain are, and nothing else may be: bearings from and to, and heights. */
const KEEP: readonly (readonly [b0: number, b1: number, y0: number, y1: number])[] = [
  // the folder; what runs down past it
  [342, 14, 0, 24], [14, 40, 20, 41],
  // the tape's end and its bed; the shelf; the ruler and its bed
  [56, 70, 0, 23], [52, 84, 37.5, 42], [100, 121, 23, 29], [91, 109, 27, 42], [109, 130, 37.5, 42],
  // where he comes down behind the till roll, and the way to the gate
  [340, 40, 37, 42], [228, 262, 37.5, 42],
  // the screen
  [160, 200, 0, 34],
  // the gully, and the bottle with its fall
  [252, 266, 0, 41], [272, 300, 0, 21],
]
const kept = (b: number, y: number): boolean => KEEP.some(([a, c, y0, y1]) => y > y0 && y < y1 && (a < c ? b > a && b < c : b > a || b < c))

type Room = readonly [x: number, z: number, room: number]
/** `taken`: where something else stands already, and the large ones when it is done. Gives back where the smaller ones lie. */
export function* strata(site: Site, taken: Room[]): Generator<void, Room[], void> {
  const lesser: Room[] = []
  const free = (x: number, z: number, r: number): boolean => taken.every(([a, c, q]) => Math.hypot(a - x, c - z) > (q + r) * 0.82)
  let i = 0
  for (const [k, layer] of LAYERS.entries()) {
    const [low, high] = [layer.y, LAYERS[k + 1]?.y ?? TERRACE.y]
    for (const { make, solid, plain, args = [], n, size, r, sunk, lean, floor, front } of LARGE[layer.id]) {
      const draw = dyed(make, args, layer.tint)
      // Little fittings on the outside must not lift a prop or catch his wheel.
      const tall = tallOf(solid ?? draw) * size
      const prop: Prop = { id: `heap.large.${i++}`, draw,
        far: plain && dyed(plain, args, layer.tint), solid: solid ?? true, floor, seen: 420 }
      for (let put = 0, tries = 0; put < n && tries < 90; tries++) {
        const [b, y] = [site.dice() * 360, low + 0.6 + site.dice() * (high - low - 1)]
        const [x, , z] = bear(b, slopeAt(y), 0)
        if (kept(b, y) || site.road(x, z) < r * 0.75 + 0.6 || !free(x, z, r)) continue
        taken.push([x, z, r])
        put++
        // Down the hill, more or less, and its top further than its foot. Where the receipt comes down there is nothing.
        const down = ((b - 90) * Math.PI) / 180 + (site.dice() - 0.5) * 1.1
        const over = lean[0] + site.dice() * (lean[1] - lean[0])
        const how: Put = { of: layer.id, y: -tall * sunk * (0.8 + site.dice() * 0.4), size: size * (0.88 + site.dice() * 0.28),
          yaw: front === 'z' ? down + Math.PI / 2 : down, tilt: front === 'z' ? [over, (site.dice() - 0.5) * 0.5] : [(site.dice() - 0.5) * 0.5, -over] }
        if (!WAY.some((p) => Math.hypot(p[0] - x, p[2] - z) < r * 0.7 + 3 && p[1] < site.land(x, z) + tall * (1 - sunk) + 1) && clearOfTea(x, z)) site.put(prop, x, z, how)
      }
      yield
    }
  }
  ledges(site)
  yield* snow(site, (b, y, r) => {
    const [x, , z] = bear(b, slopeAt(y), 0), fits = !kept(b, y) && site.road(x, z) > r + 0.8 && free(x, z, r * 0.7)
    if (fits) lesser.push([x, z, r])
    return fits
  })
  yield
  // Along the road on both sides, two or three together and then nothing for a while.
  const small = new Map<string, Prop>()
  const way = 2.2
  for (let b = 10, i = 0; b < 236; b += way, i++) {
    if (i % 12 === 11) yield
    if (site.dice() < 0.34) continue
    for (const side of [-1, 1]) {
      const y0 = roadAt(site, b)
      if (!y0) continue
      const [r0, y] = y0
      const r = r0 + side * (5.4 + site.dice() * 2.6)
      const [x, , z] = bear(b + (site.dice() - 0.5) * way, r, 0)
      if (site.road(x, z) < 0.9 || !free(x, z, 0.4) || (side > 0 && site.dice() < 0.4) || kept(b, y - side * 2)) continue
      const id = layerAt(y).id
      const list = SMALL[id]
      const which = Math.floor(site.dice() * list.length)
      const [make, args, size] = list[which]!
      const key = `${id} ${which}`
      let prop = small.get(key)
      if (!prop) small.set(key, prop = { id: `heap.small.${key}`, draw: dyed(make, args, LAYERS.find((l) => l.id === id)!.tint), seen: 90 })
      lesser.push([x, z, size * 1.2])
      site.put(prop, x, z, { of: id, y: -0.35, size: size * (0.85 + site.dice() * 0.5), yaw: site.dice() * 6.28, tilt: [(site.dice() - 0.5) * 0.9, (site.dice() - 0.5) * 0.9] })
    }
  }
  yield
  return lesser
}

/** The wide way at a bearing: how far out its middle is, and how high it lies. */
export function roadAt(site: Site, b: number): readonly [number, number] | null {
  let best: readonly [number, number] | null = null
  let least = -2
  for (let r = 34; r < 90; r += 1) {
    const [x, , z] = bear(b, r, 0)
    const d = site.road(x, z)
    if (d < least && outAt(x, z) < 90) [least, best] = [d, [r, site.land(x, z)]]
  }
  return best
}

function tallOf(draw: (s: Sink) => void): number {
  const s = new Sink()
  draw(s)
  let high = 0
  for (let i = 1; i < s.n; i += FLOATS) high = Math.max(high, s.data[i]!)
  return high
}

// A few sheets project past the cut bank. Sink the back under the actual ground and let the
// torn edge droop. Use a separate seed so scenery, the road and its obstacles all stay put.
function ledges(site: Site) {
  const stock = [0xc2bca1, 0x938274, 0xb5a08a, 0x908b81, 0xaca798, 0x778a94].map(hex)
  site.draw(s => {
    for (let i = 1; i < 960; i++) {
      const angle = dice(i * 13) * 360, y = 10 + 27 * dice(i * 7)
      const r = slopeAt(y)
      const [x, , z] = bear(angle, r, 0), top = site.land(x, z)
      if (kept(angle, y) || site.road(x, z) < 2) continue
      const down = bear(angle, r + 0.7, 0)
      if (top - site.land(down[0], down[2]) < 0.51) continue
      const f = turned([x, top, z], angle * Math.PI / 180)
      const colour = stock[i % stock.length], half = 0.41 + dice(i) * 0.72
      const reach = 0.34 + 0.42 * dice(5 * i)
      const edge = (j: number, dy = 0): V3 =>
        atIn(f, [half * (j / 2 - 1), -0.14 - 0.055 * dice(3 * i + j) + dy, reach * (0.72 + 0.28 * dice(7 * i + j))])
      const root = (j: number) => atIn(f, [half * (j / 2 - 1), -0.04, -0.39])
      for (let j = 0; j < 4; j++) {
        s.quad(root(j), root(j + 1), edge(j + 1), edge(j), f.y, colour, STUFF.paper)
        s.quad(edge(j), edge(j + 1), edge(j + 1, -0.048), edge(j, -0.048), f.z, mul(colour, 0.67), STUFF.card)
      }
    }
  }, { seen: 68 })
}
