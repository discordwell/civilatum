import { atIn, box, hex, mix3, WORLD, type Frame, type RGB, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, face, gold, ink, lathe, line, metal, oak, orange, puff, red, sides, tau, tri, violet, wheat, white } from '../../../roll/props/kit'
import { STUFF } from '../../types'
import { hoop, pulled, rounded, soft, streak } from './forms'
import { LAMP } from './luggage'

// The filling station: a canopy one can stand on, a pump, a kiosk and a loo. The foot of each is its frame's origin; what one
// looks at first (a window, a door) is on the side it faces, +x.

const cream = hex(0xf6e3c0), dusk = hex(0xb9a3c9), glass = hex(0x4b4470), tin = hex(0xa9b7cf)
const rust = hex(0x8a4a30), grime = hex(0x6d5a5c), concrete = hex(0xb7a79f), hazard = hex(0xf2b521), pale = hex(0xe9d3b4)
export const CANOPY = { long: 18, wide: 12, top: 7 }
/** Neon: the tube itself, brighter than white, in the two colours there are here. */
export const WARM: RGB = [1, 0.86, 0.46], HOT: RGB = [1, 0.3, 0.22]
/** Its lamps, by their middles; and which of them has a loose contact (lights.ts draws that one). */
export const PANELS: readonly (readonly [x: number, z: number])[] = [[-6, -2.9], [-6, 2.9], [0, -2.9], [0, 2.9], [6, -2.9], [6, 2.9]]
export const LOOSE = 3
export function panel(s: Sink, f: Frame, i: number, lit: number): void {
  const [x, z] = PANELS[i]!
  const c: RGB = lit > 0.5 ? [LAMP[0], LAMP[1] * (0.6 + 0.4 * lit), LAMP[2] * (0.6 + 0.4 * lit)] : [0.62, 0.55, 0.52]
  box(s, at(f, [x, 6.55 - 0.462, z]), [2.05, 0.02, 0.58], c, lit > 0.5 ? STUFF.glow : 0)
}

/** 18 m along x, 12 along z, its flat roof 7 m up. Between its legs are 10.4 m: a road goes through along x. `loose`: one of its lamps is somebody else's. */
export function canopy(s: Sink, f = WORLD, lit = 1, loose = false) {
  const slab = at(f, [0, 6.55, 0])
  // A tray of tin with round corners: a cream band, a red one with a tube in it, a gutter on top.
  pulled(s, slab, rounded(9, 6, 0.9, 5), [[-0.45, 0.34], [-0.42, 0.1], [-0.34, 0, cream], [-0.14, 0, cream], [-0.12, -0.05, orange], [0.12, -0.05, orange], [0.14, 0, cream], [0.36, 0], [0.42, 0.06], [0.45, 0.16]], cream, 0, 'both')
  hoop(s, at(slab, [0, 0, 0]), 9, 6, 0.9, 0.09, 0.045, WARM, lit ? STUFF.glow : 0, 5, 5)
  hoop(s, at(slab, [0, -0.3, 0]), 9, 6, 0.9, 0.03, 0.03, violet, 0, 4, 4)
  // Gravel on top, and what always lies on such a roof.
  box(s, at(slab, [0, 0.452, 0]), [8.6, 0.004, 5.6], pale, STUFF.sand)
  // Below: sheets of tin with seams, the lamps in their trays.
  for (let i = -4; i <= 4; i++) box(s, at(slab, [i * 2, -0.452, 0]), [0.025, 0.012, 5.6], grime)
  for (const z of [-5.62, 0, 5.62]) box(s, at(slab, [0, -0.452, z]), [8.55, 0.012, 0.025], grime)
  PANELS.forEach(([x, z], i) => {
    if (!(loose && i === LOOSE)) panel(s, f, i, lit)
    for (const k of sides) {
      box(s, at(slab, [x, -0.47, z + 0.66 * k]), [2.25, 0.05, 0.06], violet)
      box(s, at(slab, [x + 2.18 * k, -0.47, z]), [0.06, 0.05, 0.66], violet)
    }
  })
  // Where the gutter is full it runs down over the band.
  for (const [k, x, w, l] of [[1, -5.2, 0.5, 0.75], [1, 2.8, 0.35, 0.6], [1, 7.3, 0.6, 0.8], [-1, -7, 0.4, 0.7], [-1, 0.6, 0.7, 0.8], [-1, 4.4, 0.35, 0.55]] as const) streak(s, at(slab, [x * k, 0.38, 6.012 * k], k > 0 ? 0 : Math.PI), 0, 0, w, l, cream, rust, 0.5)
  for (const [k, z, w] of [[1, -2.4, 0.5], [1, 3.6, 0.35], [-1, 1.2, 0.6]] as const) streak(s, at(slab, [9.012 * k, 0.38, z], (k * tau) / 4), 0, 0, w, 0.7, cream, rust, 0.5)
  // The legs lean out like those of a table from the fifties, each in a shoe of concrete that has been driven into.
  for (const x of sides) for (const z of sides) {
    for (const k of [7, 5.2]) {
      line(s, f, [6.1 * x, 0.3, 5.35 * z], [k * x, 6.12, 5.55 * z], 0.19, violet, 10)
      lathe(s, at(f, [k * x, 6.02, 5.55 * z]), [[-0.05, 0.27], [0.08, 0.34]], cream, 10, 0, 'top')
    }
    const g = at(f, [6.1 * x, 0, 5.35 * z], x * z * 0.05)
    pulled(s, g, rounded(0.72, 0.72, 0.3, 4), [[0, 0], [0.14, 0, hazard], [0.3, 0, concrete], [0.46, 0.02], [0.52, 0.1]], concrete, STUFF.stone, 'top')
    for (let i = 0; i < 6; i++) box(s, at(g, [0.725 * (i % 2 ? 1 : -1), 0.22, -0.32 + ((i >> 1) * 0.32)], 0, 0.5), [0.01, 0.09, 0.05], ink)
    lathe(s, at(f, [6.1 * x, 0.5, 5.35 * z]), [[0, 0.36], [0.05, 0.36], [0.1, 0.3]], tin, 10, 1, 'top')
  }
  // A hose reel and a bucket for fires on one of them, and on the other a note about cheques.
  const post = at(f, [-6.1, 0, -5.35])
  lathe(s, at(post, [0.1, 1.35, -0.36], 0, tau / 4), [[-0.07, 0.3], [0.07, 0.3], [0.07, 0.12]], red, 12, 1)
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
  soft(s, at(f, [0, 0.12, 0]), [0.9, 0.12, 0.75], concrete, 0.25, 0.06, STUFF.stone)
  // Enamel over tin: a white skirt, a red coat with round shoulders, a chrome belt between them.
  const body = rounded(0.55, 0.5, 0.17, 4), dent = mix3(red, rust, 0.35)
  pulled(s, at(f, [0, 0, 0]), body, [[0.22, 0.04], [0.26, 0], [1.16, 0]], white, 1, 'none')
  pulled(s, at(f, [0, 0, 0]), body, [[1.16, 0], [1.98, 0], [2.08, 0.04], [2.15, 0.13], [2.18, 0.25]], red, 1, 'top')
  hoop(s, at(f, [0, 1.17, 0]), 0.55, 0.5, 0.17, 0.01, 0.035, tin, 1, 4, 5)
  hoop(s, at(f, [0, 0.3, 0]), 0.55, 0.5, 0.17, 0.005, 0.03, ink, 0, 3, 4)
  streak(s, at(f, [0.556, 0.7, 0.2], tau / 4), 0, 0, 0.16, 0.4, white, rust, 0.6, 1)
  box(s, at(f, [0.553, 0.62, -0.1]), [0.006, 0.09, 0.14], dent, 1)
  // Two round dials and a slot for the money, on both of its sides: it looks at everybody a little surprised.
  for (const k of sides) {
    const g = at(f, [0, 0, 0], k > 0 ? 0 : Math.PI)
    for (const z of sides) {
      lathe(s, at(g, [0.53, 1.72, 0.23 * z], 0, 0, -tau / 4), [[0, 0.215], [0.06, 0.215], [0.075, 0.19, white], [0.05, 0.165]], tin, 16, 1, 'top')
      for (let i = 0; i < 6; i++) box(s, at(at(g, [0.585, 1.72, 0.23 * z]), [0, 0, 0], 0, (i * tau) / 6), [0.004, 0.012, 0.15], i ? ink : red)
      box(s, at(g, [0.6, 1.74, 0.23 * z + 0.02], 0, 0.5 * z), [0.006, 0.09, 0.018], ink)
      lathe(s, at(g, [0.6, 1.72, 0.23 * z], 0, 0, -tau / 4), [[0, 0.03], [0.02, 0.02]], ink, 7, 0, 'top')
    }
    box(s, at(g, [0.555, 1.36, 0]), [0.014, 0.05, 0.2], tin, 1)
    box(s, at(g, [0.562, 1.36, 0]), [0.012, 0.022, 0.16], ink)
  }
  lathe(s, at(f, [0, 2.15, 0]), [[0, 0.3], [0.06, 0.3], [0.1, 0.2], [0.16, 0.2]], tin, 14, 1, 'top')
  puff(s, at(f, [0, 2.6, 0]), [0.37, 0.35, 0.37], LAMP, 16, STUFF.glow)
  soft(s, at(f, [0, 1.35, 0.55]), [0.14, 0.26, 0.09], ink, 0.05, 0.03)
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
  const warm: RGB = lit ? [LAMP[0], LAMP[1] * 0.92, LAMP[2] * 0.8] : dusk, back: RGB = lit ? [1, 0.68, 0.34] : hex(0x6a5a86), glow = lit ? STUFF.glow : 0
  const x = 3.5, wide = rounded(3.5, 5, 0.5, 4)
  // Walls of plaster with round corners, a plinth of tiles; and where the shop window is there is none: one looks in.
  pulled(s, f, wide, [[0.62, 0], [4.5, 0]], cream, 0, 'none')
  pulled(s, f, wide, [[0, -0.05], [0.56, -0.05], [0.62, 0]], violet, 1, 'none')
  for (let i = 0; i < 17; i++) box(s, at(f, [3.556, 0.29, -4.4 + i * 0.55]), [0.004, 0.27, 0.012], cream)
  box(s, at(f, [3.556, 0.3, 0]), [0.004, 0.012, 4.5], cream)
  pulled(s, at(f, [0.25, 4.72, 0]), rounded(4.05, 5.35, 0.7, 4), [[-0.28, 0.2], [-0.24, 0.03], [-0.16, 0, cream], [-0.08, 0, orange], [0.12, 0, orange], [0.2, 0], [0.26, 0.05], [0.28, 0.14]], cream)
  hoop(s, at(f, [0.25, 4.74, 0]), 4.05, 5.35, 0.7, 0.05, 0.035, HOT, glow, 4, 5)
  for (const [k, z, w, l] of [[1, 4.6, 0.4, 1.4], [1, 1.35, 0.3, 0.8], [-1, -3, 0.7, 1.8], [-1, 0.4, 0.4, 1.2], [-1, 3.4, 0.55, 1.5]] as const) streak(s, at(f, [3.506 * k, 4.38, z], (k * tau) / 4), 0, 0, w, l, cream, rust, 0.4)
  for (const [k, u, w, l] of [[1, -2, 0.6, 1.7], [1, 1.6, 0.35, 1.1], [-1, 0.5, 0.7, 1.6]] as const) streak(s, at(f, [u, 4.38, 5.006 * k], k > 0 ? 0 : Math.PI), 0, 0, w, l, cream, rust, 0.4)
  // Somebody has mended it: a square of other plaster, and a pipe.
  box(s, at(f, [-3.505, 2.1, 1.7], 0, 0.04), [0.01, 0.62, 0.8], mix3(cream, concrete, 0.55))
  line(s, f, [-3.6, 0.1, -4.2], [-3.6, 4.3, -4.2], 0.07, tin, 7)
  for (const y of [0.8, 2.4, 4]) box(s, at(f, [-3.57, y, -4.2]), [0.06, 0.035, 0.12], grime)
  // The window: a room behind it with shelves, a lamp, and somebody's plant.
  box(s, at(f, [x + 0.005, 2.45, -1.6]), [0.012, 1.06, 2.62], back, glow)
  box(s, at(f, [x + 0.012, 3.12, -1.6]), [0.01, 0.36, 2.6], warm, glow)
  for (const [y, h] of [[3.56, 0.06], [1.36, 0.08]] as const) soft(s, at(f, [x + 0.1, y, -1.6]), [0.13, h, 2.82], violet, 0.03, 0.03)
  for (const z of [-4.34, 1.14]) soft(s, at(f, [x + 0.1, 2.46, z]), [0.13, 1.14, 0.08], violet, 0.03, 0.03)
  box(s, at(f, [x + 0.14, 2.46, -1.6]), [0.04, 1.06, 0.035], violet)
  for (const y of [1.95, 2.75]) box(s, at(f, [x + 0.09, y, -1.6]), [0.05, 0.03, 2.6], oak)
  const goods = [red, hex(0x2374de), hex(0x1dc471), orange, hex(0xff6882), white]
  for (let i = 0; i < 24; i++) {
    const z = -4.0 + (i % 12) * 0.44, y = i < 12 ? 1.98 : 2.78, h = 0.13 + ((i * 7) % 5) * 0.045, c = goods[(i * 5) % 6]!
    if (i % 11 === 6 || Math.abs(z + 1.6) < 0.1) continue
    if (i % 4 === 1) lathe(s, at(f, [x + 0.1, y, z]), [[0, 0.11], [h * 1.2, 0.11], [h * 1.7, 0.045], [h * 2.1, 0.045]], c, 8, 1, 'top')
    else if (i % 4 === 3) lathe(s, at(f, [x + 0.1, y, z]), [[0, 0.12], [h * 1.5, 0.12]], c, 9, 1, 'top')
    else soft(s, at(f, [x + 0.1, y + h, z], 0, ((i * 13) % 5) * 0.02 - 0.04), [0.05, h, 0.14], c, 0.02, 0.02)
  }
  // The door, ajar for whoever is only looking; a mat, a bell, a handle many have held.
  soft(s, at(f, [x + 0.03, 2, 3.2]), [0.07, 1.98, 1.1], violet, 0.05, 0.05)
  box(s, at(f, [x + 0.105, 2.35, 3.2]), [0.012, 1.34, 0.82], warm, glow)
  box(s, at(f, [x + 0.12, 1.75, 3.2]), [0.02, 0.05, 0.84], violet)
  line(s, f, [x + 0.2, 1.5, 2.52], [x + 0.2, 2.05, 2.52], 0.035, tin, 6)
  soft(s, at(f, [x + 0.8, 0.05, 3.2], 0.05), [0.62, 0.05, 1.05], mix3(red, grime, 0.35), 0.1, 0.03, STUFF.cloth)
  lathe(s, at(f, [x + 0.4, 3.9, 3.2]), [[0, 0.12], [0.1, 0.08], [0.16, 0.03]], gold, 9, 1, 'top')
  // The awning: strips of cloth that hang a little, each with a round end, and the arms that hold it.
  for (let i = 0; i < 10; i++) {
    const [z0, z1] = [-4.45 + i * 0.57, -4.45 + (i + 1) * 0.57], c = i % 2 ? white : orange, m = (z0 + z1) / 2
    const p = (u: number, z: number) => atIn(f, [x + 0.05 + u * 1.45, 4.22 - u * 0.62 - 0.09 * Math.sin(u * Math.PI), z])
    for (let k = 0; k < 3; k++) {
      const [u, v] = [k / 3, (k + 1) / 3], slope = 0.43 + 0.2 * (0.5 - u), n = unitOf(f, slope)
      s.quad(p(u, z1), p(u, z0), p(v, z0), p(v, z1), n, c, STUFF.cloth)
    }
    const e = atIn(f, [x + 1.505, 3.6, m])
    s.room(18)
    for (let k = 0; k < 6; k++) {
      const q = (j: number) => { const a = (j / 6) * Math.PI; return atIn(f, [x + 1.505, 3.6 - 0.24 * Math.sin(a) ** 0.6, m - 0.285 * Math.cos(a)]) }
      for (const r of [e, q(k), q(k + 1)]) s.corner(...r, ...f.x, c, STUFF.cloth)
    }
  }
  for (const z of [-4.45, 1.25]) line(s, f, [x, 3.3, z], [x + 1.5, 3.62, z], 0.03, tin, 5)
  // On its roof the box that hums, an aerial, a tyre nobody has fetched.
  soft(s, at(f, [-1.2, 5.45, 2.2]), [0.9, 0.5, 1.1], tin, 0.12, 0.08)
  lathe(s, at(f, [-1.2, 5.95, 2.2]), [[0, 0.62], [0.05, 0.62]], ink, 14, 0, 'top')
  for (const k of [0, 1]) box(s, at(f, [-1.2, 6.02, 2.2], 0.5 + (k * tau) / 4), [0.52, 0.015, 0.1], metal)
  for (let i = 0; i < 5; i++) box(s, at(f, [-0.295, 5.2 + i * 0.13, 2.2]), [0.012, 0.035, 0.8], grime)
  line(s, f, [1.8, 5, -3.4], [1.8, 7.4, -3.4], 0.04, tin, 5)
  for (const [y, w] of [[7.3, 0.45], [7, 0.65], [6.7, 0.85]] as const) line(s, f, [1.8, y, -3.4 - w], [1.8, y, -3.4 + w], 0.025, tin, 4)
}
/** What faces out and up from an awning. */
const unitOf = (f: Frame, slope: number): readonly [number, number, number] => {
  const l = Math.hypot(1, slope)
  return [(f.x[0] * slope + f.y[0]) / l, (f.x[1] * slope + f.y[1]) / l, (f.x[2] * slope + f.y[2]) / l]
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
export function priceBoard(s: Sink, f = WORLD, bulbs = true) {
  for (const z of sides) {
    line(s, f, [0, 0.2, 1.2 * z], [0, 5.9, 1.2 * z], 0.15, violet, 10)
    lathe(s, at(f, [0, 0, 1.2 * z]), [[0, 0.4], [0.24, 0.38], [0.32, 0.28]], concrete, 10, STUFF.stone, 'top')
  }
  line(s, f, [0, 3.4, -1.2], [0, 3.4, 1.2], 0.07, violet, 6)
  // The board stands on its edge: a cream frame with round corners round a dark face, so that the tubes on it show.
  const g = turned2(f, PRICE.y), r = rounded(PRICE.high, PRICE.wide, 0.38, 5)
  pulled(s, g, r, [[-0.2, 0.05], [-0.14, 0], [0.14, 0], [0.2, 0.05], [0.2, 0.17], [0.14, 0.2]], cream, 1, 'none')
  for (const k of sides) pulled(s, at(g, [0, 0, 0], 0, k > 0 ? 0 : Math.PI), rounded(PRICE.high - 0.18, PRICE.wide - 0.18, 0.24, 5), [[0.13, 0], [0.15, 0.01]], plum, 0, 'top')
  for (const k of sides) hoop(s, at(g, [0, 0.2 * k, 0]), PRICE.high - 0.18, PRICE.wide - 0.18, 0.24, -0.1, 0.03, HOT, STUFF.glow, 5, 5)
  const top = at(f, [0, PRICE.y + PRICE.high + 0.32, 0])
  pulled(s, turned2(top, 0), rounded(0.32, PRICE.wide + 0.05, 0.3, 5), [[-0.24, 0.04], [-0.19, 0], [0.19, 0], [0.24, 0.04]], orange, 1)
  for (const x of sides) for (let i = 0; i < BULBS; i++) bulb(s, f, i, x, bulbs && i % 4 !== 2)
  for (const x of sides) streak(s, at(f, [0.205 * x, PRICE.y + PRICE.high - 0.25, 1.2], (x * tau) / 4), 0, 0, 0.35, 0.7, plum, rust, 0.6)
}
const plum = hex(0x33204a)
/** A frame whose y looks where the x of the first did: for an outline that stands on its edge. */
const turned2 = (f: Frame, y: number): Frame => ({ o: atIn(f, [0, y, 0]), x: f.y, y: f.x, z: [-f.z[0], -f.z[1], -f.z[2]] })
/** The lamps over the board, `i` from its left, on the side `x`. */
export const BULBS = 9
export function bulb(s: Sink, f: Frame, i: number, x: number, lit: boolean): void {
  puff(s, at(f, [0.28 * x, PRICE.y + PRICE.high + 0.32, -1.8 + i * 0.45]), [0.09, 0.13, 0.13], lit ? WARM : glass, 8, lit ? STUFF.glow : 1, 4)
}
export const priceSolid = (s: Sink, f = WORLD): void => {
  for (const z of sides) line(s, f, [0, 0, 1.2 * z], [0, 5.8, 1.2 * z], 0.2, violet, 6)
  box(s, at(f, [0, PRICE.y + 0.3, 0]), [0.22, PRICE.high + 0.3, PRICE.wide], cream)
}

/** A bin, a bucket with a sponge, a stack of oil tins: for beside a pump. */
export function oddments(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.36], [0.05, 0.4], [0.3, 0.39], [0.34, 0.41], [0.4, 0.39], [0.62, 0.41], [0.66, 0.43], [0.72, 0.41], [0.92, 0.43], [0.98, 0.47], [1.02, 0.45], [1.0, 0.38], [0.7, 0.3]], violet, 26, 1, 'none')
  for (const [x, y, z, r] of [[0.05, 0.93, 0, 0.22], [-0.16, 0.98, 0.1, 0.15], [0.12, 1.02, -0.14, 0.13]] as const) puff(s, at(f, [x, y, z], y * 9), [r, r * 0.7, r * 1.1], white, 6, STUFF.paper)
  const b = at(f, [0.2, 0, 1.1])
  lathe(s, b, [[0, 0.22], [0.42, 0.3], [0.42, 0.26], [0.34, 0.24]], hex(0x2374de), 18, 1, 'none')
  lathe(s, at(b, [0, 0.33, 0]), [[0, 0.25], [0.01, 0.25]], hex(0xbfe8ff), 10, STUFF.water, 'top')
  line(s, b, [0.1, 0.35, 0], [0.4, 1.05, 0.1], 0.03, wheat, 5)
  for (const [x, y, z] of [[0, 0, -1], [0.45, 0, -1.05], [0.22, 0.44, -1.02]] as const) {
    lathe(s, at(f, [x, y, z]), [[0, 0.19], [0.44, 0.19]], y ? orange : gold, 22, STUFF.metal, 'top')
    box(s, at(f, [x + 0.19, y + 0.22, z]), [0.01, 0.1, 0.1], ink, STUFF.paper)
  }
  tri(s, atIn(f, [0.7, 0.01, 0.4]), atIn(f, [1.5, 0.01, 0.7]), atIn(f, [1, 0.01, 1.1]), f.y, glass, 1)
}
