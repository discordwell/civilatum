import { FLOATS, Sink } from '../deadwatch/ending/mesh'
import { program } from '../deadwatch/looks/gl'
import { camera } from './camera'
import { COURSES } from './course'
import { accents, scenery } from './effects'
import { heap, warm } from './heap'
import { passed } from './heap/family'
import { fitPicture } from './heap/picture'
import { press } from './heap/tower'
import { tread } from './heap/tread'
import { ease } from './math'
import { fullscreen, ink } from './ink'
import { through } from './glitcheye'
import { glitched } from './glitches'
import { litter } from './litter'
import { rider } from './rider'
import { surface, veil, vertex } from './shaders'
import type { CourseId, Look, Shot, State } from './types'

// Puts a state on a canvas: a shadow map, the picture, and one pass that inks it.

function batch(gl: WebGL2RenderingContext) {
  const vao = gl.createVertexArray()
  const vbo = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, FLOATS * 4, i * 12)
  }
  let n = 0
  return {
    fill(m: Sink, still = false) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, m.n), still ? gl.STATIC_DRAW : gl.STREAM_DRAW)
      n = m.n / FLOATS
    },
    draw(first = 0, end = n) {
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES, first, end - first)
    },
    dispose() {
      gl.deleteBuffer(vbo)
      gl.deleteVertexArray(vao)
    },
  }
}

function target(gl: WebGL2RenderingContext, shadow: boolean) {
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

export function painter(canvas: HTMLCanvasElement) {
  warm()
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })!
  const p = program(gl, vertex, surface)
  const shadow = program(gl, vertex, 'void main(){}')
  const post = program(gl, fullscreen, ink)
  const thin = program(gl, vertex, veil)
  const scene = batch(gl)
  let world: { id: CourseId; heap: ReturnType<typeof heap> } | null = null
  const live = batch(gl)
  const over = batch(gl)
  const m = new Sink()
  m.room(42000 * 3)
  const rain = new Sink()
  const shade = target(gl, true)
  const screen = target(gl, false)
  const eye = camera()
  function bind(tex: WebGLTexture | null, id: number) {
    gl.activeTexture(gl.TEXTURE0 + id)
    gl.bindTexture(gl.TEXTURE_2D, tex)
  }
  return {
    /** Draws it, and says what the eye saw: null when there is nothing to draw on. */
    draw(s: State, look: Look = {}): Shot | null {
      if (gl.isContextLost()) return null
      if (world?.id !== s.course) {
        world = { id: s.course, heap: heap(COURSES[s.course]) }
        scene.fill(world.heap.mesh, true)
      }
      const { width, height } = canvas
      const whole = eye(s, width, height, look)
      fitPicture(whole, s, width / height, look)
      const shot = through(s, whole, width / height, look)
      const test = s.course === 'test'
      m.clear()
      rain.clear()
      world.heap.live(m, rain, s, look, shot)
      litter(m, s, shot)
      if (!test) scenery(m, s)
      const hero = m.n / FLOATS
      if (!glitched(m, s)) rider(m, s)
      if (!test) accents(m, s)
      if (s.course === 'full' && s.x > 255 && !s.fall && !s.air) {
        const lift = ease((s.x - 255.35) / 0.63) * 0.37 * (1 - press(s, look))
        for (let i = hero * FLOATS + 1; i < m.n; i += FLOATS) m.data[i] += lift
      }
      live.fill(m)
      const runs = world.heap.seen(shot)
      const still = () => { for (const [from, to] of runs) scene.draw(from, to) }
      gl.enable(gl.DEPTH_TEST)
      shade.begin(2048, 2048)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      shadow.use()
      gl.uniformMatrix4fv(shadow.at('vp'), false, shot.sun)
      if (!test) {
        still()
        live.draw()
      }
      screen.begin(width, height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      p.use()
      bind(shade.depth, 0)
      gl.uniform1i(p.at('shade'), 0)
      gl.uniformMatrix4fv(p.at('vp'), false, shot.vp)
      gl.uniformMatrix4fv(p.at('sun'), false, shot.sun)
      gl.uniform3fv(p.at('eye'), shot.eye)
      gl.uniform3fv(p.at('key'), shot.key)
      gl.uniform3fv(p.at('aim'), shot.aim)
      gl.uniform4fv(p.at('foot'), tread(s))
      gl.uniform1f(p.at('passed'), passed(s, shot))
      gl.uniform1f(p.at('size'), shot.size)
      gl.uniform1f(p.at('time'), s.tick / 60)
      gl.uniform1f(p.at('test'), +test)
      gl.uniform1f(p.at('scroll'), shot.where)
      gl.uniform1f(p.at('hero'), 0)
      still()
      live.draw(0, hero)
      gl.uniform1f(p.at('hero'), 1)
      live.draw(hero)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindVertexArray(null)
      gl.disable(gl.DEPTH_TEST)
      post.use()
      bind(screen.color, 0)
      bind(screen.depth, 1)
      gl.uniform1i(post.at('layer'), 0)
      gl.uniform1i(post.at('depth'), 1)
      gl.uniform2f(post.at('size'), width, height)
      gl.uniform1f(post.at('deep'), shot.deep)
      gl.uniform1f(post.at('inside'), shot.inside)
      gl.uniform1f(post.at('night'), shot.night)
      gl.uniform1f(post.at('roll'), shot.roll)
      gl.uniform3fv(post.at('hub'), shot.hub)
      gl.uniform1f(post.at('scroll'), shot.where)
      gl.uniform1f(post.at('test'), +test)
      gl.uniform1f(post.at('altitude'), shot.view.o[1])
      const v = shot.vp
      // The sky is turned back by itself when the picture is upside down.
      const way = Math.cos(shot.roll)
      gl.uniform4f(post.at('floorPlane'), v[12] * way, (v[13] - v[5] * 7.23) * way, shot.size, shot.eye[1])
      gl.uniform2f(post.at('miss'), (v[0] * 22.9 + v[8] * 8.6) * way, (v[1] * 22.9 + v[9] * 8.6) * way)
      gl.uniform1f(post.at('time'), s.tick / 60)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (rain.n) {
        over.fill(rain)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        thin.use()
        gl.uniformMatrix4fv(thin.at('vp'), false, shot.vp)
        over.draw()
        gl.disable(gl.BLEND)
      }
      return shot
    },
    dispose() {
      for (const pass of [p, shadow, post, thin]) gl.deleteProgram(pass.id)
      for (const buffer of [scene, live, over, shade, screen]) buffer.dispose()
    },
  }
}
