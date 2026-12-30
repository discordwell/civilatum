import { atIn, box, hex, mix3, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, green, ink, oak, orange, red, sides, tri, violet, white } from '../../../roll/props/kit'
import { STUFF, type Site } from '../../types'
import { blot } from './forms'
import { GATE } from './ground'

// What is on the folder of this place and in it: stickers from where they have been, tape, a map that somebody has folded wrong, and the sand that comes out of it.

/** The folder itself is the ring's (isle/folder.ts): two sheets with a way 8.1 m wide through them, 14.6 m wide, 9 and 9.7 high; how far each is from its middle and how it leans. */
const OUTER = [0.55, 0.075] as const, INNER = [-0.62, -0.02] as const, THICK = 0.108, YAW = Math.atan2(GATE[1], -GATE[0])
const sky = hex(0x9fdcf2), sea = hex(0x35a9d6), sand = hex(0xffe0a0), tape = hex(0xe9cf9a), paper = hex(0xfff3dc)

/** Round, with a rim: the frame lies in the sheet, z out of it. */
function round(s: Sink, f: Frame, r: number, c: RGB, up = 0, n = 18): void {
  s.room(n * 3)
  for (let i = 0; i < n; i++) for (const q of [[0, 0], [Math.cos((i / n) * 6.2832), Math.sin((i / n) * 6.2832)], [Math.cos(((i + 1) / n) * 6.2832), Math.sin(((i + 1) / n) * 6.2832)]] as const) s.corner(...atIn(f, [q[0] * r, q[1] * r, up]), ...f.z, c, STUFF.gloss)
}
const flat = (s: Sink, f: Frame, x: number, y: number, w: number, h: number, c: RGB, up = 0.004, turn = 0): void => box(s, at(f, [x, y, up], 0, 0, turn), [w, h, 0.004], c, STUFF.gloss)

const STICKERS: readonly ((s: Sink, f: Frame) => void)[] = [
  // The beach on the billboard.
  (s, f) => {
    round(s, f, 1.02, white)
    round(s, f, 0.92, sky, 0.006)
    flat(s, f, 0, -0.18, 0.86, 0.2, sea, 0.01)
    flat(s, f, 0, -0.52, 0.72, 0.16, sand, 0.012)
    round(s, at(f, [0.38, 0.42, 0]), 0.2, gold, 0.014)
    flat(s, f, -0.32, -0.05, 0.04, 0.4, oak, 0.018, 0.12)
    for (let i = 0; i < 5; i++) tri(s, atIn(f, [-0.36, 0.34, 0.02]), atIn(f, [-0.36 + Math.cos(i * 0.75) * 0.42, 0.34 + Math.sin(i * 0.75) * 0.24 - 0.05, 0.02]), atIn(f, [-0.36 + Math.cos(i * 0.75 + 0.3) * 0.3, 0.34 + Math.sin(i * 0.75 + 0.3) * 0.2 - 0.05, 0.02]), f.z, green, STUFF.gloss)
  },
  // A cactus with its arms up.
  (s, f) => {
    flat(s, f, 0, 0, 0.72, 0.95, white, 0)
    flat(s, f, 0, 0, 0.64, 0.87, orange, 0.006)
    for (const [x, y, w, h] of [[0, -0.05, 0.13, 0.55], [0.3, 0.12, 0.09, 0.24], [0.18, -0.06, 0.2, 0.08], [-0.3, 0.2, 0.09, 0.22], [-0.18, 0.04, 0.2, 0.08]] as const) flat(s, f, x, y, w, h, green, 0.012)
    flat(s, f, 0, -0.68, 0.6, 0.08, sand, 0.012)
  },
  // A road that goes to the horizon.
  (s, f) => {
    round(s, f, 0.86, violet)
    round(s, f, 0.77, hex(0xffa04a), 0.006)
    tri(s, atIn(f, [-0.6, -0.48, 0.012]), atIn(f, [0.6, -0.48, 0.012]), atIn(f, [0, 0.2, 0.012]), f.z, hex(0x4a445c), STUFF.gloss)
    tri(s, atIn(f, [-0.06, -0.48, 0.016]), atIn(f, [0.06, -0.48, 0.016]), atIn(f, [0, 0.15, 0.016]), f.z, gold, STUFF.gloss)
    round(s, at(f, [0, 0.34, 0]), 0.2, gold, 0.012)
  },
  // Half of a heart: the other half is somewhere else.
  (s, f) => {
    round(s, at(f, [-0.27, 0.2, 0]), 0.36, red, 0.004)
    tri(s, atIn(f, [-0.6, 0.06, 0.006]), atIn(f, [0, 0.36, 0.006]), atIn(f, [0, -0.62, 0.006]), f.z, red, STUFF.gloss)
  },
]

/** Folded once too often in the wrong direction: eight strips of a map, each with a bit of a road that goes on nowhere. */
function map(s: Sink, f: Frame): void {
  const w = 0.62, high = 3.6
  for (let i = 0; i < 8; i++) {
    const [x0, x1] = [(i - 4) * w, (i - 3) * w], [z0, z1] = [(i % 2 ? 0.2 : -0.12), (i % 2 ? -0.12 : 0.2)], top = high - 0.3 * Math.abs(Math.sin(i * 1.9)), c = i % 3 === 1 ? hex(0xdff0c8) : i % 3 ? paper : hex(0xffe9bd)
    const p = (u: number, y: number, k = 0): V3 => atIn(f, [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * u + k])
    for (const k of sides) {
      const n: V3 = k > 0 ? f.z : [-f.z[0], -f.z[1], -f.z[2]]
      s.quad(p(0, 0), p(1, 0), p(1, top), p(0, top), n, c, STUFF.paper)
      const y = 0.9 + 0.35 * ((i * 5) % 7), e = y + 0.5 * Math.sin(i * 2.7)
      s.quad(p(0, y, 0.012 * k), p(1, e, 0.012 * k), p(1, e + 0.13, 0.012 * k), p(0, y + 0.13, 0.012 * k), n, i % 2 ? red : orange, STUFF.paper)
      if (i % 3 === 0) s.quad(p(0.3, 0.3, 0.012 * k), p(0.42, 0.3, 0.012 * k), p(0.62, top - 0.2, 0.012 * k), p(0.5, top - 0.2, 0.012 * k), n, sea, STUFF.paper)
    }
  }
}

export function theGate(site: Site): void {
  const f = turned([GATE[0], site.land(...GATE) || 0, GATE[1]], YAW)
  /** On the sheet that looks out (1) or in (-1): so far to the right for whoever reads it, and so high. */
  const on = (side: number, x: number, y: number, turn = 0): Frame => {
    const [z, lean] = side > 0 ? OUTER : INNER
    return at(at(at(at(f, [0, 0, 0], Math.PI / 2), [0, 0, z], 0, lean), [0, 0, 0], side > 0 ? 0 : Math.PI), [x, y, THICK], 0, 0, turn)
  }
  site.draw((s) => {
    for (const [side, x, y, which, turn, size] of [[1, -5.9, 5.1, 0, 0.14, 1], [1, 5.6, 2.2, 1, -0.1, 0.9], [1, -5.3, 2.4, 3, 0.2, 0.9], [-1, 5.9, 4.6, 2, -0.12, 1.15], [-1, -5.5, 2.6, 0, 0.1, 0.85], [-1, 5.2, 1.7, 3, -0.25, 0.8]] as const) {
      const g = on(side, x, y, turn)
      STICKERS[which]!(s, { ...g, x: [g.x[0] * size, g.x[1] * size, g.x[2] * size], y: [g.y[0] * size, g.y[1] * size, g.y[2] * size] })
    }
    // Mended at the corners, and where it has been bent.
    for (const [side, x, y, turn, l] of [[1, 6.4, 8.4, 0.75, 0.9], [1, -4.5, 6.6, -0.5, 0.7], [-1, 6.5, 8.9, 0.8, 0.9], [-1, 4.6, 6.5, 0.4, 0.75], [-1, -6.6, 0.8, 0.9, 0.7], [1, 4.4, 0.7, -0.2, 0.6]] as const) box(s, on(side, x, y, turn), [l, 0.24, 0.012], tape, STUFF.gloss)
    for (const [side, x, y, turn, l] of [[1, 5.4, 4.3, 0.5, 1.2], [1, 6, 4.6, 0.35, 0.8], [-1, -5.4, 5, -0.6, 1.3], [-1, 6.2, 2.8, 0.9, 0.9]] as const) box(s, on(side, x, y, turn), [l, 0.018, 0.003], mix3(hex(0xf59a0a), ink, 0.35), STUFF.paper)
  }, { seen: 200 })
  site.draw((s) => {
    map(s, at(at(f, [0.1, 8.6, -3.6], Math.PI / 2, 0.05), [0, 0, 0], 0, 0, -0.13))
    // A postcard, and a corner of something with a red stripe.
    const g = at(at(f, [-0.15, 9, 4.6], Math.PI / 2), [0, 0, 0], 0, 0, 0.2)
    box(s, g, [1.3, 0.9, 0.03], paper, STUFF.paper)
    for (const k of sides) {
      box(s, at(g, [0, 0.35, 0.035 * k]), [1.18, 0.42, 0.006], hex(0xffa04a), STUFF.paper)
      box(s, at(g, [0.4, 0.45, 0.045 * k]), [0.2, 0.2, 0.004], gold, STUFF.paper)
      box(s, at(g, [0, -0.02, 0.043 * k]), [1.18, 0.09, 0.004], violet, STUFF.paper)
    }
  }, { seen: 400 })
  // Sand that has run out of it, on both sides.
  site.draw((s) => {
    for (const [u, v, r] of [[1.6, 5.9, 1.9], [-1.8, 6.4, 2.2], [1.5, -6, 2], [-2, -5.6, 1.7]] as const) {
      const [x, , z] = atIn(f, [u, 0, v])
      blot(s, x, z, r, hex(0xf0a060), (a, b) => (site.land(a, b) || 0) + 0.05 + 0.24 * Math.max(0, 1 - Math.hypot(a - x, b - z) / r), { seed: u, stuff: STUFF.sand, n: 18, rough: 0.12 })
    }
  }, { seen: 160, flat: true })
}
