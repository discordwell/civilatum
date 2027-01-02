// Which way each thing on the alp runs: metres along it and across it, for every corner. Grain runs along a beam whichever way it is laid, and rings are on its end. Nobody has to say so: it is read off the shape itself, as
// box(), tube(), ball() and stamp() of the drawing tools put it down, before the map cuts it into squares (land/blocks.ts).
import { dice, FLOATS, unit } from '../../../deadwatch/ending/mesh'
import { STEP } from '../gpu'
import { ALP } from '../../alp/stuff'

/** Numbers a corner: metres along, across, how long and how wide its piece is (all in steps of 1 / STEP), and the number of its piece, -127 to 127. */
export const LAID = 5
/**
 * How the third and the fourth of them are to be read, in the shader too:
 * long > 0, wide > 0: a flat side, from 0 to `long` along the grain and from 0 to `wide` across it;
 * long > 0, wide < 0: something round, from 0 to -`wide` once round it;
 * long < 0: an end, cut across the grain: the first two are metres from its heart, and -long by wide is how large it is.
 * What lies in courses (LAID_DOWN) has long > 0, wide < 0 where its face bends: the first is how far along the course, the second how far down. A flat wall has nothing: there the height itself says it, and at a corner the
 * courses of both sides meet.
 * 0: nothing is known.
 */
export type Lays = Int16Array

const HERE = Object.values(ALP).filter((n) => n !== ALP.grown), FROM = Math.min(...HERE), TO = Math.max(...HERE)
/** Of a tree, and cut along it or across: each side of such a piece has a number of its own beside that of the piece, for its knots lie elsewhere, and yet all of them are of one tree (look.ts, `heartOf`). */
const SAWN: readonly number[] = [ALP.beam, ALP.board, ALP.cut, ALP.shingle]
/** So many pieces are told apart; and the two in one number, -126 to 125. look.ts takes them apart again. */
const PIECES = 63
export const sideOf = (piece: number, side: number): number => piece * 4 + side - 126
export const pieceOf = (own: number): number => Math.floor((own + 126) / 4)
/** These lie in courses, one below the other, and not along the thing. */
const LAID_DOWN: readonly number[] = [ALP.wall, ALP.shingle]
/** Metres after which the way along starts again: every tile fits into it (tiles.ts). */
export const AGAIN = 72
type Vec = [number, number, number]
/** So many corners take a millisecond or two. */
const SOME = 12_000

/** For the first `n` numbers of `d`, corners as a Sink has them; it yields every so many of them. */
export function* axes(d: Float32Array, n: number): Generator<void, Lays, void> {
  const corners = n / FLOATS, out = new Int16Array(corners * LAID)
  const v = (i: number, a: number): number => d[i * FLOATS + a]!
  const stuff = (i: number): number => d[i * FLOATS + 9]!
  const same = (i: number, j: number): boolean => v(i, 0) === v(j, 0) && v(i, 1) === v(j, 1) && v(i, 2) === v(j, 2)
  const looks = (i: number, j: number): boolean => v(i, 3) === v(j, 3) && v(i, 4) === v(j, 4) && v(i, 5) === v(j, 5)
  // (No Math.hypot: it is ten times as slow, and a place has a hundred thousand triangles.)
  const far = (i: number, j: number): number => {
    const p = i * FLOATS, q = j * FLOATS, x = d[p]! - d[q]!, y = d[p + 1]! - d[q + 1]!, z = d[p + 2]! - d[q + 2]!
    return Math.sqrt(x * x + y * y + z * z)
  }
  const MOST = 32767
  const short = (m: number): number => (m > MOST / STEP ? MOST : m < -MOST / STEP ? -MOST : m < 0 ? (m * STEP - 0.5) | 0 : (m * STEP + 0.5) | 0)
  const put = (i: number, along: number, across: number, long: number, wide: number, own: number): void => {
    const k = i * LAID
    out[k] = short(along)
    out[k + 1] = short(across)
    out[k + 2] = short(long) || Math.sign(long)
    out[k + 3] = short(wide) || Math.sign(wide)
    out[k + 4] = own
  }
  const number = (i: number): number => { const d = dice(v(i, 0) * 1.7 + v(i, 1) * 3.1 + v(i, 2) * 5.3); return SAWN.includes(stuff(i)) ? sideOf(Math.min(PIECES - 1, Math.floor(d * PIECES)), 0) : Math.round((d * 2 - 1) * 127) }
  const isQuad = (i: number): boolean => i + 5 < corners && same(i, i + 3) && same(i + 2, i + 4) && stuff(i) === stuff(i + 5)
  const isFlat = (i: number): boolean => { for (let k = 1; k < 6; k++) if (!looks(i, i + k)) return false; return true }
  const against = (i: number, j: number): boolean => Math.abs(v(i, 3) + v(j, 3)) + Math.abs(v(i, 4) + v(j, 4)) + Math.abs(v(i, 5) + v(j, 5)) < 1e-3
  const middle = (i: number): Vec => [0, 1, 2].map((a) => (v(i, a) + v(i + 1, a) + v(i + 2, a) + v(i + 5, a)) / 4) as Vec

  /** Six sides that lie `step` corners apart, two and two against each other: box(), with its edges taken off or not. How many corners it has, or 0. */
  const boxed = (i: number, step: number, all: number): number => {
    if (i + all > corners) return 0
    for (let k = 0; k < 6; k++) if (!isQuad(i + k * step) || !isFlat(i + k * step)) return 0
    for (let k = 0; k < 6; k += 2) if (!against(i + k * step, i + (k + 1) * step)) return 0
    const at = [0, 1, 2, 3, 4, 5].map((k) => middle(i + k * step)), heart = [0, 1, 2].map((a) => (at[0]![a]! + at[1]![a]!) / 2) as Vec
    for (let k = 2; k < 6; k += 2) if (heart.some((h, a) => Math.abs((at[k]![a]! + at[k + 1]![a]!) / 2 - h) > 1e-2)) return 0
    // Its three axes, and how long it is along each.
    const ax = [0, 1, 2].map((k) => [3, 4, 5].map((a) => v(i + k * 2 * step, a)) as Vec)
    const size = [0, 1, 2].map((k) => Math.abs([0, 1, 2].reduce((sum, a) => sum + (at[k * 2]![a]! - at[k * 2 + 1]![a]!) * ax[k]![a]!, 0)))
    const grain = size.indexOf(Math.max(...size)), own = number(i)
    const on = (c: number, k: number): number => [0, 1, 2].reduce((sum, a) => sum + (v(c, a) - heart[a]!) * ax[k]![a]!, 0)
    for (let c = i; c < i + all; c += 3) {
      // Whose side a triangle of the rounded edge belongs to: the one it is laid beside; its first corner looks that way.
      let side = 0, most = -1
      for (let k = 0; k < 3; k++) {
        const l = Math.abs(v(c, 3) * ax[k]![0] + v(c, 4) * ax[k]![1] + v(c, 5) * ax[k]![2])
        if (l > most) [most, side] = [l, k]
      }
      const other = [0, 1, 2].find((k) => k !== side && k !== grain)!, which = SAWN.includes(stuff(c)) && side !== grain ? (other < side ? 2 : 0) + +(v(c, 3) * ax[side]![0] + v(c, 4) * ax[side]![1] + v(c, 5) * ax[side]![2] < 0) : 0
      for (let e = c; e < c + 3; e++) {
        // Each side has a stretch of the tree of its own.
        if (side === grain) put(e, on(e, (grain + 1) % 3), on(e, (grain + 2) % 3), -size[(grain + 1) % 3]!, size[(grain + 2) % 3]!, own)
        else put(e, on(e, grain) + size[grain]! / 2, on(e, other) + size[other]! / 2, size[grain]!, size[other]!, own + which)
      }
    }
    return all
  }

  /** A piece that somebody has squared, by the strips of one ring round it, each from corner to corner: to which of its four sides each of them belongs, from where to where across that it goes, and how wide that side is. What the axe has taken
   * off an edge belongs to the wider of the two it lies between. Null: it is round. */
  const hewn = (strips: readonly (readonly [from: number, to: number])[]): { side: number; from: number; to: number; wide: number }[] | null => {
    const n = strips.length, ways = strips.map(([a, b]) => unit([v(b, 0) - v(a, 0), v(b, 1) - v(a, 1), v(b, 2) - v(a, 2)])), long = strips.map(([a, b]) => far(a, b))
    const goesOn = (k: number): boolean => { const a = ways[k]!, b = ways[(k + 1) % n]!; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.9 }
    const first = [...ways.keys()].find((k) => !goesOn((k + n - 1) % n))
    if (first === undefined) return null
    let all: { strips: number[]; long: number }[] = []
    for (let i = 0; i < n; i++) {
      const k = (first + i) % n
      if (i && goesOn((k + n - 1) % n)) { all.at(-1)!.strips.push(k); all.at(-1)!.long += long[k]! } else all.push({ strips: [k], long: long[k]! })
    }
    while (all.length > 4) {
      const i = all.reduce((best, a, k) => (a.long < all[best]!.long ? k : best), 0), m = all.length, [before, after] = [all[(i + m - 1) % m]!, all[(i + 1) % m]!], it = all[i]!, to = before.long >= after.long ? before : after
      if (it.long > 0.6 * to.long) return null
      to.strips = to === before ? [...before.strips, ...it.strips] : [...it.strips, ...after.strips]
      to.long += it.long
      all = all.filter((a) => a !== it)
    }
    const out: { side: number; from: number; to: number; wide: number }[] = []
    for (const [side, { strips: some, long: wide }] of all.entries()) { let from = 0; for (const k of some) { out[k] = { side, from, to: from + long[k]!, wide }; from += long[k]! } }
    return out
  }

  /**
   * Quads in rows, each beginning where the one before it ends: tube(), ball(), a skin over a grid of points. The rows lie one on the other. How many corners, or 0. Whoever lays a skin the other way round, to look at
   * it from inside, goes round each quad the other way: `next` is the corner in which the row goes on, `up` the one from which the next row begins.
   */
  const woven = (i: number): number => {
    if (!isQuad(i) || !isQuad(i + 6)) return 0
    const next = same(i + 6, i + 1) && same(i + 11, i + 2) ? 1 : same(i + 6, i + 5) && same(i + 7, i + 2) ? 5 : 0, up = 6 - next
    if (!next) return 0
    let round = 1
    for (let q = i + 6; isQuad(q) && same(q, q - 6 + next) && same(q + up, q - 4); q += 6) round++
    let rows = 1
    for (; ; rows++) {
      const at = i + rows * round * 6
      if (at + round * 6 > corners || !isQuad(at) || !same(at, at - round * 6 + up) || !isQuad(at + (round - 1) * 6)) break
    }
    const quad = (r: number, k: number): number => i + (r * round + k) * 6
    /** Along a row on its ring, and from ring to ring. */
    const beside = (r: number, k: number): number => (r < rows ? far(quad(r, k), quad(r, k) + next) : far(quad(r - 1, k) + up, quad(r - 1, k) + 2))
    const girth = [...Array(rows + 1).keys()].map((r) => {
      let sum = 0
      for (let k = 0; k < round; k++) sum += beside(r, k)
      return sum
    })
    const steps = [...Array(rows).keys()].map((r) => {
      let sum = 0
      for (let k = 0; k < round; k++) sum += far(quad(r, k), quad(r, k) + up)
      return sum / round
    })
    const high = steps.reduce((a, b) => a + b, 0), closed = round > 4 && far(quad(0, 0), quad(0, round - 1) + next) <= girth[0]! * 0.06 && far(quad(rows - 1, 0) + up, quad(rows - 1, round - 1) + 2) <= girth[rows]! * 0.06
    // (Rock that is wider than thirty metres is no stone but a cliff, drawn in stretches: with dice of its own each of them had another grain and another lichen than the next, and one saw where it ended.)
    const wide = [...girth].sort((a, b) => a - b)[Math.floor(girth.length / 2)]! || Math.max(...girth), own = stuff(i) === ALP.rock && wide > 30 ? 0 : number(i), laid = LAID_DOWN.includes(stuff(i))
    // What is laid in courses has them level: they lie one below the other in the way that goes down more, up a wall, or up it and over and down again as in a vault.
    let [falls, sinks] = [0, 0], [down, below] = [0, 0]
    if (laid) for (let r = 0; r < rows; r++) for (let k = 0; k < round; k++) {
      const q = quad(r, k), a = v(q + next, 1) - v(q, 1), b = v(q + up, 1) - v(q, 1)
      falls += Math.abs(a) * steps[r]!
      sinks += Math.abs(b) * beside(r, k)
      down += a
      below += b
    }
    const over = laid && falls > sinks, turned = laid ? over : !closed && wide > high, flips = laid && (over ? down : below) > 0
    // How far round each of its corners is, as a share of the whole: hewn timber has many of them at its edges and few on its sides.
    const like = girth.indexOf(wide), share = [0]
    for (let k = 0; k < round; k++) share.push(share[k]! + (like < 0 ? 1 : beside(like, k)))
    const whole = share[round]! || 1, most = Math.min(high, 127), least = Math.min(wide, 127), sides = closed && like >= 0 && SAWN.includes(stuff(i)) ? hewn(Array.from({ length: round }, (_, k) => (like < rows ? [quad(like, k), quad(like, k) + next] : [quad(rows - 1, k) + up, quad(rows - 1, k) + 2]))) : null
    const lay = (c: number, across: number, along: number): void => {
      // Of courses: how far along them, and how far down.
      if (laid) over ? put(c, along, flips ? -across : across, most, -least, own) : put(c, across, flips ? -along : along, least, -most, own)
      else if (turned) put(c, across, along, wide, high, own)
      else put(c, along, across, most, closed ? -wide : wide, own)
    }
    let at = 0
    for (let r = 0; r < rows; r++) {
      if (at > AGAIN) at -= AGAIN
      const after = at + steps[r]!
      for (let k = 0; k < round; k++) {
        // The same share of the way round on every ring: no twist where it is thicker, and one seam from end to end.
        const q = quad(r, k), left = (share[k]! / whole) * wide, right = (share[k + 1]! / whole) * wide
        if (sides) {
          const { side, from, to, wide: w } = sides[k]!
          for (const [c, a, l] of [[q, from, at], [q + 2, to, after], [q + 3, from, at], [q + 4, to, after], [q + next, to, at], [q + up, from, after]] as const) put(c, l, a, most, w, own + side)
          continue
        }
        lay(q, left, at), lay(q + 2, right, after), lay(q + 3, left, at), lay(q + 4, right, after)
        lay(q + next, right, at), lay(q + up, left, after)
      }
      at = after
    }
    const end = i + rows * round * 6
    return capped(end, own) - i
  }

  /** The way its longest edge goes, of an end that is no round one: a fan whose edges come much nearer to its middle than its corners do. */
  const longest = (i: number, to: number): Vec | null => {
    const mid: Vec = [0, 0, 0], corner = (c: number, k: number): number => c + 1 + k
    for (let c = i; c < to; c += 3) for (let a = 0; a < 3; a++) mid[a]! += ((v(corner(c, 0), a) + v(corner(c, 1), a)) / 2 - v(i, a)) * (3 / (to - i))
    const from = (x: number, y: number, z: number): number => Math.hypot(x - v(i, 0) - mid[0], y - v(i, 1) - mid[1], z - v(i, 2) - mid[2])
    let [near, out_, best, most]: [number, number, Vec | null, number] = [Infinity, 0, null, 0]
    for (let c = i; c < to; c += 3) {
      const [a, b] = [corner(c, 0), corner(c, 1)], l = far(a, b)
      near = Math.min(near, from((v(a, 0) + v(b, 0)) / 2, (v(a, 1) + v(b, 1)) / 2, (v(a, 2) + v(b, 2)) / 2))
      out_ = Math.max(out_, from(v(a, 0), v(a, 1), v(a, 2)))
      if (l > most) [most, best] = [l, [v(b, 0) - v(a, 0), v(b, 1) - v(a, 1), v(b, 2) - v(a, 2)]]
    }
    return near < 0.84 * out_ ? best : null
  }

  /** The lids of what is round: fans of triangles round one middle. Where they end. */
  const capped = (i: number, own: number): number => {
    for (let lid = 0; lid < 2; lid++) {
      let to = i
      while (to + 2 < corners && same(to, i) && looks(to, i) && looks(to + 1, i) && looks(to + 2, i) && stuff(to) === stuff(i)) to += 3
      if (to - i < 9) return i
      const normal: Vec = [v(i, 3), v(i, 4), v(i, 5)], flat = Math.abs(normal[1]) > 0.9, squared = SAWN.includes(stuff(i)) ? longest(i, to) : null
      const x: Vec = squared ?? (flat ? [1, 0, 0] : [normal[2], 0, -normal[0]]), l = Math.hypot(...x) || 1
      const y: Vec = [normal[1] * x[2] - normal[2] * x[1], normal[2] * x[0] - normal[0] * x[2], normal[0] * x[1] - normal[1] * x[0]]
      let r = 0
      for (let c = i; c < to; c++) r = Math.max(r, far(c, i))
      for (let c = i; c < to; c++) {
        const on = (a: Vec): number => ((v(c, 0) - v(i, 0)) * a[0] + (v(c, 1) - v(i, 1)) * a[1] + (v(c, 2) - v(i, 2)) * a[2]) / l
        put(c, on(x), on(y), -r * 2, r * 2, own)
      }
      if (squared) {
        // An end that is as high and as wide as the piece, seen from its middle, wherever its fan begins. (Never quite as high as wide: then it would be round.)
        const [p, q] = [x, y].map((a) => { let [low, high] = [Infinity, -Infinity]; for (let c = i; c < to; c++) { const d = ((v(c, 0) - v(i, 0)) * a[0] + (v(c, 1) - v(i, 1)) * a[1] + (v(c, 2) - v(i, 2)) * a[2]) / l; [low, high] = [Math.min(low, d), Math.max(high, d)] } return { mid: (low + high) / 2, size: high - low } }) as [{ mid: number; size: number }, { mid: number; size: number }]
        for (let c = i; c < to; c++) put(c, out[c * LAID]! / STEP - p.mid, out[c * LAID + 1]! / STEP - q.mid, -p.size, Math.abs(p.size - q.size) < 0.03 ? p.size + 0.03 : q.size, own)
      }
      i = to
    }
    return i
  }

  /** A flat piece by itself: along its longer side. */
  const single = (i: number): void => {
    const b = [v(i + 1, 0) - v(i, 0), v(i + 1, 1) - v(i, 1), v(i + 1, 2) - v(i, 2)] as const, e = [v(i + 5, 0) - v(i, 0), v(i + 5, 1) - v(i, 1), v(i + 5, 2) - v(i, 2)] as const
    const lb = far(i + 1, i), le = far(i + 5, i), first = lb >= le, l = first ? lb : le, [x0, x1, x2] = first ? b : e
    if (l < 1e-4) return
    const [ax, ay, az] = [x0 / l, x1 / l, x2 / l], [r0, r1, r2] = first ? e : b, k = r0 * ax + r1 * ay + r2 * az
    const [bx, by, bz] = [r0 - k * ax, r1 - k * ay, r2 - k * az], w = Math.sqrt(bx * bx + by * by + bz * bz)
    if (w < 1e-4) return
    let [u0, u1, v0, v1] = [0, 0, 0, 0]
    const at = (c: number): readonly [number, number] => {
      const [x, y, z] = [v(i + c, 0) - v(i, 0), v(i + c, 1) - v(i, 1), v(i + c, 2) - v(i, 2)]
      return [x * ax + y * ay + z * az, (x * bx + y * by + z * bz) / w]
    }
    for (const c of [1, 2, 5]) {
      const [p, q] = at(c)
      ;[u0, u1, v0, v1] = [Math.min(u0, p), Math.max(u1, p), Math.min(v0, q), Math.max(v1, q)]
    }
    if (u1 - u0 > 127 || v1 - v0 > 127) return
    const own = number(i)
    for (let c = 0; c < 6; c++) { const [p, q] = at(c); put(i + c, p - u0, q - v0, u1 - u0, v1 - v0, own) }
  }

  for (let i = 0, last = 0; i + 2 < corners;) {
    if (i - last > SOME) {
      yield
      last = i
    }
    const s = stuff(i)
    if (s < FROM || s > TO) { i += 3; continue }
    if (s === ALP.wall && isQuad(i) && isFlat(i)) {
      const bends = woven(i)
      // A flat piece of a wall by itself.
      i += bends || 6
      continue
    }
    const took = boxed(i, 18, 132) || boxed(i, 6, 36) || woven(i)
    if (took) { i += took; continue }
    if (isQuad(i)) {
      if (isFlat(i)) single(i)
      i += 6
    } else i = Math.max(capped(i, number(i)), i + 3)
  }
  return out
}
