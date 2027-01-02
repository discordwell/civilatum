import { cross, dot, FLOATS, len, sub, type Sink } from '../../deadwatch/ending/mesh'
import { cloth as K } from '../draw/sculpt'
import { bonesIn, plain, skinOf } from '../places/runner/rival/skinned'
import type { Shot, V3 } from '../types'

// His outline in plain numbers, each limb in a colour of its own, without the graphics card: for the checks beside this (outline.check.ts draws it, paws.check.ts asks where his paws are).

type RGB = readonly [number, number, number]
const LIMB: Readonly<Record<number, RGB>> = { 5: [30, 110, 255], 9: [30, 110, 255], 6: [20, 190, 90], 12: [20, 190, 90], 7: [235, 40, 40], 15: [235, 40, 40], 8: [255, 150, 20], 18: [255, 150, 20], 21: [230, 130, 190] }
/** `part`: which limb, `u`: how far along it, 0 where it grows out of him to 2; 0 and 0 for whatever is no limb. */
export interface Corner { at: V3; c: RGB; he: boolean; part: number; u: number }
/** Every triangle of him, his cheese and his hats; whoever sits on him is a figure of the card's own and is left out. `only`: of him nothing but what hangs on these bones, and no hats. */
export function cornersOf(sink: Sink, only?: (bone: number) => boolean): Corner[] {
  const out: Corner[] = [], d = sink.data
  for (const b of bonesIn(sink)) for (const p of plain(b, true, only)) {
    if (p.loose) continue
    const bone = p.i < 0 ? 0 : skinOf(1).p[p.i * 12 + 6]!
    out.push({ he: b.kind === 'mouse', at: p.at, part: b.kind === 'mouse' ? bone : 0, u: bone >= 9 ? skinOf(1).p[p.i * 12 + 8]! : 0, c: b.kind !== 'mouse' ? (p.k === K.Wax ? [170, 60, 60] : [225, 205, 130]) : LIMB[bone] ?? (bone === 4 ? [150, 120, 95] : bone === 1 ? [215, 200, 120] : [190, 170, 150]) })
  }
  for (let i = 0; !only && i < sink.n; i += 3 * FLOATS) {
    const k = d[i + 9]!
    if (k < 0) continue
    for (let c = 0; c < 3; c++) out.push({ he: false, at: [d[i + c * FLOATS]!, d[i + c * FLOATS + 1]!, d[i + c * FLOATS + 2]!], part: 0, u: 0, c: [120, 120, 150] })
  }
  return out
}
/** `first`: which triangle one sees at each point of it (its first corner), or -1; `put`: where a point of the picture of that lens lies in this one. */
export interface Picture { w: number; h: number; c: Uint8Array; black: Uint8Array; first: Int32Array; put(p: { x: number; y: number }): [number, number] }
/** He himself `high` points high, and what of his cheese lies round him. */
export function picture(all: readonly Corner[], shot: Shot, high: number): Picture {
  const seen = all.map((p) => shot.see(p.at)), lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]
  for (const [i, p] of seen.entries()) if (p && all[i]!.he) for (const [k, v] of [p.x, p.y].entries()) { lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v) }
  const k = high / (hi[1]! - lo[1]!), by = Math.round(high * 0.16), w = Math.ceil((hi[0]! - lo[0]!) * k) + 2 * by, h = Math.ceil((hi[1]! - lo[1]!) * k) + 2 * by
  const c = new Uint8Array(w * h * 3).fill(255), black = new Uint8Array(w * h).fill(255), deep = new Float32Array(w * h).fill(Infinity), first = new Int32Array(w * h).fill(-1)
  const put = (a: { x: number; y: number }): [number, number] => [(a.x - lo[0]!) * k + by, (a.y - lo[1]!) * k + by]
  for (let i = 0; i < seen.length; i += 3) {
    const p = seen[i], q = seen[i + 1], r = seen[i + 2]
    if (!p || !q || !r) continue
    const ax = (p.x - lo[0]!) * k + by, ay = (p.y - lo[1]!) * k + by, bx = (q.x - lo[0]!) * k + by, by_ = (q.y - lo[1]!) * k + by, cx = (r.x - lo[0]!) * k + by, cy = (r.y - lo[1]!) * k + by, area = (bx - ax) * (cy - ay) - (cx - ax) * (by_ - ay)
    if (Math.abs(area) < 1e-6) continue
    const top = Math.max(0, Math.ceil(Math.min(ay, by_, cy))), foot = Math.min(h - 1, Math.floor(Math.max(ay, by_, cy))), left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), right = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)))
    for (let y = top; y <= foot; y++) for (let x = left; x <= right; x++) {
      const s = ((bx - x) * (cy - y) - (cx - x) * (by_ - y)) / area, t = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area, o = 1 - s - t
      if (s < 0 || t < 0 || o < 0) continue
      const far = s * p.far + t * q.far + o * r.far, at = y * w + x
      if (far >= deep[at]!) continue
      deep[at] = far
      first[at] = i
    }
  }
  // How each triangle that one sees is turned to the lens, once.
  const lit = new Map<number, number>()
  for (let at = 0; at < w * h; at++) {
    const i = first[at]!
    if (i < 0) continue
    let l = lit.get(i)
    if (l === undefined) {
      const [A, B, C] = [all[i]!.at, all[i + 1]!.at, all[i + 2]!.at], n = cross(sub(B, A), sub(C, A)), e = sub(shot.at, A)
      lit.set(i, (l = 0.45 + (0.55 * Math.abs(dot(n, e))) / (len(n) * len(e) || 1)))
    }
    black[at] = 0
    for (let j = 0; j < 3; j++) c[at * 3 + j] = Math.round(all[i]!.c[j]! * l)
  }
  return { w, h, c, black, first, put }
}
