import { box, dice, hex, mix3, shade, tube, turned, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type LooseKind } from '../types'
import { dots } from './bits'
import { disc, rect, rounded, slab, type P2 } from './cut'
import { FLIP } from './flip'
import { CHALK, write } from './hand'
import { edgeOf, outline, within } from './outline'

// Letters that stand, taller than he is, for him to go through. Each is one loose thing: its middle at the origin, its face to +x.

export type Material =
  /** A cardboard box with the letter on it in marker pen (CAR GAME); the dots of 1985; a suitcase with a letter painted on (Last Exit). */
  | 'card' | 'dots' | 'case'
  /** Of the logo: cheese with real holes, and the white of BIG; both in red wax. Soft and orange, for what hops (Flip Lot). */
  | 'cheese' | 'milk' | 'jelly'

const face = (x: number, y = 0, z = 0): Frame => ({ o: [x, y, z], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] })
const rear = (x: number, y = 0, z = 0): Frame => ({ o: [x, y, z], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] })
const at = (x: number, y: number, z: number): Frame => turned([x, y, z], 0)

const brown = hex(0xcb824d), pale = hex(0xedbd86), tape = hex(0xf6e3ab)
const wax = hex(0xc8232c), waxDark = hex(0x8f1526), rust = hex(0xe07a12), deep = hex(0xb9500c)
const leather = hex(0x8a5332), brass = hex(0xffbd17)
/** From the foot of a letter to its top. */
const wash = (...c: readonly RGB[]) => (u: number): RGB => {
  const k = Math.max(0, Math.min(0.9999, u)) * (c.length - 1)
  return mix3(c[Math.floor(k)], c[Math.floor(k) + 1], k % 1)
}
const cheesy = wash(hex(0xff9a1c), hex(0xffbe1e), hex(0xffd935), hex(0xfff07a))
const milky = wash(hex(0xffdf9e), hex(0xfff3d2), hex(0xffffff))
const hot = wash(hex(0xff6a1f), hex(0xff8f22), hex(0xffb62e), hex(0xffe262))

/** Cut out of the logo: `high` metres, `thick` from front to back. */
function fat(s: Sink, char: string, high: number, thick: number, paint: (u: number) => RGB, side: RGB, back: RGB, soft: number, pits: number, d?: string) {
  for (const { edge, holes } of outline(char, d).shapes) {
    const big = (r: readonly P2[]) => r.map(([x, y]): P2 => [x * high, (y - 0.5) * high])
    const dug: { at: P2; r: number }[] = []
    if (pits) for (let i = 0; i < 220 && dug.length < pits; i++) {
      const p: P2 = [dice(i * 3 + char.charCodeAt(0)) * 1.1 - 0.55, dice(i * 3 + 1 + char.charCodeAt(0))]
      if (!within(p, edge) || holes.some((h) => within(p, h))) continue
      const r = Math.min(0.075 - 0.012 * (dug.length % 4), edgeOf(p, { edge, holes }) - 0.045)
      if (r > 0.024 && dug.every((q) => Math.hypot(p[0] - q.at[0], p[1] - q.at[1]) > r + q.r + 0.03)) dug.push({ at: p, r })
    }
    const round = dug.map((d) => disc(d.r, 10, ...d.at))
    const f = face(thick / 2)
    slab(s, f, big(edge), { thick, front: (y) => paint(y / high + 0.5), back, side, stuff: STUFF.gloss, holes: [...holes, ...round].map(big), bevel: soft * high })
    for (const d of dug) {
      // A hole in cheese is a bowl: bright where the light falls in below, dark above.
      const ring = big(disc(d.r, 10, ...d.at)), low = big(disc(d.r * 0.62, 10, d.at[0], d.at[1] - d.r * 0.08))
      const p = ([x, y]: P2, z: number): V3 => [f.o[0] + z, y, -x]
      const mid = p(big([d.at])[0], -d.r * high * 0.75)
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % 10], c = low[(i + 1) % 10], e = low[i]
        const up = Math.sin(((i + 0.5) / 10) * 2 * Math.PI)
        s.quad(p(a, 0), p(e, -d.r * high * 0.75), p(c, -d.r * high * 0.75), p(b, 0), [0.4, -up * 0.8, 0], up > 0 ? deep : hex(0xffa41f), STUFF.matt)
        s.room(3)
        for (const v of [mid, p(e, -d.r * high * 0.75), p(c, -d.r * high * 0.75)]) s.corner(...v, 1, 0, 0, rust, STUFF.matt)
      })
    }
  }
}

function carton(s: Sink, char: string, high: number, deep_: number, seed: number) {
  const [x, y] = [deep_ / 2, high / 2]
  box(s, at(0, 0, 0), [x - 0.01, y - 0.01, y - 0.01], shade(brown, 0.96 + 0.08 * dice(seed)), STUFF.card)
  for (const f of [face(x), rear(-x)]) {
    // Pale edges where it has been cut, and an old print that nobody has looked at for years.
    for (const k of [-1, 1]) slab(s, { ...f, o: [f.o[0], k * (y - 0.05), 0] }, rect(high - 0.02, 0.09), { thick: 0.012, front: pale, stuff: STUFF.matt })
    write(s, f, char, { high: high * 0.68, seed, wobble: 1.3, fat: 0.62 })
    write(s, { ...f, o: [f.o[0], 0.4 - y, f.x[2] * y * 0.72] }, '↑↑', { high: 0.26, seed: seed + 5, colour: shade(brown, 0.72), fat: 0.6 })
  }
  // Taped shut above and below, the tape hanging over.
  for (const k of [-1, 1]) {
    box(s, at(0, k * y, 0), [x + 0.012, 0.012, 0.17], tape, STUFF.paper)
    for (const u of [-1, 1]) box(s, at(u * x, k * (y - 0.17), 0), [0.014, 0.17, 0.17], tape, STUFF.paper)
  }
}

/** The first and the last column of it that has a dot. */
const columns = (rows: readonly boolean[][]) => [Math.min(...rows.map((r) => (r.includes(true) ? r.indexOf(true) : 9))), Math.max(...rows.map((r) => r.lastIndexOf(true)))]
function pixels(s: Sink, char: string, high: number, thick: number) {
  const rows = dots(char), d = high / 9
  const [from, to] = columns(rows)
  const x0 = -((to - from + 1) * d) / 2
  rows.forEach((row, j) => {
    const y = high / 2 - (j + 1) * d
    for (let i = from; i <= to; i++) {
      if (!row[i]) continue
      let end = i
      while (row[end + 1]) end++
      const [l, r] = [x0 + (i - from) * d, x0 + (end - from + 1) * d]
      const front = face(thick / 2), back = rear(-thick / 2)
      const q = (f: Frame, a: number, b: number, c: number, e: number, colour: RGB) => {
        const p = (u: number, v: number): V3 => [f.o[0], v, f.x[2] * u]
        s.quad(p(a, b), p(c, b), p(c, e), p(a, e), f.z, colour, STUFF.flat)
      }
      q(front, l, y, r, y + d, yellow)
      q(back, -r, y, -l, y + d, red)
      const side = (z: number, k: number) => s.quad([-thick / 2, y, -z], [thick / 2, y, -z], [thick / 2, y + d, -z], [-thick / 2, y + d, -z], [0, 0, -k], dark, STUFF.flat)
      side(l, -1)
      side(r, 1)
      // Above and below only where no dot is.
      for (let k = i; k <= end; k++) {
        const [a, b] = [x0 + (k - from) * d, x0 + (k - from + 1) * d]
        if (!rows[j - 1]?.[k]) s.quad([-thick / 2, y + d, -a], [-thick / 2, y + d, -b], [thick / 2, y + d, -b], [thick / 2, y + d, -a], [0, 1, 0], red, STUFF.flat)
        if (!rows[j + 1]?.[k]) s.quad([-thick / 2, y, -a], [-thick / 2, y, -b], [thick / 2, y, -b], [thick / 2, y, -a], [0, -1, 0], dark, STUFF.flat)
      }
      i = end
    }
  })
}
const yellow = hex(0xffff55), red = hex(0xaa0000), dark = hex(0x5c0000)

const SKINS = [hex(0x0a9b9a), hex(0xd9483b), hex(0x7a4fb0), hex(0xf0a92b), hex(0x2f6fd0), hex(0x9c5a34), hex(0x3f9b55)]
function suitcase(s: Sink, char: string, high: number, wide: number, thick: number, seed: number) {
  const skin = SKINS[seed % SKINS.length], [x, y, z] = [thick / 2, high / 2, wide / 2]
  const body = rounded(rect(wide, high), 0.16 * high, 3)
  slab(s, face(x), body, { thick, front: skin, side: shade(skin, 0.82), stuff: STUFF.cloth, bevel: 0.03 * high })
  // Its lid: a seam with a pale edge all round, and two locks.
  slab(s, face(0.05), rounded(rect(wide + 0.05, high + 0.05), 0.16 * high, 3), { thick: 0.1, front: CHALK, stuff: STUFF.matt })
  for (const k of [-1, 1]) {
    slab(s, face(x + 0.03, 0, k * z * 0.74), rect(0.1 * wide, high * 1.004), { thick: thick + 0.06, front: leather, stuff: STUFF.matt })
    slab(s, face(x + 0.05, y * 0.36 * k, k * z * 0.74), rect(0.15 * wide, 0.13 * wide), { thick: 0.03, front: brass, stuff: STUFF.gloss, holes: [rect(0.07 * wide, 0.06 * wide)] })
  }
  const grip = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI
    return { o: [0, y + Math.sin(a) * high * 0.11, Math.cos(a) * wide * 0.17] as V3, x: [1, 0, 0] as V3, z: [0, Math.sin(a), Math.cos(a)] as V3, rx: 0.035 * high, rz: 0.03 * high }
  })
  tube(s, grip, { c: leather, segs: 6 })
  for (const f of [face(x), rear(-x)]) write(s, f, char, { high: high * 0.62, seed, wobble: 1.1, fat: 0.66, colour: CHALK })
  if (seed % 3 === 0) {
    slab(s, turnedIn(face(x + 0.008, -y * 0.74, z * 0.42), 0.2), disc(high * 0.09, 12), { thick: 0.01, front: hex(0xff6882), stuff: STUFF.matt })
    write(s, turnedIn(face(x + 0.01, -y * 0.74, z * 0.42), 0.2), '♥', { high: high * 0.08, colour: CHALK, seed })
  } else if (seed % 3 === 1) {
    slab(s, turnedIn(face(x + 0.008, -y * 0.8, -z * 0.4), -0.14), rect(high * 0.24, high * 0.1), { thick: 0.01, front: brass, stuff: STUFF.matt })
    write(s, turnedIn(face(x + 0.01, -y * 0.8, -z * 0.4), -0.14), ['MOM', 'DAD', 'KID'][seed % 7 % 3], { high: high * 0.058, seed })
  }
}
function turnedIn(f: Frame, a: number): Frame {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const go = (u: number, v: number) => [0, 1, 2].map((k) => f.x[k] * u + f.y[k] * v) as unknown as V3
  return { ...f, x: go(c, s), y: go(-s, c) }
}

const made = new Map<string, LooseKind>()
/** One letter, `high` metres. Another seed is another box, another suitcase. The same one twice is the same kind. */
export function letter(char: string, material: Material, high: number, seed = 1): LooseKind {
  const id = `letter ${material} ${char} ${high} ${seed}`
  let k = made.get(id)
  if (k) return k
  // By their size: what is big and light the air stops at once (loose.ts), and then he has it on his nose.
  const mass = 0.11 * high * high
  const cut = (thick: number, bounce: number, noise: string, draw: (s: Sink) => void, d?: string): LooseKind =>
    ({ id, shape: 'box', half: [thick / 2, high / 2, (outline(char, d).wide * high) / 2], mass, bounce, noise, back: 0, draw })
  // Flip Lot has letters of its own; there are two L.
  const own = material === 'jelly' ? FLIP['FLIP.OT'.indexOf(char.toUpperCase())] ?? (char === 'l' ? FLIP[4] : undefined) : undefined
  if (material === 'cheese') k = cut(high * 0.27, 0.2, 'cheese', (s) => fat(s, char, high, high * 0.27, cheesy, wax, waxDark, 0.022, 5))
  else if (material === 'milk') k = cut(high * 0.27, 0.2, 'cheese', (s) => fat(s, char, high, high * 0.27, milky, wax, waxDark, 0.022, 0))
  else if (material === 'jelly') k = cut(high * 0.34, 0.86, 'boing', (s) => fat(s, char, high, high * 0.34, hot, hex(0xe0215c), hex(0x8e1550), 0.034, 0, own), own)
  else if (material === 'dots') {
    const [from, to] = columns(dots(char))
    k = { id, shape: 'box', half: [high * 0.13, high / 2, ((to - from + 1) * high) / 18], mass, bounce: 0.1, noise: 'dots', back: 0, draw: (s) => pixels(s, char, high, high * 0.26) }
  } else if (material === 'case') {
    const wide = high * (0.94 + 0.3 * dice(seed * 3.3)), thick = high * 0.36
    k = { id, shape: 'box', half: [thick / 2, high / 2, wide / 2], mass, bounce: 0.15, noise: 'case', back: 0, draw: (s) => suitcase(s, char, high, wide, thick, seed) }
  } else k = { id, shape: 'box', half: [high * 0.267, high / 2, high / 2], mass, bounce: 0.12, noise: 'card', back: 0, draw: (s) => carton(s, char, high, high * 0.533, seed) }
  made.set(id, k)
  return k
}
