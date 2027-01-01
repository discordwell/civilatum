// Which way each thing on the alp runs: metres along it and across it, for every corner. Grain runs along a beam whichever way it is laid, and rings are on its end. Nobody has to say so: it is read off the shape itself, as
// box(), tube(), ball() and stamp() of the drawing tools put it down, before the map cuts it into squares (land/blocks.ts).
import { dice, FLOATS } from '../../../deadwatch/ending/mesh'
import { STEP } from '../gpu'
import { ALP } from '../../alp/stuff'

/** Numbers a corner: metres along, across, how long and how wide its piece is (all in steps of 1 / STEP), and the number of its piece, -127 to 127. */
export const LAID = 5
/**
 * How the third and the fourth of them are to be read, in the shader too:
 * long > 0, wide > 0: a flat side, from 0 to `long` along the grain and from 0 to `wide` across it;
 * long > 0, wide < 0: something round, from 0 to -`wide` once round it;
 * long < 0: an end, cut across the grain: the first two are metres from its heart, and -long by wide is how large it is.
 * 0: nothing is known.
 */
export type Lays = Int16Array

const FROM = Math.min(...Object.values(ALP)), TO = Math.max(...Object.values(ALP))
/** Metres after which the way along starts again: every tile fits into it (tiles.ts). */
export const AGAIN = 72
type Vec = [number, number, number]

/** For the first `n` numbers of `d`, corners as a Sink has them. */
export function axes(d: Float32Array, n: number): Lays {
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
  const number = (i: number): number => Math.round((dice(v(i, 0) * 1.7 + v(i, 1) * 3.1 + v(i, 2) * 5.3) * 2 - 1) * 127)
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
      const other = [0, 1, 2].find((k) => k !== side && k !== grain)!
      for (let e = c; e < c + 3; e++) {
        // Each side has a stretch of the tree of its own.
        if (side === grain) put(e, on(e, (grain + 1) % 3), on(e, (grain + 2) % 3), -size[(grain + 1) % 3]!, size[(grain + 2) % 3]!, own)
        else put(e, on(e, grain) + size[grain]! / 2, on(e, other) + size[other]! / 2, size[grain]!, size[other]!, own)
      }
    }
    return all
  }

  /** Quads in rows, each beginning where the one before it ends: tube(), ball(), a cloth. The rows lie one on the other. How many corners, or 0. */
  const woven = (i: number): number => {
    let round = 0
    while (isQuad(i + round * 6) && (!round || (same(i + round * 6, i + round * 6 - 5) && same(i + round * 6 + 5, i + round * 6 - 4)))) round++
    if (round < 2) return 0
    let rows = 1
    for (; ; rows++) {
      const at = i + rows * round * 6
      if (at + round * 6 > corners || !isQuad(at) || !same(at, at - round * 6 + 5) || !isQuad(at + (round - 1) * 6)) break
    }
    const quad = (r: number, k: number): number => i + (r * round + k) * 6
    // How far it is round each of its rings, and from ring to ring.
    const girth = [...Array(rows + 1).keys()].map((r) => {
      let sum = 0
      for (let k = 0; k < round; k++) sum += r < rows ? far(quad(r, k), quad(r, k) + 1) : far(quad(r - 1, k) + 5, quad(r - 1, k) + 2)
      return sum
    })
    const steps = [...Array(rows).keys()].map((r) => {
      let sum = 0
      for (let k = 0; k < round; k++) sum += far(quad(r, k), quad(r, k) + 5)
      return sum / round
    })
    const high = steps.reduce((a, b) => a + b, 0), closed = round > 4 && far(quad(0, 0), quad(0, round - 1) + 1) <= girth[0]! * 0.06 && far(quad(rows - 1, 0) + 5, quad(rows - 1, round - 1) + 2) <= girth[rows]! * 0.06
    const wide = [...girth].sort((a, b) => a - b)[Math.floor(girth.length / 2)]! || Math.max(...girth), turned = !closed && wide > high, own = number(i)
    // How far round each of its corners is, as a share of the whole: hewn timber has many of them at its edges and few on its sides.
    const like = girth.indexOf(wide), share = [0]
    for (let k = 0; k < round; k++) share.push(share[k]! + (like < rows ? far(quad(like, k), quad(like, k) + 1) : far(quad(like - 1, k) + 5, quad(like - 1, k) + 2)))
    const whole = share[round]! || 1
    let at = 0
    for (let r = 0; r < rows; r++) {
      if (at > AGAIN) at -= AGAIN
      const before = at, after = at + steps[r]!, long = turned ? wide : Math.min(high, 127), broad = turned ? high : closed ? -wide : wide
      for (let k = 0; k < round; k++) {
        // The same share of the way round on every ring: no twist where it is thicker, and one seam from end to end.
        const q = quad(r, k), left = like < 0 ? (k / round) * wide : (share[k]! / whole) * wide, right = like < 0 ? ((k + 1) / round) * wide : (share[k + 1]! / whole) * wide
        if (turned) {
          put(q, left, before, long, broad, own), put(q + 1, right, before, long, broad, own), put(q + 2, right, after, long, broad, own)
          put(q + 3, left, before, long, broad, own), put(q + 4, right, after, long, broad, own), put(q + 5, left, after, long, broad, own)
        } else {
          put(q, before, left, long, broad, own), put(q + 1, before, right, long, broad, own), put(q + 2, after, right, long, broad, own)
          put(q + 3, before, left, long, broad, own), put(q + 4, after, right, long, broad, own), put(q + 5, after, left, long, broad, own)
        }
      }
      at += steps[r]!
    }
    const end = i + rows * round * 6
    return capped(end, own) - i
  }

  /** The lids of what is round: fans of triangles round one middle. Where they end. */
  const capped = (i: number, own: number): number => {
    for (let lid = 0; lid < 2; lid++) {
      let to = i
      while (to + 2 < corners && same(to, i) && looks(to, i) && looks(to + 1, i) && looks(to + 2, i) && stuff(to) === stuff(i)) to += 3
      if (to - i < 9) return i
      const normal: Vec = [v(i, 3), v(i, 4), v(i, 5)], flat = Math.abs(normal[1]) > 0.9
      const x: Vec = flat ? [1, 0, 0] : [normal[2], 0, -normal[0]], l = Math.hypot(...x) || 1
      const y: Vec = [normal[1] * x[2] - normal[2] * x[1], normal[2] * x[0] - normal[0] * x[2], normal[0] * x[1] - normal[1] * x[0]]
      let r = 0
      for (let c = i; c < to; c++) r = Math.max(r, far(c, i))
      for (let c = i; c < to; c++) {
        const on = (a: Vec): number => ((v(c, 0) - v(i, 0)) * a[0] + (v(c, 1) - v(i, 1)) * a[1] + (v(c, 2) - v(i, 2)) * a[2]) / l
        put(c, on(x), on(y), -r * 2, r * 2, own)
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

  for (let i = 0; i + 2 < corners;) {
    const s = stuff(i)
    if (s < FROM || s > TO) { i += 3; continue }
    const took = boxed(i, 18, 132) || boxed(i, 6, 36) || woven(i)
    if (took) { i += took; continue }
    if (isQuad(i)) {
      if (isFlat(i)) single(i)
      i += 6
    } else i = Math.max(capped(i, number(i)), i + 3)
  }
  return out
}
