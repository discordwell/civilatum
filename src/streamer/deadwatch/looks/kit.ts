// What the painter of Deadwatch's two places and of whoever is in them works with: vectors, colours, round shapes, a mesh one
// builds from boxes, pipes and panels, and the batches everything that moves goes into.
import type { Point3 } from '../map'
import { Quads, unitBox } from './gl'

export type V = Point3
export type RGB = readonly [number, number, number]
export const v = (x: number, y: number, z: number): V => ({ x, y, z })
export const X = v(1, 0, 0)
export const Y = v(0, 1, 0)
export const Z = v(0, 0, 1)
export const { cos, sin, PI, max, min, abs } = Math
export const sat = (x: number) => min(1, max(0, x))
export const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const mul = (a: V, s: number) => v(a.x * s, a.y * s, a.z * s)
export const add = (a: V, b: V, s = 1) => v(a.x + s * b.x, a.y + s * b.y, a.z + s * b.z)
export const unit = (a: V) => mul(a, 1 / (Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1))
export const cross = (a: V, b: V) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
export const rgb = (h: number): RGB => [h >> 16 & 255, h >> 8 & 255, h & 255].map(c => c / 255) as [number, number, number]
export const smooth = (u: number) => u * u * (3 - 2 * u)
export function offset(o: V, a: V, b: V, c: V, x: number, y: number, z: number) {
  return v(o.x + a.x * x + b.x * y + c.x * z, o.y + a.y * x + b.y * y + c.y * z,
    o.z + a.z * x + b.z * y + c.z * z)
}
// A profile revolved about Y, with flat facets to catch strips of light on the bevels.
export function profile(rings: number[][], cut = .414) {
  const q = new Quads()
  const white = rgb(0xffffff)
  const a = cut * .5
  const edge = [[.5, a], [a, .5], [-a, .5], [-.5, a], [-.5, -a], [-a, -.5], [a, -.5], [.5, -a]]
  for (let j = 0; j < rings.length - 1; j++) {
    const p = (i: number, k: number) => {
      const [x, z] = edge[i % 8]
      const [y, w] = rings[k]
      return v(x * w, y, z * w)
    }
    for (let i = 0; i < 8; i++) {
      const b = p(i, j)
      const c = p(i, j + 1)
      const d = p(i + 1, j + 1)
      const e = p(i + 1, j)
      const n = unit(cross(add(c, b, -1), add(d, c, -1)))
      q.quad(b, c, d, e, rings[j + 1][1] ? n : Y, white)
    }
  }
  return q
}
export const tube = () => profile([[-.5, 0], [-.5, 1], [.5, 1], [.5, 0]])
export const ink = rgb(0x17212a)
export const iron = rgb(0x3b4851)
export const alloy = rgb(0x92a5a5)
export const ochre = rgb(0xe49a3e)
export const ivory = rgb(0xe6d9b4)
export const red = rgb(0xbd3625)
export const green = rgb(0x275058)
export const wood = rgb(0x97623c)
export const tar = rgb(0x100e17)
export const brass = rgb(0xca8841)
export const blueSteel = rgb(0x374657)
export const oak = rgb(0x8a5a34)
export const dark = rgb(0x4a2f22)
export const cream = rgb(0xe2d2a2)
export const blood = rgb(0x450e1d)
export const sides = [-1, 1]

/** What a card can say: stuff GLYPH on, one after the other. */
export const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!>- '
export const GLYPH = 40
export const glyph = (ch: string): number => GLYPH + Math.max(0, GLYPHS.indexOf(ch))

type C2 = CanvasRenderingContext2D

/** Something painted or written, of so many pixels: a panel's sign shows it. `glow`: how much light it gives itself. */
export interface Print {
  w: number
  h: number
  glow?: number
  draw(c: C2, w: number, h: number): void
}

/** The sheet every print of a place is on, in pixels. */
export const SHEET = { w: 1024, h: 1536 } as const
/** Where each print is on the sheet: in rows, one after the other. */
export function placed(prints: readonly Print[]): { x: number; y: number; w: number; h: number }[] {
  let [x, y, row] = [0, 0, 0]
  return prints.map(({ w, h }) => {
    if (x + w > SHEET.w) [x, y, row] = [0, y + row + 4, 0]
    const at = { x, y, w, h }
    x += w + 4
    row = max(row, h)
    if (at.y + h > SHEET.h) throw new Error('The prints of this place do not fit on their sheet')
    return at
  })
}

/** Words on a board, as wide as they will go. */
export const lettered = (text: string, back: string, letters: string, w = 512, h = 96, glow = .28): Print => ({
  w, h, glow,
  draw(c) {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.fillStyle = letters
    c.font = `900 ${(h * .75).toFixed(0)}px "Archivo Variable"`
    c.fillText(text, w / 2, h * .52, w * .94)
  },
})

/** Lines in a frame, one under the other. */
export const notice = (lines: readonly string[], back: string, letters: string, w: number, h: number): Print => ({
  w, h, glow: .25,
  draw(c) {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.strokeStyle = letters
    c.lineWidth = 6
    c.strokeRect(12, 12, w - 24, h - 24)
    c.fillStyle = letters
    const line = (h - 40) / lines.length
    lines.forEach((t, i) => {
      c.font = `900 ${(line * .86).toFixed(0)}px "Archivo Variable"`
      c.fillText(t, w / 2, 20 + line * (i + .53), w - 48)
    })
  },
})

/** Boxes, pipes and things on walls, put into a still mesh. The signs on them show `prints`. */
export function builder(q: Quads, prints: readonly Print[] = []) {
  const sheet = placed(prints)
  const cylinder = tube()
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: RGB, m = 2) =>
    q.box({ x0: x - w / 2, y0: y - h / 2, z0: z - d / 2, x1: x + w / 2, y1: y + h / 2, z1: z + d / 2 }, c, m)
  function pipe(a: V, b: V, dia: number, col: RGB, m = 2) {
    const y = add(b, a, -1)
    const h = unit(y)
    const x = unit(cross(h, abs(h.x) > .9 ? Z : X))
    const z = cross(x, h)
    const verts = cylinder.verts
    for (let i = 0; i < verts.length; i += 10) {
      const p = add(add(add(a, x, verts[i] * dia), y, .5 + verts[i + 1]), z, verts[i + 2] * dia)
      const n = add(add(mul(x, verts[i + 3]), h, verts[i + 4]), z, verts[i + 5])
      q.verts.push(p.x, p.y, p.z, n.x, n.y, n.z, ...col, m)
    }
  }
  function panel(x: number, z: number, nx: number, nz: number) {
    const point = (u: number, y: number, t: number) => v(x + u * nz + nx * t, y, z - nx * u + nz * t)
    function slab(u: number, y: number, t: number, w: number, h: number, d: number, c: RGB, m = 2) {
      const p = point(u, y, t)
      box(p.x, y, p.z, nx ? d : w, h, nx ? w : d, c, m)
    }
    function sign(u: number, y: number, t: number, w: number, h: number, index: number) {
      slab(u, y, t - .013, w + .04, h + .04, .024, iron)
      const start = q.verts.length
      // Clear of its board by more than the depth of a picture can tell apart across the hall.
      const p = (a: number, b: number) => point(u + a * w / 2, y + b * h / 2, t + .008)
      const { x, y: down, w: wide, h: high } = sheet[index]
      q.quad(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), v(nx, 0, nz), [0, 0, prints[index].glow ?? 0], 10)
      for (let i = 0; i < 6; i++) {
        q.verts[start + i * 10 + 6] = (x + [0, 1, 1, 0, 1, 0][i] * wide) / SHEET.w
        q.verts[start + i * 10 + 7] = (down + [0, 0, 1, 0, 1, 1][i] * high) / SHEET.h
      }
    }
    function disc(u: number, y: number, t: number, d: number, width: number, color: RGB) {
      pipe(point(u, y, t), point(u, y, t + width), d, color)
    }
    return { slab, point, sign, disc }
  }
  return { q, box, pipe, panel }
}
export type Builder = ReturnType<typeof builder>

// Write straight into the upload buffer. A crowd would otherwise build a temporary array for
// each finger, tooth and fold. The fourth row of every affine transform is constant.
export class Batch {
  private readonly vao: WebGLVertexArrayObject
  private readonly mesh: WebGLBuffer
  private readonly instances: WebGLBuffer
  private readonly data: Float32Array
  private readonly vertices: number
  private used = 0
  /** How bright whatever is pushed now is painted: the parts share it. */
  static light = 1

  constructor(private gl: WebGL2RenderingContext, shape: Quads, limit: number) {
    this.vertices = shape.verts.length / 10
    this.vao = gl.createVertexArray()!
    this.mesh = gl.createBuffer()!
    this.instances = gl.createBuffer()!
    this.data = new Float32Array(limit * 20)
    for (let i = 15; i < this.data.length; i += 20) this.data[i] = 1
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mesh)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.verts), gl.STATIC_DRAW)
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 40, i * 12)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(i + 4)
      gl.vertexAttribPointer(i + 4, 4, gl.FLOAT, false, 80, i * 16)
      gl.vertexAttribDivisor(i + 4, 1)
    }
    gl.bindVertexArray(null)
  }

  clear() {
    this.used = 0
  }

  draw() {
    if (!this.used) return
    const gl = this.gl
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.used)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.vertices, this.used / 20)
  }

  dispose() {
    this.gl.deleteBuffer(this.instances)
    this.gl.deleteBuffer(this.mesh)
    this.gl.deleteVertexArray(this.vao)
  }

  push(x: V, y: V, z: V, at: V, c: RGB, m = 0) {
    const a = this.data
    const i = this.used
    if (i >= a.length) return
    a[i] = x.x
    a[i + 1] = x.y
    a[i + 2] = x.z
    a[i + 4] = y.x
    a[i + 5] = y.y
    a[i + 6] = y.z
    a[i + 8] = z.x
    a[i + 9] = z.y
    a[i + 10] = z.z
    a[i + 12] = at.x
    a[i + 13] = at.y
    a[i + 14] = at.z
    a[i + 16] = c[0] * Batch.light
    a[i + 17] = c[1] * Batch.light
    a[i + 18] = c[2] * Batch.light
    a[i + 19] = m
    this.used = i + 20
  }

  limb(a: V, end: V, w: number, d: number, right: V, c: RGB, m = 0) {
    const y = add(end, a, -1)
    const axis = unit(y)
    const z = unit(cross(right, axis))
    this.push(mul(cross(axis, z), w), y, mul(z, d), add(a, y, .5), c, m)
  }
}

export function parts(gl: WebGL2RenderingContext) {
  const box = new Batch(gl, unitBox(), 4096)
  const rod = new Batch(gl, tube(), 3072)
  const taper = new Batch(gl, profile([[-.5, 0], [-.5, 1], [.5, .68], [.5, 0]]), 4096)
  const oval = new Batch(gl, profile([[-.5, 0], [-.4, .68], [-.16, 1], [.21, .98], [.43, .63], [.5, 0]]), 2560)
  const bevel = new Batch(gl, profile([[-.5, 0], [-.5, 1], [.5, 1], [.5, 0]], .73), 2560)
  const plane = new Quads()
  plane.quad(v(-.5, -.5, 0), v(.5, -.5, 0), v(.5, .5, 0), v(-.5, .5, 0), Z, ink)
  const soft = new Batch(gl, plane, 512)
  const card = new Batch(gl, plane, 1024)
  const solid = [box, bevel, rod, taper, oval, card]
  return {
    box, bevel, rod, taper, oval, soft, card,
    clear: () => { for (const b of solid) b.clear() },
    draw: () => { for (const b of solid) b.draw() },
    dispose: () => {
      soft.dispose()
      for (const b of solid) b.dispose()
    },
  }
}
export type Parts = ReturnType<typeof parts>
