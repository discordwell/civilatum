import { box, hex, turned, WORLD, type Sink } from '../../../deadwatch/ending/mesh'
import { line, oak, puff, sides, white } from '../../../roll/props/kit'
import { find } from '../../isle/finds'
import { land as island } from '../../land/height'
import { landBefore, mown, roadBefore } from '../runner/clear'
import { sign } from '../../signs'
import type { Prop, Site, V3 } from '../../types'
import { STUFF } from '../../types'
import { at, tinted } from './bake'
import { HILL, prairie } from './ground'
import { BLANKET } from './line'
import { BRIDGE, low } from './low'
import { barrel, daisy, gangway, gangwaySolid, haySolid, haystack, plainDaisy } from './river'

// What only stands there: tall grass, daisies, the footbridge, the board into the river, rocks, signs. And the wind.

/** A clump of tall grass, 1.1 m high. The painter bows what is made of `leaves`. */
const grass: Prop = {
  id: 'prairie grass', seen: 180,
  draw(s) { blades(s, 7, 0.085) },
  far(s) { blades(s, 3, 0.17) },
}
const straw = [0xffd467, 0xf2b545, 0xffe08a, 0xe7a23a].map(hex)
function blades(s: Sink, n: number, wide: number): void {
  s.room(n * 6)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (i % 3) * 0.4
    const [r, high, out] = [0.1 + (i % 4) * 0.09, 0.72 + ((i * 5) % 7) * 0.065, 0.16 + (i % 3) * 0.12]
    const [c, k] = [Math.cos(a), Math.sin(a)]
    const foot: V3 = [c * r, -0.08, k * r], tip: V3 = [c * (r + out), high, k * (r + out)]
    const mid: V3 = [c * (r + out * 0.3), high * 0.55, k * (r + out * 0.3)]
    const side = (p: V3, w: number): V3 => [p[0] - k * w, p[1], p[2] + c * w]
    // Lit like the ground it grows from, so that a drift of it is one shape.
    const put = (p: V3, light: number): void => s.corner(p[0], p[1], p[2], c * 0.3, 0.95, k * 0.3, tinted(straw[i % 4]!, light), STUFF.leaves)
    for (const [p, q] of [[side(foot, -wide), side(foot, wide)], [side(foot, wide), side(mid, wide * 0.8)]] as const) {
      put(p, 0.82)
      put(q, 0.82)
      put(side(mid, -wide * 0.8), 0.95)
    }
    put(side(mid, -wide * 0.8), 0.95)
    put(side(mid, wide * 0.8), 0.95)
    put(tip, 1.12)
  }
}

export const flower: Prop = { id: 'daisy', draw: (s) => daisy(s), far: (s) => plainDaisy(s), seen: 420 }
/** Tiny ones that are only for the eye. */
const bud: Prop = {
  id: 'little daisy', seen: 90,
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
  // By the ring's bridge a board goes into the water: that is where the log begins.
  plank(site, LOG.from, LOG.to, 3)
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

/** The wind at x: it comes from the west, and one sees it come. */
export function gustAt(t: number, seed: number, x: number): V3 {
  const late = (((t + (seed % 9) - (x + 334) / 12) % 9) + 9) % 9
  return late < 0.8 ? [7 * Math.sin((late / 0.8) * Math.PI), 0, 0] : [0, 0, 0]
}

function plank(site: Site, a: V3, b: V3, wide: number): void {
  const flat = Math.hypot(b[0] - a[0], b[2] - a[2])
  const f = turned(a, Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.atan2(b[1] - a[1], flat))
  const long = Math.hypot(flat, b[1] - a[1])
  site.draw((s) => gangway(s, f, long, wide))
  site.draw((s) => gangwaySolid(s, f, long, wide), { solid: 'only', floor: 'wood' })
}
