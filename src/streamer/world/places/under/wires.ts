import { dice, type V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../../cast/craft/clay'
import { BODY_NUMBERS, LINE_NUMBERS } from '../../draw/wire'
import { glyph } from '../../signs/glyphs'
import { BOXES, FLOORS } from './plan'

// Green wire. Nothing of it can be seen, but where the cheese has just touched it, and where a squeak runs over it (draw/wire.ts): here is only where the lines are, once and for all.

/** Metres that go out together, and how strong and how thick an edge is, and a line on a floor. */
const PIECE = 1, EDGE = [1.15, 0.02] as const, INNER = [0.62, 0.007] as const
const SPARKS = 1.4

const line = (out: number[], a: V3, b: V3, [strong, thick]: readonly [number, number], piece = PIECE): void => {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / piece)), p = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
  for (let i = 0; i < n; i++) out.push(...p(i / n), ...p((i + 1) / n), strong, dice(out.length * 0.37 + i), 0, thick)
}
/** The edges of a box; on a floor a line at each metre, and what stands there has a cross on each side, as such boxes do. Sparks sit in its upper edges until something runs over them. */
function boxes(): Float32Array {
  const out: number[] = []
  for (const { at, half: [w, h, d] } of BOXES) {
    const c = (x: number, y: number, z: number): V3 => [at[0] + x * w, at[1] + y * h, at[2] + z * d]
    for (const y of [-1, 1]) for (const k of [-1, 1]) {
      line(out, c(-1, y, k), c(1, y, k), EDGE)
      line(out, c(k, y, -1), c(k, y, 1), EDGE)
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) line(out, c(x, -1, z), c(x, 1, z), EDGE)
    if (h < 1) {
      const y = at[1] + h
      for (let x = Math.ceil(at[0] - w + 0.01); x < at[0] + w - 0.01; x++) line(out, [x, y, at[2] - d], [x, y, at[2] + d], INNER)
      for (let z = Math.ceil(at[2] - d + 0.01); z < at[2] + d - 0.01; z++) line(out, [at[0] - w, y, z], [at[0] + w, y, z], INNER)
    } else for (const k of [-1, 1]) {
      line(out, c(-1, -1, k), c(1, 1, k), INNER)
      line(out, c(k, -1, -1), c(k, 1, 1), INNER)
    }
    const long = 4 * (w + d)
    for (let i = 0; i < long / SPARKS; i++) {
      const r = (k: number): number => dice(at[0] * 3.1 + at[2] * 7.7 + i * 13.3 + k * 5.1), u = r(0) * 2 - 1, side = r(1) < 0.5 ? -1 : 1, on = r(2) < w / (w + d) ? c(u, 1, side) : c(side, 1, u)
      const way = r(3) * 2 * Math.PI, out_ = 1.2 + 2.6 * r(4)
      out.push(...on, Math.cos(way) * out_, 1.4 + 2.6 * r(5), Math.sin(way) * out_, 0.7, r(6), -1, 0.006)
    }
  }
  return Float32Array.from(out)
}
/** What somebody called it, with a pen as thin as everything here; its middle is at the origin. */
function named(text: string, high = 0.62): Float32Array {
  const k = high / 6, out: number[] = []
  let x = 0
  for (const c of text) {
    const g = glyph(c)
    for (const { points, corner } of g.lines) {
      const at = points.map(([u, v]): V3 => [(x + u) * k, v * k, 0]), soft = corner.some((is) => !is) && at.length > 2, n = soft ? (at.length - 1) * 3 : at.length - 1
      const p = (i: number): V3 => (soft ? through(at)(i / n) : at[i]!)
      // Letters are seen when a squeak shows them or his lamp does, and not whenever he rolls by: that is group 1.
      for (let i = 0; i < n; i++) out.push(...p(i), ...p(i + 1), 1.2, 0.3 + 0.6 * dice(x + 3), 1, 0.012)
    }
    x += (g.wide || 0) + 1.9
  }
  for (let i = 0; i < out.length; i += LINE_NUMBERS) out[i]! -= ((x - 1.9) * k) / 2, out[i + 3]! -= ((x - 1.9) * k) / 2
  return Float32Array.from(out)
}

/** One does not look through a floor: whoever is below it comes up over its edge. A hair smaller than it is, so that its own lines lie on it. */
function floors(): { data: Float32Array; ix: Uint32Array } {
  const data = new Float32Array(FLOORS.length * 8 * BODY_NUMBERS), ix: number[] = []
  FLOORS.forEach(({ at, half }, n) => {
    for (let i = 0; i < 8; i++) data.set([0, 1, 2].map((k) => at[k]! + ((i >> k) & 1 ? 1 : -1) * (half[k]! - 0.02)).concat([0, 1, 0, 0, 0, 0, 0, 1, 0]), (n * 8 + i) * BODY_NUMBERS)
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]] as const) ix.push(...[a, b, c, a, c, d].map((i) => n * 8 + i))
  })
  return { data, ix: Uint32Array.from(ix) }
}
/** It stands where it stands. */
export const BLACK = { mesh: floors(), bones: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), blind: true }

export interface Lines { data: Float32Array; at?: V3 }
export const ROOM: readonly Lines[] = [{ data: boxes() }, ...BOXES.flatMap((b) => (b.name ? [{ data: named(b.name), at: b.sign ?? ([b.at[0], b.at[1] + b.half[1] + 0.9, b.at[2]] as V3) }] : []))]
/** The name it has here (the lead, 2026-12-30: "Over it, in the light of a squeak, stands the name it has there: `no cat`"). */
export const NO_CAT = named('no cat', 1.1)
