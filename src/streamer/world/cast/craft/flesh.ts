// Where no painter looks for figures (a prop that is set down once and for all, a small picture drawn by hand) they are turned into plain triangles.
import { dot, FLOATS, hex, Sink, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Herd } from '../../types'
import { AT, NUMBERS, type Mesh } from './clay'
import { AFAR, armOf, CORNERS, FIGURES, MARK, SAID, sculpt, STUFFS, type Figure, type Stuff } from './figure'

/** What each stuff is to the painter of plain triangles. */
const PLAIN: Readonly<Record<Stuff, number>> = {
  rubber: STUFF.gloss, hard: STUFF.gloss, knit: STUFF.matt, plush: STUFF.matt, felt: STUFF.matt, yarn: STUFF.matt, wire: STUFF.metal, eye: STUFF.gloss, dark: STUFF.matt, soap: STUFF.glass, beech: STUFF.matt, blown: STUFF.gloss, sheen: STUFF.matt,
  cotton: STUFF.matt, glaze: STUFF.gloss, jelly: STUFF.gloss, tinplate: STUFF.gloss, ply: STUFF.wood, paper: STUFF.paper,
  cloth: STUFF.cloth, silk: STUFF.gloss, leather: STUFF.matt, card: STUFF.card, foil: STUFF.metal, wood: STUFF.wood, tin: STUFF.gloss, iron: STUFF.metal, straw: STUFF.matt, cake: STUFF.matt, gel: STUFF.gloss,
  cheese: STUFF.matt, mache: STUFF.matt, clay: STUFF.matt, stone: STUFF.stone, mirror: STUFF.metal, glass: STUFF.glass, water: STUFF.glass,
  petal: STUFF.leaves, greens: STUFF.leaves, nut: STUFF.wood, mushroom: STUFF.gloss, berry: STUFF.gloss, silver: STUFF.metal, brass: STUFF.metal, cork: STUFF.wood, scale: STUFF.wood, shelled: STUFF.matt, felted: STUFF.matt, hatfeather: STUFF.matt, rind: STUFF.matt, fluff: STUFF.matt,
  hide: STUFF.matt, coat: STUFF.matt, feather: STUFF.matt, down: STUFF.matt, flesh: STUFF.gloss, hoof: STUFF.gloss, eyeball: STUFF.gloss,
  pelt: STUFF.matt, wetskin: STUFF.gloss, conch: STUFF.gloss, quill: STUFF.matt, plume: STUFF.matt, chitin: STUFF.gloss, wing: STUFF.matt, pearl: STUFF.gloss, slug: STUFF.gloss, cornea: STUFF.gloss, plumage: STUFF.matt,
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

function netOf(it: Figure, level: number): Mesh {
  const work = sculpt(it, level)
  let mesh = work.next()
  while (!mesh.done) mesh = work.next()
  return mesh.value
}
const isGone = ({ it, bones }: Pick<Found, 'it' | 'bones'>): boolean[] => it.names.map((_, b) => bones.subarray(b * 12, b * 12 + 12).every((v) => v === 0))

/** Only where its corners are, and nothing else of them: for whoever wants to know what it hides (film/coarse.ts). A quarter of the work. */
export function outline(out: Sink, { it, bones }: Pick<Found, 'it' | 'bones'>): void {
  const { data: d, ix } = netOf(it, it.afar ? AFAR : 0), all = d.length / NUMBERS, p = new Float32Array(all * 3), gone = isGone({ it, bones })
  for (let i = 0; i < all; i++) {
    const at = i * NUMBERS, [x, y, z] = [d[at]!, d[at + 1]!, d[at + 2]!], [u, v] = [d[at + AT.weights]!, d[at + AT.weights + 1]!]
    for (let k = 0; k < 3; k++) {
      const w = k ? (k > 1 ? 1 - u - v : v) : u, m = d[at + AT.bones + k]! * 12
      if (w) for (let a = 0; a < 3; a++) p[i * 3 + a]! += w * (bones[m + a * 4]! * x + bones[m + a * 4 + 1]! * y + bones[m + a * 4 + 2]! * z + bones[m + a * 4 + 3]!)
    }
  }
  out.room(ix.length)
  for (let k = 0; k < ix.length; k++) {
    if (gone[d[ix[k - (k % 3)]! * NUMBERS + AT.bones]!]) continue
    for (let a = 0; a < 3; a++) out.data[out.n + a] = p[ix[k]! * 3 + a]!
    out.n += FLOATS
  }
}

/** Its corners as plain triangles. `level` as in `sculpt`. */
function flesh(out: Sink, { it, also, bones, says }: Found, level: number): void {
  const { data: d, ix } = netOf(it, level), all = d.length / NUMBERS, p = new Float32Array(all * 6)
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
  const gone = isGone({ it, bones })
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

/** The outline of one of a herd (Actor.herds). */
export function outlineOf(out: Sink, { it, at }: Herd, k: number): void {
  const bones = new Float32Array(it.names.length * 12)
  for (let b = 0, m = 0, f = k * bones.length; b < it.names.length; b++, f += 12) {
    const [u, v, w] = it.bones[it.names[b]!]!
    for (let a = 0; a < 3; a++, m += 4) {
      const [x, y, z] = [at[f + 3 + a]!, at[f + 6 + a]!, at[f + 9 + a]!]
      bones.set([x, y, z, at[f + a]! - x * u - y * v - z * w], m)
    }
  }
  outline(out, { it, bones })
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

/** A sink without figures in it: they are plain triangles now, or only their outlines. The same one, when there were none. */
export function fleshed(s: Sink, level: number | 'outline' = 1): Sink {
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
      if (level === 'outline') outline(out, f)
      else flesh(out, f, level)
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
