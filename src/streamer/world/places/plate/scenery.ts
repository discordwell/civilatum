import { box, hex, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe } from '../../../roll/props/kit'
import { chalkCar } from '../../../roll/props/plate'
import { STUFF, type Site } from '../../types'
import { page, torn, word } from './card'
import { blue, gold } from './bricks'
import { TOP } from './ground'
import { cutout, type P2 } from './shape'

// What else lies about on the plate: a tree, the same tree again, three bricks as big as houses, and a car that somebody drew with chalk
// before he made it of cardboard.

const leaf: RGB = hex(0x3fae62)
/** Two sheets put into each other, green with a marker, and what it is written on it. */
function tree(s: Sink, f: Frame, text: string): void {
  const crown: P2[] = [[-2.5, 1.7], [2.4, 1.6], [1.35, 3.5], [1.9, 3.45], [0.8, 5.4], [1.25, 5.35], [0.1, 7.6], [-1.15, 5.4], [-0.75, 5.45], [-1.9, 3.5], [-1.3, 3.55]]
  const trunk: P2[] = [[-0.42, 0], [0.42, 0], [0.36, 1.9], [-0.36, 1.9]]
  for (const turn of [0, Math.PI / 2]) {
    const g = turned(f.o, Math.atan2(-f.x[2], f.x[0]) + turn)
    cutout(s, g, trunk, { thick: 0.2, front: hex(0xa8683d), edge: torn, stuff: STUFF.liner, side: STUFF.card })
    cutout(s, g, crown, { thick: 0.2, front: leaf, back: mul(leaf, 0.92), edge: torn, stuff: STUFF.liner, side: STUFF.card })
    // Half of it on either side of the other sheet, which goes through the middle and had stood before a letter.
    const cut = text.includes(' ') ? text.indexOf(' ') : text.length / 2, halves = [text.slice(0, cut), text.slice(cut).trim()]
    for (const back of [false, true]) for (const [i, half] of halves.entries()) word(s, page(g, [back ? -0.11 : 0.11, 2.6, (i ? -1 : 1) * (back ? -1 : 1) * (text.length > 5 ? 1.02 : 0.88)], back), half, text.length > 5 ? 0.6 : 0.95, undefined, Infinity, i + 4)
  }
}

/** One toy brick of any size, with as many studs as fit. */
function giant(s: Sink, f: Frame, long: number, high: number, wide: number, c: RGB): void {
  block(s, { ...f, o: [f.o[0], f.o[1] + high / 2, f.o[2]] }, [long / 2, high / 2, wide / 2], c, 0.22, STUFF.gloss)
  const n = Math.round(long / 3)
  const m = Math.max(1, Math.round(wide / 3))
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const at = (u: number, v: number): V3 => [f.o[0] + f.x[0] * u + f.z[0] * v, f.o[1] + high, f.o[2] + f.x[2] * u + f.z[2] * v]
    lathe(s, turned(at(((i + 0.5) / n - 0.5) * long, ((j + 0.5) / m - 0.5) * wide), 0), [[0, 0.95], [0.55, 0.95], [0.66, 0.84]], c, 16, STUFF.gloss, 'top')
  }
}

export function scenery(site: Site): void {
  const trees: readonly [number, number, number, string][] = [[36, 263, 2.2, 'TREE'], [57, 227, 2.6, 'SAME TREE']]
  for (const [x, z, yaw, text] of trees) {
    site.draw((s) => tree(s, turned([x, TOP, z], yaw), text), { seen: 500 })
    site.draw((s) => box(s, turned([x, TOP + 1, z], yaw), [0.3, 1, 0.3], leaf), { solid: 'only', floor: 'card' })
  }
  // Two stand, and one leans on them as a child has left it.
  const bricks: readonly { at: V3; yaw: number; size: readonly [number, number, number]; c: RGB }[] = [
    { at: [51, TOP, 254], yaw: 0.12, size: [12, 6.4, 6], c: gold }, { at: [54, TOP, 243.5], yaw: 1.5, size: [9, 6.4, 6], c: blue },
    { at: [51.6, TOP + 7.1, 251], yaw: 0.9, size: [9, 6.4, 6], c: hex(0xffffff) },
  ]
  for (const { at, yaw, size: [l, h, w], c } of bricks) {
    site.draw((s) => giant(s, turned(at, yaw), l, h, w, c), { seen: 900 })
    site.draw((s) => box(s, turned([at[0], at[1] + h / 2, at[2]], yaw), [l / 2, h / 2, w / 2], c), { solid: 'only', floor: 'rubber' })
  }
  site.draw((s) => {
    const f = turned([33, TOP + 0.02, 240], 0.5)
    const from = s.n
    chalkCar(s, f)
    // As large as the one that came of it.
    for (let i = from; i < s.n; i += 10) for (const k of [0, 2]) s.data[i + k] = f.o[k] + (s.data[i + k] - f.o[k]) * 1.7
  }, { seen: 260 })
}
