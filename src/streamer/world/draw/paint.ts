// Puts the world on a canvas: two shadow maps, everything that stands and moves, he in a picture of his own, and the
// last passes that ink it and lay him on top.
import { FLOATS, add, dot, mul, sub, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Eye, Look, Painter, Shot, State, Style, Weather, World } from '../types'
import { fromSun, NEAR, planes, shotOf, viewOf, type View } from './eye'
import { bindTexture, FULL, pass, target, type GL, type Pass } from './gpu'
import { ground } from './ground'
import { INK, STICKER } from './ink'
import { air, weather } from './light'
import { marks } from './marks'
import { OLD_COLOURS, OLD_SCREEN, ROWS } from './old'
import { LAND_FRAGMENT, LAND_VERTEX } from './soil'
import { SKY, SKY_VERTEX } from './sky'
import { blocks, copies, loose, type Counted } from './still'
import { FRAGMENT, NOTHING, styled, VERTEX } from './surface'
import { TUFT_FRAGMENT, TUFT_VERTEX, tufts } from './tufts'
import { WATER_FRAGMENT, WATER_VERTEX } from './waves'

/** The sharp shadow: metres to each side of him, and points across. The wide one, and how far the eye goes before it is drawn again. */
const SHARP = { half: 21, deep: 90, texels: 2048 }
const WIDE = { half: 128, deep: 280, texels: 2048, ahead: 88, again: 10 }
/** From so many metres in front of him something hides him. */
const THROUGH = 1.3

/** What it cost to draw the last picture. */
export interface Cost extends Counted { ms: number }

type Kit = ReturnType<typeof kit>
/** All programs of one style. */
function programs(gl: GL, style: Style) {
  const s = styled(style)
  return {
    still: pass(gl, VERTEX, FRAGMENT, s),
    copy: pass(gl, VERTEX, FRAGMENT, [...s, 'COPY']),
    live: pass(gl, VERTEX, FRAGMENT, [...s, 'LIVE']),
    him: pass(gl, VERTEX, FRAGMENT, [...s, 'LIVE', 'HERO']),
    land: pass(gl, LAND_VERTEX, LAND_FRAGMENT, s),
    water: pass(gl, WATER_VERTEX, WATER_FRAGMENT, s),
    // A hobby room, a plan and a home computer have no grass.
    grass: ['grey', 'card', '1985'].includes(style) ? null : pass(gl, TUFT_VERTEX, TUFT_FRAGMENT, s),
    sky: pass(gl, SKY_VERTEX, SKY, s),
    ink: pass(gl, FULL, INK, s),
    sticker: pass(gl, FULL, STICKER, s),
    colours: style === '1985' ? pass(gl, FULL, OLD_COLOURS) : null,
    tube: style === '1985' ? pass(gl, FULL, OLD_SCREEN) : null,
  }
}
type Programs = ReturnType<typeof programs>

/** Corners that are new in every picture. */
function stream(gl: GL) {
  const vao = gl.createVertexArray(), vbo = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  for (const [i, size, at] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9]] as const) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, at * 4)
  }
  return {
    fill(m: Sink) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STREAM_DRAW, 0, m.n)
    },
    draw(from: number, to: number) {
      if (to <= from) return
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES, from, to - from)
    },
    dispose() {
      gl.deleteBuffer(vbo)
      gl.deleteVertexArray(vao)
    },
  }
}

/** The parts that one map needs. */
function mapped(gl: GL, w: World) {
  const parts = { ground: ground(gl, w), blocks: blocks(gl, w.blocks), copies: copies(gl, w.copies), loose: loose(gl, w) }
  return {
    ...parts, w,
    *load(): Generator<void> { for (const p of Object.values(parts)) yield* p.load() },
    dispose() { for (const p of Object.values(parts)) p.dispose() },
  }
}

function kit(gl: GL) {
  const styles = new Map<Style, Programs>()
  const flat = {
    still: pass(gl, VERTEX, NOTHING), copy: pass(gl, VERTEX, NOTHING, ['COPY']), live: pass(gl, VERTEX, NOTHING, ['LIVE']),
    land: pass(gl, LAND_VERTEX, NOTHING),
  }
  const drawing = marks(gl)
  let tiles: WebGLTexture | null = null
  const parts = {
    air: air(gl), live: stream(gl), grass: tufts(gl),
    sharp: target(gl, 'shadow'), wide: target(gl, 'shadow'), moving: target(gl, 'shadow'),
    screen: target(gl, 'picture'), him: target(gl, 'picture'),
    // For what is not finished when he is on it.
    done: target(gl, 'colour'), few: target(gl, 'colour'),
    // The mirror (Look.inset).
    small: target(gl, 'picture'),
  }
  return {
    ...parts, flat,
    /** The stack of strokes, once it is painted. */
    *load(): Generator<void> {
      while (!tiles) {
        const next = drawing.next()
        if (next.done) tiles = next.value
        else yield
      }
    },
    tiles() {
      for (const _ of this.load());
      return tiles
    },
    style(id: Style): Programs {
      if (!styles.has(id)) styles.set(id, programs(gl, id))
      return styles.get(id)!
    },
    map: null as ReturnType<typeof mapped> | null,
    /** Of what the wide shadow was drawn. */
    shadowed: null as { sun: V3; middle: V3; vp: Float32Array; empty: boolean } | null,
    dispose() {
      this.map?.dispose()
      gl.deleteTexture(tiles)
      for (const p of Object.values(parts)) p.dispose()
      for (const p of [...Object.values(flat), ...[...styles.values()].flatMap((s) => Object.values(s))]) p?.dispose()
    },
  }
}

/** The box of the picture he fills, in its pixels: every few corners of his, and some room for the paper. */
function boxOf(m: Sink, from: number, { vp }: View, w: number, h: number): [x: number, y: number, w: number, h: number] | null {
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
  return right > left && high > low ? [left, low, right - left, high - low] : null
}

/** Turns the world back to where he sits still in it, so that the pattern on what he drives stays put. */
function heldBy({ ride }: State): Float32Array {
  const [sy, cy] = [Math.sin(ride.yaw), Math.cos(ride.yaw)]
  const x: V3 = [cy, 0, -sy], z: V3 = [sy, 0, cy], { at } = ride
  return new Float32Array([x[0], 0, z[0], 0, x[1], 1, z[1], 0, x[2], 0, z[2], 0, -dot(x, at), -at[1], -dot(z, at), 1])
}

const raysOf = ({ right, up, ahead, wide, high }: View) => [...mul(right, wide), ...mul(up, high), ...ahead]
/** Left and right changed over, as a mirror does. */
function mirrored(v: View): View {
  const vp = v.vp.slice()
  for (let c = 0; c < 4; c++) vp[c * 4] *= -1
  return { ...v, right: mul(v.right, -1), vp }
}

export function painter(canvas: HTMLCanvasElement): Painter & {
  /** Everything that takes a while, bit by bit: painting the strokes, sending the map. Without it the first picture does it all at once. */
  warm(w: World, style?: Style): Generator<void>
  cost: Cost
} {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return { draw: () => null, dispose() {}, *warm() {}, cost: { triangles: 0, calls: 0, ms: 0 } }
  const cost: Cost = { triangles: 0, calls: 0, ms: 0 }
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
    }
    return all
  }

  /** All that stands still, for one matrix. */
  function standing(k: Kit, set: { still: Pass; copy: Pass; land: Pass }, vp: Float32Array, eye: V3, near: number, dress: (p: Pass) => void) {
    const { map } = k
    const see = planes(vp)
    const begin = (p: Pass) => {
      p.use()
      gl!.uniformMatrix4fv(p.at('vp'), false, vp)
      dress(p)
    }
    begin(set.still)
    map!.blocks.draw(set.still, see, eye, cost)
    for (const c of [map!.copies, map!.loose]) {
      const frames = c.frames()
      begin(set.copy)
      bindTexture(gl!, 8, frames)
      gl!.uniform1i(set.copy.at('frames'), 8)
      c.draw(set.copy, see, eye, near, cost)
    }
    begin(set.land)
    map!.ground.bind(set.land, 4)
    map!.ground.draw(see, eye, cost)
  }

  function shadows(k: Kit, sky: Weather, view: View, foot: V3, live: Sink, hero: number) {
    const level = Math.hypot(view.ahead[0], view.ahead[2]) || 1
    const ahead: V3 = [view.ahead[0] / level, 0, view.ahead[2] / level]
    const sharp = fromSun(sky.sun, add(foot, ahead, 6), SHARP.half, SHARP.deep, SHARP.texels)
    const middle = add([view.at[0], foot[1], view.at[2]], ahead, WIDE.ahead)
    const old = k.shadowed
    // tools/play throws away what is drawn until it takes a picture: there nothing drawn earlier can be kept.
    const stale = !old || '__play' in window || Math.hypot(...sub(old.middle, middle)) > WIDE.again || dot(old.sun, sky.sun) < 0.99999
    const wide = stale ? fromSun(sky.sun, middle, WIDE.half, WIDE.deep, WIDE.texels) : old.vp
    return { sharp, wide, stale, draw }
    function draw() {
      gl!.enable(gl!.DEPTH_TEST)
      gl!.enable(gl!.POLYGON_OFFSET_FILL)
      gl!.polygonOffset(1.2, 2)
      const nothing = () => {}
      const moving = (vp: Float32Array, from: number, to: number) => {
        if (to <= from) return
        k.flat.live.use()
        gl!.uniformMatrix4fv(k.flat.live.at('vp'), false, vp)
        k.live.draw(from, to)
        cost.triangles += (to - from) / 3
        cost.calls++
      }
      if (stale) {
        k.wide.begin(WIDE.texels, WIDE.texels)
        gl!.clear(gl!.DEPTH_BUFFER_BIT)
        standing(k, k.flat, wide, view.at, 0.12, nothing)
      }
      const some = hero > 0
      if (some || stale || !old?.empty) {
        k.moving.begin(1024, 1024)
        gl!.clear(gl!.DEPTH_BUFFER_BIT)
        moving(wide, 0, hero)
      }
      if (stale) k.shadowed = { sun: sky.sun, middle, vp: wide, empty: !some }
      else k.shadowed!.empty = !some
      k.sharp.begin(SHARP.texels, SHARP.texels)
      gl!.clear(gl!.DEPTH_BUFFER_BIT)
      standing(k, k.flat, sharp, view.at, 1, nothing)
      moving(sharp, 0, live.n / FLOATS)
      gl!.disable(gl!.POLYGON_OFFSET_FILL)
    }
  }

  /** A second, small picture (Look.inset): all there is but the grass, in the light and the shadows of the large one. */
  function glass(k: Kit, set: Programs, view: View, corners: number, width: number, height: number, dress: (p: Pass) => void) {
    k.small.begin(width, height, 4)
    gl!.enable(gl!.DEPTH_TEST)
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
    set.live.use()
    gl!.uniformMatrix4fv(set.live.at('vp'), false, view.vp)
    dress(set.live)
    k.live.draw(0, corners)
    cost.triangles += corners / 3
    cost.calls++
    standing(k, set, view.vp, view.at, 0.3, dress)
    set.sky.use()
    gl!.uniformMatrix3fv(set.sky.at('rays'), false, raysOf(view))
    dress(set.sky)
    gl!.depthFunc(gl!.LEQUAL)
    gl!.bindVertexArray(null)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    gl!.depthFunc(gl!.LESS)
    k.small.settle()
    gl!.disable(gl!.DEPTH_TEST)
    gl!.bindVertexArray(null)
  }

  /** The pen over a finished picture, onto what is bound. */
  function inked(ink: Pass, from: { color: WebGLTexture | null; depth: WebGLTexture | null }, tiles: WebGLTexture | null, width: number, height: number, pen: number, view: View) {
    ink.use()
    bindTexture(gl!, 0, tiles, gl!.TEXTURE_2D_ARRAY)
    bindTexture(gl!, 1, from.color)
    bindTexture(gl!, 2, from.depth)
    gl!.uniform1i(ink.at('marks'), 0)
    gl!.uniform1i(ink.at('layer'), 1)
    gl!.uniform1i(ink.at('depth'), 2)
    gl!.uniform2f(ink.at('size'), width, height)
    gl!.uniform4f(ink.at('pen'), pen, NEAR, 0, 0.82)
    gl!.uniformMatrix3fv(ink.at('rays'), false, raysOf(view))
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }

  function draw(w: World, s: State, eye: Eye, live: Sink, hero: number, look: Look): Shot | null {
    if (gl!.isContextLost()) return null
    if (!canvas.width || !canvas.height) return null
    const begun = performance.now()
    Object.assign(cost, { triangles: 0, calls: 0 })
    const k = ready(w)
    const style = look.style ?? 'trash'
    const old = style === '1985'
    // How many pixels of the canvas one of the picture covers.
    const pixel = old ? Math.max(2, Math.round(canvas.height / ROWS)) : 1
    const width = Math.ceil(canvas.width / pixel), height = Math.ceil(canvas.height / pixel)
    const set = k.style(style)
    const view = viewOf(eye, width / height)
    const shot = shotOf(eye, view, canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height)
    const sky = weather(w, eye.at, style, look.weather)
    const tiles = k.tiles()
    k.map!.ground.finish()
    k.map!.loose.follow(s, eye.at)
    k.live.fill(live)
    const corners = live.n / FLOATS
    const dark = shadows(k, sky, view, s.ride.at, live, hero)
    k.air.set(w, s, look, sky, eye.at, dark.sharp, dark.wide, [(2 * SHARP.half) / SHARP.texels, (2 * WIDE.half) / WIDE.texels], (2 * view.high) / height)
    dark.draw()

    const dress = (p: Pass) => {
      bindTexture(gl!, 0, tiles, gl!.TEXTURE_2D_ARRAY)
      bindTexture(gl!, 1, k.sharp.depth)
      bindTexture(gl!, 2, k.wide.depth)
      bindTexture(gl!, 3, k.moving.depth)
      for (const [i, name] of ['marks', 'nearShade', 'wideShade', 'liveShade'].entries()) gl!.uniform1i(p.at(name), i)
    }
    const samples = 4
    k.screen.begin(width, height, samples)
    gl!.clearColor(0, 0, 0, 0)
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
    if (hero > 0) {
      set.live.use()
      gl!.uniformMatrix4fv(set.live.at('vp'), false, view.vp)
      dress(set.live)
      k.live.draw(0, hero)
      cost.triangles += hero / 3
      cost.calls++
    }
    standing(k, set, view.vp, eye.at, 1, dress)
    set.water.use()
    gl!.uniformMatrix4fv(set.water.at('vp'), false, view.vp)
    dress(set.water)
    k.map!.ground.bind(set.water, 4)
    k.map!.ground.flood(cost)
    const rays = raysOf(view)
    set.sky.use()
    gl!.uniformMatrix3fv(set.sky.at('rays'), false, rays)
    dress(set.sky)
    gl!.depthFunc(gl!.LEQUAL)
    gl!.bindVertexArray(null)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    gl!.depthFunc(gl!.LESS)
    if (set.grass) {
      set.grass.use()
      gl!.uniformMatrix4fv(set.grass.at('vp'), false, view.vp)
      dress(set.grass)
      k.map!.ground.bind(set.grass, 4)
      k.grass.draw(set.grass, eye.at, view.ahead, cost)
    }
    k.screen.settle()

    const box = corners > hero ? boxOf(live, hero * FLOATS, view, width, height) : null
    if (box) {
      const [x, y, bw, bh] = box
      const round = (n: number) => Math.ceil(n / 128) * 128
      k.him.begin(Math.max(k.him.w, round(bw)), Math.max(k.him.h, round(bh)), 4)
      gl!.viewport(-x, -y, width, height)
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
      set.him.use()
      gl!.uniformMatrix4fv(set.him.at('vp'), false, view.vp)
      gl!.uniformMatrix4fv(set.him.at('held'), false, heldBy(s))
      dress(set.him)
      k.live.draw(hero, corners)
      cost.triangles += (corners - hero) / 3
      cost.calls++
      k.him.settle()
    }

    if (old) k.done.begin(width, height)
    else {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
      gl!.viewport(0, 0, width, height)
    }
    gl!.disable(gl!.DEPTH_TEST)
    gl!.bindVertexArray(null)
    const { ink, sticker } = set
    const pen = old ? 0.62 : Math.max(1.15, height * 0.0023)
    inked(ink, k.screen, tiles, width, height, pen, view)
    if (box) {
      const [x, y, bw, bh] = box
      gl!.viewport(x, y, bw, bh)
      gl!.enable(gl!.BLEND)
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA)
      sticker.use()
      bindTexture(gl!, 1, k.him.color)
      bindTexture(gl!, 3, k.him.depth)
      gl!.uniform1i(sticker.at('him'), 1)
      gl!.uniform1i(sticker.at('hisDepth'), 3)
      gl!.uniform1i(sticker.at('depth'), 2)
      gl!.uniform4f(sticker.at('rect'), x, y, bw, bh)
      gl!.uniform2f(sticker.at('room'), k.him.w, k.him.h)
      gl!.uniform2f(sticker.at('size'), width, height)
      gl!.uniform4f(sticker.at('pen'), pen, NEAR, THROUGH, old ? 3.1 : 3.3)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
      gl!.disable(gl!.BLEND)
    }
    const { inset } = look
    if (inset) {
      const by = width / (canvas.clientWidth || width)
      const [bw, bh] = [Math.round(inset.w * by), Math.round(inset.h * by)]
      const from = mirrored(viewOf(inset.eye, bw / bh))
      const seen = weather(w, inset.eye.at, style, look.weather)
      k.air.set(w, s, look, seen, inset.eye.at, dark.sharp, dark.wide, [(2 * SHARP.half) / SHARP.texels, (2 * WIDE.half) / WIDE.texels], (2 * from.high) / bh)
      glass(k, set, from, corners, bw, bh, dress)
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
      gl!.viewport(Math.round(inset.x * by), height - Math.round(inset.y * by) - bh, bw, bh)
      inked(set.ink, k.small, tiles, bw, bh, 1.5 * by, from)
    }
    if (set.colours && set.tube) {
      k.few.begin(width, height)
      set.colours.use()
      bindTexture(gl!, 1, k.done.color)
      gl!.uniform1i(set.colours.at('layer'), 1)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
      gl!.viewport(0, 0, canvas.width, canvas.height)
      set.tube.use()
      bindTexture(gl!, 1, k.few.color)
      gl!.uniform1i(set.tube.at('layer'), 1)
      gl!.uniform1f(set.tube.at('pixel'), pixel)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    }
    cost.ms = performance.now() - begun
    return shot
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
