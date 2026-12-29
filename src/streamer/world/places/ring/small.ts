import { ball, hex, rod, turned, WORLD, type Sink } from '../../../deadwatch/ending/mesh'
import { at, lathe, line, metal, oak, tau, white, block, gold, ink } from '../../../roll/props/kit'
import { tyreStack } from '../../../roll/props/road'
import { sign, write } from '../../signs'
import { STUFF, type LooseKind, type Prop, type Site } from '../../types'
import { along, LONG } from './road'

// What stands beside the road between the big things, one every 30 m: nothing one has to do, only something to look at.

const leaf = hex(0x2fae5c)
/** It was not made in time, so it is a green cone with TREE on it. He can knock it over. */
const TREE: LooseKind = {
  id: 'tree cone', shape: 'post', half: [1.25, 1.9, 1.25], mass: 0.35, bounce: 0.2, noise: 'cone', back: 40,
  draw(s) {
    const f = turned([0, -1.9, 0], 0)
    lathe(s, f, [[0, 1.3, hex(0x226d3f)], [0.16, 1.3], [0.2, 1.16], [3.8, 0.14]], leaf, 14)
    for (const k of [0, 2.1, 4.2]) {
      const g = at(f, [Math.cos(k) * 0.82, 1.42, -Math.sin(k) * 0.82], k + tau / 4, -0.27)
      write(s, g, 'TREE', { high: 0.5, colour: white, fat: 0.7, seed: 2 + k })
    }
  },
}
const lamp: Prop = {
  id: 'ring lamp', floor: 'metal',
  draw(s) {
    lathe(s, WORLD, [[0, 0.34], [0.2, 0.3], [0.34, 0.12]], ink, 10)
    line(s, WORLD, [0, 0.3, 0], [0, 5.6, 0], 0.09, metal, 7)
    line(s, WORLD, [0, 5.5, 0], [1.2, 6, 0], 0.07, metal, 6)
    lathe(s, at(WORLD, [1.3, 5.72, 0]), [[0, 0.42], [0.2, 0.34], [0.36, 0.1]], ink, 10)
    ball(s, turned([1.3, 5.72, 0], 0), [0.27, 0.2, 0.27], hex(0xfff0b0), STUFF.glow, 9)
  },
  far(s) { rod(s, [0, 0, 0], [0, 5.9, 0], 0.11, metal, 0, 4) },
  solid(s: Sink) { rod(s, [0, 0, 0], [0, 5.6, 0], 0.16, metal, 0, 6) },
}
const bench: Prop = {
  id: 'ring bench', floor: 'wood', solid: true,
  draw(s) {
    for (const z of [-1.2, 1.2]) block(s, at(WORLD, [0, 0.35, z]), [0.36, 0.35, 0.09], ink, 0.03)
    for (const x of [-0.24, 0, 0.24]) block(s, at(WORLD, [x, 0.74, 0]), [0.1, 0.05, 1.5], oak, 0.03)
    for (const y of [1.05, 1.32]) block(s, at(WORLD, [-0.42 - (y - 1) * 0.2, y, 0]), [0.04, 0.1, 1.5], gold, 0.03)
  },
}
const tyres: Prop = { id: 'ring tyres', floor: 'rubber', solid: true, draw: (s) => tyreStack(s) }

/** Kept free: what is there already, from and to. */
const TAKEN = [[0, 105], [180, 262], [286, 316], [372, 396], [436, 476], [526, 590], [606, 652], [684, 710], [812, 850], [878, 940], [970, 1080]] as const

export function small(site: Site): void {
  const { x, z } = along(1078, 3)
  sign(site, 'BUS', 'green', x + 1.2, z - 7.6, { yaw: -Math.PI / 2, under: 'no', high: 0.7, post: 2.1 })
  let i = 0
  for (let s = 20; s < LONG; s += 27) {
    if (TAKEN.some(([a, b]) => s > a && s < b)) continue
    const side = (i % 2 ? 1 : -1) * (6.2 + (i % 3) * 0.7)
    const p = along(s, side)
    const kind = i++ % 5
    if (kind === 0 || kind === 3) site.loose(TREE, p.x, p.z, { yaw: p.yaw + s })
    else if (kind === 1) site.put(lamp, p.x, p.z, { yaw: p.yaw + (side > 0 ? 1 : -1) * Math.PI / 2 })
    else if (kind === 2) site.put(bench, p.x, p.z, { yaw: p.yaw + (side > 0 ? 1 : -1) * Math.PI / 2 })
    else site.put(tyres, p.x, p.z, { yaw: s })
  }
}
