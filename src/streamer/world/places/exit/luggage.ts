import { atIn, box, hex, Sink, stamp, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, line, metal, oak, orange, puff, red, sides, tau, tri, violet, wheat, white } from '../../../roll/props/kit'
import { mattress as softMattress, suitcase as redSuitcase } from '../../../roll/props/family'
import { write } from '../../signs'
import { STUFF } from '../../types'

// What a family packs. Each is drawn as big as it is on the roof, its foot at the origin, long along x, and the side with something
// on it looks along +z. In the boot it is as big as its cells: `boxed` squeezes it in.

export const LAMP: RGB = hex(0xffd35a)
/** A cell of the boot, in metres. */
export const CELL = 0.55

export interface Thing {
  /** In the boot: how many cells across, and up. */
  cells: readonly [wide: number, high: number]
  /** On the roof, in metres: along x, up, along z. */
  size: V3
  weight: number
  /** `on`: how brightly it shines, if it does; how low the piano's lid hangs open, if it is one. */
  draw(s: Sink, f?: Frame, on?: number): void
}

const steel = hex(0x2f6fb8), dark = hex(0x24344f), wicker = hex(0xd9924a), straw = hex(0xf2bd74), film = hex(0x8fd8f2)
const walnut = hex(0x7a3d2c), glass = hex(0x2c4a5e)

function toolbox(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.27, 0]), [0.8, 0.27, 0.38], steel, 0.05, 1)
  // The lid does not shut: there is a hammer in it.
  const lid = at(f, [0, 0.6, 0], 0, 0, 0.05)
  block(s, lid, [0.81, 0.1, 0.4], hex(0x4f93dd), 0.05, 1)
  line(s, f, [0.2, 0.55, 0.16], [1.02, 0.53, 0.3], 0.05, wheat)
  for (const x of sides) {
    box(s, at(lid, [0.3 * x, 0.12, 0]), [0.03, 0.06, 0.05], ink)
    box(s, at(f, [0.5 * x, 0.5, 0.4]), [0.09, 0.09, 0.03], gold)
  }
  box(s, at(lid, [0, 0.17, 0]), [0.34, 0.035, 0.05], ink)
  box(s, at(f, [0, 0.24, 0.385]), [0.42, 0.13, 0.01], white)
}

function tape(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.46], [0.4, 0.46], [0.4, 0.25, wheat], [0, 0.25, wheat]], hex(0xb9c6d3), 18, 1, 'loop')
  // The end one never finds.
  box(s, at(f, [0.34, 0.2, 0.36], -0.75), [0.16, 0.19, 0.012], hex(0xd8e2ea))
}

function water(s: Sink, f = WORLD) {
  for (const x of [-0.52, 0, 0.52]) for (const z of sides)
    lathe(s, at(f, [x, 0, 0.25 * z]), [[0, 0.22], [0.52, 0.24], [0.72, 0.1, white], [0.9, 0.1]], hex(0x5fbfec), 8, 1, 'top')
  block(s, at(f, [0, 0.3, 0]), [0.79, 0.25, 0.5], film, 0.12, 1)
  box(s, at(f, [0, 0.33, 0.505]), [0.4, 0.15, 0.01], white)
}

function snacks(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.42, 0]), [0.82, 0.42, 0.52], wicker, 0.09)
  for (const y of [0.24, 0.5]) for (const z of sides) box(s, at(f, [0, y, 0.521 * z]), [0.76, 0.045, 0.012], straw)
  for (const x of [-0.45, 0, 0.45]) for (const z of sides) box(s, at(f, [x, 0.42, 0.53 * z]), [0.045, 0.36, 0.01], straw)
  // The cloth hangs out, and so does the bread.
  block(s, at(f, [0, 0.86, 0.02]), [0.84, 0.045, 0.56], white, 0.03)
  for (const x of [-0.6, -0.2, 0.2, 0.6]) box(s, at(f, [x, 0.8, 0.565]), [0.1, 0.13, 0.012], red)
  const lid = at(f, [0.03, 0.99, -0.02], 0, 0.07)
  block(s, lid, [0.83, 0.08, 0.53], straw, 0.05)
  const bread = at(f, [0.5, 0.92, 0.3], -0.5, 0, 0.12)
  puff(s, bread, [0.68, 0.12, 0.13], hex(0xe39a45), 8)
  for (const x of [0.15, 0.36, 0.52]) box(s, at(bread, [x, 0.1 - x * 0.05, 0], 0.5), [0.03, 0.02, 0.09], hex(0xffe0a6))
}

function dogCrate(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.4, 0]), [1, 0.4, 0.7], violet, 0.12)
  block(s, at(f, [0, 1.06, 0]), [0.96, 0.32, 0.66], hex(0xcfd5f1), 0.18)
  box(s, at(f, [0, 0.79, 0]), [1.04, 0.05, 0.74], ink)
  // The door is wire. Something behind it shines twice.
  box(s, at(f, [0, 0.72, 0.68]), [0.62, 0.46, 0.03], ink)
  for (const x of [-0.42, -0.14, 0.14, 0.42]) box(s, at(f, [x, 0.72, 0.725]), [0.025, 0.46, 0.02], metal)
  for (const y of [0.42, 0.72, 1.02]) box(s, at(f, [0, y, 0.73]), [0.62, 0.025, 0.02], metal)
  line(s, f, [-0.3, 1.46, 0], [0.3, 1.46, 0], 0.05, ink)
  for (const x of sides) box(s, at(f, [0.3 * x, 1.41, 0]), [0.05, 0.06, 0.05], ink)
  for (const x of sides) for (const y of sides) puff(s, at(f, [0.8 * x + 0, 0.42 + y * 0.09, 0.71]), [0.07, 0.07, 0.03], white, 6, 0, 3)
}

function goodTv(s: Sink, f = WORLD, on = 0) {
  for (const x of sides) for (const z of sides) line(s, f, [1.12 * x, 0, 0.5 * z], [1, 0.24, 0.42 * z], 0.05, ink, 5)
  block(s, at(f, [0, 0.95, 0]), [1.3, 0.72, 0.6], walnut, 0.1, 1)
  block(s, at(f, [-0.26, 0.96, 0.58]), [0.94, 0.6, 0.06], wheat, 0.05)
  puff(s, at(f, [-0.26, 0.98, 0.6]), [0.82, 0.48, 0.14], glass, 14, on > 0 ? STUFF.glow : 1, 6)
  if (on > 0) puff(s, at(f, [-0.26, 0.96, 0.62]), [0.78, 0.46, 0.13], [0.62 + 0.3 * on, 0.86, 0.95], 14, STUFF.flat, 6)
  else tri(s, atIn(f, [-0.78, 1.28, 0.7]), atIn(f, [-0.3, 1.36, 0.73]), atIn(f, [-0.72, 0.98, 0.735]), f.z, hex(0x6f97a8))
  for (const y of [1.32, 1.02]) {
    lathe(s, at(f, [0.98, y, 0.59], 0, tau / 4), [[0, 0.13], [0.09, 0.11]], gold, 10, 1, 'top')
    box(s, at(f, [0.98, y + 0.05, 0.69]), [0.014, 0.05, 0.008], ink)
  }
  for (const y of [0.78, 0.68, 0.58, 0.48]) box(s, at(f, [0.98, y, 0.6]), [0.16, 0.018, 0.012], ink)
  // Behind, a hump of card with holes in it.
  block(s, at(f, [-0.1, 0.92, -0.68]), [0.85, 0.5, 0.16], hex(0x4a2a24), 0.1)
  for (const y of [0.72, 0.9, 1.08]) for (const x of [-0.6, -0.1, 0.4]) box(s, at(f, [x, y, -0.845]), [0.17, 0.03, 0.006], ink)
  // Rabbit's ears, one bent.
  puff(s, at(f, [0, 1.68, 0]), [0.17, 0.09, 0.17], ink, 8)
  line(s, f, [0, 1.7, 0], [-0.75, 2.6, 0], 0.025, metal, 4)
  line(s, f, [0, 1.7, 0], [0.42, 2.25, 0], 0.025, metal, 4)
  line(s, f, [0.42, 2.25, 0], [0.86, 2.32, 0], 0.025, metal, 4)
  // A strip of tape for what it says.
  const strip = at(f, [-0.26, 0.385, 0.65], 0, 0, 0.03)
  box(s, strip, [0.66, 0.115, 0.008], white)
  write(s, at(strip, [0, -0.01, 0.012]), 'the good TV', { high: 0.14, wide: 1.2, lines: 1, colour: ink, fat: 0.62, middle: true, seed: 3 })
}

function tentBag(s: Sink, f = WORLD) {
  const roll = at(f, [-1.3, 0.4, 0], 0, 0, -tau / 4)
  lathe(s, roll, [[0, 0.3], [0.08, 0.39], [2.5, 0.39], [2.6, 0.28]], orange, 12)
  for (const x of [0.62, 1.95]) lathe(s, at(roll, [0, x, 0]), [[0, 0.41], [0.14, 0.41]], ink, 12, 0, 'none')
  for (const [y, z] of [[0.1, 0], [-0.08, 0.1], [-0.04, -0.12]]) line(s, f, [1.2, 0.4 + y, z], [1.62, 0.4 + y, z], 0.045, white, 5)
  lathe(s, at(roll, [0, 0.3, 0]), [[0, 0.395], [0.06, 0.395]], gold, 12, 0, 'none')
  lathe(s, at(roll, [0, 2.24, 0]), [[0, 0.395], [0.06, 0.395]], gold, 12, 0, 'none')
}

function gasCan(s: Sink, f = WORLD, green = 0) {
  const c = green ? hex(0x2f9a63) : red
  block(s, at(f, [0, 0.36, 0]), [0.42, 0.36, 0.24], c, 0.08, 1)
  for (const z of sides) for (const a of sides) box(s, at(f, [0, 0.36, 0.242 * z], 0, 0, a * 0.7), [0.36, 0.035, 0.012], green ? hex(0x5fc78d) : hex(0xff6a5e))
  for (const x of [-0.24, 0.02]) box(s, at(f, [x, 0.78, 0]), [0.03, 0.08, 0.05], c)
  box(s, at(f, [-0.11, 0.85, 0]), [0.2, 0.035, 0.06], c)
  line(s, f, [0.28, 0.7, 0], [0.5, 0.98, 0], 0.065, gold, 7)
}

/** It is lit. Nobody knows what it is plugged into. */
function floorLamp(s: Sink, f = WORLD, on = 1) {
  lathe(s, f, [[0, 0.44], [0.07, 0.44], [0.13, 0.12]], oak, 14, 1, 'top')
  line(s, f, [0, 0.1, 0], [0, 1.9, 0], 0.05, gold, 7)
  puff(s, at(f, [0, 1.86, 0]), [0.17, 0.2, 0.17], [1, 0.97, 0.8], 8, STUFF.glow)
  // The shade: outside, its two rims, and the inside that one sees from below.
  const lit: RGB = [LAMP[0] * (0.5 + 0.5 * on), LAMP[1] * (0.45 + 0.55 * on), LAMP[2] * (0.5 + 0.5 * on)]
  lathe(s, f, [[1.6, 0.74, orange], [1.69, 0.72, lit], [2.48, 0.4, orange], [2.56, 0.37]], lit, 16, on > 0.5 ? STUFF.glow : 0, 'none')
  lathe(s, f, [[1.6, 0.71], [2.54, 0.35]], [1, 0.93, 0.66], 16, STUFF.glow, 'none')
  line(s, f, [0.3, 1.66, 0.3], [0.3, 1.28, 0.3], 0.014, ink, 4)
  puff(s, at(f, [0.3, 1.25, 0.3]), [0.05, 0.06, 0.05], red, 6)
}

// ---- Grandma is moving

function piano(s: Sink, f = WORLD, open = 0.4) {
  block(s, at(f, [0, 0.95, -0.2]), [1.7, 0.95, 0.42], walnut, 0.07, 1)
  block(s, at(f, [0, 1.96, -0.2]), [1.78, 0.09, 0.5], oak, 0.05, 1)
  block(s, at(f, [0, 0.98, 0.42]), [1.7, 0.1, 0.32], oak, 0.05, 1)
  for (const x of sides) block(s, at(f, [1.5 * x, 0.44, 0.58]), [0.1, 0.44, 0.1], walnut, 0.03)
  box(s, at(f, [0, 1.1, 0.46]), [1.5, 0.04, 0.24], white)
  for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) box(s, at(f, [-1.3 + i * 0.2, 1.17, 0.36]), [0.055, 0.045, 0.14], ink)
  block(s, at(f, [0, 1.2 + 0.2 * (1 - open), 0.3], 0, open * -1.1), [1.55, 0.03, 0.26], walnut, 0.02, 1)
  box(s, at(f, [0, 1.62, 0.24], 0, -0.15), [0.42, 0.26, 0.015], white)
  for (const x of sides) line(s, f, [1.2 * x, 2.05, 0], [1.2 * x, 2.26, 0], 0.05, wheat, 6)
  for (const x of sides) puff(s, at(f, [1.2 * x, 2.3, 0]), [0.05, 0.09, 0.05], LAMP, 6, STUFF.glow)
}

function grandfather(s: Sink, f = WORLD, tick = 0) {
  block(s, at(f, [0, 0.35, 0]), [0.52, 0.35, 0.36], walnut, 0.06, 1)
  block(s, at(f, [0, 1.4, 0]), [0.38, 0.75, 0.27], oak, 0.05, 1)
  block(s, at(f, [0, 2.52, 0]), [0.52, 0.46, 0.35], walnut, 0.08, 1)
  tri(s, atIn(f, [-0.56, 2.94, 0.36]), atIn(f, [0.56, 2.94, 0.36]), atIn(f, [0, 3.24, 0.36]), f.z, walnut)
  tri(s, atIn(f, [-0.56, 2.94, -0.36]), atIn(f, [0.56, 2.94, -0.36]), atIn(f, [0, 3.24, -0.36]), [-f.z[0], -f.z[1], -f.z[2]], walnut)
  for (const x of sides) s.quad(atIn(f, [0.56 * x, 2.94, 0.36]), atIn(f, [0.56 * x, 2.94, -0.36]), atIn(f, [0, 3.24, -0.36]), atIn(f, [0, 3.24, 0.36]), f.y, walnut, 1)
  lathe(s, at(f, [0, 2.52, 0.34], 0, tau / 4), [[0, 0.36], [0.05, 0.36, white], [0.05, 0.31]], gold, 16, 1, 'top')
  box(s, at(f, [0, 2.62, 0.41]), [0.02, 0.12, 0.01], ink)
  box(s, at(f, [0.08, 2.5, 0.41], 0, 0, -0.35), [0.1, 0.02, 0.01], ink)
  box(s, at(f, [0, 1.42, 0.275]), [0.24, 0.6, 0.015], glass)
  const swing = at(f, [0, 1.95, 0.3], 0, 0, Math.sin(tick) * 0.22)
  line(s, swing, [0, 0, 0], [0, -0.72, 0], 0.018, gold, 4)
  puff(s, at(swing, [0, -0.78, 0]), [0.12, 0.12, 0.03], gold, 10, 1)
}

function armchair(s: Sink, f = WORLD) {
  const plush = hex(0xb8466a), light = hex(0xe07a92)
  block(s, at(f, [0, 0.36, 0]), [0.62, 0.26, 0.62], plush, 0.1)
  block(s, at(f, [0, 0.64, 0.1]), [0.46, 0.12, 0.5], light, 0.1)
  block(s, at(f, [0, 0.95, -0.44], 0, -0.12), [0.62, 0.48, 0.18], plush, 0.16)
  for (const x of sides) {
    block(s, at(f, [0.6 * x, 0.6, 0.06]), [0.15, 0.34, 0.6], plush, 0.13)
    for (const z of sides) line(s, f, [0.5 * x, 0, 0.5 * z], [0.5 * x, 0.14, 0.5 * z], 0.06, oak, 5)
    puff(s, at(f, [0.2 * x, 1.05, -0.24]), [0.05, 0.05, 0.03], gold, 6, 0, 3)
  }
  box(s, at(f, [0, 1.3, -0.3], 0, 0.5), [0.34, 0.16, 0.02], white)
}

/** One tier of the wedding cake, `i` from 0 at the bottom to 6 at the top; 0.8 m high, and the top one has the couple on it. */
export function tier(s: Sink, f = WORLD, i = 0) {
  const r = 1.5 - i * 0.17
  const icing = i % 2 ? hex(0xffd9e2) : hex(0xfff7ea)
  lathe(s, f, [[0, r], [0.66, r], [0.78, r - 0.1], [0.8, r - 0.2]], icing, 18, 0, 'top')
  const n = 12 - i
  for (let k = 0; k < n; k++) {
    const g = at(f, [0, 0, 0], (tau * k) / n)
    puff(s, at(g, [0, 0.6, r]), [r * 0.27, 0.13, 0.07], i % 2 ? white : hex(0xff9ab0), 6, 0, 3)
    puff(s, at(g, [0, 0.8, r - 0.13]), [0.09, 0.09, 0.09], k % 3 ? white : red, 6, 0, 3)
  }
  if (i < 6) return
  for (const [x, c] of [[-0.18, ink], [0.18, white]] as const) {
    lathe(s, at(f, [x, 0.8, 0]), [[0, c === white ? 0.2 : 0.11], [0.4, 0.1]], c, 8)
    puff(s, at(f, [x, 1.32, 0]), [0.13, 0.13, 0.13], hex(0xffc79a), 8)
    puff(s, at(f, [x, 1.4, -0.03]), [0.14, 0.09, 0.13], c === white ? hex(0xf4e9ff) : oak, 8)
  }
}

const suitcase = (model: number) => (s: Sink, f: Frame = WORLD) => redSuitcase(s, f, model)

export const THINGS = {
  toolbox: { cells: [2, 1], size: [1.6, 0.8, 0.8], weight: 3, draw: toolbox },
  tape: { cells: [1, 1], size: [0.92, 0.4, 0.92], weight: 1, draw: tape },
  water: { cells: [2, 1], size: [1.6, 0.9, 1], weight: 2, draw: water },
  snacks: { cells: [2, 2], size: [1.7, 1.1, 1.1], weight: 2, draw: snacks },
  suitcase: { cells: [2, 2], size: [1.8, 1.1, 0.8], weight: 2, draw: suitcase(0) },
  dogcrate: { cells: [2, 2], size: [2, 1.5, 1.4], weight: 2, draw: dogCrate },
  tv: { cells: [3, 2], size: [2.6, 1.7, 1.3], weight: 4, draw: goodTv },
  tent: { cells: [3, 1], size: [2.6, 0.8, 0.8], weight: 1, draw: tentBag },
  mattress: { cells: [4, 1], size: [4.2, 1, 2.8], weight: 2, draw: (s, f = WORLD, squash = 0) => softMattress(s, f, squash) },
  gascan: { cells: [1, 2], size: [0.9, 0.9, 0.5], weight: 2, draw: gasCan },
  lamp: { cells: [1, 3], size: [1.5, 2.6, 1.5], weight: 1, draw: floorLamp },
  piano: { cells: [4, 2], size: [3.4, 2.2, 1.4], weight: 5, draw: piano },
  clock: { cells: [1, 4], size: [1.1, 3.2, 0.7], weight: 3, draw: grandfather },
  armchair: { cells: [2, 2], size: [1.5, 1.4, 1.3], weight: 2, draw: armchair },
} as const satisfies Record<string, Thing>
export type ThingId = keyof typeof THINGS

/** In the order in which they are handed to him. */
export const PACKED: readonly ThingId[] = ['toolbox', 'tape', 'water', 'snacks', 'suitcase', 'dogcrate', 'tv', 'tent', 'mattress', 'gascan', 'lamp', 'gascan']

const made = new Map<string, Sink>()
/** A thing made once; whoever draws it anew each frame stamps this. `on` in tenths. */
export function thing(id: ThingId, on?: number): Sink {
  const key = `${id} ${on === undefined ? '' : Math.round(on * 10)}`
  let s = made.get(key)
  if (!s) {
    made.set(key, s = new Sink())
    ;(THINGS[id] as Thing).draw(s, WORLD, on)
  }
  return s
}

/** The thing in its cells of the boot: the middle of its foot at f.o, as wide and high as they are, and not deeper than `deep`. */
export function boxed(s: Sink, f: Frame, id: ThingId, deep = 1.4): void {
  const { cells, size } = THINGS[id]
  const room = 0.94
  stamp(s, thing(id), f, [(cells[0] * CELL * room) / size[0], (cells[1] * CELL * room) / size[1], Math.min(1, deep / size[2])])
}
