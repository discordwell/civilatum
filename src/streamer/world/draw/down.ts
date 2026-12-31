import { cloth as c, type Sculpt } from './sculpt'
import type { GL } from './gpu'

/** How thick it stands there: what is it, on which bone, where in that bone's frame, how far along a limb, and the second number of its own. */
type Thick = (kind: number, bone: number, x: number, y: number, z: number, along: number, over: number) => number
const WOOL = new Map([
  [c.Face, 1.56], [c.Lid, 0.05], [c.Ear, 0.94], [c.Coat, 1.05], [c.Wool, 1.24],
  [c.Brow, 9], [c.Paw, 0.41], [c.Finger, 0.61], [c.Cord, 0.48],
])
export const everywhere: Thick = (kind) => WOOL.get(kind) ?? 0
/** Tufts are only where his outline is wool: cheeks, nape, chest, haunches, and where the tail begins. Not round his eyes, not on his muzzle, and not under the strap. */
export const tufted: Thick = (kind, _, x, y, z, along) => {
  if (kind === c.Collar) return 1.6
  if (kind === c.Coat) return y > 0.42 ? 0 : 1
  if (kind === c.Wool) return along < 1.5 ? 0.7 : 0
  if (kind === c.Cord) return along > 1.8 && along < 5 ? 2.2 : 0
  if (kind !== c.Face || x > 0.56 || Math.abs(x - 0.2 - 0.06 * Math.sign(-y)) < 0.1 || Math.hypot(x - 0.48, y, Math.abs(z) - 0.35) < 0.3) return 0
  // Under his chin, before his chest, they would be a comb.
  return y > 0.3 ? 0.5 : y < -0.36 ? 0.3 : 1.5
}

/** Choose roots once, by surface area. A seed sets the bend and the length of one fibre,
 * whose two tiny quads turn to the eye. No shells to see through from the side. */
export function* down(gl: GL, m: Sculpt, count: number, thick: Thick = everywhere) {
  const p = m.p, ix = m.ix
  const first = m.parts.mouse.start, n = m.parts.mouse.n / 3
  const areas = new Float32Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) {
    if (i % 6500 === 0) yield
    const a = ix[first + i * 3]! * 12, b = ix[first + i * 3 + 1]! * 12, d = ix[first + i * 3 + 2]! * 12
    const w = thick(p[a + 7]!, p[a + 6]!, p[a]!, p[a + 1]!, p[a + 2]!, p[a + 8]!, p[a + 9]!)
    if (w) {
      const x = p[b]! - p[a]!, y = p[b + 1]! - p[a + 1]!, z = p[b + 2]! - p[a + 2]!
      const u = p[d]! - p[a]!, v = p[d + 1]! - p[a + 1]!, t = p[d + 2]! - p[a + 2]!
      const reach = p[a + 6]! >= 9 ? (p[a + 7] === c.Cord ? 0.117 : 0.38) : 0
      const s = reach * (p[d + 8]! - p[a + 8]!)
      sum += w * Math.hypot(y * t - z * v, z * (u + s) - x * t, x * v - y * (u + s))
    }
    areas[i] = sum
  }
  let seed = 1551
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const roots = new Float32Array(count * 12)
  for (let i = 0; i < count; i++) {
    if (i % 1500 === 0) yield
    let l = 0, h = n - 1
    const r = rnd() * sum
    while (h > l) {
      const mid = (l + h) >> 1
      if (areas[mid]! < r) l = mid + 1
      else h = mid
    }
    const a = ix[first + l * 3]! * 12, b = ix[first + l * 3 + 1]! * 12, d = ix[first + l * 3 + 2]! * 12
    const u = Math.sqrt(rnd()), v = rnd() * u
    for (let k = 0; k < 10; k++) {
      roots[i * 12 + k] = k === 6 || k === 7 ? p[a + k]!
        : p[a + k]! * (1 - u) + p[b + k]! * (u - v) + p[d + k]! * v
    }
    roots[i * 12 + 10] = rnd()
    roots[i * 12 + 11] = rnd()
  }
  const vao = gl.createVertexArray(), vertices = gl.createBuffer(), six = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
  gl.bufferData(gl.ARRAY_BUFFER, roots, gl.STATIC_DRAW)
  for (const [i, size, first] of [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 4, 8]]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 48, first * 4)
    gl.vertexAttribDivisor(i, 1)
  }
  // The corners of a fibre by their number, as a list: from gl_VertexID alone Firefox makes one up for every picture.
  gl.bindBuffer(gl.ARRAY_BUFFER, six)
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.of(0, 1, 2, 3, 4, 5), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(4)
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  return {
    count, vao,
    dispose() {
      gl.deleteBuffer(vertices)
      gl.deleteBuffer(six)
      gl.deleteVertexArray(vao)
    },
  }
}
