// The small WebGL2 kit both looks draw with: matrices, programs, meshes built from boxes, and one instanced batch for
// everything that moves (a limb, a gun's part, a spark is a unit box stretched between two points). No library.
import type { Eye } from '../look'
import type { Point3 } from '../map'

export type Mat4 = Float32Array

export function perspective(fovY: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovY / 2)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) / (near - far)
  m[11] = -1
  m[14] = (2 * far * near) / (near - far)
  return m
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const m = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let v = 0
      for (let k = 0; k < 4; k++) v += a[k * 4 + r]! * b[c * 4 + k]!
      m[c * 4 + r] = v
    }
  return m
}

/** World to the eye's own space: x right, y up, looking down -z. */
export function viewOf(eye: Eye): Mat4 {
  const cy = Math.cos(eye.yaw)
  const sy = Math.sin(eye.yaw)
  const cp = Math.cos(eye.pitch)
  const sp = Math.sin(eye.pitch)
  // The eye's axes in the world.
  let r: [number, number, number] = [cy, 0, sy]
  let u: [number, number, number] = [-sy * sp, cp, cy * sp]
  const b: [number, number, number] = [-sy * cp, -sp, cy * cp]
  if (eye.roll !== 0) {
    const c = Math.cos(eye.roll)
    const s = Math.sin(eye.roll)
    const r0 = r
    r = [r0[0] * c + u[0] * s, r0[1] * c + u[1] * s, r0[2] * c + u[2] * s]
    u = [u[0] * c - r0[0] * s, u[1] * c - r0[1] * s, u[2] * c - r0[2] * s]
  }
  const dot = (a: [number, number, number]): number => -(a[0] * eye.x + a[1] * eye.y + a[2] * eye.z)
  return new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, dot(r), dot(u), dot(b), 1])
}

export interface Program {
  use(): void
  /** Uniform locations by name; null for one the compiler left out. */
  at(name: string): WebGLUniformLocation | null
  readonly id: WebGLProgram
}

export function program(gl: WebGL2RenderingContext, vert: string, frag: string): Program {
  const compile = (type: number, src: string): WebGLShader => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, `#version 300 es\nprecision highp float;\n${src}`)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`shader: ${gl.getShaderInfoLog(sh)}`)
    return sh
  }
  const id = gl.createProgram()!
  const v = compile(gl.VERTEX_SHADER, vert)
  const f = compile(gl.FRAGMENT_SHADER, frag)
  gl.attachShader(id, v)
  gl.attachShader(id, f)
  gl.linkProgram(id)
  if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`program: ${gl.getProgramInfoLog(id)}`)
  gl.deleteShader(v)
  gl.deleteShader(f)
  const seen = new Map<string, WebGLUniformLocation | null>()
  return {
    id,
    use: () => gl.useProgram(id),
    at(name) {
      if (!seen.has(name)) seen.set(name, gl.getUniformLocation(id, name))
      return seen.get(name)!
    },
  }
}

// ---- Still meshes: position 3, normal 3, tint 3, stuff 1 ----

export const STRIDE_FLOATS = 10

export interface Mesh {
  draw(): void
  dispose(): void
}

/** Collects quads for a mesh that never changes. Winding does not matter: nothing is culled by it. */
export class Quads {
  readonly verts: number[] = []

  /** A quad through four corners in order, with its normal, its tint (0 to 1 each) and a number for its stuff. */
  quad(a: Point3, b: Point3, c: Point3, d: Point3, n: Point3, tint: readonly [number, number, number], stuff = 0): void {
    for (const p of [a, b, c, a, c, d]) this.verts.push(p.x, p.y, p.z, n.x, n.y, n.z, tint[0], tint[1], tint[2], stuff)
  }

  /** The six sides of a box, `skip` leaving out those of the given normals ('+x', '-y' ...). */
  box(b: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }, tint: readonly [number, number, number], stuff = 0, skip = ''): void {
    const P = (x: number, y: number, z: number): Point3 => ({ x, y, z })
    const { x0, y0, z0, x1, y1, z1 } = b
    if (!skip.includes('+x')) this.quad(P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(1, 0, 0), tint, stuff)
    if (!skip.includes('-x')) this.quad(P(x0, y0, z1), P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(-1, 0, 0), tint, stuff)
    if (!skip.includes('+z')) this.quad(P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z1), P(x1, y1, z1), P(0, 0, 1), tint, stuff)
    if (!skip.includes('-z')) this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), P(0, 0, -1), tint, stuff)
    if (!skip.includes('+y')) this.quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), P(0, 1, 0), tint, stuff)
    if (!skip.includes('-y')) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x0, y0, z0), P(0, -1, 0), tint, stuff)
  }

  /** On the GPU, with attributes 0 position, 1 normal, 2 tint, 3 stuff. */
  mesh(gl: WebGL2RenderingContext): Mesh {
    const vao = gl.createVertexArray()!
    const buf = gl.createBuffer()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.verts), gl.STATIC_DRAW)
    const bytes = STRIDE_FLOATS * 4
    ;[[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([loc, size, off]) => {
      gl.enableVertexAttribArray(loc!)
      gl.vertexAttribPointer(loc!, size!, gl.FLOAT, false, bytes, off!)
    })
    gl.bindVertexArray(null)
    const n = this.verts.length / STRIDE_FLOATS
    return {
      draw() {
        gl.bindVertexArray(vao)
        gl.drawArrays(gl.TRIANGLES, 0, n)
      },
      dispose() {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(buf)
      },
    }
  }
}

// ---- What moves: unit shapes stretched into place, drawn in one instanced call ----

const INSTANCE_FLOATS = 20

/**
 * A batch of one unit shape (its mesh spans -0.5 to 0.5 each way), refilled every frame. Each instance is a matrix, a
 * tint and a number for its stuff: attributes 4 to 7 the matrix's columns, 8 the tint with the stuff in its w.
 */
export class Batch {
  private readonly data: Float32Array
  private readonly vao: WebGLVertexArrayObject
  private readonly buf: WebGLBuffer
  private readonly shape: WebGLBuffer
  private readonly verts: number
  count = 0

  constructor(
    private readonly gl: WebGL2RenderingContext,
    shape: Quads,
    private readonly most = 1024,
  ) {
    this.data = new Float32Array(most * INSTANCE_FLOATS)
    this.verts = shape.verts.length / STRIDE_FLOATS
    this.vao = gl.createVertexArray()!
    this.shape = gl.createBuffer()!
    this.buf = gl.createBuffer()!
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shape)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.verts), gl.STATIC_DRAW)
    const bytes = STRIDE_FLOATS * 4
    ;[[0, 3, 0], [1, 3, 12]].forEach(([loc, size, off]) => {
      gl.enableVertexAttribArray(loc!)
      gl.vertexAttribPointer(loc!, size!, gl.FLOAT, false, bytes, off!)
    })
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(4 + i)
      gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, INSTANCE_FLOATS * 4, i * 16)
      gl.vertexAttribDivisor(4 + i, 1)
    }
    gl.bindVertexArray(null)
  }

  clear(): void {
    this.count = 0
  }

  /** Adds the shape with its x, y and z axes laid along the three vectors, their lengths its size, its middle at c. */
  push(x: Point3, y: Point3, z: Point3, c: Point3, tint: readonly [number, number, number], stuff = 0): void {
    if (this.count >= this.most) return
    this.data.set([x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, c.x, c.y, c.z, 1, tint[0], tint[1], tint[2], stuff], this.count * INSTANCE_FLOATS)
    this.count++
  }

  /** A limb: the shape's y axis from a to b, `wide` across and `deep` through, its x axis kept toward `right`. */
  limb(a: Point3, b: Point3, wide: number, deep: number, right: Point3, tint: readonly [number, number, number], stuff = 0): void {
    const y = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
    const len = Math.hypot(y.x, y.y, y.z) || 1e-6
    const n = { x: y.x / len, y: y.y / len, z: y.z / len }
    // z across both, then x across those: square corners whatever `right` was.
    let zx = right.y * n.z - right.z * n.y
    let zy = right.z * n.x - right.x * n.z
    let zz = right.x * n.y - right.y * n.x
    const zl = Math.hypot(zx, zy, zz) || 1
    zx /= zl
    zy /= zl
    zz /= zl
    const xx = n.y * zz - n.z * zy
    const xy = n.z * zx - n.x * zz
    const xz = n.x * zy - n.y * zx
    this.push(
      { x: xx * wide, y: xy * wide, z: xz * wide },
      y,
      { x: zx * deep, y: zy * deep, z: zz * deep },
      { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 },
      tint,
      stuff,
    )
  }

  /** Sends what was added and draws it. */
  draw(): void {
    if (this.count === 0) return
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.count * INSTANCE_FLOATS)
    this.redraw()
  }

  /** Draws what the last draw() sent once more: a second pass, such as a shadow's. */
  redraw(): void {
    if (this.count === 0) return
    this.gl.bindVertexArray(this.vao)
    this.gl.drawArraysInstanced(this.gl.TRIANGLES, 0, this.verts, this.count)
  }

  dispose(): void {
    this.gl.deleteVertexArray(this.vao)
    this.gl.deleteBuffer(this.buf)
    this.gl.deleteBuffer(this.shape)
  }
}

/** A unit box, for a Batch. */
export function unitBox(): Quads {
  const q = new Quads()
  q.box({ x0: -0.5, y0: -0.5, z0: -0.5, x1: 0.5, y1: 0.5, z1: 0.5 }, [1, 1, 1])
  return q
}
