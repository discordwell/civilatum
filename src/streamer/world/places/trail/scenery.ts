import { box, hex, turned, WORLD, type Sink } from '../../../deadwatch/ending/mesh'
import { lathe, line, oak, puff, sides, white } from '../../../roll/props/kit'
import { find } from '../../isle/finds'
import { land as island } from '../../land/height'
import { landBefore, mown, roadBefore } from '../runner/clear'
import { sign } from '../../signs'
import type { Prop, RGB, Site, V3 } from '../../types'
import { STUFF } from '../../types'
import { at, tinted } from './bake'
import { HILL, prairie } from './ground'
import { BLANKET } from './line'
import { BRIDGE, low } from './low'
import { gustAt } from './wind'
import { barrel, daisy, gangway, gangwaySolid, haySolid, haystack, plainDaisy } from './river'

// What only stands there: tall grass, daisies, the footbridge, the board into the river, rocks, signs. And the wind.

/** A clump of tall grass, 1.1 m high, dry and bent over. The painter bows what is made of `leaves`, and lets the sun through it. */
const grass: Prop = {
  id: 'prairie grass', seen: 180, plain: 26,
  draw(s) { blades(s, 11, 0.032, 3) },
  far(s) { blades(s, 4, 0.085, 1) },
}
/** The same with brown heads, where its feet are wet. */
const reed: Prop = { id: 'prairie reed', seen: 150, plain: 34, draw: (s) => reeds(s, 7, 6), far: (s) => reeds(s, 3, 3) }
const straw = [0xe9b34a, 0xd99a38, 0xf2c566, 0xc98a34].map(hex)
/** One blade from its foot over `n` points, thinner towards its tip. */
function blade(s: Sink, foot: V3, way: number, high: number, over: number, wide: number, c: RGB, n: number, stuff: number = STUFF.leaves): V3 {
  const [k, q] = [Math.cos(way), Math.sin(way)]
  const P = (u: number): V3 => [foot[0] + k * over * u * u, foot[1] + high * (u - 0.22 * u * u * u), foot[2] + q * over * u * u]
  s.room((n - 1) * 6 + 3)
  const put = (p: V3, w: number, u: number): void => s.corner(p[0] - q * w, p[1], p[2] + k * w, k * 0.3, 0.95, q * 0.3, tinted(c, 0.6 + 0.5 * u), stuff)
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n], [a, b] = [P(u), P(v)], [w, x] = [wide * (1 - u * 0.75), wide * (1 - v * 0.75)]
    put(a, -w, u)
    put(a, w, u)
    if (i === n - 1) { put(b, 0, v); break }
    put(b, x, v)
    put(a, -w, u)
    put(b, x, v)
    put(b, -x, v)
  }
  return P(1)
}
function blades(s: Sink, n: number, wide: number, bent: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (i % 3) * 0.5, r = 0.05 + (i % 4) * 0.07
    blade(s, [Math.cos(a) * r, -0.06, Math.sin(a) * r], a, 0.62 + ((i * 5) % 7) * 0.1, 0.2 + (i % 3) * 0.17, wide * (1 - (i % 3) * 0.2), straw[i % 4]!, bent)
  }
}
function reeds(s: Sink, n: number, round: number): void {
  const green = [0x9aa04a, 0xb59a48, 0x7f8f45].map(hex)
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.06 + (i % 4) * 0.09, high = 1.35 + ((i * 5) % 7) * 0.12, o: V3 = [Math.cos(a) * r, -0.3, Math.sin(a) * r]
    const tip = blade(s, o, a, high, 0.1 + (i % 3) * 0.1, round > 4 ? 0.035 : 0.09, green[i % 3]!, round > 4 ? 2 : 1, STUFF.cloth)
    if (i % 2 === 0) lathe(s, at(WORLD, [tip[0], tip[1] - 0.22, tip[2]]), [[0, 0.02], [0.03, 0.048], [0.27, 0.048], [0.31, 0.015], [0.42, 0.008]], hex(0x7a4526), round, STUFF.cloth, 'none')
  }
}

export const flower: Prop = { id: 'daisy', draw: (s) => daisy(s), far: (s) => plainDaisy(s), seen: 420 }
/** Tiny ones that are only for the eye. */
const bud: Prop = {
  id: 'little daisy', seen: 80, plain: 16,
  far(s) { for (let i = 0; i < 3; i++) { const [x, y, z]: V3 = [Math.cos(i * 2.1) * 0.3, 0.23 + i * 0.05, Math.sin(i * 2.1) * 0.3]; s.quad([x - 0.14, y, z - 0.05], [x + 0.05, y, z - 0.14], [x + 0.14, y, z + 0.05], [x - 0.05, y, z + 0.14], [0, 1, 0], white, STUFF.matt) } },
  draw(s) {
    for (let i = 0; i < 3; i++) {
      const g = at(WORLD, [Math.cos(i * 2.1) * 0.3, 0.2 + i * 0.05, Math.sin(i * 2.1) * 0.3], i)
      puff(s, g, [0.15, 0.03, 0.15], white, 6)
      puff(s, at(g, [0, 0.03, 0]), [0.06, 0.04, 0.06], hex(0xffbd17), 5)
    }
  },
}
const rock: Prop = {
  id: 'river rock', floor: 'stone', solid: true,
  draw(s) {
    const stone = hex(0xb9a3ad)
    puff(s, at(WORLD, [0, 0.2, 0], 0.4), [1.6, 1.5, 1.25], stone, 8, STUFF.stone)
    puff(s, at(WORLD, [0.9, -0.3, 0.8], 1.2), [0.9, 1.1, 0.8], tinted(stone, 0.92), 7, STUFF.stone)
  },
}
/** What is left of the quay there was before this one. */
const pile: Prop = {
  id: 'old pile', seen: 260, floor: 'wood',
  draw(s) { lathe(s, WORLD, [[-2.4, 0.3, hex(0x4d3a2f)], [0.5, 0.31, hex(0x7d5a3e)], [1.05, 0.3, hex(0xa87d55)], [2.15, 0.27, hex(0xc79a68)], [2.22, 0.2]], hex(0x7d5a3e), 9, STUFF.matt, 'top'); for (let i = 0; i < 3; i++) lathe(s, at(WORLD, [0, 1.35 + i * 0.085, 0], i, 0.05), [[-0.04, 0.3], [0, 0.35], [0.04, 0.3]], hex(0xd9b36a), 9, STUFF.cloth, 'none') },
  far(s) { lathe(s, WORLD, [[-2.4, 0.3, hex(0x6a4c38)], [2.2, 0.27]], hex(0x9a7350), 5, STUFF.matt, 'top') },
  solid(s) { lathe(s, WORLD, [[-2.4, 0.3], [2.2, 0.3]], white, 6) },
}
export const HAY = { x: -200, z: 142 } as const
/** The plank from the bank to the wagon, and the landing stage at its end, on which one can turn round. */
export const PLANK = { from: [-215.9, 2.72, 82.2] as V3, to: [-211.9, 1.36, 69] as V3 } as const
export const LOG = { from: [-159.4, 7.75, 71.4] as V3, to: [-172.6, -0.1, 59.6] as V3 } as const
/** Where the tiny wagon stands, in the middle of the current; and how far aside its barrel. */
const MOUTH = { x: -286, y: 4, z: 37.7 } as const, ARM = 3.9
export const STAGE = { at: [-211.2, 1.3, 67.6] as V3, long: 3.1, wide: 1.75 } as const

export function* scenery(site: Site): Generator<void, void, void> {
  // As it was before the road that comes back here (places/runner/clear.ts), or all of it would stand somewhere else.
  const road = roadBefore(site.road), high = landBefore(site.land, island)
  let n = 0
  // In drifts along the crests of the waves, thinner between them.
  for (let i = 0; i < 24000 && n < 1400; i++) {
    const [x, z] = [-330 + site.dice() * 190, 40 + site.dice() * 140]
    const crest = Math.sin((0.8 * x + z) / 9) * 0.5 + 0.5
    if (site.dice() > crest * crest * 0.9 + 0.03 || !prairie(x, z) || high(x, z) < 2.8 || road(x, z) < 1.4) continue
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 4 || Math.hypot(x + 178, z - 91) < 24 || (x > -214 && x < -190 && z > 105 && z < 118)) continue
    const how = { yaw: site.dice() * 6.3, size: 0.8 + site.dice() * 0.6 }
    // Where the four stand with their blanket it is trodden down.
    if (!mown(x, z, 0.8) && Math.hypot(x - BLANKET.at[0], z - BLANKET.at[2]) > 5) site.put(grass, x, z, how)
    if (++n % 40 === 0) yield
  }
  for (let i = 0; i < 260; i++) {
    const [x, z] = [-330 + site.dice() * 190, 40 + site.dice() * 140]
    if (!prairie(x, z) || high(x, z) <= 2.8 || road(x, z) <= 0.8) continue
    const yaw = site.dice() * 6
    if (!mown(x, z, 0.5)) site.put(bud, x, z, { yaw })
  }

  // Where the river is slow they stand in it: under the quay, and down to the footbridge. Never where he has to get out of the water.
  for (const [x0, z0, x1, z1, many] of [[-203, 80.2, -192, 76.4, 16], [-190, 74.4, -182, 71.6, 9], [-243, 60.4, -262, 50.6, 18], [-170, 71.6, -165, 69.4, 6]] as const) for (let i = 0; i < many; i++) {
    const u = site.dice(), x = x0 + (x1 - x0) * u + site.dice() * 1.6 - 0.8, z = z0 + (z1 - z0) * u + site.dice() * 2.4 - 1.2
    if (Math.abs(site.land(x, z) - 0.3) < 1.1) site.put(reed, x, z, { yaw: site.dice() * 6, size: 0.8 + site.dice() * 0.5 })
  }

  for (const [x, z, y, size, tip] of [[-181.6, 72.6, 0.1, 1.05, 0.08], [-184.2, 73.6, -0.4, 1, -0.12], [-187.6, 74.6, 0.5, 1.15, 0.05], [-190.2, 75.6, -0.7, 0.95, 0.16], [-193.4, 77.2, 0.1, 1.05, -0.06], [-196.4, 78.6, -0.3, 1, 0.1], [-178.4, 72.2, -0.6, 0.9, -0.15],
    [-186, 71.6, -0.9, 0.9, 0.2], [-191.8, 73.4, -0.8, 0.95, -0.1]] as const) site.put(pile, x, z, { y: 0.35 + y, abs: true, yaw: x, size, tilt: [tip, -tip * 0.6] })
  for (const [x, z, size] of [[-183, 74.6, 0.55], [-189.4, 77, 0.7], [-194.6, 79.4, 0.5], [-199.2, 80.6, 0.62], [-176.4, 73.2, 0.6]] as const) site.put(rock, x, z, { y: 0.5, abs: true, yaw: x, size })

  yield
  // The hill of daisies, and the way up left free.
  const there: [number, number][] = []
  for (let i = 0; i < 400 && there.length < 30; i++) {
    const [a, r] = [site.dice() * 6.283, 2.6 + Math.sqrt(site.dice()) * (HILL.r - 3.5)]
    const [x, z] = [HILL.x + Math.cos(a) * r, HILL.z + Math.sin(a) * r]
    if (there.some(([p, q]) => Math.hypot(p - x, q - z) < 2.1) || (Math.abs(x - HILL.x) < 3.3 && (z < HILL.z + 1 || z > HILL.z)) && Math.abs(x - HILL.x) < 3.2) continue
    there.push([x, z])
    site.put(flower, x, z, { yaw: site.dice() * 6.3, size: 0.85 + site.dice() * 0.35 })
  }
  sign(site, 'do not eat', 'card', HILL.x + 3.4, HILL.z - 13.5, { yaw: Math.PI / 2 - 0.2, bite: true })

  yield
  // Over the river, and into it.
  low(site)
  sign(site, 'NOT FOR OXEN', 'wood', BRIDGE.x - 5.8, BRIDGE.z + 2.4, { yaw: -Math.PI / 2 - 0.35 })
  plank(site, PLANK.from, PLANK.to, 2.4)
  const stage = turned(STAGE.at, (158 * Math.PI) / 180)
  site.draw((s) => {
    for (let i = 0; i < 7; i++) box(s, at(stage, [-STAGE.long + (i + 0.5) * (STAGE.long * 2 / 7), -0.1, 0]), [STAGE.long / 7 - 0.02, 0.1, STAGE.wide], tinted(hex(0xe58437), i % 2 ? 0.9 : 1.05), STUFF.wood)
  })
  site.draw((s) => box(s, at(stage, [0, -0.1, 0]), [STAGE.long, 0.1, STAGE.wide], white), { solid: 'only', floor: 'wood' })
  const drum: Prop = { id: 'trail-drum', draw: barrel, plain: 21 }
  for (const x of sides) for (const z of sides) {
    const { o } = at(stage, [x * 2.2, -1.75, z * 0.8])
    site.put(drum, o[0], o[2], { y: o[1], abs: true, yaw: 158 * Math.PI / 180 })
  }
  // On its far side, where one reads it and it is never before the eye.
  sign(site, 'OXEN DO NOT SWIM', 'wood', -210.4, 81.8, { yaw: -2.5 })
  site.spot('oxen', -210.4, 81.8, -2.5)
  // By the ring's bridge a board goes into the water: that is where the log begins.
  plank(site, LOG.from, LOG.to, 3)
  // And another one askew beside it, to the bank: between the two there was a crack just as wide as his wheel, and he hung in it, with two on top, for two and a half seconds (a stranger, 2026-12-31).
  plank(site, [-160, 7.62, 72.8], [-167.6, 4.42, 71.5], 3.2)
  for (const [x, z, size] of [[-252, 48.6, 1.15], [-262, 36.8, 1.3], [-270, 43.4, 1.05]] as const)
    site.put(rock, x, z, { y: 0.35, abs: true, yaw: x, size })

  yield
  site.put({ id: 'trail-hay', draw: haystack, solid: s => haySolid(s, WORLD), plain: 30, floor: 'cloth' },
    HAY.x, HAY.z, { yaw: 0.4 })
  site.spot('land', HAY.x, HAY.z, 2.2, site.land(HAY.x, HAY.z) + 3)

  // A barrel in the river's mouth, and on it a pole with an arm out over the water. On its end stands the smallest wagon of all: afloat he
  // does not reach it, not even with the ring round him. It takes a jump.
  const tub = turned([MOUTH.x, -0.55, MOUTH.z + ARM], Math.PI / 2)
  site.put(drum, tub.o[0], tub.o[2], { y: tub.o[1], abs: true, yaw: Math.PI / 2 })
  site.draw(s => barrel(s, tub), { solid: 'only', floor: 'wood' })
  site.draw((s) => {
    const y = MOUTH.y + 0.55
    box(s, at(tub, [0, y / 2 + 0.4, 0]), [0.1, y / 2 - 0.4, 0.1], oak, STUFF.wood)
    box(s, at(tub, [ARM / 2, y - 0.12, 0]), [ARM / 2 + 0.3, 0.09, 0.09], oak, STUFF.wood)
    line(s, tub, [0, y - 1.3, 0], [1.25, y - 0.15, 0], 0.07, oak)
    box(s, at(tub, [ARM, y - 0.02, 0]), [0.62, 0.05, 0.62], hex(0xe58437), STUFF.wood)
  }, { seen: 300 })
  find(site, 'wagon', MOUTH.x, MOUTH.z, { y: MOUTH.y, abs: true })

  // Every nine seconds a gust from the west: a front 12 m/s fast.
  site.air({ id: 'gust', at: [-238, 12, 112], half: [96, 14, 70], blow: (t, seed, p) => gustAt(t, seed, p[0]) })
}

function plank(site: Site, a: V3, b: V3, wide: number): void {
  const flat = Math.hypot(b[0] - a[0], b[2] - a[2])
  const f = turned(a, Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.atan2(b[1] - a[1], flat))
  const long = Math.hypot(flat, b[1] - a[1])
  site.draw((s) => gangway(s, f, long, wide))
  site.draw((s) => gangwaySolid(s, f, long, wide), { solid: 'only', floor: 'wood' })
}
