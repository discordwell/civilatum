// A match lost in the baths: the same dance on wet tiles, in their bathing suits, and behind the edge of the pool the others do it
// upside down. Whoever leads has kept her cap on: the rules say caps only.
import { LOSS } from './ending'
import { bathingLeg } from './figure'
import { STUFF, Sink, WORLD, add, ball, box, clamp, dice, hex, rod, shade, smooth, tube } from './mesh'
import type { Frame, V3 } from './mesh'
import type { Light, Shot } from './render'

const { gloss, glow, brass, tile, leather } = STUFF
const at = (x: number, y: number, z: number): Frame => ({ ...WORLD, o: [x, y, z] })
const TILE = hex(0xa3c4bb)
const GREEN = hex(0x1d7f7b)
const WHITE = hex(0xeef2e2)
const RED = hex(0xc8322f)

/** Where the pool begins and its edge's height: from the floor one sees who is in it only above that. */
const RIM = { z: -2.95, h: 0.42 } as const
const WALL = -4.2

export const BATHS_TAUNTS = ['YOU HAD A GUN', 'THEY HAD GOGGLES', 'THEY WON'] as const

/** The light in there: green, and it comes up off the water. */
export const BATHS_LIGHT = {
  ...{ keyTint: [1.35, 1.4, 1.2], over: [0.16, 0.34, 0.34], under: [0.06, 0.26, 0.24], rim: [0.3, 1.25, 1.1] },
  ...{ sky: [[0.002, 0.014, 0.016], [0.004, 0.035, 0.038], [0.01, 0.08, 0.08]], fog: [0.008, 0.075, 0.075], haze: 0.06, wet: 0.9 },
} satisfies Partial<Shot>
export const BATHS_LAMPS: readonly Light[] = [{ at: [2.1, 3.9, -1.4], c: [0.12, 0.5, 0.46] }, { at: [-2.1, 3.9, -1.4], c: [0.12, 0.5, 0.46] }]

/** A ring lying in the plane that looks at us, in so many pieces of two colours. */
function buoy(s: Sink, o: V3, r: number): void {
  for (let k = 0; k < 8; k++) {
    const p = (u: number): V3 => [o[0] + Math.cos(((k + u) / 8) * 2 * Math.PI) * r, o[1] + Math.sin(((k + u) / 8) * 2 * Math.PI) * r, o[2]]
    tube(s, [0, 0.25, 0.5, 0.75, 1].map((u) => {
      const a = ((k + u) / 8) * 2 * Math.PI
      return { o: p(u), x: [Math.cos(a), Math.sin(a), 0] as V3, z: [0, 0, 1] as V3, rx: 0.1, rz: 0.08 }
    }), { c: k % 2 ? WHITE : RED, stuff: gloss, segs: 10 })
  }
}

export function pool(): Sink {
  const s = new Sink()
  box(s, at(0, 4, WALL - 0.2), [16, 4.4, 0.2], TILE, tile)
  for (const [y, h] of [[1.62, 0.2], [3.2, 0.05]] as const) box(s, at(0, y, WALL + 0.01), [16, h, 0.02], GREEN, tile)
  // The edge of the pool, and what one holds on to when one gets out.
  box(s, at(0, RIM.h / 2, RIM.z - 0.16), [16, RIM.h / 2, 0.16], WHITE, tile)
  box(s, at(0, RIM.h + 0.02, RIM.z - 0.15), [16, 0.035, 0.2], GREEN, gloss)
  for (const x of [-2.75, 2.75]) for (const e of [-0.24, 0.24]) {
    const bow = Array.from({ length: 9 }, (_, i): V3 => [x + e, 0.05 + 0.98 * Math.sin((i / 8) * Math.PI) ** 0.55, RIM.z + 0.16 - (i / 8) * 0.62])
    for (let i = 0; i < 8; i++) rod(s, bow[i]!, bow[i + 1]!, 0.028, hex(0xc9d6d6), brass, 8)
  }
  // High windows, and the night in them.
  for (let i = -3; i <= 3; i++) {
    box(s, at(i * 2.1, 4.35, WALL + 0.02), [0.86, 0.8, 0.02], hex(0x2f5c86), glow)
    for (const x of [-0.86, 0, 0.86]) box(s, at(i * 2.1 + x, 4.35, WALL + 0.05), [0.04, 0.84, 0.03], WHITE, gloss)
    for (const y of [-0.8, 0, 0.8]) box(s, at(i * 2.1, 4.35 + y, WALL + 0.05), [0.9, 0.04, 0.03], WHITE, gloss)
  }
  buoy(s, [-2.95, 2.45, WALL + 0.1], 0.34)
  for (const x of [-2.1, 2.1]) {
    rod(s, [x, 5.7, -1.6], [x, 4.2, -1.6], 0.018, hex(0x20262d), leather)
    tube(s, [[4.2, 0.06], [4.12, 0.1], [3.98, 0.34]].map(([y, r]) => ({ o: [x, y!, -1.6] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r!, rz: r! })),
      { c: shade(WHITE, 0.75), stuff: gloss, segs: 18, caps: false })
    ball(s, at(x, 4, -1.6), [0.13, 0.1, 0.13], hex(0xd6fff0), glow, 12)
  }
  return s
}

/** Those who are still in: head down, their legs in the air, two beats open and two shut. And the duck. */
export function ballet(s: Sink, b: number, many: number): void {
  const go = clamp((LOSS.last + 0.6 - b) / 0.5)
  const n = many > 3 ? 6 : 4
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.98
    const up = smooth((b - LOSS.danceFrom + 0.7 - 0.22 * i) / 0.5) * smooth(go)
    if (up <= 0) continue
    // The last one is late with everything.
    const t = b - (i === n - 1 ? 0.5 : 0)
    const beat = Math.floor(t / 2)
    const u = smooth((t / 2 - beat) / 0.22)
    const open = beat % 2 ? u : 1 - u
    const dip = 0.12 * Math.exp(-4 * (t % 1))
    const hip: V3 = [x, RIM.h - 1.15 * (1 - up) + 0.02 - dip, RIM.z - 0.72]
    const kick = i % 2 ? 1 : -1
    for (const side of [-1, 1] as const) bathingLeg(s, hip, side, (0.08 + 0.62 * open) * side + 0.12 * kick * Math.sin(t * Math.PI), i)
    // What it does to the water.
    const wet = Math.exp(-3 * (t % 1)) * up
    for (let k = 0; k < 6; k++) {
      const a = dice(k + i * 9 + beat) * Math.PI
      const far = 0.5 * (1 - wet)
      ball(s, at(x + Math.cos(a) * (0.22 + far), RIM.h + 0.05 + 0.55 * Math.sin(a) * (t % 1) - 0.6 * (t % 1) ** 2, RIM.z - 0.5), [0.026 * wet, 0.034 * wet, 0.026 * wet], WHITE, gloss, 6)
    }
  }
  duck(s, -3.6 + 0.23 * b, RIM.h + 0.1 + 0.02 * Math.sin(b * Math.PI))
}

function duck(s: Sink, x: number, y: number): void {
  const o: V3 = [x, y, RIM.z - 0.42]
  const yellow = hex(0xffce3a)
  ball(s, { ...WORLD, o }, [0.17, 0.11, 0.12], yellow, gloss, 14)
  ball(s, { ...WORLD, o: add(o, [0.1, 0.17, 0]) }, [0.09, 0.09, 0.085], yellow, gloss, 12)
  ball(s, { ...WORLD, o: add(o, [0.21, 0.155, 0]) }, [0.05, 0.02, 0.04], hex(0xe8702a), gloss, 8)
  ball(s, { ...WORLD, o: add(o, [0.135, 0.2, 0.075]) }, [0.016, 0.02, 0.012], hex(0x14161c), gloss, 6)
}
