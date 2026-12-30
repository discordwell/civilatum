import { screw, sticker } from '../../things/wear'
import { atIn, box, hex, WORLD, type RGB, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, Distant, face, gold, ink, lathe, line, metal, orange, puff, red, sides, tau, tri, violet, wheat, white } from '../../../roll/props/kit'
import { STUFF } from '../../types'
import { LAMP } from './luggage'

// The filling station: a canopy one can stand on, a pump, a kiosk and a loo. The foot of each is its frame's origin; what one
// looks at first (a window, a door) is on the side it faces, +x.

const cream = hex(0xfff0d2), dusk = hex(0xb9a3c9), glass = hex(0x4b4470), tin = hex(0xa9b7cf)
// Bare steel shows under the enamel. Below a few fasteners the oxide has run down the panel.
function drip(s: Sink, f: typeof WORLD, x: number, y: number, size: number) {
  const p = (u: number, v: number) => atIn(f, [x + u * size, y + v * size, 0.004])
  const rust = hex(0x954021)
  tri(s, p(-1.6, 0.6), p(-0.2, -2.3), p(0.4, -0.2), f.z, rust, STUFF.metal)
  tri(s, p(-0.1, -0.15), p(0.35, -3.5), p(0.92, 0.6), f.z, hex(0xba7142), STUFF.metal)
  screw(s, f, x, y, size * 0.88)
}

export const CANOPY = { long: 18, wide: 12, top: 7 }

/** 18 m along x, 12 along z, its flat roof 7 m up. Between its legs are 10.4 m: a road goes through along x. */
export function canopy(s: Sink, f = WORLD, lit = 1) {
  const slab = at(f, [0, 6.55, 0])
  block(s, slab, [9, 0.45, 6], cream, 0.2, STUFF.gloss)
  block(s, at(slab, [0, 0.02, 0]), [9.06, 0.2, 6.06], orange, 0.06, STUFF.gloss)
  box(s, at(slab, [0, 0.02, 0]), [9.09, 0.035, 6.09], white, STUFF.metal)
  for (let i = -4; i <= 4; i++) {
    box(s, at(slab, [i * 1.8, -0.45, 0]), [0.032, 0.025, 5.76], tin, STUFF.metal)
  }
  for (const side of sides) for (const end of [false, true]) {
    const g = end ? at(slab, [9.065 * side, 0, 0], side * tau / 4) : at(slab, [0, 0, 6.065 * side], side > 0 ? 0 : tau / 2)
    const count = end ? 4 : 6
    for (let i = 1; i < count; i++) {
      const x = (i - count / 2) * 3
      box(s, at(g, [x, 0.02, 0]), [0.017, 0.144, 0.008], hex(0xa54224), STUFF.metal)
      if (i % 3) drip(s, g, x - 0.11, 0.118, 0.064)
      else screw(s, g, x - 0.11, 0.118, 0.055)
    }
  }
  // Gravel on top, and what always lies on such a roof.
  box(s, at(slab, [0, 0.452, 0]), [8.75, 0.004, 5.75], hex(0xe9d3b4), STUFF.sand)
  for (const x of [-6, 0, 6]) for (const z of [-2.9, 2.9]) {
    box(s, at(slab, [x, -0.455, z]), [2.1, 0.03, 0.62], [LAMP[0], LAMP[1] * (0.6 + 0.4 * lit), LAMP[2] * (0.6 + 0.4 * lit)], lit ? STUFF.glow : 0)
    box(s, at(slab, [x, -0.44, z]), [2.25, 0.03, 0.76], violet, STUFF.metal)
  }
  // The legs lean out like those of a table from the fifties.
  for (const x of sides) for (const z of sides) {
    line(s, f, [6.1 * x, 0, 5.35 * z], [7 * x, 6.15, 5.55 * z], 0.2, violet, 8, STUFF.metal)
    line(s, f, [6.1 * x, 0, 5.35 * z], [5.2 * x, 6.15, 5.55 * z], 0.2, violet, 8, STUFF.metal)
    lathe(s, at(f, [6.1 * x, 0, 5.35 * z]), [[0, 0.62], [0.34, 0.62], [0.42, 0.5]], wheat, 12, STUFF.stone, 'top')
  }
}
export function canopySolid(s: Sink, f = WORLD) {
  box(s, at(f, [0, 6.55, 0]), [9, 0.45, 6], cream)
  for (const x of sides) for (const z of sides) {
    lathe(s, at(f, [6.1 * x, 0, 5.35 * z]), [[0, 0.62], [0.42, 0.62]], cream, 8, 0, 'top')
    // Both of them as they are drawn: the eye looks past these.
    for (const top of [7, 5.2]) line(s, f, [6.1 * x, 0, 5.35 * z], [top * x, 6.1, 5.55 * z], 0.3, cream, 6)
  }
}

/** The nozzle hangs at its side (+z); `out` 1 leaves its holder empty. */
export function pump(s: Sink, f = WORLD, out = 0) {
  block(s, at(f, [0, 0.12, 0]), [0.9, 0.12, 0.75], dusk, 0.05, STUFF.metal)
  block(s, at(f, [0, 1.2, 0]), [0.55, 1, 0.5], red, 0.2, STUFF.gloss)
  block(s, at(f, [0, 0.78, 0]), [0.58, 0.42, 0.53], white, 0.14, STUFF.gloss)
  const far = s instanceof Distant
  if (!far) {
    const back = at(f, [-0.555, 1.62, 0], -tau / 4)
    box(s, back, [0.29, 0.35, 0.008], ink, STUFF.metal)
    box(s, at(back, [0, 0, 0.01]), [0.28, 0.34, 0.008], red, STUFF.gloss)
    for (let i = 0; i < 4; i++) {
      const y = 0.18 - 0.073 * i
      box(s, at(back, [0, y, 0.019]), [0.195, 0.019, 0.003], ink, STUFF.rubber)
      box(s, at(back, [0, y + 0.022, 0.03], 0, 0.42), [0.202, 0.016, 0.02], red, STUFF.gloss)
    }
    sticker(s, at(back, [0.02, -0.155, 0.018], 0, 0, -0.12), 0.38, gold, 3)
    for (const k of sides) {
      const panel = at(f, [k * 0.585, 0.78, 0], k * tau / 4)
      for (const z of sides) {
        drip(s, panel, z * 0.34, 0.21, 0.036)
        screw(s, panel, z * 0.34, -0.21, 0.03)
      }
      sticker(s, at(panel, [-0.036 * k, 0, 0], 0, 0, 0.18 * k), 0.56, k > 0 ? red : glass, 6 + k)
    }
  }
  // Two round dials and a slot for the money: it looks at everybody a little surprised.
  for (const z of sides) {
    lathe(s, at(f, [0.52, 1.72, 0.23 * z], 0, 0, -tau / 4), [[0, 0.21], [0.06, 0.21, tin], [0.06, 0.17, cream]], ink, far ? 14 : 28, STUFF.metal, 'top')
    box(s, at(f, [0.595, 1.74, 0.23 * z + 0.02], 0, 0.5 * z), [0.006, 0.085, 0.02], ink, STUFF.metal)
  }
  box(s, at(f, [0.555, 1.3, 0]), [0.012, 0.035, 0.16], ink, STUFF.rubber)
  lathe(s, at(f, [0, 2.18, 0]), [[0, 0.34], [0.1, 0.3]], ink, 12, STUFF.metal, 'top')
  puff(s, at(f, [0, 2.56, 0]), [0.36, 0.34, 0.36], LAMP, far ? 12 : 24, STUFF.glow)
  block(s, at(f, [0, 1.35, 0.55]), [0.14, 0.26, 0.09], ink, 0.03, STUFF.rubber)
  const hose = [[0, 0.95, 0.56], [0.1, 0.5, 0.85], [0.2, 0.32, 0.95], [0.32, 0.55, 0.92], [0.2, 1.2, 0.76]] as const
  if (out) return
  for (let i = 1; i < hose.length; i++) line(s, f, hose[i - 1]!, hose[i]!, 0.055, ink, 6, STUFF.rubber)
  nozzle(s, at(f, [0.06, 1.42, 0.76], 0, 0, -0.5))
}
/** It points along +x. */
export function nozzle(s: Sink, f = WORLD) {
  block(s, f, [0.17, 0.08, 0.07], ink, 0.03, STUFF.rubber)
  line(s, f, [0.12, 0.02, 0], [0.46, -0.05, 0], 0.045, metal, 7, STUFF.metal)
  line(s, f, [-0.12, 0, 0], [-0.2, -0.24, 0], 0.05, ink, 6, STUFF.rubber)
}
export const pumpSolid = (s: Sink, f = WORLD): void => box(s, at(f, [0, 1.3, 0]), [0.62, 1.3, 0.58], cream)

/** 10 m along z, 7 deep, 5 high. In its window it is light, and there is something on the shelves. */
export function kiosk(s: Sink, f = WORLD, lit = 1) {
  const warm: RGB = lit ? LAMP : dusk
  block(s, at(f, [0, 2.3, 0]), [3.5, 2.3, 5], cream, 0.12, STUFF.metal)
  block(s, at(f, [0, 0.35, 0]), [3.56, 0.35, 5.06], violet, 0.08, STUFF.gloss)
  block(s, at(f, [0.25, 4.72, 0]), [4.05, 0.28, 5.35], orange, 0.12, STUFF.gloss)
  box(s, at(f, [0.25, 4.72, 0]), [4.08, 0.05, 5.38], white, STUFF.metal)
  const rear = at(f, [-3.51, 2.55, 0], -tau / 4)
  for (let i = -4; i <= 4; i++) {
    box(s, at(rear, [i, 0, 0]), [0.018, 1.85, 0.012], tin, STUFF.metal)
  }
  box(s, at(rear, [-1, -0.58, 0.045]), [1.06, 1.94, 0.06], violet, STUFF.metal)
  box(s, at(rear, [-1, -0.58, 0.1]), [0.95, 1.86, 0.04], tin, STUFF.gloss)
  for (let i = 0; i < 6; i++) {
    box(s, at(rear, [-1, 0.88 - i * 0.13, 0.145], 0, 0.4), [0.66, 0.04, 0.07], glass, STUFF.metal)
  }
  box(s, at(rear, [-0.3, -0.8, 0.19]), [0.13, 0.04, 0.08], gold, STUFF.metal)
  // The window.
  const x = 3.5
  box(s, at(f, [x, 2.45, -1.6]), [0.05, 1.2, 2.75], violet, STUFF.metal)
  box(s, at(f, [x + 0.04, 2.45, -1.6]), [0.03, 1.05, 2.6], warm, lit ? STUFF.glow : 0)
  for (const y of [1.95, 2.75]) box(s, at(f, [x + 0.09, y, -1.6]), [0.03, 0.04, 2.6], violet, STUFF.metal)
  const goods = [red, hex(0x2374de), hex(0x1dc471), orange, hex(0xff6882), white]
  for (let i = 0; i < 18; i++) {
    const z = -3.95 + (i % 9) * 0.58, y = i < 9 ? 1.99 : 2.79
    const h = 0.16 + ((i * 7) % 5) * 0.05
    if (i % 7 === 3) continue
    if (i % 3) box(s, at(f, [x + 0.09, y + h, z]), [0.03, h, 0.14], goods[i % 6]!, STUFF.card)
    else lathe(s, at(f, [x + 0.09, y, z]), [[0, 0.12], [h * 1.4, 0.12], [h * 1.9, 0.05], [h * 2.2, 0.05]], goods[(i * 5) % 6]!, 6, STUFF.glass, 'top')
  }
  // The door, a mat, a bell.
  box(s, at(f, [x + 0.02, 1.95, 3.2]), [0.05, 1.9, 1.05], violet, STUFF.metal)
  box(s, at(f, [x + 0.06, 2.3, 3.2]), [0.03, 1.3, 0.8], warm, lit ? STUFF.glow : 0)
  box(s, at(f, [x + 0.11, 1.7, 2.6]), [0.05, 0.28, 0.05], gold, STUFF.metal)
  block(s, at(f, [x + 0.75, 0.06, 3.2]), [0.65, 0.06, 1.1], red, 0.03, STUFF.rubber)
  // The awning, in stripes.
  for (let i = 0; i < 10; i++) {
    const [z0, z1] = [-4.45 + i * 0.57, -4.45 + (i + 1) * 0.57]
    const c = i % 2 ? white : orange
    const p = (u: number, v: number, z: number) => atIn(f, [x + u, v, z])
    face(s, p(0.05, 4.2, z1), p(0.05, 4.2, z0), p(1.5, 3.55, z0), p(1.5, 3.55, z1), c, STUFF.cloth)
    face(s, p(1.5, 3.55, z1), p(1.5, 3.55, z0), p(1.5, 3.3, z0), p(1.5, 3.3, z1), c, STUFF.cloth)
    s.quad(p(0.05, 4.18, z0), p(0.05, 4.18, z1), p(1.48, 3.53, z1), p(1.48, 3.53, z0), [-f.y[0], -f.y[1], -f.y[2]], c, STUFF.cloth)
  }
  // On its roof the box that hums.
  block(s, at(f, [-1.2, 5.45, 2.2]), [0.9, 0.5, 1.1], tin, 0.08, STUFF.metal)
  lathe(s, at(f, [-1.2, 5.95, 2.2]), [[0, 0.6], [0.05, 0.6]], ink, 12, STUFF.metal, 'top')
  for (const k of [0, 1]) box(s, at(f, [-1.2, 6.02, 2.2], 0.5 + k * tau / 4), [0.52, 0.015, 0.1], metal, STUFF.metal)
}
export const kioskSolid = (s: Sink, f = WORLD): void => {
  box(s, at(f, [0, 2.4, 0]), [3.55, 2.4, 5.05], cream)
  box(s, at(f, [0.25, 4.72, 0]), [4.05, 0.28, 5.35], cream)
}

/** 3 m along x, 4 along z, 4 high; its door is at +x and opens by `open` radians. */
export function loo(s: Sink, f = WORLD, open: number | null = 0) {
  for (const [o, r] of [[[-1.44, 1.85, 0], [0.06, 1.85, 2]], [[0, 1.85, 1.94], [1.5, 1.85, 0.06]], [[0, 1.85, -1.94], [1.5, 1.85, 0.06]],
    [[1.44, 1.85, 1.5], [0.06, 1.85, 0.5]], [[1.44, 1.85, -1.5], [0.06, 1.85, 0.5]], [[1.44, 3.45, 0], [0.06, 0.25, 1]]] as const) box(s, at(f, [...o]), r, tin, STUFF.metal)
  // Ribs of tin, and a roof with a pipe.
  for (const z of sides) for (let i = 0; i < 6; i++) box(s, at(f, [-1.2 + i * 0.48, 1.85, 2.02 * z]), [0.06, 1.8, 0.04], hex(0x8fa0bd), STUFF.metal)
  for (let i = 0; i < 8; i++) box(s, at(f, [-1.52, 1.85, -1.7 + i * 0.486]), [0.04, 1.8, 0.06], hex(0x8fa0bd), STUFF.metal)
  block(s, at(f, [0.1, 3.86, 0], 0, 0, -0.05), [1.85, 0.12, 2.3], orange, 0.04, STUFF.gloss)
  line(s, f, [-0.9, 3.9, -1.2], [-0.9, 4.7, -1.2], 0.1, ink, 7, STUFF.metal)
  lathe(s, at(f, [-0.9, 4.7, -1.2]), [[0, 0.22], [0.14, 0.03]], ink, 8, STUFF.metal)
  // In it: a white bowl, a chain, and a lamp.
  box(s, at(f, [0, 0.04, 0]), [1.4, 0.04, 1.9], hex(0x6e6a8f), STUFF.rubber)
  lathe(s, at(f, [-0.7, 0, 0]), [[0, 0.24], [0.3, 0.26], [0.55, 0.42], [0.68, 0.42], [0.68, 0.3], [0.5, 0.2]], white, 14, 1, 'none')
  block(s, at(f, [-1.2, 1.5, 0]), [0.18, 0.3, 0.42], white, 0.08, 1)
  line(s, f, [-1.05, 1.5, 0.36], [-1.05, 0.9, 0.36], 0.015, gold, 4, STUFF.metal)
  puff(s, at(f, [0, 3.4, 0]), [0.14, 0.17, 0.14], LAMP, 8, STUFF.glow)
  if (open !== null) looDoor(s, f, open)
}
/** Its door alone. */
export function looDoor(s: Sink, f: typeof WORLD, open: number) {
  const door = at(f, [1.46, 1.62, -1], -open)
  box(s, at(door, [0, 0, 1]), [0.06, 1.58, 0.98], orange, STUFF.gloss)
  for (const y of [-0.9, 0.9]) box(s, at(door, [0.07, y, 1]), [0.02, 0.09, 0.9], wheat, STUFF.metal)
  box(s, at(door, [0.07, 0.1, 1.76]), [0.05, 0.12, 0.05], ink, STUFF.metal)
  // The moon, cut out.
  puff(s, at(door, [0.06, 1.18, 1]), [0.03, 0.2, 0.2], ink, 10, 0, 4)
  puff(s, at(door, [0.075, 1.24, 1.09]), [0.025, 0.17, 0.17], orange, 10, 0, 4)
}
/** What one bumps into; its door is somebody's own (folk.ts). */
export const looWalls = (s: Sink, f = WORLD): void => {
  for (const [o, r] of [[[-1.44, 2, 0], [0.1, 2, 2.02]], [[0, 2, 1.94], [1.52, 2, 0.1]], [[0, 2, -1.94], [1.52, 2, 0.1]], [[1.44, 2, 1.5], [0.1, 2, 0.52]], [[1.44, 2, -1.5], [0.1, 2, 0.52]],
    [[1.44, 3.5, 0], [0.1, 0.4, 1]], [[0.1, 3.9, 0], [1.8, 0.1, 2.2]]] as const) box(s, at(f, [...o]), r, tin)
}

/** What one reads from the road: a board of 4 x 3 m on a post, its foot at the origin, the writing on +x and on -x. */
export const PRICE = { y: 7.2, high: 1.5, wide: 2.1, out: 0.24 }
export function priceBoard(s: Sink, f = WORLD) {
  for (const z of sides) line(s, f, [0, 0, 1.2 * z], [0, 5.8, 1.2 * z], 0.15, violet, 8, STUFF.metal)
  block(s, at(f, [0, PRICE.y, 0]), [0.22, PRICE.high, PRICE.wide], cream, 0.12, STUFF.gloss)
  block(s, at(f, [0, PRICE.y + PRICE.high + 0.3, 0]), [0.24, 0.34, PRICE.wide], orange, 0.12, STUFF.gloss)
  // An arrow round its corner, with bulbs, half of them dead.
  for (let i = 0; i < 9; i++) for (const x of sides)
    puff(s, at(f, [0.25 * x, PRICE.y + PRICE.high + 0.3, -1.8 + i * 0.45]), [0.07, 0.12, 0.12], i % 4 === 2 ? glass : LAMP, 6, i % 4 === 2 ? 0 : STUFF.glow, 3)
}
export const priceSolid = (s: Sink, f = WORLD): void => {
  for (const z of sides) line(s, f, [0, 0, 1.2 * z], [0, 5.8, 1.2 * z], 0.2, violet, 6)
  box(s, at(f, [0, PRICE.y + 0.3, 0]), [0.22, PRICE.high + 0.3, PRICE.wide], cream)
}

/** A bin, a bucket with a sponge, a stack of oil tins: for beside a pump. */
export function oddments(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.36], [0.9, 0.42], [0.96, 0.46], [1.0, 0.44], [1.0, 0.36], [0.7, 0.3]], violet, 26, STUFF.metal, 'none')
  puff(s, at(f, [0.05, 0.93, 0]), [0.3, 0.16, 0.28], white, 7, STUFF.paper)
  const b = at(f, [0.2, 0, 1.1])
  lathe(s, b, [[0, 0.22], [0.42, 0.3], [0.42, 0.26], [0.34, 0.24]], hex(0x2374de), 24, STUFF.gloss, 'none')
  lathe(s, at(b, [0, 0.33, 0]), [[0, 0.25], [0.01, 0.25]], hex(0xbfe8ff), 24, STUFF.water, 'top')
  line(s, b, [0.1, 0.35, 0], [0.4, 1.05, 0.1], 0.03, wheat, 5, STUFF.wood)
  for (const [x, y, z] of [[0, 0, -1], [0.45, 0, -1.05], [0.22, 0.44, -1.02]] as const) {
    lathe(s, at(f, [x, y, z]), [[0, 0.19], [0.44, 0.19]], y ? orange : gold, 22, STUFF.metal, 'top')
    box(s, at(f, [x + 0.19, y + 0.22, z]), [0.01, 0.1, 0.1], ink, STUFF.paper)
  }
  tri(s, atIn(f, [0.7, 0.01, 0.4]), atIn(f, [1.5, 0.01, 0.7]), atIn(f, [1, 0.01, 1.1]), f.y, glass, 1)
}
