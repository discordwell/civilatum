import { hex, turned } from '../../../deadwatch/ending/mesh'
import { at, lathe, tau, white } from '../../../roll/props/kit'
import { tyreSolid, tyreStack } from '../../../roll/props/road'
import { sign, write } from '../../signs'
import { bench, bin, streetLamp } from '../../things'
import type { LooseKind, Prop, Site } from '../../types'
import { along, LONG } from './road'

// What stands beside the road between the big things, one every 30 m: nothing one has to do, only something to look at.

const leaf = hex(0x1c7a40)
/** It was not made in time, so it is a green cone with TREE on it. He can knock it over. */
const TREE: LooseKind = {
  id: 'tree cone', shape: 'post', half: [1.25, 1.9, 1.25], mass: 0.35, bounce: 0.2, noise: 'cone', back: 40,
  draw(s) {
    const f = turned([0, -1.9, 0], 0)
    lathe(s, f, [[0, 1.3, hex(0x226d3f)], [0.16, 1.3], [0.2, 1.16], [3.8, 0.14]], leaf, 14)
    // Round it, a letter after the other: in one piece its first and its last had hung in the air beside the cone.
    for (const k of [0, 2.1, 4.2]) for (const [i, c] of [...'TREE'].entries()) {
      const a = k + (i - 1.5) * 0.46, g = at(f, [Math.cos(a) * 0.835, 1.42, -Math.sin(a) * 0.835], a + tau / 4, -0.27)
      write(s, g, c, { high: 0.5, colour: white, fat: 0.7, seed: 2 + k + i })
    }
  },
}
const tyres: Prop = { id: 'ring tyres', floor: 'rubber', solid: tyreSolid, draw: (s) => tyreStack(s) }

/** Kept free: what is there already, from and to. */
const TAKEN = [[0, 105], [180, 316], [322, 346], [372, 396], [436, 476], [526, 590], [606, 652], [684, 710], [812, 850], [878, 940], [970, 1080]] as const

export function small(site: Site): void {
  // Beside her and not behind her: she has a bubble over her head.
  sign(site, 'BUS', 'green', 6.6, 163.6, { yaw: -Math.PI / 2, under: 'no', high: 0.7, post: 2.1 })
  let i = 0
  for (let s = 20; s < LONG; s += 27) {
    if (TAKEN.some(([a, b]) => s > a && s < b)) continue
    const side = (i % 2 ? 1 : -1) * (6.2 + (i % 3) * 0.7)
    // The lamp that stood where the road of `runner` comes back onto the ring has gone a little further on: whoever came down it too fast ran into it.
    const p = along(s === 155 ? 172 : s, side)
    const kind = i++ % 6
    if (kind === 0 || kind === 3) site.loose(TREE, p.x, p.z, { yaw: p.yaw + s })
    else if (kind === 1) site.put(streetLamp, p.x, p.z, { yaw: p.yaw + (side > 0 ? 1 : -1) * Math.PI / 2 })
    else if (kind === 2) site.put(bench, p.x, p.z, { yaw: p.yaw + (side > 0 ? 1 : -1) * Math.PI / 2 })
    else if (kind === 5) site.put(bin, p.x, p.z, { yaw: p.yaw + (side > 0 ? 1 : -1) * Math.PI / 2 })
    else site.put(tyres, p.x, p.z, { yaw: s })
  }
}
