// A single picture, including him. Shadows first, then the corners and the print.
import { dot, FLOATS, mul, smooth, sub, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Eye, Look, Painter, Shot, State, Style, World } from '../types'
import { lastSaid } from '../ride/moments'
import { planes, shotOf, viewOf, type View } from './eye'
import { bindTexture, type GL, type Pass } from './gpu'
import { kit, mapped, TINY, type Kit, type Programs } from './kit'
import { weather } from './light'
import { ROWS } from './old'
import { easing } from './pace'
import { shadows, TEXELS } from './shadows'
import type { Counted } from './still'
import { grows, middle } from './tufts'

/** What it cost to draw the last picture: our own time in it, and how far the painter has had to go down with its quality. */
export interface Cost extends Counted {
  ms: number
  level: number
  /** The triangles by what they were drawn for. The wide shadow and the cover of the grass are kept for some metres: a picture without them is cheaper. */
  parts: Record<string, number>
}

/** Turns the world back to where he sits still in it, so that the pattern on what he drives stays put. */
function heldBy({ ride }: State): Float32Array {
  const [sy, cy] = [Math.sin(ride.yaw), Math.cos(ride.yaw)]
  const x: V3 = [cy, 0, -sy], z: V3 = [sy, 0, cy], { at } = ride
  return new Float32Array([x[0], 0, z[0], 0, x[1], 1, z[1], 0, x[2], 0, z[2], 0, -dot(x, at), -at[1], -dot(z, at), 1])
}

export function painter(canvas: HTMLCanvasElement): Painter & {
  /** Everything that takes a while, bit by bit: painting the strokes, sending the map. Without it the first picture does it all at once. */
  warm(w: World, style?: Style): Generator<void>
  cost: Cost
} {
  const cost: Cost = { triangles: 0, calls: 0, ms: 0, level: 0, parts: {} }
  let told = 0
  /** All that has been drawn since the last time was for this. */
  const was = (what: string) => {
    if (cost.triangles > told) cost.parts[what] = (cost.parts[what] ?? 0) + cost.triangles - told
    told = cost.triangles
  }
  const maybe = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!maybe) return { draw: () => null, dispose() {}, *warm() {}, cost }
  const gl: GL = maybe
  const pace = easing()
  let all: Kit | null = null
  // When the graphics card has forgotten everything, the next picture makes it anew.
  const lost = (e: Event) => e.preventDefault()
  const back = () => { all = null }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', back)

  const ready = (w: World): Kit => {
    all ??= kit(gl, pace)
    if (all.map?.w !== w) {
      all.map?.dispose()
      all.map = mapped(gl, w)
      all.shadowed = null
      all.cover.forget()
    }
    return all
  }

  /** All that stands still, for one matrix; and crowds, if they are wanted. `what` it is for, `near` less than 1 draws more of it plain. */
  function standing(what: string, k: Kit, set: { still: Pass; copy: Pass; land?: Pass }, vp: Float32Array, eye: V3, near: number, crowds: boolean, dress: (p: Pass) => void) {
    const map = k.map!
    const see = planes(vp)
    const begin = (p: Pass) => {
      p.use()
      gl.uniformMatrix4fv(p.at('vp'), false, vp)
      dress(p)
    }
    begin(set.still)
    map.blocks.draw(set.still, see, eye, near, cost)
    begin(set.copy)
    const frames = (tex: WebGLTexture | null) => {
      bindTexture(gl, 9, tex)
      gl.uniform1i(set.copy.at('frames'), 9)
    }
    for (const c of [map.copies, map.loose]) {
      frames(c.frames())
      c.draw(set.copy, see, eye, near, cost, Infinity, pace.use('foliage', 1))
    }
    if (crowds) map.crowds.draw(set.copy, see, eye, near, cost, frames)
    was(what)
    if (!set.land) return
    begin(set.land)
    if (set === k.flat) map.ground.bind(set.land, 4)
    map.ground.draw(see, eye, cost)
    was(`${what}: land`)
  }

  function scene(k: Kit, set: Programs, s: State, view: View, live: Sink, hero: number, screen: Kit['screen'],
    width: number, height: number, samples: number, meadow: boolean) {
    const { ground } = k.map!
    const dress = (p: Pass) => {
      k.wind.bind(p)
      ground.bind(p, 4)
      gl.uniform1i(p.at('blockers'), 11)
      gl.uniform1i(p.at('returnLight'), 12)
      gl.uniform4f(p.at('covered'), ...k.cover.at)
      gl.uniform1i(p.at('marks'), 0)
      gl.uniform1i(p.at('nearShade'), 1)
      gl.uniform1i(p.at('wideShade'), 2)
      gl.uniform1i(p.at('liveShade'), 3)
    }
    const begin = (p: Pass) => {
      p.use()
      gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      dress(p)
    }
    screen.begin(width, height, samples)
    // Everyone in the scene shares these. Slot 11 reads the very same depth without a comparison.
    bindTexture(gl, 0, k.tiles(), gl.TEXTURE_2D_ARRAY)
    bindTexture(gl, 1, k.sharp.depth)
    bindTexture(gl, 2, k.wide.depth)
    bindTexture(gl, 3, k.moving.depth)
    gl.bindSampler(11, k.plain)
    bindTexture(gl, 11, k.sharp.depth)
    bindTexture(gl, 12, k.cover.color)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (hero > 0) {
      begin(set.live)
      k.live.seen(planes(view.vp), view.at, TINY.seen, cost)
      was('what moves')
    }
    standing('what stands', k, set, view.vp, view.at, 1, true, dress)
    begin(set.water)
    gl.uniform1f(set.water.at('ends'), k.map!.w.map.ends ? k.map!.w.map.half : 0)
    const splash = lastSaid(s, 'splash')
    if (splash && s.tick - splash.tick < 120) {
      const { at, power, tick } = splash
      gl.uniform4f(set.water.at('splash'), at[0], at[2], (s.tick - tick) / 60, 0.4 + 0.6 * power)
    } else gl.uniform4f(set.water.at('splash'), 0, 0, 0, 0)
    ground.flood(cost)
    begin(set.sky)
    gl.uniformMatrix3fv(set.sky.at('rays'), false, rays(view))
    gl.depthFunc(gl.LEQUAL)
    gl.bindVertexArray(null)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.depthFunc(gl.LESS)
    if (set.grass && meadow) {
      begin(set.grass)
      bindTexture(gl, 9, k.cover.depth)
      gl.uniform1i(set.grass.at('cover'), 9)
      k.grass.draw(set.grass, view, cost, pace.level())
    }
    if (set.grass && screen === k.screen && pace.use('dust', 0) && s.night !== 1) {
      begin(k.dust)
      gl.bindVertexArray(null)
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
      gl.depthMask(false)
      gl.drawArrays(gl.POINTS, 0, 12 * 8 * 12)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      cost.calls++
    }
    was('grass and water')
    const corners = live.n / FLOATS
    if (corners > hero) {
      begin(set.him)
      gl.uniformMatrix4fv(set.him.at('held'), false, heldBy(s))
      // Paint a translucent echo where something hides him. His visible side paints over it.
      gl.enable(gl.BLEND)
      gl.blendColor(0, 0, 0, 0.42)
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
      gl.depthFunc(gl.GREATER)
      gl.depthMask(false)
      gl.uniform1i(set.him.at('first'), hero)
      gl.uniform1i(set.him.at('behind'), 1)
      k.live.draw(hero, corners)
      gl.depthMask(true)
      gl.depthFunc(gl.LESS)
      gl.disable(gl.BLEND)
      gl.uniform1i(set.him.at('behind'), 0)
      const span = Math.hypot(view.at[0] - s.ride.at[0], view.at[1] - s.ride.at[1], view.at[2] - s.ride.at[2])
      const coats = pace.use('fur', 0) && span < 9 && height > 500 && s.ride.kind === 'wheel' ? span < 5 ? 7 : 3 : 0
      gl.uniform1f(set.him.at('layers'), coats)
      k.live.draw(hero, corners, coats)
      cost.triangles += (2 + coats) * (corners - hero) / 3
      cost.calls += 2
      was('he')
    }
    gl.bindSampler(11, null)
    screen.settle()
  }
  const rays = ({ right, up, ahead, wide, high }: View) => [...mul(right, wide), ...mul(up, high), ...ahead]

  function finish(k: Kit, set: Programs, view: View, s: State, screen: Kit['screen'], straight: boolean, old: boolean,
    x = 0, y = 0) {
    const { w, h } = screen
    const main = screen === k.screen && !old
    const ao = main && pace.use('ao', 1)
    const dof = main && pace.use('dof', 1) && h > 280
    const glare = main && pace.use('glow', 1)
    const shafts = main && pace.use('shafts', 0)
    // When he leaves the frame, pull focus to the subject of the shot.
    const p = sub(s.ride.at, view.at)
    const z = dot(p, view.ahead) + view.ahead[1] * 1.65
    const across = Math.abs(dot(p, view.right) + view.right[1] * 1.65) / Math.max(0.01, view.wide)
    const up = Math.abs(dot(p, view.up) + view.up[1] * 1.65) / Math.max(0.01, view.high)
    const away = smooth((Math.max(across, up) / Math.max(0.01, z) - 0.85) / 0.35)
    const focus = Math.max(2, z + (Math.max(9, view.distance) - z) * away)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    const prepare = (p: Pass) => {
      p.use()
      bindTexture(gl, 1, screen.color)
      bindTexture(gl, 2, screen.depth)
      gl.uniform1i(p.at('layer'), 1)
      gl.uniform1i(p.at('depth'), 2)
      gl.uniform1f(p.at('focus'), focus)
      gl.uniform2f(p.at('size'), w, h)
      gl.uniformMatrix3fv(p.at('rays'), false, rays(view))
    }
    if (ao) {
      k.corners.begin(Math.ceil(w / 2), Math.ceil(h / 2))
      prepare(k.ao)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    if (dof) {
      k.soft.begin(Math.ceil(w / 2), Math.ceil(h / 2))
      prepare(k.blur)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    if (glare || shafts) {
      k.scatter.begin(Math.ceil(w / 4), Math.ceil(h / 4))
      prepare(k.scatterLight)
      bindTexture(gl, 4, k.sharp.depth)
      gl.uniform1i(k.scatterLight.at('nearShade'), 4)
      gl.uniform1i(k.scatterLight.at('shafts'), +shafts)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      bindTexture(gl, 4, k.scatter.color)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
    if (straight) gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    else k.done.begin(w, h)
    gl.viewport(x, y, w, h)
    prepare(set.print)
    bindTexture(gl, 3, ao ? k.corners.color : screen.color)
    gl.uniform1i(set.print.at('corners'), 3)
    gl.uniform1i(set.print.at('ao'), +ao)
    bindTexture(gl, 4, dof ? k.soft.color : screen.color)
    bindTexture(gl, 5, glare || shafts ? k.scatter.color : screen.color)
    gl.uniform1i(set.print.at('soft'), 4)
    gl.uniform1i(set.print.at('scatter'), 5)
    gl.uniform1i(set.print.at('dof'), +dof)
    gl.uniform1i(set.print.at('glare'), +glare)
    gl.uniform1i(set.print.at('shafts'), +shafts)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const lens = () => [pace.level(), +pace.use('soft', 0), +pace.use('bounce', 1), +pace.use('detail')]
  function draw(w: World, s: State, eye: Eye, live: Sink, hero: number, look: Look): Shot | null {
    if (gl.isContextLost() || !canvas.width || !canvas.height) return null
    const begun = performance.now()
    const { samples, scale } = pace.now(begun)
    Object.assign(cost, { triangles: told = 0, calls: 0, level: pace.level(), parts: {} })
    const k = ready(w)
    const style = look.style ?? 'trash'
    const old = style === '1985'
    const set = k.style(style)
    // How many pixels of the canvas one of the picture covers.
    const pixel = old ? Math.max(2, Math.round(canvas.height / ROWS)) : canvas.width <= 700 ? 1 : 1 / scale
    const width = Math.ceil(canvas.width / pixel), height = Math.ceil(canvas.height / pixel)
    const view = viewOf(eye, width / height)
    const sky = weather(w, eye.at, look, s.night)
    k.tiles()
    k.map!.ground.finish()
    k.map!.loose.follow(s, eye.at)
    k.map!.crowds.follow(w, s, look.many)
    k.wind.follow(w, s, eye.at)
    k.live.fill(live, hero)
    const dark = shadows(gl, k, sky, view, s.ride.at, live, hero, cost)
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, TEXELS, (2 * view.high) / height, lens())
    dark.draw((what, vp, near, moving) => standing(what, k, k.flat, vp, eye.at, near, moving, k.wind.calm), was)
    const [x, z] = middle(eye.at, view.ahead)
    const meadow = !!set.grass && pace.use('grass') && grows(w.land, x, z)
    if (meadow || pace.use('bounce', 1) || !k.cover.known()) {
      k.cover.look(x, s.ride.at[1], z, pace.still, dark.wider, (vp) => {
        standing('cover of the grass', k, k.cover, vp, eye.at, 0.12, false, (p) => {
          k.wind.calm(p)
          k.map!.ground.bind(p, 4)
        })
      })
    }
    scene(k, set, s, view, live, hero, k.screen, width, height, samples, meadow)
    const straight = !old && pixel === 1
    finish(k, set, view, s, k.screen, straight, old)
    if (set.colours && set.tube) {
      k.few.begin(width, height)
      set.colours.use()
      bindTexture(gl, 1, k.done.color)
      gl.uniform1i(set.colours.at('layer'), 1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      set.tube.use()
      bindTexture(gl, 1, k.few.color)
      gl.uniform1i(set.tube.at('layer'), 1)
      gl.uniform1f(set.tube.at('pixel'), pixel)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    } else if (!straight) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, k.done.frame)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
      gl.blitFramebuffer(0, 0, width, height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.LINEAR)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    const css = canvas.clientWidth || canvas.width
    if (look.inset) mirror(k, set, w, s, look, sky, live, hero, dark, canvas.width / css)
    cost.ms = performance.now() - begun
    return shotOf(eye, view, css, canvas.clientHeight || canvas.height)
  }

  /** A second, small picture over the first, the wrong way round as mirrors have it. It borrows the shadows. */
  function mirror(k: Kit, set: Programs, w: World, s: State, look: Look, sky: ReturnType<typeof weather>, live: Sink, hero: number,
    dark: ReturnType<typeof shadows>, dots: number) {
    const { eye, ...at } = look.inset!
    const [width, height] = [Math.max(8, Math.round(at.w * dots)), Math.max(8, Math.round(at.h * dots))]
    const view = viewOf(eye, width / height)
    for (let i = 0; i < 16; i += 4) view.vp[i]! *= -1
    view.right = mul(view.right, -1)
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, TEXELS, (2 * view.high) / height, lens())
    scene(k, set, s, view, live, hero, k.small, width, height, 4, false)
    finish(k, set, view, s, k.small, true, false,
      Math.round(at.x * dots), canvas.height - Math.round(at.y * dots) - height)
  }

  return {
    draw, cost,
    *warm(w, style = 'trash') {
      if (gl.isContextLost()) return
      const k = ready(w)
      k.style(style)
      yield* k.load()
      yield* k.map!.load()
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', back)
      if (!gl.isContextLost()) all?.dispose()
      all = null
    },
  }
}
