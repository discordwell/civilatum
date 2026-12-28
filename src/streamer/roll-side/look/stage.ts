// Draws a picture put together elsewhere: a shadow map from the sun, everything solid into a picture with many samples,
// then its dark corners, its soft distance and the print. Loses nothing it cannot make again: the view makes a new one.
import { multiply, perspective, program, type Mat4, type Program } from '../../deadwatch/looks/gl'
import { FLOATS, WORLD, cross, dot, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { PITS } from './wheel'
import {
  NOOK_FRAG,
  PRINT_FRAG,
  SCREEN_VERT,
  SHADE_FRAG,
  SHADE_VERT,
  SKY_FRAG,
  SOFT_FRAG,
  SOLID_FRAG,
  SOLID_VERT,
} from './shaders'

export interface Shot {
  eye: V3
  /** What it looks at, and the height of the picture there, in wheel radii. */
  at: V3
  tall: number
  roll: number
  time: number
  /** A shadow straight down from here: x, y, z and how wide. */
  blobs: readonly (readonly [number, number, number, number])[]
  flash: number
}
export interface Still {
  readonly corners: number
  readonly vao: WebGLVertexArrayObject
  dispose(): void
}
/** A mesh, and where it stands. */
export type Item = readonly [Still, Frame]

const lin = (h: number): RGB =>
  [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((x) => x ** 2.2) as unknown as RGB
const times = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]
export const SUN: V3 = unit([-0.5, 0.95, 0.62])
const SUN_TINT = times(lin(0xfff0d2), 2.35)
const SKY_LIGHT = times(lin(0xa9d4f5), 0.95)
const FLOOR_LIGHT = times(lin(0xe2b98e), 0.5)
const SKY_TOP = times(lin(0x3f9be6), 1.15)
const SKY_LOW = times(lin(0xd9f0f7), 1.2)
const FOG = times(lin(0xc4e4f2), 1.1)
const CLIP = [2, 140] as const
const SHADE_SIZE = 2048

const modelOf = (f: Frame): Mat4 => new Float32Array([...f.x, 0, ...f.y, 0, ...f.z, 0, ...f.o, 1])
function lookAt(eye: V3, at: V3, roll: number): Mat4 {
  const b = unit([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]])
  const r0 = unit(cross([Math.sin(roll), Math.cos(roll), 0], b))
  const u = cross(b, r0)
  return new Float32Array([
    r0[0],
    u[0],
    b[0],
    0,
    r0[1],
    u[1],
    b[1],
    0,
    r0[2],
    u[2],
    b[2],
    0,
    -dot(r0, eye),
    -dot(u, eye),
    -dot(b, eye),
    1,
  ])
}

export interface Stage {
  still(s: Sink): Still
  /** `world` never changes, and its shadow is kept; `items` are the same meshes somewhere else each time; `loose` is new. */
  draw(shot: Shot, world: Still, items: readonly Item[], loose: Sink): void
  /** Where a point of the last picture is on the screen: right and down, as shares of the box, and a unit's size as a share of its height. */
  spot(p: V3): { x: number; y: number; unit: number }
  dispose(): void
}

export function makeStage(canvas: HTMLCanvasElement): Stage | null {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const float =
    gl.getExtension('EXT_color_buffer_float') !== null || gl.getExtension('EXT_color_buffer_half_float') !== null
  const [tint, layout, type] = float ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]
  const solidP = program(gl, SOLID_VERT, SOLID_FRAG)
  const shadeP = program(gl, SHADE_VERT, SHADE_FRAG)
  const skyP = program(gl, SCREEN_VERT, SKY_FRAG)
  const nookP = program(gl, SCREEN_VERT, NOOK_FRAG)
  const softP = program(gl, SCREEN_VERT, SOFT_FRAG)
  const printP = program(gl, SCREEN_VERT, PRINT_FRAG)

  const vaoOf = (buf: WebGLBuffer, floats: number, parts: readonly number[]): WebGLVertexArrayObject => {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    let at = 0
    parts.forEach((n, i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, floats * 4, at * 4)
      at += n
    })
    gl.bindVertexArray(null)
    return vao
  }
  const screenBuf = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, screenBuf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const screen = vaoOf(screenBuf, 2, [2])
  const looseBuf = gl.createBuffer()!
  const looseVao = vaoOf(looseBuf, FLOATS, [3, 3, 3, 1])

  const texture = (w: number, h: number, inner: number, as: number, of: number, filter: number): WebGLTexture => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, as, of, null)
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, filter)
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
    return t
  }
  const target = (colour: WebGLTexture | null, depth: WebGLTexture | null): WebGLFramebuffer => {
    const f = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    if (colour) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0)
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0)
    return f
  }
  // The world's shadow is kept and copied; only what moves is drawn into the copy each time. It is made anew now and then,
  // because the tool that plays this page for us skips all drawing until it takes a picture.
  const shadow = (): [WebGLTexture, WebGLFramebuffer] => {
    const t = texture(SHADE_SIZE, SHADE_SIZE, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
    return [t, target(null, t)]
  }
  const [shade, shadeF] = shadow()
  const [kept, keptF] = shadow()
  let keptOf: Still | null = null
  let drawn = 0
  let seen: Mat4 = new Float32Array(16)
  let focal = 1

  // Everything as big as the picture, made again when that changes.
  let size: {
    w: number
    h: number
    free: () => void
    many: WebGLFramebuffer
    one: WebGLFramebuffer
    colour: WebGLTexture
    depth: WebGLTexture
    nook: [WebGLFramebuffer, WebGLTexture]
    soft: [WebGLFramebuffer, WebGLTexture][]
  } | null = null
  const sized = (w: number, h: number): NonNullable<typeof size> => {
    if (size && size.w === w && size.h === h) return size
    size?.free()
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number)
    const many = gl.createFramebuffer()!
    const [cb, db] = [gl.createRenderbuffer()!, gl.createRenderbuffer()!]
    gl.bindFramebuffer(gl.FRAMEBUFFER, many)
    gl.bindRenderbuffer(gl.RENDERBUFFER, cb)
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, tint, w, h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cb)
    gl.bindRenderbuffer(gl.RENDERBUFFER, db)
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db)
    const colour = texture(w, h, tint, layout, type, gl.LINEAR)
    const depth = texture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST)
    const one = target(colour, depth)
    const small = (k: number, inner: number, as: number, of: number): [WebGLFramebuffer, WebGLTexture] => {
      const t = texture(Math.ceil(w / k), Math.ceil(h / k), inner, as, of, gl.LINEAR)
      return [target(t, null), t]
    }
    const nook = small(2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE)
    const soft = [small(4, tint, layout, type), small(4, tint, layout, type)]
    const free = (): void => {
      for (const f of [many, one, nook[0], soft[0]![0], soft[1]![0]]) gl.deleteFramebuffer(f)
      for (const t of [colour, depth, nook[1], soft[0]![1], soft[1]![1]]) gl.deleteTexture(t)
      for (const b of [cb, db]) gl.deleteRenderbuffer(b)
    }
    return (size = { w, h, free, many, one, colour, depth, nook, soft })
  }

  // The sun's own view of the whole Heap.
  const [mid, half] = [[12.5, 7, -7] as V3, 23]
  const sunEye: V3 = [mid[0] + SUN[0] * 40, mid[1] + SUN[1] * 40, mid[2] + SUN[2] * 40]
  const flatP = new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -1 / 40, 0, 0, 0, -1, 1])
  const shadeVP = multiply(flatP, lookAt(sunEye, mid, 0))
  const HERE = modelOf(WORLD)
  let looseCorners = 0

  const solids = (p: Program, items: readonly Item[], withLoose = true): void => {
    for (const [mesh, f] of items) {
      gl.uniformMatrix4fv(p.at('model'), false, modelOf(f))
      gl.bindVertexArray(mesh.vao)
      gl.drawArrays(gl.TRIANGLES, 0, mesh.corners)
    }
    gl.uniformMatrix4fv(p.at('model'), false, HERE)
    gl.bindVertexArray(looseVao)
    if (withLoose && looseCorners) gl.drawArrays(gl.TRIANGLES, 0, looseCorners)
  }
  const bind = (p: Program, unitNo: number, name: string, t: WebGLTexture): void => {
    gl.activeTexture(gl.TEXTURE0 + unitNo)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.uniform1i(p.at(name), unitNo)
  }
  const cover = (f: WebGLFramebuffer | null, w: number, h: number): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.viewport(0, 0, w, h)
    gl.bindVertexArray(screen)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  return {
    still(s) {
      const buf = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, s.data.subarray(0, s.n), gl.STATIC_DRAW)
      const vao = vaoOf(buf, FLOATS, [3, 3, 3, 1])
      return { corners: s.n / FLOATS, vao, dispose: () => (gl.deleteBuffer(buf), gl.deleteVertexArray(vao)) }
    },
    draw(shot, world, items, loose) {
      if (gl.isContextLost()) return
      const [w, h] = [canvas.width, canvas.height]
      const z = sized(w, h)
      looseCorners = loose.n / FLOATS
      gl.bindBuffer(gl.ARRAY_BUFFER, looseBuf)
      gl.bufferData(gl.ARRAY_BUFFER, loose.data.subarray(0, loose.n), gl.STREAM_DRAW)
      const away = Math.hypot(shot.eye[0] - shot.at[0], shot.eye[1] - shot.at[1], shot.eye[2] - shot.at[2])
      const fov = 2 * Math.atan(shot.tall / 2 / away)
      const vp = multiply(perspective(fov, w / h, CLIP[0], CLIP[1]), lookAt(shot.eye, shot.at, shot.roll))
      seen = vp
      focal = 1 / Math.tan(fov / 2)

      gl.enable(gl.DEPTH_TEST)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      shadeP.use()
      gl.viewport(0, 0, SHADE_SIZE, SHADE_SIZE)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.6, 3)
      gl.uniformMatrix4fv(shadeP.at('vp'), false, shadeVP)
      if (keptOf !== world || drawn++ % 6 === 0) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, keptF)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        solids(shadeP, [[world, WORLD]], false)
        keptOf = world
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, keptF)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, shadeF)
      gl.blitFramebuffer(0, 0, SHADE_SIZE, SHADE_SIZE, 0, 0, SHADE_SIZE, SHADE_SIZE, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadeF)
      solids(shadeP, items)
      gl.disable(gl.POLYGON_OFFSET_FILL)

      gl.bindFramebuffer(gl.FRAMEBUFFER, z.many)
      gl.viewport(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.disable(gl.DEPTH_TEST)
      skyP.use()
      gl.uniform3fv(skyP.at('top'), SKY_TOP)
      gl.uniform3fv(skyP.at('low'), SKY_LOW)
      gl.uniform3fv(skyP.at('sunC'), SUN_TINT)
      gl.uniform2f(skyP.at('size'), w, h)
      gl.uniform1f(skyP.at('tilt'), (shot.at[1] - 8) * 0.012)
      gl.bindVertexArray(screen)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.DEPTH_TEST)

      solidP.use()
      gl.uniformMatrix4fv(solidP.at('vp'), false, vp)
      gl.uniformMatrix4fv(solidP.at('shadeM'), false, shadeVP)
      for (const [name, v] of [
        ['eye', shot.eye],
        ['sun', SUN],
        ['sunC', SUN_TINT],
        ['sky', SKY_LIGHT],
        ['floorC', FLOOR_LIGHT],
        ['fog', FOG],
      ] as const)
        gl.uniform3fv(solidP.at(name), v)
      gl.uniform1f(solidP.at('time'), shot.time)
      const blobs = new Float32Array(12)
      shot.blobs.slice(0, 3).forEach((b, i) => blobs.set(b, i * 4))
      gl.uniform4fv(solidP.at('blob[0]'), blobs)
      gl.uniform3fv(solidP.at('pits[0]'), PITS.flat())
      bind(solidP, 0, 'shade', shade)
      solids(solidP, [[world, WORLD], ...items])

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, z.many)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, z.one)
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST)
      gl.disable(gl.DEPTH_TEST)
      gl.depthMask(false)
      const lens = (p: Program): void => {
        gl.uniform2f(p.at('clip'), CLIP[0], CLIP[1])
        gl.uniform1f(p.at('focus'), away)
        // Everything up to the last shelf is sharp, wherever the mouse is; the Heap behind it is not.
        gl.uniform1f(p.at('deep'), Math.max(7, 13.4 + shot.at[2] * 0.7))
        gl.uniform2f(p.at('size'), w, h)
      }
      nookP.use()
      lens(nookP)
      gl.uniform1f(nookP.at('focal'), h / 2 / Math.tan(fov / 2))
      bind(nookP, 0, 'depth', z.depth)
      cover(z.nook[0], Math.ceil(w / 2), Math.ceil(h / 2))
      softP.use()
      lens(softP)
      bind(softP, 1, 'depth', z.depth)
      const [sw, sh] = [Math.ceil(w / 4), Math.ceil(h / 4)]
      for (const [i, from] of [z.colour, z.soft[0]![1]].entries()) {
        bind(softP, 0, 'from', from)
        gl.uniform1f(softP.at('first'), i === 0 ? 1 : 0)
        gl.uniform2f(softP.at('dir'), i === 0 ? 1 / sw : 0, i === 0 ? 0 : 1 / sh)
        cover(z.soft[i]![0], sw, sh)
      }
      printP.use()
      lens(printP)
      gl.uniform1f(printP.at('flash'), shot.flash)
      bind(printP, 0, 'sharp', z.colour)
      bind(printP, 1, 'depth', z.depth)
      bind(printP, 2, 'soft', z.soft[1]![1])
      bind(printP, 3, 'nook', z.nook[1])
      cover(null, w, h)
      gl.depthMask(true)
    },
    spot(p) {
      const on = (i: number): number => seen[i]! * p[0] + seen[i + 4]! * p[1] + seen[i + 8]! * p[2] + seen[i + 12]!
      const w = on(3)
      return { x: 0.5 + on(0) / w / 2, y: 0.5 - on(1) / w / 2, unit: focal / w / 2 }
    },
    dispose() {
      size?.free()
      for (const f of [shadeF, keptF]) gl.deleteFramebuffer(f)
      for (const t of [shade, kept]) gl.deleteTexture(t)
      for (const b of [screenBuf, looseBuf]) gl.deleteBuffer(b)
      for (const v of [screen, looseVao]) gl.deleteVertexArray(v)
      for (const p of [solidP, shadeP, skyP, nookP, softP, printP]) gl.deleteProgram(p.id)
    },
  }
}
