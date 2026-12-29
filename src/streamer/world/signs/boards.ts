import { FLOATS, Sink, box, dice, hex, shade, tube, turned, type Frame, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type LooseKind, type Prop, type Put, type Site } from '../types'
import { disc, rect, rounded, slab, type P2 } from './cut'
import { CHALK, INK, measure, write, type Hand } from './hand'
import { whacked } from './kick'

// Things with something written on them. Each is as big as its text needs it. A board faces +x, its foot at the origin; what has
// no foot (a tape, a label, a note, anything with `post: 0`) has its middle there, and its back lies against the wall.

export type BoardKind =
  /** Cardboard on a stick; one of planks, on two posts; planks with a point, one a line, to the left where the line begins with ←. */
  | 'card' | 'wood' | 'arrow'
  /** Road signs: a big green one, a yellow warning, a round one with a red edge. */
  | 'green' | 'yellow' | 'red'
  /** On a string from above; on two poles across a road; stuck on something. */
  | 'label' | 'banner' | 'tape' | 'note'
  /** The name of a file, with its folder; a sheet of paper, held at its foot; what comes out of a till, a line each and its number on the right. */
  | 'file' | 'paper' | 'roll'

export interface BoardLook {
  /** How high a capital is. Each kind has its own that is read from 20 m. */
  high?: number
  /** Metres the text may be wide before it breaks. */
  wide?: number
  /** How high its lower edge is above the ground. 0: no foot at all. */
  post?: number
  seed?: number
  /** A scrap somebody has put up below it later. */
  under?: string
  /** Somebody has had a bite of it. */
  bite?: boolean
  /** What it is made of, in another colour. */
  tint?: RGB
}
export interface Board extends Prop {
  /** The same as something he can knock over: site.loose(board(...).loose, x, z). */
  loose: LooseKind
  w: number
  h: number
}

const card = hex(0xcf8a52), torn = hex(0xedbd86), lath = hex(0xe9b46c), oak = hex(0xd18a4a), post = hex(0x8a5332), steel = hex(0x9ab0c9), nail = hex(0x5b5266)
const paper = hex(0xfffaf0), sticky = hex(0xffdf4a), masking = hex(0xf6e3ab), manila = hex(0xf0c88a), cloth = hex(0xfff3da)
const green = hex(0x11915b), yellow = hex(0xffc31f), red = hex(0xe8263a), blue = hex(0x2374de), folder = hex(0xffc63a)

/** Towards whoever reads it: x to his right. */
const face = (y: number, x = 0, z = 0): Frame => ({ o: [x, y, z], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] })
const tip = (f: Frame, a: number): Frame => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const go = (u: number, v: number) => [0, 1, 2].map((k) => f.x[k] * u + f.y[k] * v) as unknown as V3
  return { o: f.o, x: go(c, s), y: go(-s, c), z: f.z }
}
const move = (f: Frame, x: number, y: number, z = 0): Frame =>
  ({ ...f, o: [0, 1, 2].map((k) => f.o[k] + f.x[k] * x + f.y[k] * y + f.z[k] * z) as unknown as V3 })
/** Everything written since `from` once more, each point where `to` puts it. */
function bent(s: Sink, from: number, to: (p: V3) => V3) {
  for (let i = from; i < s.n; i += FLOATS) s.data.set(to([s.data[i], s.data[i + 1], s.data[i + 2]]), i)
}

/** A sheet somebody has torn off: `ragged` metres to and fro. */
function sheet(w: number, h: number, ragged: number, seed: number, bite = false): P2[] {
  const r = (i: number) => (dice(seed * 13.7 + i) - 0.5) * 2 * ragged
  const out: P2[] = []
  const corners: P2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
  corners.forEach(([x, y], i) => {
    const [u, v] = corners[(i + 1) % 4]
    const n = Math.max(2, Math.round(Math.hypot(u - x, v - y) / 0.55))
    for (let k = 0; k < n; k++) out.push([x + ((u - x) * k) / n + r(out.length), y + ((v - y) * k) / n + r(out.length + 50)])
  })
  if (!bite) return out
  // Three teeth, out of the upper right corner.
  const [cx, cy, big] = [w / 2 + 0.04, h / 2 + 0.02, Math.min(0.62, h * 0.52)]
  const kept = out.filter(([x, y]) => Math.hypot(x - cx, y - cy) > big)
  const at = kept.findIndex(([, y], i) => i > 0 && y > cy - big - 0.3 && kept[(i + 1) % kept.length][0] < cx - big + 0.4)
  const teeth = Array.from({ length: 10 }, (_, i): P2 => {
    const a = -Math.PI / 2 - (i / 9) * (Math.PI / 2)
    const d = big * (0.83 + 0.15 * Math.abs(Math.sin((i / 9) * 3 * Math.PI)))
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)]
  })
  return [...kept.slice(0, at + 1), ...teeth, ...kept.slice(at + 1)]
}

interface Drawn { draw(s: Sink, far: 0 | 1 | 2): void; w: number; h: number; top: number; deep?: number; mass: number; noise: string; solid?: (s: Sink) => void }
interface Ask { text: string; high: number; wide: number; post: number; seed: number; bite: boolean; tint?: RGB }
type Maker = (a: Ask) => Drawn
const line = (s: Sink, a: V3, b: V3, r: number, c: RGB, n = 6) => {
  const up = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) + Math.abs(b[2] - a[2])
  const [x, z]: [V3, V3] = up ? [[1, 0, 0], [0, 0, 1]] : [[0, 1, 0], Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? [0, 0, 1] : [1, 0, 0]]
  tube(s, [a, b].map((o) => ({ o, x, z, rx: r, rz: r })), { c, segs: n })
}
const hand = (a: Ask, more: Partial<Hand> = {}): Hand => ({ high: a.high, wide: a.wide, seed: a.seed, ...more })

const MAKERS: Record<BoardKind, Maker> = {
  card(a) {
    const t = measure(a.text, hand(a))
    const [w, h] = [t.w + a.high * 1.5, t.h + a.high * 1.25]
    const y = a.post + h / 2
    const lean = (dice(a.seed + 3) - 0.5) * 0.11
    return { w, h, top: a.post + h, mass: 0.1, noise: 'card', draw(s, far) {
      const f = tip(face(y), lean)
      if (a.post) {
        const g = tip(face(0, -0.1), -lean * 0.4)
        box(s, move(g, 0, (y + h * 0.3) / 2, 0), [0.075, (y + h * 0.3) / 2, 0.045], lath, STUFF.wood)
      }
      const c = a.tint ?? card
      slab(s, f, sheet(w, h, 0.035, a.seed, a.bite), { thick: 0.09, front: c, back: shade(c, 0.9), side: torn, stuff: STUFF.card, rim: STUFF.matt })
      if (!far) {
        // It has been folded once, and a strip of tape goes over to the stick.
        const u = (dice(a.seed) - 0.5) * w * 0.5
        box(s, move(f, u, 0, 0.002), [0.012, h / 2 - 0.03, 0.003], shade(c, 0.8), STUFF.card)
        if (a.post) for (const v of [1, -1]) slab(s, tip(move(f, 0, v * (h / 2 - 0.02), 0.03), v * 0.06), rect(0.42, 0.26), { thick: 0.14, front: masking, stuff: STUFF.paper })
      }
      write(s, f, a.text, hand(a, { far }))
    } }
  },
  wood(a) {
    const t = measure(a.text, hand(a))
    const [w, h] = [t.w + a.high * 1.8, t.h + a.high * 1.4]
    const n = Math.max(1, Math.round(h / 0.75)), one = h / n
    const y = a.post + h / 2
    return { w, h, top: a.post + h + 0.3, mass: 0.35, noise: 'wood',
      solid: a.post && w > 5 ? (s) => { for (const u of [-1, 1]) box(s, move(face(0, -0.14), u * (w / 2 - 0.5), (a.post + h) / 2), [0.16, (a.post + h) / 2, 0.12], post) } : undefined,
      draw(s, far) {
        const f = tip(face(y), (dice(a.seed + 7) - 0.5) * 0.035)
        const c = a.tint ?? oak
        for (let i = 0; i < n; i++) {
          const r = (k: number) => (dice(a.seed * 3.1 + i * 7 + k) - 0.5) * 2
          const at = tip(move(f, r(1) * 0.09, (i + 0.5) * one - h / 2), r(2) * 0.012)
          const [l, k] = [w / 2 + r(3) * 0.12, one / 2 - 0.022]
          slab(s, at, [[-l, -k], [l, -k + r(4) * 0.03], [l + r(5) * 0.05, 0], [l - 0.03, k], [-l, k], [-l - r(6) * 0.06, 0]], { thick: 0.11, front: shade(c, 1 + r(7) * 0.07), side: shade(c, 0.8), stuff: STUFF.wood })
          if (!far) for (const u of [-1, 1]) slab(s, move(at, u * (w / 2 - 0.42) + r(8) * 0.05, r(9) * 0.08, 0.02), disc(0.05, 6), { thick: 0.02, front: nail, stuff: STUFF.gloss })
        }
        if (a.post) for (const u of [-1, 1]) {
          const g = tip(face(0, -0.2), u * 0.012)
          const high = a.post + h + 0.22 + dice(a.seed + u) * 0.12
          box(s, move(g, u * (w / 2 - 0.42), high / 2), [0.13, high / 2, 0.09], post, STUFF.wood)
        }
        write(s, f, a.text, hand(a, { far, fat: 0.54 }))
      } }
  },
  arrow(a) {
    const rows = a.text.split('\n').map((l) => ({ left: l.startsWith('←'), text: l.replace(/^←\s*|\s*→$/g, '') }))
    const sizes = rows.map((r) => measure(r.text, { high: a.high }))
    const one = a.high * 2.1
    const w = Math.max(...sizes.map((t) => t.w)) + a.high * 3.4, h = rows.length * one
    return { w, h, top: a.post + h + 0.35, mass: 0.22, noise: 'wood', draw(s, far) {
      const high = a.post + h + 0.3
      if (a.post) {
        box(s, tip(face(high / 2, -0.17), 0.02), [0.12, high / 2, 0.1], post, STUFF.wood)
        if (!far) slab(s, face(high, -0.07), [[-0.15, -0.04], [0.15, -0.04], [0, 0.14]], { thick: 0.2, front: post, stuff: STUFF.wood })
      }
      rows.forEach(({ left, text }, i) => {
        const k = left ? -1 : 1, r = (n: number) => (dice(a.seed * 5.3 + i * 11 + n) - 0.5) * 2
        const l = sizes[i].w + a.high * 1.3
        const f = tip(face(a.post + h - (i + 0.5) * one), r(1) * 0.045 + (rows.length > 1 ? 0 : 0.03 * k))
        const g = move(f, k * (l * 0.12 + r(2) * 0.1), 0)
        const [b, p, n] = [one * 0.4, one * 0.86, one * 0.3]
        const c = shade(a.tint ?? oak, 1 + r(3) * 0.08)
        const shape: P2[] = [[-l / 2 - n * 0.4, -b], [l / 2, -b], [l / 2 - 0.02, -b * 1.35], [l / 2 + p, 0], [l / 2 - 0.02, b * 1.35], [l / 2, b], [-l / 2 - n * 0.4, b], [-l / 2 + n * 0.5, r(4) * 0.05]]
        slab(s, g, shape.map(([x, y]): P2 => [x * k, y]), { thick: 0.12, front: c, side: shade(c, 0.78), stuff: STUFF.wood })
        if (!far) for (const v of [-1, 1]) slab(s, move(f, 0, v * b * 0.62, 0.02), disc(0.05, 6), { thick: 0.02, front: nail, stuff: STUFF.gloss })
        write(s, g, text, { high: a.high, seed: a.seed + i, far, fat: 0.54 })
      })
    } }
  },
  green(a) {
    const t = measure(a.text, hand(a, { wobble: 0.5 }))
    const [w, h] = [t.w + a.high * 1.7, t.h + a.high * 1.5]
    const y = a.post + h / 2
    const legs = (s: Sink) => { for (const u of [-1, 1]) box(s, move(face(0, -0.22), u * (w / 2 - Math.min(0.6, w * 0.16)), (a.post + h * 0.9) / 2), [0.11, (a.post + h * 0.9) / 2, 0.11], steel, STUFF.metal) }
    return { w, h, top: a.post + h, mass: 0.5, noise: 'metal', solid: a.post && w > 4 ? legs : undefined, draw(s, far) {
      const f = face(y)
      if (a.post) legs(s)
      const n = far ? 1 : 3, r = Math.min(w, h) * 0.14, e = a.high * 0.17
      slab(s, f, rounded(rect(w, h), r, n), { thick: 0.1, front: a.tint ?? green, back: steel, side: steel, stuff: STUFF.gloss })
      slab(s, move(f, 0, 0, 0.012), rounded(rect(w - e, h - e), r * 0.9, n), { thick: 0.012, front: CHALK, stuff: STUFF.matt, holes: [rounded(rect(w - e * 2.2, h - e * 2.2), r * 0.75, n)] })
      write(s, f, a.text, hand(a, { far, colour: CHALK, wobble: 0.5, fat: 0.58 }))
    } }
  },
  yellow(a) {
    const short = a.text.length < 7 && !a.text.includes('\n')
    const t = measure(a.text, hand(a, { wobble: 0.6 }))
    const [w, h] = short ? [t.w + a.high * 3, t.w + a.high * 3] : [t.w + a.high * 1.6, t.h + a.high * 1.4]
    const y = a.post + h / 2
    return { w, h, top: a.post + h, mass: 0.3, noise: 'metal', draw(s, far) {
      const f = tip(face(y), (dice(a.seed + 1) - 0.5) * 0.07)
      if (a.post) box(s, face((y + h * 0.3) / 2, -0.16), [0.09, (y + h * 0.3) / 2, 0.09], steel, STUFF.metal)
      const cut = (k: number) => rounded(short ? [[0, -h / 2 + k * 1.4], [w / 2 - k * 1.4, 0], [0, h / 2 - k * 1.4], [-w / 2 + k * 1.4, 0]] : rect(w - 2 * k, h - 2 * k), 0.2, far ? 1 : 3)
      slab(s, f, cut(0), { thick: 0.08, front: INK, back: steel, side: INK, stuff: STUFF.matt })
      slab(s, move(f, 0, 0, 0.014), cut(a.high * 0.15), { thick: 0.014, front: a.tint ?? yellow, stuff: STUFF.gloss })
      write(s, move(f, 0, 0, 0.014), a.text, hand(a, { far, wobble: 0.6, fat: 0.58 }))
    } }
  },
  red(a) {
    const words = a.text.includes('\n') ? a.text : a.text.replace(' ', '\n')
    const t = measure(words, { high: a.high })
    const r = Math.hypot(t.w, t.h) / 2 + a.high * 0.45
    const y = a.post + r
    return { w: 2 * r, h: 2 * r, top: a.post + 2 * r, mass: 0.3, noise: 'metal', draw(s, far) {
      const f = tip(face(y), (dice(a.seed + 1) - 0.5) * 0.08), n = far ? 10 : 24
      if (a.post) box(s, face((y + r * 0.5) / 2, -0.16), [0.09, (y + r * 0.5) / 2, 0.09], steel, STUFF.metal)
      slab(s, f, disc(r, n), { thick: 0.08, front: a.tint ?? red, back: steel, side: steel, stuff: STUFF.gloss })
      slab(s, move(f, 0, 0, 0.014), disc(r - a.high * 0.36, n), { thick: 0.014, front: CHALK, stuff: STUFF.gloss })
      write(s, move(f, 0, 0, 0.014), words, { high: a.high, seed: a.seed, far, wobble: 0.7, fat: 0.56 })
    } }
  },
  label(a) {
    const t = measure(a.text, hand(a))
    const [w, h] = [t.w + a.high * 1.5, t.h + a.high * 2.3], c = a.high * 0.8
    const hang = a.high * 1.6
    return { w, h: h + hang, top: 0, mass: 0.05, noise: 'card', draw(s, far) {
      const f = tip(face(-hang, 0.03), (dice(a.seed + 2) - 0.5) * 0.16)
      const edge: P2[] = [[-w / 2, -h], [w / 2, -h], [w / 2, -c], [w / 2 - c, 0], [-w / 2 + c, 0], [-w / 2, -c]]
      slab(s, f, edge, { thick: 0.04, front: a.tint ?? manila, side: torn, stuff: STUFF.paper, holes: far ? [] : [disc(a.high * 0.17, 8, 0, -a.high * 0.42)] })
      if (!far) slab(s, move(f, 0, -a.high * 0.42, 0.012), disc(a.high * 0.32, 12), { thick: 0.012, front: red, stuff: STUFF.matt, holes: [disc(a.high * 0.17, 8)] })
      for (const k of [-1, 1]) line(s, [0.03 + k * 0.03, -hang - a.high * 0.38, 0], [0.03, 0, k * a.high * 0.22], 0.022, CHALK, 4)
      write(s, move(f, 0, -h / 2 - a.high * 0.38), a.text, hand(a, { far }))
    } }
  },
  banner(a) {
    const t = measure(a.text, { high: a.high })
    const w = Math.max(a.wide, t.w + a.high * 2.4), h = a.high * 2
    const sag = w * 0.05, y = a.post + h / 2 + sag
    const hang = (z: number) => y - sag * (1 - ((2 * z) / w) ** 2)
    const poles = (s: Sink) => { for (const u of [-1, 1]) line(s, [0, 0, u * (w / 2 + 0.5)], [0, y + h * 0.85, u * (w / 2 + 0.5)], 0.13, u > 0 ? red : CHALK, 7) }
    return { w: w + 1.2, h: y + h, top: y + h, mass: 1, noise: 'wood', solid: poles, draw(s, far) {
      for (const u of [-1, 1]) {
        const z = u * (w / 2 + 0.5), high = y + h * 0.85
        if (far) line(s, [0, 0, z], [0, high, z], 0.13, red, 5)
        else {
          const rings = Array.from({ length: 9 }, (_, i) => ({ o: [0, (high * i) / 8, z] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.13, rz: 0.13, c: i % 2 ? CHALK : red }))
          // The stripe ends where the next begins, not half way to it.
          tube(s, rings.flatMap((r, i) => (i && i < 8 ? [{ ...r, c: rings[i - 1].c }, r] : [r])), { c: red, segs: 8 })
          tube(s, [0, 0.12, 0.3, 0.42].map((d, i) => ({ o: [0, high + d, z] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: [0.1, 0.22, 0.2, 0.02][i], rz: [0.1, 0.22, 0.2, 0.02][i] })), { c: yellow, segs: 8 })
        }
        for (const v of [-1, 1]) line(s, [0, hang(u * w / 2) + v * h * 0.44, u * w / 2 - u * 0.05], [0, hang(u * w / 2) + v * h * 0.56, z], 0.025, INK, 4)
      }
      // The cloth, in strips, with a hem above and below; then all of it hung up.
      const from = s.n
      const n = far ? 6 : Math.max(8, Math.round(w / 0.9))
      for (let i = 0; i < n; i++) {
        const [l, r] = [-w / 2 + (w * i) / n, -w / 2 + (w * (i + 1)) / n]
        slab(s, face(0, 0.02), [[l, -h / 2], [r, -h / 2], [r, h / 2], [l, h / 2]], { thick: 0.04, front: a.tint ?? cloth, stuff: STUFF.cloth })
        for (const v of [-1, 1]) slab(s, face(0, 0.032), [[l, v * h * 0.44 - 0.045], [r, v * h * 0.44 - 0.045], [r, v * h * 0.44 + 0.045], [l, v * h * 0.44 + 0.045]], { thick: 0.01, front: red, stuff: STUFF.cloth })
      }
      write(s, face(0, 0.022), a.text, { high: a.high, seed: a.seed, far, fat: 0.56 })
      bent(s, from, ([x, v, z]) => [x + Math.sin(z * 1.7 + a.seed) * 0.05, hang(z) + v, z])
    } }
  },
  tape(a) {
    const t = measure(a.text, { high: a.high })
    const [w, h] = [t.w + a.high * 1.8, a.high * 1.75]
    return { w, h, top: h / 2, mass: 0.02, noise: 'card', draw(s, far) {
      const f = tip(face(0, 0.03), (dice(a.seed + 4) - 0.5) * 0.05)
      const zig = (x: number, k: number) => Array.from({ length: 6 }, (_, i): P2 => [x + (i % 2 ? 0.05 : -0.05) * h + (dice(a.seed + i + x) - 0.5) * 0.06 * h, k * (-h / 2 + (h * i) / 5)])
      slab(s, f, [...zig(w / 2, 1), ...zig(-w / 2, -1)], { thick: 0.03, front: a.tint ?? masking, stuff: STUFF.paper })
      write(s, f, a.text, { high: a.high, seed: a.seed, far, fat: 0.54 })
    } }
  },
  note(a) {
    const t = measure(a.text, hand(a))
    const w = Math.max(t.w, t.h) + a.high * 1.6
    return { w, h: w, top: w / 2, mass: 0.02, noise: 'card', draw(s, far) {
      const from = s.n, n = 6
      const f = face(0, 0.02)
      for (let i = 0; i < n; i++) {
        const [u, v] = [-w / 2 + (w * i) / n, -w / 2 + (w * (i + 1)) / n]
        slab(s, f, [[-w / 2, u], [w / 2, u], [w / 2, v], [-w / 2, v]], { thick: 0.012 * w, front: shade(a.tint ?? sticky, i === n - 1 ? 0.95 : 1), stuff: STUFF.paper })
      }
      write(s, f, a.text, hand(a, { far }))
      // Its glue is on top, and below it stands off.
      bent(s, from, ([x, y, z]) => [x + 0.24 * w * Math.max(0, 0.2 - y / w) ** 2, y, z])
      const g = tip(face(0), -0.04)
      for (let i = from; i < s.n; i += FLOATS) {
        const [y, z] = [s.data[i + 1], s.data[i + 2]]
        s.data[i + 1] = g.y[1] * y + g.x[1] * -z
        s.data[i + 2] = g.y[2] * y + g.x[2] * -z
      }
    } }
  },
  file(a) {
    const t = measure(a.text, { high: a.high })
    const icon = a.high * 1.9
    const [w, h] = [t.w + icon + a.high * 2.3, a.high * 2.7], y = a.post + h / 2
    return { w, h, top: a.post + h, mass: 0.2, noise: 'card', draw(s, far) {
      const f = face(y), n = far ? 1 : 3
      if (a.post) for (const u of [-1, 1]) box(s, move(face(0, -0.18), u * (w / 2 - 0.5), (a.post + h * 0.7) / 2), [0.08, (a.post + h * 0.7) / 2, 0.08], steel, STUFF.metal)
      slab(s, f, rounded(rect(w, h), 0.2, n), { thick: 0.1, front: blue, side: blue, stuff: STUFF.matt })
      slab(s, move(f, 0, 0, 0.014), rounded(rect(w - 0.14, h - 0.14), 0.15, n), { thick: 0.014, front: a.tint ?? hex(0xf4f8ff), stuff: STUFF.matt })
      const g = move(f, -w / 2 + icon / 2 + a.high * 0.75, -a.high * 0.05, 0.014)
      const [p, q] = [icon / 2, icon * 0.38]
      slab(s, move(g, 0, 0, 0.05), rounded([[-p, -q], [p, -q], [p, q], [p * 0.05, q], [-p * 0.12, q * 1.32], [-p, q * 1.32]], icon * 0.07, n), { thick: 0.05, front: shade(folder, 0.82), stuff: STUFF.matt })
      slab(s, move(g, 0, 0, 0.09), rounded([[-p, -q], [p, -q], [p * 1.02, q * 0.66], [-p, q * 0.66]], icon * 0.06, n), { thick: 0.04, front: folder, stuff: STUFF.matt })
      write(s, move(f, icon / 2 + a.high * 0.3, 0, 0.014), a.text, { high: a.high, seed: a.seed, far, wobble: 0.6 })
    } }
  },
  paper(a) {
    const t = measure(a.text, hand(a))
    const [w, h] = [Math.max(t.w + a.high * 1.6, a.high * 5), Math.max(t.h + a.high * 1.7, a.high * 3.6)]
    return { w, h, top: h, mass: 0.02, noise: 'card', draw(s, far) {
      const from = s.n, n = 5, f = tip(face(h / 2, 0), (dice(a.seed + 6) - 0.5) * 0.08)
      for (let i = 0; i < n; i++) {
        const [l, r] = [-w / 2 + (w * i) / n, -w / 2 + (w * (i + 1)) / n]
        slab(s, f, [[l, -h / 2], [r, -h / 2], [r, h / 2], [l, h / 2]], { thick: 0.02, front: a.tint ?? paper, stuff: STUFF.paper })
      }
      write(s, f, a.text, hand(a, { far }))
      // Held in the middle below, its sides and its top fall back.
      bent(s, from, ([x, y, z]) => [x - 0.16 * (z * z) / w - 0.1 * Math.max(0, y / h) ** 2 * h * 0.4, y, z])
    } }
  },
  roll(a) {
    const rows = a.text.split('\n').map((l) => {
      const cut = l.includes('\t') ? l.indexOf('\t') : /\s[-+$\d]\S*(\s\S{1,2})?$/.exec(l)?.index ?? l.length
      return [l.slice(0, cut), l.slice(cut).trim()]
    })
    const wide = Math.max(...rows.map(([l, r]) => measure(l, a.high).w + (r ? measure(r, a.high).w + a.high * 0.9 : 0)))
    const w = wide + a.high * 1.3, step = a.high * 1.45
    const h = rows.length * step + a.high * 2.6, y = a.post + h
    return { w: w + 0.5, h, top: y + 0.6, mass: 0.3, noise: 'card', draw(s, far) {
      const r = 0.42, up = a.post ? y : 0
      if (a.post) {
        box(s, face((up + 0.1) / 2, -0.6), [0.13, (up + 0.1) / 2, 0.1], post, STUFF.wood)
        box(s, face(up + 0.12, -0.42), [0.09, 0.09, 0.3], post, STUFF.wood)
      }
      // The roll itself, and the strip that hangs off it and curls up at its end.
      const ring = (z: number, k: number, c: RGB) => ({ o: [-0.2, up + 0.12, z] as V3, x: [1, 0, 0] as V3, z: [0, 1, 0] as V3, rx: k, rz: k, c })
      tube(s, [ring(-w / 2, r, paper), ring(w / 2, r, paper)], { c: paper, stuff: STUFF.paper, segs: far ? 8 : 16 })
      if (!far) for (const u of [-1, 1]) tube(s, [ring(u * (w / 2 + 0.02) - 0.02, r * 0.4, oak), ring(u * (w / 2 + 0.02) + 0.02, r * 0.4, oak)], { c: oak, segs: 10 })
      const from = s.n, f = face(0), n = far ? 4 : 12
      for (let i = 0; i < n; i++) {
        const [top, foot] = [0.12 - ((h + 0.1) * i) / n, 0.12 - ((h + 0.1) * (i + 1)) / n]
        const last = i === n - 1 && !far
        const edge: P2[] = last ? Array.from({ length: 13 }, (_, k): P2 => [-w / 2 + (w * k) / 12, foot + (k % 2 ? 0.09 : 0)]) : [[-w / 2, foot], [w / 2, foot]]
        slab(s, f, [...edge, [w / 2, top], [-w / 2, top]], { thick: 0.025, front: a.tint ?? paper, stuff: STUFF.paper })
      }
      rows.forEach(([l, v], i) => {
        const at = -a.high * 1.1 - i * step
        write(s, move(f, -w / 2 + a.high * 0.62, at + a.high * 0.5), l, { high: a.high, seed: a.seed + i, far, middle: false })
        if (v) write(s, move(f, w / 2 - a.high * 0.62 - measure(v, a.high).w, at + a.high * 0.5), v, { high: a.high, seed: a.seed + i + 40, far, middle: false })
      })
      barcode(s, move(f, 0, -h + a.high * 0.95), w * 0.72, a.high * 0.85, a.seed)
      const curl = a.high * 0.8
      bent(s, from, ([x, v, z]) => {
        const d = Math.max(0, -v - (h - curl))
        const [k, q] = [d / 0.5, d > 0 ? 0.5 : 0]
        return [0.22 + x + q * (1 - Math.cos(k)), up + (d > 0 ? -(h - curl) - q * Math.sin(k) : v), z]
      })
    } }
  },
}
/** Metres: how high a capital is, how wide a line may be, how high above the ground its lower edge. */
const USUAL: Record<BoardKind, readonly [high: number, wide: number, post: number]> = {
  card: [0.46, 5, 1.15], wood: [0.5, 6, 1.4], arrow: [0.46, 9, 1.5], green: [0.62, 9, 2.4], yellow: [0.5, 4.6, 1.5], red: [0.56, 9, 1.5], label: [0.3, 2.6, 0],
  banner: [1.1, 11, 5], tape: [0.4, 9, 0], note: [0.5, 3, 0], file: [0.5, 12, 1.2], paper: [0.24, 2.1, 0], roll: [0.36, 9, 0.7],
}

/** Black bars that go beep when he rolls over them. */
export function barcode(s: Sink, f: Frame, w: number, h: number, seed = 1) {
  let x = -w / 2, i = 0
  while (x < w / 2 - 0.001) {
    const bar = w * (0.008 + 0.022 * Math.floor(dice(seed * 9 + i * 2) * 3) / 2), gap = w * (0.012 + 0.014 * dice(seed * 9 + i * 2 + 1))
    const [u, v] = [x, Math.min(w / 2, x + bar)]
    const p = (a: number, b: number): V3 => [0, 1, 2].map((k) => f.o[k] + f.x[k] * a + f.y[k] * b + f.z[k] * 0.016) as unknown as V3
    s.quad(p(u, -h / 2), p(v, -h / 2), p(v, h / 2), p(u, h / 2), f.z, INK, STUFF.flat)
    x = v + gap
    i++
  }
}

/** So many metres away a painter goes over to the plain one: the letters are written out as long as they are 8 points high then. */
const farOf = (high: number, r: number): 1 | 2 => ((high * 640) / (20 + r * 14) > 8 ? 1 : 2)

const made = new Map<string, Board>()
/** What is written, on what. The same words on the same thing are the same prop. */
export function board(text: string, kind: BoardKind = 'card', look: BoardLook = {}): Board {
  const id = `${kind}: ${text}${Object.keys(look).length ? ` ${JSON.stringify(look)}` : ''}`
  const old = made.get(id)
  if (old) return old
  const [high, wide, foot] = USUAL[kind]
  const seed = look.seed ?? [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
  const main = MAKERS[kind]({ text, high: look.high ?? high, wide: look.wide ?? wide, post: look.post ?? foot, seed, bite: !!look.bite, tint: look.tint })
  const stands = (look.post ?? foot) > 0
  let scrap: Drawn | null = null
  if (look.under) scrap = MAKERS.card({ text: look.under, high: (look.high ?? high) * 0.62, wide: look.wide ?? wide, post: 0, seed: seed + 1, bite: false })
  const draw = (far: 0 | 1 | 2) => (s: Sink) => {
    main.draw(s, far)
    if (!scrap) return
    const from = s.n
    scrap.draw(s, far)
    const y = (stands ? (look.post ?? foot) : -main.h / 2) - scrap.h * 0.42
    const z = (dice(seed + 9) - 0.5) * main.w * 0.2
    for (let i = from; i < s.n; i += FLOATS) {
      s.data[i] += 0.12
      s.data[i + 1] += y
      s.data[i + 2] += z
    }
  }
  const tall = stands ? main.top : main.h
  const middle = stands ? tall / 2 : kind === 'paper' ? main.h / 2 : kind === 'label' ? -main.h / 2 : 0
  const b: Board = {
    id, draw: draw(0), far: draw(farOf(look.high ?? high, Math.hypot(main.top, main.w / 2))), w: main.w, h: main.h, solid: main.solid, floor: kind === 'green' ? 'metal' : 'wood',
    loose: { id, shape: 'box', half: [main.deep ?? 0.14, tall / 2, main.w / 2], mass: Math.max(main.mass, 0.05 * tall * main.w), bounce: 0.15, noise: main.noise, back: 40, draw(s) {
      const from = s.n
      draw(0)(s)
      for (let i = from; i < s.n; i += FLOATS) s.data[i + 1] -= middle
    } },
  }
  made.set(id, b)
  return b
}

/** Sets a board down as it should be: he can knock over what is small, and has to go round the posts of what is big. */
export function sign(site: Site, text: string, kind: BoardKind, x: number, z: number, how: Put & BoardLook = {}): Board {
  const { high, wide, post: foot, seed, under, bite, tint, ...put } = how
  const look = Object.fromEntries(Object.entries({ high, wide, post: foot, seed, under, bite, tint }).filter(([, v]) => v !== undefined))
  const b = board(text, kind, look)
  if ((foot ?? USUAL[kind][2]) > 0 && !b.solid && (put.size ?? 1) === 1) {
    site.loose(b.loose, x, z, put)
    whacked(site, `${Math.round(x)} ${Math.round(z)}`, b.loose, [x, (put.abs ? put.y ?? 0 : (site.land(x, z) || 0) + (put.y ?? 0) + b.loose.half[1]), z])
  } else site.put(b, x, z, put)
  return b
}
