// Where no painter looks for figures (a prop that is set down once and for all, a small picture drawn by hand) they are turned into plain triangles.
import { dot, FLOATS, hex, Sink, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { AT, NUMBERS } from './clay'
import { armOf, CORNERS, FIGURES, MARK, SAID, sculpt, STUFFS, type Figure, type Stuff } from './figure'

/** What each stuff is to the painter of plain triangles. */
const PLAIN: Readonly<Record<Stuff, number>> = {
<<<<<<< HEAD
  rubber: STUFF.gloss, hard: STUFF.gloss, knit: STUFF.matt, plush: STUFF.matt, felt: STUFF.matt, yarn: STUFF.matt, wire: STUFF.metal, eye: STUFF.gloss, dark: STUFF.matt, soap: STUFF.glass, beech: STUFF.matt, blown: STUFF.gloss, sheen: STUFF.matt,
  cloth: STUFF.cloth, silk: STUFF.gloss, leather: STUFF.matt, card: STUFF.card, foil: STUFF.metal, wood: STUFF.wood, tin: STUFF.gloss, iron: STUFF.metal, straw: STUFF.matt, cake: STUFF.matt, gel: STUFF.gloss,
  cheese: STUFF.matt, mache: STUFF.matt, clay: STUFF.matt, stone: STUFF.stone, cotton: STUFF.matt, mirror: STUFF.metal, glass: STUFF.glass, water: STUFF.glass,
=======
  rubber: STUFF.gloss, hard: STUFF.gloss, knit: STUFF.matt, plush: STUFF.matt, felt: STUFF.matt, yarn: STUFF.matt, wire: STUFF.metal, eye: STUFF.gloss, dark: STUFF.matt, soap: STUFF.glass,
  cotton: STUFF.matt, glaze: STUFF.gloss, jelly: STUFF.gloss, tin: STUFF.gloss, ply: STUFF.wood, paper: STUFF.paper,
>>>>>>> boat/beat-odd~1
}
const INK: RGB = hex(0x241a2a)
/** What little mirrors show where nobody draws what they mirror. */
const SHOWN = [0x7fd8ff, 0xffffff, 0xff9ad0, 0x8f8cf0, 0xb9ffe0, 0x5a6bd0, 0xffe08a].map(hex)

/** One figure as it stands in a sink. */
export interface Found { it: Figure; /** Kept, uncut or both (draw/kept.ts). */ also: number; /** For each bone twelve numbers: three rows of a matrix. */ bones: Float32Array; says: readonly RGB[] }

/** The figure that begins at corner `at`, if there is one, and how many numbers it takes. */
export function found(d: Float32Array, at: number, into?: Float32Array): Found | null {
  const v = d[at + FLOATS - 1]!
  if (v > -500) return null
  const n = Math.ceil(-v / MARK) - 1, it = FIGURES[n]
  if (!it) return null
  const bones = into ?? new Float32Array(it.names.length * 12), k = armOf(it) * 2
  for (let b = 0, from = at, m = 0; b < it.names.length; b++, from += CORNERS * FLOATS) {
    const rest = it.bones[it.names[b]!]!
    for (let a = 0; a < 3; a++, m += 4) {
      const x0 = d[from + a]!, x1 = d[from + FLOATS + a]!
      const x = (x0 - x1) / k, y = (d[from + 3 * FLOATS + a]! - d[from + 4 * FLOATS + a]!) / k, z = (d[from + 6 * FLOATS + a]! - d[from + 7 * FLOATS + a]!) / k
      bones[m] = x
      bones[m + 1] = y
      bones[m + 2] = z
      bones[m + 3] = (x0 + x1) / 2 - x * rest[0] - y * rest[1] - z * rest[2]
    }
  }
  const says = Array.from({ length: SAID + it.colours.length }, (_, i): RGB => [d[at + i * FLOATS + 6]!, d[at + i * FLOATS + 7]!, d[at + i * FLOATS + 8]!])
  return { it, also: v + MARK * (n + 1), bones, says }
}
export const lengthOf = (it: Figure): number => it.names.length * CORNERS * FLOATS

/** Its corners as plain triangles. `level` as in `sculpt`. */
function flesh(out: Sink, { it, also, bones, says }: Found, level: number): void {
  const work = sculpt(it, level)
  let mesh = work.next()
  while (!mesh.done) mesh = work.next()
  const { data: d, ix } = mesh.value, all = d.length / NUMBERS, p = new Float32Array(all * 6)
  for (let i = 0; i < all; i++) {
    const at = i * NUMBERS, w = [d[at + AT.weights]!, d[at + AT.weights + 1]!]
    w.push(1 - w[0]! - w[1]!)
    for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) {
      const m = d[at + AT.bones + k]! * 12 + a * 4
      const x = bones[m]!, y = bones[m + 1]!, z = bones[m + 2]!
      p[i * 6 + a]! += w[k]! * (x * d[at]! + y * d[at + 1]! + z * d[at + 2]! + bones[m + 3]!)
      p[i * 6 + 3 + a]! += w[k]! * (x * d[at + 3]! + y * d[at + 4]! + z * d[at + 5]!)
    }
  }
  out.room(ix.length)
  const gone = it.names.map((_, b) => bones.subarray(b * 12, b * 12 + 12).every((v) => v === 0))
  for (const [k, i] of ix.entries()) {
    // Nothing of a bone that is not there.
    if (gone[d[ix[k - (k % 3)]! * NUMBERS + AT.bones]!]) continue
    const at = i * NUMBERS, q = i * 6, stuff = STUFFS[d[at + AT.stuff]!]!, code = d[at + AT.paints]!
    const which = d[at + AT.marks + 2]! < 0 ? code >> 8 : d[at + AT.marks]! < 0 ? (code >> 4) & 15 : code & 15
    const n: V3 = [p[q + 3]!, p[q + 4]!, p[q + 5]!], l = Math.sqrt(dot(n, n)) || 1
    const shows = stuff === 'mirror' ? SHOWN[Math.floor(k / 6) * 5 % SHOWN.length] : says[SAID + which]
    // A bead looks ahead.
    const pupil = stuff === 'eye' && d[at + AT.wrap + 2]! > 0.78
    out.corner(p[q]!, p[q + 1]!, p[q + 2]!, n[0] / l, n[1] / l, n[2] / l, pupil || stuff === 'dark' ? INK : shows ?? INK, PLAIN[stuff] + also)
  }
}

/** Who stands in a sink: for whoever wants to have their nets made bit by bit (`sculpt`) before he asks for triangles. */
export function figuresIn(s: Sink): Figure[] {
  const all: Figure[] = []
  for (let i = 0; i < s.n;) {
    const f = s.data[i + FLOATS - 1]! < -500 ? found(s.data, i) : null
    if (f) all.push(f.it)
    i += f ? lengthOf(f.it) : FLOATS
  }
  return all
}

/** A sink without figures in it: they are plain triangles now. The same one, when there were none. */
export function fleshed(s: Sink, level = 1): Sink {
  let out: Sink | null = null
  for (let i = 0; i < s.n;) {
    const f = s.data[i + FLOATS - 1]! < -500 ? found(s.data, i) : null
    if (f) {
      if (!out) {
        out = new Sink()
        out.room(i / FLOATS)
        out.data.set(s.data.subarray(0, i))
        out.n = i
      }
      flesh(out, f, level)
      i += lengthOf(f.it)
      continue
    }
    if (out) {
      out.room(3)
      out.data.set(s.data.subarray(i, i + 3 * FLOATS), out.n)
      out.n += 3 * FLOATS
    }
    i += 3 * FLOATS
  }
  return out ?? s
}
