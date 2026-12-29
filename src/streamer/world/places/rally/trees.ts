import { turned, type Sink } from '../../../deadwatch/ending/mesh'
import { lathe, tyreBlack, white } from '../../../roll/props/kit'
import { STUFF, type LooseKind, type Site } from '../../types'
import { write } from '../../signs'
import { trackAt } from './line'

// The trees were not made in time either.

const green = [0.13, 0.62, 0.36] as const
const [HIGH, SIZE] = [5.2, 3.77]
function tree(s: Sink): void {
  const f = turned([0, -HIGH / 2, 0], 0)
  const k = SIZE
  lathe(s, f, [[0, 0.5 * k, tyreBlack], [0.09 * k, 0.5 * k], [0.1 * k, 0.42 * k], [0.42 * k, 0.33 * k, white], [0.8 * k, 0.225 * k], [1.38 * k, 0.08 * k]], green, 14, STUFF.gloss, 'top')
  // Written round it, on the white, on two sides.
  const [r, lean] = [0.28 * k, Math.atan(0.27)]
  for (const a of [0, Math.PI]) for (const [i, c] of [...'TREE'].entries()) {
    const b = a - (i - 1.5) * 0.44
    const [x, z] = [Math.cos(b), -Math.sin(b)]
    write(s, { o: [x * r, -HIGH / 2 + 0.6 * k, z * r], x: [z, 0, -x], y: [-x * Math.sin(lean), Math.cos(lean), -z * Math.sin(lean)], z: [x * Math.cos(lean), Math.sin(lean), z * Math.cos(lean)] },
      c, { high: 0.68, seed: i + a, wobble: 1.4 })
  }
}
export const TREE: LooseKind = { id: 'rally.tree', shape: 'post', half: [1.6, HIGH / 2, 1.6], mass: 0.7, bounce: 0.35, noise: 'cone', back: 60, draw: tree }

export function buildTrees(site: Site): void {
  for (const [s, side, yaw] of [[48, 13, 0.3], [66, 15, 2], [84, 13.5, 1], [120, 14, 0], [545, -14, 2.4], [574, 15, 0.8], [612, 14, 1.7], [640, -15, 0.2], [506, -13, 1.1], [390, 11, 2.8]]) {
    const [x, , z] = trackAt(s, side).at
    site.loose(TREE, x, z, { yaw })
  }
}
