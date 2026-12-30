// Puts the world on a canvas: two shadow maps, everything that stands and moves, he in a picture of his own, and the
// last passes that ink it and lay him on top.
import { dot, FLOATS, mul, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Piece } from './cuts'
import type { Eye, Look, Painter, Shot, State, Style, World } from '../types'
import { NEAR, planes, shotOf, viewOf, type View } from './eye'
import { bindTexture, type GL, type Pass } from './gpu'
import { kit, mapped, TINY, type Kit, type Programs } from './kit'
import { weather } from './light'
import { ROWS } from './old'
import { easing } from './pace'
import { shadows, TEXELS } from './shadows'
import type { Counted } from './still'
import { grows, middle } from './tufts'

/** From so many metres in front of him something hides him. */
const THROUGH = 1.3

/** What it cost to draw the last picture: our own time in it, and how far the painter has had to go down with its quality. */
export interface Cost extends Counted {
  ms: number
  level: number
  /** The triangles by what they were drawn for. The wide shadow and the cover of the grass are kept for some metres: a picture without them is cheaper. */
  parts: Record<string, number>
}

/** The box of the picture he fills, in its pixels: every few corners of his, and some room for the paper. */
function boxOf(m: Sink, from: number, { vp }: View, w: number, h: number): Box | null {
  const d = m.data
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = from; i < m.n; i += FLOATS * 4) {
    const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
    const deep = Math.max(vp[3]! * x + vp[7]! * y + vp[11]! * z + vp[15]!, NEAR)
    const u = (vp[0]! * x + vp[4]! * y + vp[8]! * z + vp[12]!) / deep, v = (vp[1]! * x + vp[5]! * y + vp[9]! * z + vp[13]!) / deep
    if (u < x0) x0 = u
    if (u > x1) x1 = u
    if (v < y0) y0 = v
    if (v > y1) y1 = v
  }
  const room = 10 + h * 0.02
  const [left, right] = [Math.max(0, Math.floor((x0 / 2 + 0.5) * w - room)), Math.min(w, Math.ceil((x1 / 2 + 0.5) * w + room))]
  const [low, high] = [Math.max(0, Math.floor((y0 / 2 + 0.5) * h - room)), Math.min(h, Math.ceil((y1 / 2 + 0.5) * h + room))]
  return right > left && high > low ? { x: left, y: low, w: right - left, h: high - low } : null
}
interface Box { x: number; y: number; w: number; h: number }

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
    all ??= kit(gl)
    if (all.map?.w !== w) {
      all.map?.dispose()
      all.map = mapped(gl, w)
      all.shadowed = null
      all.cover.forget()
    }
    return all
  }

  /** All that stands still, for one matrix; and crowds, if they are wanted. `what` it is for, `near` less than 1 draws more of it plain. */
  function standing(what: string, k: Kit, set: { still: Pass; copy: Pass; land?: Pass }, vp: Float32Array, eye: V3, near: number, crowds: boolean, dress: (p: Pass) => void, piece?: Piece) {
    const map = k.map!
    const see = piece?.see ?? planes(vp)
    if (piece) eye = piece.eye
    const begin = (p: Pass) => {
      p.use()
      k.cuts.only(p, piece?.n ?? 0)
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
      c.draw(set.copy, see, eye, near, cost)
    }
    if (crowds) map.crowds.draw(set.copy, see, eye, near, cost, frames)
    was(what)
    if (!set.land) return
    begin(set.land)
    map.ground.bind(set.land, 4)
    map.ground.draw(see, eye, cost)
    was(`${what}: land`)
  }

  /** The world as one eye sees it, into a picture with its depth, and he into another: where in the first that lies. */
  function scene(k: Kit, set: Programs, s: State, view: View, live: Sink, hero: number, screen: Kit['screen'], him: Kit['him'], width: number, height: number, samples: number, meadow: boolean) {
    const dress = (p: Pass) => {
      // First: some bind to whatever slot was used last.
      k.wind.bind(p)
      bindTexture(gl, 0, k.tiles(), gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 1, k.sharp.depth)
      bindTexture(gl, 2, k.wide.depth)
      bindTexture(gl, 3, k.moving.depth)
      for (const [i, name] of ['marks', 'nearShade', 'wideShade', 'liveShade'].entries()) gl.uniform1i(p.at(name), i)
    }
    const begin = (p: Pass) => {
      p.use()
      k.cuts.only(p, 0)
      gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      dress(p)
    }
    screen.begin(width, height, samples)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (hero > 0) {
      begin(set.live)
      k.live.seen(planes(view.vp), view.at, TINY.seen, cost)
      was('what moves')
    }
    standing('what stands', k, set, view.vp, view.at, 1, true, dress)
    // And every piece the arrow has in its hand, with whatever lives on it.
    for (const p of k.cuts.pieces(view.at)) {
      standing('what is carried', k, set, view.vp, view.at, 1, true, dress, p)
      if (hero <= 0) continue
      begin(set.live)
      k.cuts.only(set.live, p.n)
      k.live.seen(p.see, p.eye, TINY.seen, cost)
    }
    const { ground } = k.map!
    begin(set.water)
    gl.uniform1f(set.water.at('ends'), k.map!.w.map.ends ? k.map!.w.map.half : 0)
    ground.bind(set.water, 4)
    ground.flood(cost)
    begin(set.sky)
    gl.uniformMatrix3fv(set.sky.at('rays'), false, rays(view))
    gl.depthFunc(gl.LEQUAL)
    gl.bindVertexArray(null)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.depthFunc(gl.LESS)
    if (set.grass && meadow) {
      begin(set.grass)
      ground.bind(set.grass, 4)
      bindTexture(gl, 9, k.cover.depth)
      gl.uniform1i(set.grass.at('cover'), 9)
      gl.uniform4f(set.grass.at('covered'), ...k.cover.at)
      k.grass.draw(set.grass, view, cost)
    }
    was('grass and water')
    screen.settle()

    const corners = live.n / FLOATS
    const box = corners > hero ? boxOf(live, hero * FLOATS, view, width, height) : null
    if (!box) return null
    const round = (n: number) => Math.ceil(n / 128) * 128
    him.begin(Math.max(him.w, round(box.w)), Math.max(him.h, round(box.h)), 4)
    gl.viewport(-box.x, -box.y, width, height)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    begin(set.him)
    gl.uniformMatrix4fv(set.him.at('held'), false, heldBy(s))
    k.live.draw(hero, corners)
    cost.triangles += (corners - hero) / 3
    cost.calls++
    him.settle()
    was('he')
    return box
  }
  const rays = ({ right, up, ahead, wide, high }: View) => [...mul(right, wide), ...mul(up, high), ...ahead]

  /** Inks it and lays him on it, wherever is being drawn to: its lower left corner lies at (x, y). */
  function finish(k: Kit, set: Programs, view: View, screen: Kit['screen'], him: Kit['him'], box: Box | null, width: number, height: number, old: boolean, x = 0, y = 0) {
    const { ink, sticker } = set
    const pen = old ? 0.62 : Math.max(1.15, height * 0.0023)
    gl.viewport(x, y, width, height)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    ink.use()
    bindTexture(gl, 0, k.tiles(), gl.TEXTURE_2D_ARRAY)
    bindTexture(gl, 1, screen.color)
    bindTexture(gl, 2, screen.depth)
    gl.uniform1i(ink.at('marks'), 0)
    gl.uniform1i(ink.at('layer'), 1)
    gl.uniform1i(ink.at('depth'), 2)
    gl.uniform2f(ink.at('size'), width, height)
    gl.uniform3f(ink.at('pen'), pen, NEAR, 0.82)
    gl.uniformMatrix3fv(ink.at('rays'), false, rays(view))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!box) return
    gl.viewport(x + box.x, y + box.y, box.w, box.h)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    sticker.use()
    bindTexture(gl, 1, him.color)
    bindTexture(gl, 3, him.depth)
    gl.uniform1i(sticker.at('him'), 1)
    gl.uniform1i(sticker.at('hisDepth'), 3)
    gl.uniform1i(sticker.at('depth'), 2)
    gl.uniform4f(sticker.at('rect'), box.x, box.y, box.w, box.h)
    gl.uniform2f(sticker.at('room'), him.w, him.h)
    gl.uniform2f(sticker.at('size'), width, height)
    gl.uniform4f(sticker.at('pen'), pen, NEAR, THROUGH, old ? 3.1 : 3.3)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.disable(gl.BLEND)
  }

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
    const pixel = old ? Math.max(2, Math.round(canvas.height / ROWS)) : 1 / scale
    const width = Math.ceil(canvas.width / pixel), height = Math.ceil(canvas.height / pixel)
    const view = viewOf(eye, width / height)
    const sky = weather(w, eye.at, look, s.night)
    k.tiles()
    k.map!.ground.finish()
    k.map!.loose.follow(s, eye.at)
    k.map!.crowds.follow(w, s, look.many)
    k.wind.follow(w, s, eye.at)
    k.live.fill(live, hero)
    k.cuts.set(s, height)
    const dark = shadows(gl, k, sky, view, s.ride.at, live, hero, cost)
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, TEXELS, (2 * view.high) / height)
    dark.draw((what, vp, near, moving, piece) => standing(what, k, dark.flat, vp, eye.at, near, moving, k.wind.calm, piece), was)
    const [x, z] = middle(eye.at, view.ahead)
    const meadow = !!set.grass && grows(w.land, x, z)
    if (meadow) {
      gl.disable(gl.POLYGON_OFFSET_FILL)
      k.cover.look(x, s.ride.at[1], z, '__play' in window, dark.wider, (vp) => standing('cover of the grass', k, k.cover, vp, eye.at, 0.12, false, (p) => {
        k.wind.calm(p)
        k.map!.ground.bind(p, 4)
      }))
    }
    const box = scene(k, set, s, view, live, hero, k.screen, k.him, width, height, samples, meadow)
    const straight = !old && scale === 1
    if (straight) gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    else k.done.begin(width, height)
    finish(k, set, view, k.screen, k.him, box, width, height, old)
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
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, TEXELS, (2 * view.high) / height)
    const box = scene(k, set, s, view, live, hero, k.small, k.smallHim, width, height, 4, false)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    finish(k, set, view, k.small, k.smallHim, box, width, height, false, Math.round(at.x * dots), canvas.height - Math.round(at.y * dots) - height)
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
