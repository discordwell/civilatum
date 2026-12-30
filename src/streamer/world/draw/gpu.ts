// What every pass needs from WebGL2: programs that compile side by side, pictures to draw into, and corners packed small.
import { FLOATS } from '../../deadwatch/ending/mesh'

export type GL = WebGL2RenderingContext

export interface Pass {
  use(): void
  at(name: string): WebGLUniformLocation | null
  dispose(): void
}

/** Nobody asks how the compiling went before the program is first used: asked for together, they compile together. */
export function pass(gl: GL, vert: string, frag: string, defines: readonly string[] = []): Pass {
  const id = gl.createProgram()!
  const head = `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nprecision highp sampler2DArray;\n${
    defines.map((d) => `#define ${d}\n`).join('')}`
  const parts = ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const).map(([type, src]) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, `${head}${type === gl.FRAGMENT_SHADER ? '#define FRAGMENT\n' : ''}${src}`)
    gl.compileShader(sh)
    gl.attachShader(id, sh)
    return sh
  })
  gl.linkProgram(id)
  const seen = new Map<string, WebGLUniformLocation | null>()
  let known = false
  return {
    use() {
      if (!known) {
        known = true
        if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost())
          throw new Error(`the painter (${defines.at(-1)}): ${[...parts.map((p) => gl.getShaderInfoLog(p)), gl.getProgramInfoLog(id)].join(' ').replace(/\s+/g, ' ')}`)
        for (const p of parts) gl.deleteShader(p)
        const block = gl.getUniformBlockIndex(id, 'Air')
        if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(id, block, 0)
      }
      gl.useProgram(id)
    },
    at(name) {
      if (!seen.has(name)) seen.set(name, gl.getUniformLocation(id, name))
      return seen.get(name)!
    },
    dispose: () => gl.deleteProgram(id),
  }
}

/** For work done bit by bit: says, asked often enough, when it has been at it for three milliseconds and ought to yield. */
export function breath(): () => boolean {
  let since = performance.now()
  return () => {
    const now = performance.now()
    if (now - since < 3) return false
    since = now
    return true
  }
}

/** Three corners that cover the whole picture. */
export const FULL = `
out vec2 uv;
void main(){
  vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=q;
  gl_Position=vec4(q*2.-1.,0.,1.);
}`

export interface Target {
  frame: WebGLFramebuffer | null
  color: WebGLTexture | null
  depth: WebGLTexture | null
  w: number
  h: number
  /** Draw into it from here on; `settle` when done, before anybody reads it. */
  begin(w: number, h: number, samples?: number): void
  settle(): void
  dispose(): void
}

/** A picture with its depth, both to be read afterwards. With `samples` its edges are smooth. A shadow is a depth one compares with. */
export function target(gl: GL, what: 'picture' | 'colour' | 'shadow' | 'cover'): Target {
  const plain = gl.createFramebuffer()
  const blind = what === 'shadow'
  // Square-root HDR in four bytes, with MSAA even without a float extension.
  const hdr = what === 'picture'
  const format = hdr ? gl.RGB10_A2 : gl.RGBA8
  const color = blind ? null : gl.createTexture()
  const depth = what === 'colour' ? null : gl.createTexture()
  let many: { fb: WebGLFramebuffer; color: WebGLRenderbuffer; depth: WebGLRenderbuffer } | null = null
  let had = 0
  const drop = () => {
    if (!many) return
    gl.deleteFramebuffer(many.fb)
    gl.deleteRenderbuffer(many.color)
    gl.deleteRenderbuffer(many.depth)
    many = null
  }
  const me: Target = {
    frame: plain, color, depth, w: 0, h: 0,
    begin(w, h, samples = 0) {
      const t = gl.TEXTURE_2D
      const fresh = me.w !== w || me.h !== h
      if (fresh) {
        me.w = w
        me.h = h
        gl.bindFramebuffer(gl.FRAMEBUFFER, plain)
        gl.activeTexture(gl.TEXTURE0)
        for (const tex of [depth, color]) if (tex) {
          gl.bindTexture(t, tex)
          gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          const filter = tex === color || what === 'shadow' ? gl.LINEAR : gl.NEAREST
          gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, filter)
          gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter)
          if (tex === depth) {
            gl.texImage2D(t, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, t, tex, 0)
            if (what === 'shadow') gl.texParameteri(t, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
          } else {
            const type = hdr ? gl.UNSIGNED_INT_2_10_10_10_REV : gl.UNSIGNED_BYTE
            gl.texImage2D(t, 0, format, w, h, 0, gl.RGBA, type, null)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, tex, 0)
          }
        }
        if (blind) {
          gl.drawBuffers([gl.NONE])
          gl.readBuffer(gl.NONE)
        }
      }
      if (samples !== had || (fresh && samples)) {
        drop()
        had = samples
        if (samples) {
          many = { fb: gl.createFramebuffer()!, color: gl.createRenderbuffer()!, depth: gl.createRenderbuffer()! }
          gl.bindFramebuffer(gl.FRAMEBUFFER, many.fb)
          for (const [rb, inner, spot] of [
            [many.color, format, gl.COLOR_ATTACHMENT0], [many.depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
          ] as const) {
            gl.bindRenderbuffer(gl.RENDERBUFFER, rb)
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, inner, w, h)
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, spot, gl.RENDERBUFFER, rb)
          }
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, many ? many.fb : plain)
      gl.viewport(0, 0, w, h)
    },
    settle() {
      if (!many) return
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.fb)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain)
      const { w, h } = me
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | (depth ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.fb)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
    },
    dispose() {
      drop()
      gl.deleteFramebuffer(plain)
      gl.deleteTexture(color)
      gl.deleteTexture(depth)
    },
  }
  return me
}

export const bindTexture = (gl: GL, slot: number, tex: WebGLTexture | null, kind: number = gl.TEXTURE_2D): void => {
  gl.activeTexture(gl.TEXTURE0 + slot)
  gl.bindTexture(kind, tex)
}

/** Numbers as a picture, one texel for each point of a grid. */
export function grid(gl: GL, format: 'r32f' | 'rgba16f' | 'r8' | 'rg8' | 'rgba8' | 'rgba32f', w: number, h: number, data: Float32Array | Uint8Array, soft = false): WebGLTexture {
  const tex = gl.createTexture()!
  const t = gl.TEXTURE_2D
  const [inner, outer, type] = {
    r32f: [gl.R32F, gl.RED, gl.FLOAT], rgba16f: [gl.RGBA16F, gl.RGBA, gl.FLOAT],
    r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT],
  }[format]
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(t, tex)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(t, 0, inner!, w, h, 0, outer!, type!, data)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
  const filter = soft ? gl.LINEAR : gl.NEAREST
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter)
  gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return tex
}

/** Bytes to a packed corner: place 12, normal 4, paint 3 and stuff 1, distances on a box face 4. */
export const PACKED = 24

/** A Sink's corners in half the room. The cheese keeps in its paint where on the cheese one is, from -1 to 1. */
export function pack(data: Float32Array, floats: number): Uint8Array {
  const corners = floats / FLOATS
  const out = new ArrayBuffer(corners * PACKED)
  const f = new Float32Array(out), b = new Int8Array(out), u = new Uint8Array(out)
  const byte = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0)
  for (let i = 0, p = 0, q = 0; i < corners; i++, p += FLOATS, q += PACKED) {
    const w = q >> 2
    f[w] = data[p]!
    f[w + 1] = data[p + 1]!
    f[w + 2] = data[p + 2]!
    b[q + 12] = Math.round(data[p + 3]! * 127)
    b[q + 13] = Math.round(data[p + 4]! * 127)
    b[q + 14] = Math.round(data[p + 5]! * 127)
    const stuff = data[p + 9]!
    const turn = stuff % 20 === 2 && stuff < 20
    for (let k = 0; k < 3; k++) {
      const c = data[p + 6 + k]!
      u[q + 16 + k] = byte(turn ? (c + 1) / 2 : c)
    }
    u[q + 19] = stuff
  }
  // Sink.quad puts a rectangle down as ABC ACD. Measure its sides once, so the shader can round
  // the last few millimetres of each, even on a box turned any which way.
  const short = new Int16Array(out)
  const same = (i: number, j: number) =>
    data[i] === data[j] && data[i + 1] === data[j + 1] && data[i + 2] === data[j + 2]
  const t = FLOATS
  for (let i = 0; i <= corners - 6; i += 3) {
    const p = i * t
    if (!same(p, p + 3 * t) || !same(p + 2 * t, p + 4 * t) || !same(p + 3, p + 3 + t)) continue
    const edge = (j: number, a: number) => data[p + j * t + a]! - data[p + a]!
    const x = edge(1, 0), y = edge(1, 1), z = edge(1, 2)
    const r = edge(5, 0), s = edge(5, 1), v = edge(5, 2)
    if (Math.abs(edge(2, 0) - x - r) + Math.abs(edge(2, 1) - y - s) + Math.abs(edge(2, 2) - z - v) > 0.01) continue
    const w = Math.min(32767, Math.round(Math.sqrt(x*x + y*y + z*z) * 500))
    const h = Math.min(32767, Math.round(Math.sqrt(r*r + s*s + v*v) * 500))
    for (let j = 0; j < 6; j++) {
      const a = (i + j) * (PACKED / 2) + 10
      short[a] = j === 1 || j === 2 || j === 4 ? w : -w
      short[a + 1] = j === 2 || j >= 4 ? h : -h
    }
    i += 3
  }
  return u
}

/** The packed corners of the bound buffer as attributes 0 to 3. */
export function corners(gl: GL): void {
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, PACKED, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, PACKED, 12)
  gl.enableVertexAttribArray(3)
  gl.vertexAttribPointer(3, 2, gl.SHORT, false, PACKED, 20)
  gl.enableVertexAttribArray(2)
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, PACKED, 16)
}
