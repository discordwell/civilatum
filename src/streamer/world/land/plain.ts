import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { program, type Program } from '../../deadwatch/looks/gl'
import type { Copies, Eye, Look, Painter, Prop, RGB, Shot, State, World } from '../types'
import { boxSeen, lens, sunEye } from './lens'
import { air, copied, ground, sky, still, surface, water, wet } from './plainshaders'

// A plain painter: flat colours, one shadow, no ink. It serves until the job `draw` has its own, and then it goes.

const CHUNK = 32
const STRIDE = 15

/** `cost` is what the last picture took: its triangles, those of the shadow too, and the time of our own code. */
export function plain(canvas: HTMLCanvasElement): Painter & { cost(): { triangles: number; ms: number } } {
  // Not `antialias`: the software card of the workers draws nothing but black with it.
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })!
  const blind = 'void main(){}'
  const P = {
    still: program(gl, still, surface), copied: program(gl, copied, surface), ground: program(gl, ground, surface),
    stillShade: program(gl, still, blind), copiedShade: program(gl, copied, blind), groundShade: program(gl, ground, blind),
    water: program(gl, water, wet), sky: program(gl, air, sky),
  }
  const trash: (() => void)[] = []
  const buffer = () => {
    const b = gl.createBuffer()!
    trash.push(() => gl.deleteBuffer(b))
    return b
  }
  const texture = () => {
    const t = gl.createTexture()!
    trash.push(() => gl.deleteTexture(t))
    return t
  }
  function points(data: Float32Array, use = gl.STATIC_DRAW as number) {
    const vao = gl.createVertexArray()!
    const vbo = buffer()
    trash.push(() => gl.deleteVertexArray(vao))
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, data, use)
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, FLOATS * 4, i * 12)
    }
    return { vao, vbo, n: data.length / FLOATS }
  }
  /** Copies of it: where each one is comes from a list written anew for each picture. */
  function many(data: Float32Array) {
    const mesh = points(data)
    const list = buffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, list)
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(4 + i)
      gl.vertexAttribPointer(4 + i, 3, gl.FLOAT, false, STRIDE * 4, i * 12)
      gl.vertexAttribDivisor(4 + i, 1)
    }
    return { ...mesh, list }
  }

  const shade = texture()
  gl.bindTexture(gl.TEXTURE_2D, shade)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  const dark = gl.createFramebuffer()!
  trash.push(() => gl.deleteFramebuffer(dark))
  gl.bindFramebuffer(gl.FRAMEBUFFER, dark)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0)
  gl.drawBuffers([gl.NONE])
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  /** Everything that moves. */
  const live = points(new Float32Array(FLOATS), gl.STREAM_DRAW)

  type Mesh = ReturnType<typeof make>
  function make(draw: (s: Sink) => void) {
    const s = new Sink()
    draw(s)
    let r = 0
    for (let i = 0; i < s.n; i += FLOATS) r = Math.max(r, Math.hypot(s.data[i], s.data[i + 1], s.data[i + 2]))
    return { r, ...many(s.data.slice(0, s.n)) }
  }

  /** A world on the graphics card. */
  function load(w: World) {
    const { side, half, cell, y, floor, tint, road } = w.land
    const map = (inner: number, format: number, type: number, data: ArrayBufferView, filter: number) => {
      const t = texture()
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, side, side, 0, format, type, data)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      return t
    }
    const paint = new Uint8Array(side * side * 4)
    for (let i = 0; i < side * side; i++) for (let k = 0; k < 3; k++) paint[i * 4 + k] = Math.min(255, tint[i * 3 + k] * 255)
    const maps = [map(gl.R32F, gl.RED, gl.FLOAT, y, gl.NEAREST), map(gl.R16F, gl.RED, gl.FLOAT, road ?? new Float32Array(side * side).fill(24), gl.LINEAR),
      map(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paint, gl.NEAREST), map(gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, floor, gl.NEAREST)]
    const chunks: { i: number; j: number; low: [number, number, number]; high: [number, number, number] }[] = []
    for (let j = 0; j < side - 1; j += CHUNK) for (let i = 0; i < side - 1; i += CHUNK) {
      let [a, b] = [Infinity, -Infinity]
      for (let q = j; q <= Math.min(side - 1, j + CHUNK); q++) for (let p = i; p <= Math.min(side - 1, i + CHUNK); p++) {
        const v = y[q * side + p]
        if (v < a) a = v
        if (v > b) b = v
      }
      // Flat under the sea: nobody sees it.
      if (b < (w.map.sea ?? -Infinity) - 5) continue
      chunks.push({ i, j, low: [i * cell - half, a - 3, j * cell - half], high: [(i + CHUNK) * cell - half, b, (j + CHUNK) * cell - half] })
    }
    const vao = gl.createVertexArray()!
    const list = buffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, list)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.vertexAttribDivisor(0, 1)
    const wets: number[] = []
    const quad = (x0: number, z0: number, x1: number, z1: number, h: number) => wets.push(x0, h, z0, x0, h, z1, x1, h, z1, x0, h, z0, x1, h, z1, x1, h, z0)
    if (w.map.sea !== null) for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) quad(i * 200, j * 200, i * 200 + 200, j * 200 + 200, w.map.sea)
    for (const r of w.waters) {
      const [x0, z0, x1, z1] = r.box ?? [-half, -half, half, half]
      for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell)
        if (r.inside(x + cell / 2, z + cell / 2)) quad(x, z, x + cell, z + cell, r.y)
    }
    const pool = gl.createVertexArray()!
    gl.bindVertexArray(pool)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(wets), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    return { w, maps, chunks, ground: { vao, list }, water: { vao: pool, n: wets.length / 3 }, blocks: w.blocks.map((b) => ({ b, mesh: points(b.data) })),
      copies: w.copies.map((c) => ({ c, near: make(c.prop.draw), far: c.prop.far ? make(c.prop.far) : null })) }
  }
  let on: ReturnType<typeof load> | null = null
  /** Copies that move (Actor.copies), this picture's. */
  let moving: { c: Copies; near: Mesh; far: Mesh | null }[] = []
  const meshes = new Map<Prop, { near: Mesh; far: Mesh | null }>()
  function move(w: World, s: State): void {
    moving = []
    for (const a of w.actors) for (const { prop, at, n } of (s.cast[a.id] !== undefined && a.copies?.(s.cast[a.id])) || []) {
      if (!meshes.has(prop)) meshes.set(prop, { near: make(prop.draw), far: prop.far ? make(prop.far) : null })
      const all = new Float32Array(n * STRIDE).fill(1)
      for (let i = 0; i < n; i++) all.set(at.subarray(i * 12, i * 12 + 12), i * STRIDE)
      moving.push({ c: { prop, place: new Uint8Array(0), at: all, n }, ...meshes.get(prop)! })
    }
  }
  let spent = { triangles: 0, ms: 0 }
  const picked = new Float32Array(STRIDE * 20000)

  function pick(c: Copies, vp: Float32Array, at: readonly number[], from: number, to: number, r: number): number {
    let n = 0
    for (let i = 0; i < c.n && n < 20000; i++) {
      const k = i * STRIDE
      const [x, y, z] = [c.at[k], c.at[k + 1], c.at[k + 2]]
      const size = Math.hypot(c.at[k + 3], c.at[k + 4], c.at[k + 5]) * r
      const d = Math.hypot(x - at[0], y - at[1], z - at[2]) - size
      if (d < from || d >= to) continue
      if (!boxSeen(vp, [x - size, y - size, z - size], [x + size, y + size, z + size])) continue
      picked.set(c.at.subarray(k, k + STRIDE), n * STRIDE)
      n++
    }
    return n
  }

  function scene(vp: Float32Array, at: readonly number[], shadow: boolean, set: (p: Program) => void, heroFrom: number): void {
    const { chunks, ground, blocks, copies } = on!
    const use = (p: Program) => {
      p.use()
      set(p)
    }
    use(shadow ? P.groundShade : P.ground)
    gl.bindVertexArray(ground.vao)
    for (const [step, from, to] of [[1, 0, shadow ? 1e9 : 110], [2, 110, 260], [4, 260, 1e9]]) {
      const list: number[] = []
      for (const c of chunks) {
        const d = Math.hypot(Math.max(c.low[0] - at[0], 0, at[0] - c.high[0]), Math.max(c.low[2] - at[2], 0, at[2] - c.high[2]))
        if (d >= from && d < to && boxSeen(vp, c.low, c.high)) list.push(c.i, c.j, step)
      }
      if (!list.length) continue
      gl.bindBuffer(gl.ARRAY_BUFFER, ground.list)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STREAM_DRAW)
      const n = (CHUNK / step + 2) ** 2 * 2
      gl.drawArraysInstanced(gl.TRIANGLES, 0, n * 3, list.length / 3)
      spent.triangles += (n * list.length) / 3
    }
    use(shadow ? P.stillShade : P.still)
    const put = (mesh: { vao: WebGLVertexArrayObject; n: number }, first = 0, n = mesh.n) => {
      gl.bindVertexArray(mesh.vao)
      gl.drawArrays(gl.TRIANGLES, first, n - first)
      spent.triangles += (n - first) / 3
    }
    for (const { b, mesh } of blocks) {
      const d = Math.hypot(Math.max(b.low[0] - at[0], 0, at[0] - b.high[0]), Math.max(b.low[2] - at[2], 0, at[2] - b.high[2]))
      if (d < b.seen && boxSeen(vp, b.low, b.high)) put(mesh)
    }
    put(live, 0, heroFrom)
    if (!shadow) gl.uniform1f(P.still.at('hero'), 1)
    put(live, heroFrom)
    use(shadow ? P.copiedShade : P.copied)
    for (const { c, near, far } of [...copies, ...moving]) {
      const seen = c.prop.seen ?? Math.min(900, 60 + near.r * 70)
      const swap = far ? Math.min(seen, 20 + near.r * 14) : seen
      for (const [mesh, from, to] of [[near, -1e9, swap], [far, swap, seen]] as const) {
        if (!mesh || from >= to) continue
        const n = pick(c, vp, at, from, to, near.r)
        if (!n) continue
        gl.bindVertexArray(mesh.vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.list)
        gl.bufferData(gl.ARRAY_BUFFER, picked.subarray(0, n * STRIDE), gl.STREAM_DRAW)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.n, n)
        spent.triangles += (mesh.n / 3) * n
      }
    }
  }

  return {
    draw(w: World, s: State, eye: Eye, sink: Sink, hero: number, _look: Look): Shot | null {
      if (gl.isContextLost()) return null
      if (on?.w !== w) on = load(w)
      const began = performance.now()
      move(w, s)
      spent = { triangles: 0, ms: 0 }
      const { width, height } = canvas
      const shot = lens(eye, canvas.clientWidth || width, canvas.clientHeight || height)
      const air = w.map.weather
      const sunLong = Math.hypot(...air.sun)
      const key: RGB = [air.sun[0] / sunLong, air.sun[1] / sunLong, air.sun[2] / sunLong]
      live.n = sink.n / FLOATS
      gl.bindBuffer(gl.ARRAY_BUFFER, live.vbo)
      gl.bufferData(gl.ARRAY_BUFFER, sink.data.subarray(0, Math.max(FLOATS, sink.n)), gl.STREAM_DRAW)
      // The shadow lies round what one looks at.
      const near = Math.hypot(eye.aim[0] - eye.at[0], eye.aim[1] - eye.at[1], eye.aim[2] - eye.at[2])
      const half = near > 120 ? 330 : 62
      const u = Math.min(1, 42 / near)
      const focus = near > 120 ? eye.aim : [0, 1, 2].map((k) => eye.at[k] + (eye.aim[k] - eye.at[k]) * u) as unknown as RGB
      const sun = sunEye(focus, air.sun, half)
      gl.enable(gl.DEPTH_TEST)
      const size: [number, number] = [w.land.half, w.land.cell]
      for (const [i, t] of on.maps.entries()) {
        gl.activeTexture(gl.TEXTURE1 + i)
        gl.bindTexture(gl.TEXTURE_2D, t)
      }
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, dark)
      gl.viewport(0, 0, 2048, 2048)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      scene(sun, focus, true, (p) => {
        gl.uniformMatrix4fv(p.at('vp'), false, sun)
        gl.uniform1i(p.at('high'), 1)
        gl.uniform2f(p.at('grid'), ...size)
      }, hero)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT)
      gl.bindTexture(gl.TEXTURE_2D, shade)
      const seconds = s.tick / 60
      const set = (p: Program) => {
        gl.uniformMatrix4fv(p.at('vp'), false, shot.vp)
        gl.uniformMatrix4fv(p.at('sun'), false, sun)
        for (const [name, v] of Object.entries({ eye: eye.at, key, glow: air.glow, dark: air.shade, low: air.low, top: air.top }))
          gl.uniform3f(p.at(name), v[0], v[1], v[2])
        gl.uniform2f(p.at('haze'), air.haze[0] + (near > 900 ? 1e5 : 0), air.haze[1] + (near > 900 ? 2e5 : 0))
        gl.uniform2f(p.at('grid'), ...size)
        gl.uniform1f(p.at('time'), seconds)
        gl.uniform1f(p.at('hero'), 0)
        for (const [i, name] of ['shade', 'high', 'road', 'tints', 'floors'].entries()) gl.uniform1i(p.at(name), i)
      }
      scene(shot.vp, eye.at, false, set, hero)
      P.water.use()
      set(P.water)
      gl.bindVertexArray(on.water.vao)
      gl.drawArrays(gl.TRIANGLES, 0, on.water.n)
      gl.depthFunc(gl.LEQUAL)
      P.sky.use()
      set(P.sky)
      gl.uniformMatrix4fv(P.sky.at('back'), false, inverse(shot.vp))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.depthFunc(gl.LESS)
      gl.bindVertexArray(null)
      spent.ms = performance.now() - began
      return shot
    },
    cost: () => spent,
    dispose() {
      for (const p of Object.values(P)) gl.deleteProgram(p.id)
      for (const f of trash) f()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

function inverse(m: Float32Array): Float32Array {
  const a = Array.from({ length: 4 }, (_, r) => [m[r], m[r + 4], m[r + 8], m[r + 12], ...[0, 1, 2, 3].map((k) => +(k === r))])
  for (let c = 0; c < 4; c++) {
    let best = c
    for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[best][c])) best = r
    ;[a[c], a[best]] = [a[best], a[c]]
    const k = a[c][c]
    a[c] = a[c].map((v) => v / k)
    for (let r = 0; r < 4; r++) if (r !== c) {
      const f = a[r][c]
      a[r] = a[r].map((v, i) => v - f * a[c][i])
    }
  }
  return new Float32Array(16).map((_, i) => a[i % 4][4 + (i >> 2)])
}
