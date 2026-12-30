// Maple Drive, in the evening: their own house with the wagon before it, the neighbours whom the storm takes while they pack, eight
// houses down the road, somebody who gives away his boxes, and Mr. Hobbs.
import { atIn, box, hex, mul, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, gold, green, ink, lathe, line, oak, pink, puff, red, sides, tau, white } from '../../../roll/props/kit'
import { oldCar } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { garage, house, houseSolid, PAINTWORK } from '../../places/exit/house'
import { dustbin, GANTRY, gantry, gantrySolid, letterbox } from '../../places/exit/roadside'
import { LAMP } from '../../places/exit/luggage'
import { say } from '../../ride/moments'
import { CARTON } from '../../ride/things'
import { board, CHALK, INK, write } from '../../signs'
import { STUFF, type LooseKind, type Place, type Prop, type Site } from '../../types'
import { lumps } from './odd'
import { hendersons } from './others'
import { asphalt, bridge, guides, kerbs, lines, rails, strip } from './road'
import { at as wayAt, beside, FROM, GAP, LONG } from './way'

const start = wayAt(0)
/** Their own drive: the wagon stands in it, its nose to the door. */
export const DRIVE = { x: start.x - 9, z: start.z, yaw: Math.PI }
/** Their house, and the four the storm takes while they pack: the middle of each. */
export const HOME = { x: start.x - 27, z: start.z }
export const NEIGHBOURS = [
  { x: start.x - 92, z: start.z + 26 }, { x: start.x - 76, z: start.z - 24 }, { x: start.x - 58, z: start.z + 23 }, { x: start.x - 48, z: start.z - 30 }, { x: start.x - 34, z: start.z + 27 },
] as const
/** The eight down the road: how far along, on which side, how far off, and which paint. */
const HOUSES: readonly (readonly [way: number, side: number, off: number, paint: number])[] = [
  [38, 1, 19, 1], [44, -1, 20, 2], [84, 1, 20, 3], [92, -1, 21, 4], [138, 1, 21, 2], [146, -1, 19, 0], [198, -1, 20, 1], [206, 1, 20, 4], [262, 1, 21, 3], [256, -1, 20, 2], [312, 1, 21, 0], [316, -1, 22, 4],
]
/** Mr. Hobbs mows his lawn. That is all, for ever. */
export const HOBBS = 112
/** Where the boxes stand that he gives away, and where the gantry spans the road. */
export const CARTONS = 170
export const GANTRY_AT = 236

const homes: Prop[] = PAINTWORK.map((paint, i) => ({ id: `lastExit.house${i}`, draw: (s: Sink) => house(s, undefined, paint, 1), solid: houseSolid, seen: 420 }))
const garages: Prop[] = PAINTWORK.map((paint, i) => ({ id: `lastExit.garage${i}`, draw: (s: Sink) => garage(s, undefined, paint, 0), solid: true as const, seen: 300 }))

const leaf = [hex(0x4f9a4a), hex(0x78b64e), hex(0xd08a3a)], hedge = hex(0x3f8a4c)
/** A round tree, as children draw it. */
const tree = (c: number): Prop => ({
  id: `lastExit.tree${c}`, seen: 300,
  draw(s) {
    lathe(s, turned([0, 0, 0], 0), [[0, 0.42], [0.5, 0.28], [3, 0.24]], oak, 8)
    line(s, turned([0, 0, 0], 0), [0, 2.4, 0], [0.7, 3.6, 0.3], 0.13, oak)
    for (const [x, y, z, r] of [[0, 4.6, 0, 1.9], [1.05, 4.1, 0.5, 1.25], [-1, 4, -0.4, 1.35], [0.2, 5.9, -0.2, 1.25]] as const)
      puff(s, turned([x, y, z], x), [r, r * 0.9, r], leaf[c]!, 11, STUFF.leaves)
  },
  far(s) {
    box(s, turned([0, 1.4, 0], 0), [0.24, 1.4, 0.24], oak)
    puff(s, turned([0, 4.8, 0], 0), [2.1, 2.2, 2.1], leaf[c]!, 6, STUFF.leaves)
  },
  solid: (s) => lathe(s, turned([0, 0, 0], 0), [[0, 0.42], [3, 0.3]], oak, 6),
})
const TREES = [0, 1, 2].map(tree)
const HEDGE: Prop = { id: 'lastExit.hedge', seen: 200, draw: (s) => block(s, turned([0, 0.55, 0], 0), [2, 0.6, 0.45], hedge, 0.25, STUFF.leaves), solid: true, floor: 'grass' }
const FENCE: Prop = {
  id: 'lastExit.fence', seen: 160,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    for (const y of [0.4, 0.85]) box(s, at(f, [0, y, 0]), [2, 0.06, 0.035], white)
    for (let i = 0; i < 7; i++) {
      box(s, at(f, [-1.75 + i * 0.58, 0.6, 0.04]), [0.12, 0.58, 0.03], white)
      box(s, at(f, [-1.75 + i * 0.58, 1.18, 0.04], 0, 0, tau / 8), [0.085, 0.085, 0.03], white)
    }
  },
}
const LAMP_POST: Prop = {
  id: 'lastExit.lamp', seen: 320,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    lathe(s, f, [[0, 0.24], [0.5, 0.16], [0.6, 0.1]], ink, 8)
    line(s, f, [0, 0.4, 0], [0, 5.4, 0], 0.09, ink, 6)
    line(s, f, [0, 5.4, 0], [1.3, 5.75, 0], 0.07, ink, 6)
    puff(s, at(f, [1.45, 5.6, 0]), [0.42, 0.2, 0.3], LAMP, 10, STUFF.glow)
    lathe(s, at(f, [1.45, 5.66, 0]), [[0, 0.46], [0.16, 0.2]], ink, 10, 0, 'top')
  },
  solid: (s) => line(s, turned([0, 0, 0], 0), [0, 0, 0], [0, 5.4, 0], 0.16, ink, 5),
}
const LETTERBOXES = [red, gold, green].map((c, i): LooseKind => ({
  id: `lastExit.letterbox${i}`, shape: 'post', half: [0.3, 0.85, 0.3], mass: 0.12, bounce: 0.3, noise: 'tin', back: 0,
  draw: (s) => letterbox(s, turned([0, -0.85, 0], 0), c),
}))
export const DUSTBIN: LooseKind = {
  id: 'lastExit.dustbin', shape: 'post', half: [0.5, 0.68, 0.5], mass: 0.16, bounce: 0.35, noise: 'tin', back: 0, draw: (s) => dustbin(s, turned([0, -0.68, 0], 0)),
}

/** What lies about before a house where children live. */
function toys(s: Sink, f: Frame, i: number) {
  if (i % 3 === 0) {
    // A paddling pool.
    lathe(s, f, [[0, 1.5], [0.42, 1.62], [0.48, 1.5], [0.42, 1.38], [0.3, 1.36]], pink, 20, 1, 'none')
    lathe(s, at(f, [0, 0.3, 0]), [[0, 1.38], [0.01, 1.38]], hex(0x8fdcf5), 20, STUFF.water, 'top')
    puff(s, at(f, [0.4, 0.42, 0.3]), [0.22, 0.17, 0.17], gold, 8)
    puff(s, at(f, [0.57, 0.6, 0.3]), [0.12, 0.12, 0.12], gold, 7)
  } else if (i % 3 === 1) {
    // A swing on two frames.
    for (const x of sides) for (const z of sides) line(s, f, [1.7 * x, 0, 0.8 * z], [1.5 * x, 2.7, 0], 0.07, red, 6)
    line(s, f, [-1.6, 2.7, 0], [1.6, 2.7, 0], 0.07, red, 6)
    for (const x of [-0.7, 0.6]) {
      const d = x < 0 ? 0.35 : -0.1
      for (const k of sides) line(s, f, [x + k * 0.25, 2.7, 0], [x + k * 0.25, 0.75, d], 0.02, ink, 4)
      box(s, at(f, [x, 0.72, d]), [0.33, 0.04, 0.15], gold)
    }
  } else {
    // Washing.
    for (const x of sides) line(s, f, [2.4 * x, 0, 0], [2.4 * x, 2.1, 0], 0.06, oak, 6)
    line(s, f, [-2.4, 2.05, 0], [2.4, 2.05, 0], 0.02, ink, 4)
    ;[[-1.6, 0.42, 0.55, white], [-0.6, 0.36, 0.42, pink], [0.45, 0.5, 0.6, hex(0x9fc8f0)], [1.6, 0.35, 0.5, gold]].forEach(([x, w, h, c]) =>
      block(s, at(f, [x as number, 2.02 - (h as number), 0], 0, 0.06), [w as number, h as number, 0.02], c as typeof red, 0.02, STUFF.cloth))
  }
}

/** Beside the road, facing it. */
const facing = (way: number, side: number) => wayAt(way).yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2)

function lawn(site: Site, way: number, side: number, off: number, paint: number, i: number) {
  const [x, , z] = beside(way, side * off), yaw = facing(way, side)
  site.put(homes[paint]!, x, z, { yaw })
  const g = beside(way + 11 * side, side * (off + 2.5))
  site.put(garages[paint]!, g[0], g[2], { yaw })
  for (const [k, d] of [[-7.5, 14.5], [17.5, 14]] as const) {
    const t = beside(way + k * side, side * (d + site.dice() * 2 - (side < 0 ? 4 : 0)))
    site.put(TREES[(i + (k > 0 ? 1 : 0)) % 3]!, t[0], t[2], { yaw: site.dice() * 6, size: 0.85 + site.dice() * 0.35 })
  }
  for (let k = 0; k < 4; k++) {
    const p = beside(way - 7.2 + k * 4, side * 7.7)
    if (Math.abs(k * 4 - 7.2) < 1.6 || Math.abs(-7.2 + k * 4 - 11 * side) < 4) continue
    site.put(i % 2 ? FENCE : HEDGE, p[0], p[2], { yaw: wayAt(way).yaw })
  }
  const l = beside(way + 7.6 * side, side * 6.7)
  site.loose(LETTERBOXES[i % 3]!, l[0], l[2], { yaw })
  const b = beside(way + 14.6 * side, side * 6.9)
  if (i % 2) site.loose(DUSTBIN, b[0], b[2])
  const t = beside(way - 9.5 * side, side * (off - 6.5))
  site.draw((s) => toys(s, turned([t[0], site.land(t[0], t[2]), t[2]], yaw + 0.4), i), { seen: 160 })
}

export const street: Place = {
  id: 'street', file: 'last exit', x: -420, z: 0, rx: 0, rz: 0,
  *build(site) {
    site.draw((s) => asphalt(s, 0, GAP.from), { solid: true, floor: 'road', seen: 900 })
    site.draw((s) => asphalt(s, GAP.to, LONG), { solid: true, floor: 'road', seen: 900 })
    yield
    site.way({ id: 'road', points: Array.from({ length: Math.floor(LONG / 12) }, (_, i) => beside(i * 12, 0)) })
    const drives = HOUSES.map(([w, side]) => [w + 11 * side, side] as const)
    site.draw(lines, { seen: 260 })
    site.draw((s) => kerbs(s, drives), { solid: true, seen: 260 })
    site.draw(bridge, { seen: 500 })
    site.draw(rails, { seen: 400 })
    site.draw(guides, { solid: 'only', airy: true, floor: 'metal' })
    site.draw((s) => { for (const [w, side] of drives) strip(s, w - 2.4, w + 2.4, side * 5, side * 17.2, 0.04, hex(0xcfc3c4), 0) }, { seen: 260 })
    yield
    HOUSES.forEach(([w, side, off, paint], i) => lawn(site, w, side, off, paint, i))
    yield
    // Their own: the house, its garage full of what did not fit last year.
    const home = turned([HOME.x, site.land(HOME.x, HOME.z), HOME.z], 0)
    site.draw((s) => {
      house(s, home, PAINTWORK[0], 1)
      garage(s, at(home, [1.6, 0, -10.2]), PAINTWORK[0], 1)
      // The drive, two strips and a kerb.
      for (const z of sides) box(s, at(home, [16.6, 0.03, z * 1.6]), [10.6, 0.06, 0.6], hex(0xcfc3c4), 0)
    }, { solid: true, seen: 500 })
    NEIGHBOURS.forEach(({ x, z }, i) => site.put(homes[(i + 1) % 5]!, x, z, { yaw: z > HOME.z ? Math.PI / 2 : -Math.PI / 2 }))
    for (const [x, z, k] of [[-8, 15, 0], [-6, -17, 1], [-21, 17, 2], [-40, 12, 1], [-44, -15, 0], [-66, 11, 2], [-70, -10, 1], [-86, 13, 0], [-90, -9, 2], [-30, 41, 1], [-52, 40, 0]] as const)
      site.put(TREES[k]!, start.x + x, start.z + z, { yaw: x, size: 0.9 + ((x * 7) % 5) * 0.06 })
    const box_ = [start.x + 1, start.z - 6.4] as const
    site.loose(LETTERBOXES[0]!, box_[0], box_[1], { yaw: 0 })
    site.loose(DUSTBIN, start.x - 2, start.z + 4.2)
    yield
    // Lamps, on alternate sides.
    for (let w = 22; w < FROM.bridge; w += 46) {
      const side = (w / 46 | 0) % 2 ? 1 : -1, p = beside(w, side * 6.3)
      site.put(LAMP_POST, p[0], p[2], { yaw: facing(w, side) })
    }
    // FREE: a wall of 24, on the right half of the road.
    const wall = turned(beside(CARTONS, 0, 0), wayAt(CARTONS).yaw)
    for (let row = 0; row < 5; row++) for (let i = 0; i < 5; i++) {
      const p = atIn(wall, [((i * 7 + row * 3) % 5) * 0.03, 0, 0.9 + i * 1.62 + (row % 2) * 0.3])
      if (row === 4 && i === 2) continue
      site.loose(CARTON, p[0], p[2], { y: p[1] + 0.02 + CARTON.half[1] * (1 + 2 * row), abs: true, yaw: wayAt(CARTONS).yaw + (site.dice() - 0.5) * 0.08 })
    }
    const free = beside(CARTONS - 9, 7.4)
    site.put(board('FREE', 'card', { post: 1.1 }), free[0], free[2], { yaw: wayAt(CARTONS).yaw + Math.PI + 0.3 })
    // A red car that somebody left at the kerb, three times. It is asleep, as long as nobody honks.
    for (const [w, side] of [[66, 1], [118, -1], [222, 1]] as const) {
      const p = beside(w, side * 7.1), f = turned([p[0], p[1], p[2]], wayAt(w).yaw + (side < 0 ? Math.PI : 0))
      site.draw((s) => { for (const [y, half] of [[1.06, [2.89, 0.6, 1.49]], [2.2, [1.6, 0.62, 1.36]]] as const) box(s, at(f, [y > 2 ? -0.3 : 0, y, 0]), half, red) }, { solid: 'only', floor: 'metal' })
      site.actor<{ honk: number }>({
        id: `lastExit.parked-${w}`, at: f.o, wakes: 90, seen: 260, begin: () => ({ honk: 0 }),
        step(me) { me.honk = Math.max(0, me.honk - 1 / 40) },
        heard(me, s) { me.honk = 1; say(s, 'honk', 2, f.o, 0.8) },
        draw(me, sink, s) { oldCar(sink, f, { honk: me.honk, tired: me.honk > 0 ? 0 : 1, live: me.honk > 0 ? lives(s, me, w) : undefined }) },
      })
    }
    const g = beside(GANTRY_AT, 0)
    // The title: one drives under it, tower and all.
    const big = turned(g, wayAt(GANTRY_AT).yaw), k = 1.62, up: Frame = { o: big.o, x: mul(big.x, k), y: mul(big.y, k), z: mul(big.z, k) }
    site.draw((s) => {
      gantry(s, up)
      const face = at(big, [(GANTRY.out - 0.03) * k, GANTRY.y * k, 0], -Math.PI / 2)
      // On its back, for whoever comes home.
      write(s, at(big, [0.4 * k, GANTRY.y * k + 0.2, 0], Math.PI / 2), 'HOME', { high: 3.4, wide: 15, lines: 1, colour: INK, seed: 6 })
      write(s, at(face, [0, 0.35, 0]), 'LAST EXIT', { high: 2.75, wide: 16.4, lines: 1, colour: LAMP, stuff: STUFF.flat, seed: 4, fat: 0.62 })
    }, { seen: 600 })
    site.draw((s) => gantrySolid(s, up), { solid: 'only' })
    site.actor(hendersons)
    site.actor(lumps)
  },
}
