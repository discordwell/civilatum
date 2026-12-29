// Standalone turntable. Use the game's lighting, shadow map, depth ink and paper pass.
// The rider stays screen-left at real scale while the eye orbits the sample.
import { atIn, dot, FLOATS, hex, Sink, stamp, sub, turned, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { program } from '../../deadwatch/looks/gl'
import { fullscreen, ink, surface, vertex } from './light'
import { mouse } from '../mouse'
import { cheese } from '../cheese'
import { create } from '../engine'

function ortho({ x, y, z, o }: Frame, w: number, h: number, depth: number) {
  const a = 2 / w, b = 2 / h, c = -2 / depth
  return new Float32Array([
    x[0] * a, y[0] * b, z[0] * c, 0,
    x[1] * a, y[1] * b, z[1] * c, 0,
    x[2] * a, y[2] * b, z[2] * c, 0,
    -dot(o, x) * a, -dot(o, y) * b, -dot(o, z) * c, 1,
  ])
}

function target(gl: WebGL2RenderingContext, shadow = false) {
  const fb = gl.createFramebuffer()
  const depth = gl.createTexture()
  const color = shadow ? null : gl.createTexture()
  let w = 0, h = 0
  return {
    depth, color,
    begin(width: number, height: number) {
      gl.viewport(0, 0, width, height)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      if (w === width && h === height) return
      w = width
      h = height
      const t = gl.TEXTURE_2D
      for (const tex of [depth, color]) if (tex) {
        gl.bindTexture(t, tex)
        gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        const filter = shadow || tex === color ? gl.LINEAR : gl.NEAREST
        gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, filter)
        gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter)
        if (tex === depth) {
          gl.texImage2D(t, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, t, tex, 0)
          if (shadow) gl.texParameteri(t, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
        } else {
          gl.texImage2D(t, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, tex, 0)
        }
      }
      if (shadow) {
        gl.drawBuffers([gl.NONE])
        gl.readBuffer(gl.NONE)
      }
    },
    dispose() {
      gl.deleteFramebuffer(fb)
      gl.deleteTexture(depth)
      gl.deleteTexture(color)
    },
  }
}

export function bounds(m: Sink, axis: V3, from = 0) {
  let lo = Infinity, hi = -Infinity
  const d = m.data
  for (let i = from; i < m.n; i += FLOATS) {
    const v = d[i] * axis[0] + d[i + 1] * axis[1] + d[i + 2] * axis[2]
    lo = Math.min(lo, v)
    hi = Math.max(hi, v)
  }
  return [lo, hi]
}

function tiles(s: Sink, size: number, floor: number) {
  const colours = [hex(0x91cfd7), hex(0x85c5d0)]
  for (let i = -14; i < 14; i++) for (let j = -14; j < 14; j++) {
    const p = (x: number, z: number): V3 => [(i + x) * size, floor - 0.006, (j + z) * size]
    s.quad(p(0, 0), p(0, 1), p(1, 1), p(1, 0), [0, 1, 0], colours[(i + j) & 1], 0)
  }
}

export function studio(canvas: HTMLCanvasElement, _clear = false) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })!
  const shade = target(gl, true), screen = target(gl)
  const p = program(gl, vertex, surface), shadow = program(gl, vertex, 'void main(){}')
  const post = program(gl, fullscreen, ink)
  const vao = gl.createVertexArray(), buffer = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, FLOATS * 4, i * 12)
  }
  const bind = (tex: WebGLTexture | null, id: number) => {
    gl.activeTexture(gl.TEXTURE0 + id)
    gl.bindTexture(gl.TEXTURE_2D, tex)
  }
  const model = new Sink(), rider = new Sink(), scene = new Sink()
  cheese(rider, turned([0, 1.01, 0], 0, 0, 1.04))
  mouse(rider, turned([0, 2, 0], 0), create())
  return {
    model,
    draw(yaw: number, pitch: number, pixels: number, group: boolean, signs: { center: V3, node: HTMLElement }[],
      frame?: { center: V3; height: number; floor?: number; start?: number }) {
      if (gl.isContextLost()) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      const scale = Math.min(1.5, 2048 / w, 1360 / h)
      if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale)
      if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale)
      const { width, height } = canvas
      const base = turned([0, 0, 0], yaw)
      const view = turned(base.o, yaw, -pitch)
      const [left, right] = bounds(model, view.x)
      const [bottom, top] = bounds(model, view.y)
      const ground = frame?.floor ?? Math.min(0, bounds(model, base.y)[0])
      const span = right - left, high = top - bottom
      const gap = Math.max(0.55, Math.min(span, high) * 0.21)
      const foot = left - gap - 1.1
      const small = pixels && high * h / pixels < 4.9
      const lo = group || small ? bottom : Math.min(ground, bottom)
      const hi = group || small ? top : Math.max(ground + 4, top)
      const x0 = group ? left : foot - 1.8
      const fit = (group ? 1.09 : 1.22) * Math.max(hi - lo, (right - x0) * h / w)
      const size = frame?.height ?? (pixels ? high * h / pixels : fit)
      const crop = pixels && size * w / h < right - x0 + gap
      view.o = frame?.center ?? atIn(view, [(right + (crop ? left : x0)) / 2, (hi + lo) / 2, 0])
      for (const { center, node } of signs) {
        const pos = sub(center, view.o), k = h / size
        const x = w / 2 + k * dot(pos, view.x), y = h / 2 - k * dot(pos, view.y) + canvas.offsetTop
        const a = k * view.x[0] / 100, b = -k * view.y[0] / 100, d = k * view.y[1] / 100
        node.style.transform = 'matrix(' + [a, b, 0, d, x, y].join(',') + ')'
        node.hidden = view.z[2] <= 0
      }
      // At thumbnail scale the near plane can otherwise cut right through the floor.
      const reach = (size + (frame ? Math.abs(view.o[1] - ground) : 0)) / Math.sin(pitch)
      const depth = Math.max(64, span * 2, reach * 1.64)
      const light = turned(view.o, yaw - 0.82, -1)
      const sunSize = Math.max(11, span * 1.55, high * 1.8)
      const sun = ortho(light, sunSize, sunSize, Math.max(55, sunSize * 2))
      const aim = frame ? base.o : atIn(base, [group ? -120 : foot, ground, 0])
      scene.clear()
      tiles(scene, Math.max(1, Math.max(fit, size * w / h, reach) / 15), ground)
      const floor = scene.n / FLOATS + (frame?.start ?? 0)
      scene.room(model.n / FLOATS + rider.n / FLOATS)
      scene.data.set(model.data.subarray(0, model.n), scene.n)
      scene.n += model.n
      if (!group) stamp(scene, rider, turned(aim, yaw - 0.17))
      const n = scene.n / FLOATS
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, scene.data.subarray(0, scene.n), gl.STREAM_DRAW)
      gl.enable(gl.DEPTH_TEST)
      shade.begin(1024, 1024)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      shadow.use()
      gl.uniformMatrix4fv(shadow.at('vp'), false, sun)
      gl.drawArrays(gl.TRIANGLES, floor, n - floor)
      screen.begin(width, height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      p.use()
      bind(shade.depth, 0)
      gl.uniform1i(p.at('shade'), 0)
      gl.uniformMatrix4fv(p.at('vp'), false, ortho(view, size * w / h, size, depth))
      gl.uniformMatrix4fv(p.at('sun'), false, sun)
      gl.uniform3fv(p.at('eye'), view.z)
      gl.uniform3fv(p.at('key'), light.z)
      gl.uniform3fv(p.at('aim'), aim)
      gl.uniform1f(p.at('hero'), 0)
      gl.drawArrays(gl.TRIANGLES, 0, floor)
      gl.uniform1f(p.at('hero'), 1)
      gl.drawArrays(gl.TRIANGLES, floor, n - floor)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindVertexArray(null)
      gl.disable(gl.DEPTH_TEST)
      post.use()
      bind(screen.color, 0)
      bind(screen.depth, 1)
      gl.uniform1i(post.at('layer'), 0)
      gl.uniform1i(post.at('depth'), 1)
      gl.uniform2f(post.at('size'), width, height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      shade.dispose()
      screen.dispose()
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      for (const pass of [p, shadow, post]) gl.deleteProgram(pass.id)
    },
  }
}
