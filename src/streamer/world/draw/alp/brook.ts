// The brook of the alp (Place.runs). It is drawn when everything else is in the picture and has settled: that picture is copied, and the water is laid over it, so that it can show what is behind it, bent, and what is over it, upside down.
// First whatever stands near it is made wet, then comes its skin, then what leaps, flies and hangs in the air.
import type { State, Stream, Style, V3, World } from '../../types'
import { planes, seesBox, type View } from '../eye'
import { foams } from '../foam'
import { bindTexture, compiled, FULL, grid, inTurn, laidOver, openTexture, pass, target, whole, type GL, type Pass, type Target } from '../gpu'
import type { Hides } from '../hidden'
import { rays } from '../lens'
import type { Counted } from '../still'
import { styled } from '../surface'
import { DROP, DROP_VERTEX, LEAP, LEAP_VERTEX, MIST, MIST_VERTEX, SKIN, SKIN_VERTEX, TILE, WETTED } from './water'

/** Metres round the edge of a leap in which all of it is; and from how many metres on nobody sees whether a stone is wet. */
const REACH = 26, WETS = 90
/** From so many metres on a piece of it is drawn with every second corner; how large the tile is; and how fine a sheet in the air is: across, and down. */
const AFAR = 95, SIDE = 512, ACROSS = 20, DOWN = 34
/** Slots of its pictures: what is in 0 to 3, 11 and 12 belongs to the light (paint.ts `dressed`). */
const SLOT = { runs: 4, lies: 5, tile: 6, behind: 7, deep: 8, wets: 9 } as const
const [CORNER, RACE, SHEET, FLIES] = [6, 9, 14, 12]

/** The tile is drawn by the card, once, with all its smaller copies. Its first step only asks for the program: whoever takes that one and comes back later for the tile (`load`) had lost it where the card had compiled everything already, and the water had neither waves nor foam (2027-01-01). */
export function* drawn(gl: GL): Generator<unknown, WebGLTexture, void> {
  const tex = gl.createTexture()!, fb = gl.createFramebuffer(), p = pass(gl, FULL, TILE), t = gl.TEXTURE_2D
  yield
  yield* compiled(gl)
  yield* inTurn(gl)
  openTexture(gl, tex)
  gl.texStorage2D(t, Math.log2(SIDE) + 1, gl.RGBA8, SIDE, SIDE)
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const finer = gl.getExtension('EXT_texture_filter_anisotropic')
  if (finer) gl.texParameteri(t, finer.TEXTURE_MAX_ANISOTROPY_EXT, 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, tex, 0)
  gl.viewport(0, 0, SIDE, SIDE)
  for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST]) gl.disable(what)
  gl.colorMask(true, true, true, true)
  p.use()
  whole(gl)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  openTexture(gl, tex)
  gl.generateMipmap(t)
  gl.deleteFramebuffer(fb)
  p.dispose()
  return tex
}

export function brooks(gl: GL, w: World) {
  const place = w.map.places.find((p) => p.runs)
  if (!place) return null
  const programs = new Map<Style, Record<'skin' | 'race' | 'leap' | 'drop' | 'mist' | 'wetted', Pass>>()
  const of = (style: Style) => {
    let p = programs.get(style)
    if (!p) {
      const s = styled(style)
      programs.set(style, (p = { skin: pass(gl, SKIN_VERTEX, SKIN, s), race: pass(gl, SKIN_VERTEX, SKIN, [...s, 'RACE']), leap: pass(gl, LEAP_VERTEX, LEAP, s), drop: pass(gl, DROP_VERTEX, DROP, s), mist: pass(gl, MIST_VERTEX, MIST, s), wetted: pass(gl, FULL, WETTED, s) }))
    }
    return p
  }
  const behind = target(gl, 'picture'), buffers: WebGLBuffer[] = [], arrays: WebGLVertexArrayObject[] = [], loose = laidOver(gl)
  let made: { stream: Stream; runs: WebGLTexture; lies: WebGLTexture; wets: WebGLTexture; tile: WebGLTexture; nets: { vao: WebGLVertexArrayObject; near: number; far: number }[]; races: { vao: WebGLVertexArrayObject; n: number }; leaps: { vao: WebGLVertexArrayObject; n: number }; drops: Many; mists: Many } | null = null
  interface Many { vao: WebGLVertexArrayObject; n: number; vbo: WebGLBuffer }

  const buffer = (kind: number, data: Float32Array | Uint16Array): WebGLBuffer => {
    const b = gl.createBuffer()!
    buffers.push(b)
    gl.bindBuffer(kind, b)
    gl.bufferData(kind, data, gl.STATIC_DRAW)
    return b
  }
  const array = (): WebGLVertexArrayObject => {
    const vao = gl.createVertexArray()!
    arrays.push(vao)
    gl.bindVertexArray(vao)
    return vao
  }
  const attribute = (i: number, size: number, each: number, from: number, every = 0): void => {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, each * 4, from * 4)
    if (every) gl.vertexAttribDivisor(i, every)
  }
  /** Things that fly, four corners each. */
  function many(data: Float32Array): Many {
    const vao = array(), vbo = buffer(gl.ARRAY_BUFFER, data)
    for (const i of [0, 1, 2]) attribute(i, 4, FLIES, i * 4, 1)
    buffer(gl.ARRAY_BUFFER, Float32Array.of(0, 1, 2, 3))
    attribute(3, 1, 1, 0)
    return { vao, n: data.length / FLIES, vbo }
  }
  /** Every sheet as one net: at each corner where it left, how fast, and how long ago. */
  function sheets(stream: Stream): { vao: WebGLVertexArrayObject; n: number } {
    const corners: number[] = [], order: number[] = []
    stream.leaps.forEach(({ edge, v, falls, torn, sways, thick }, nth) => {
      const seconds = (v[1] + Math.sqrt(v[1] * v[1] + 2 * 14.5 * falls)) / 14.5, wide = Math.hypot(edge.at(-1)![0] - edge[0]![0], edge.at(-1)![2] - edge[0]![2]), first = corners.length / SHEET
      for (let j = 0; j <= DOWN; j++) for (let i = 0; i <= ACROSS; i++) {
        const f = (i / ACROSS) * (edge.length - 1), k = Math.min(edge.length - 2, Math.floor(f)), u = f - k
        corners.push(...[0, 1, 2].map((a) => edge[k]![a]! + (edge[k + 1]![a]! - edge[k]![a]!) * u), i / ACROSS, ...v, (j / DOWN) ** 0.8, seconds, torn, sways, thick, wide, nth)
      }
      const at = (i: number, j: number): number => first + j * (ACROSS + 1) + i
      for (let j = 0; j < DOWN; j++) for (let i = 0; i < ACROSS; i++) order.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1))
    })
    const vao = array()
    buffer(gl.ARRAY_BUFFER, Float32Array.from(corners))
    for (const [i, size, from] of [[0, 4, 0], [1, 4, 4], [2, 4, 8], [3, 2, 12]] as const) attribute(i, size, SHEET, from)
    buffer(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(order))
    return { vao, n: order.length }
  }
  function* load(): Generator<unknown, void, void> {
    const paints = drawn(gl)
    paints.next()
    const stream = yield* place!.runs!(w.land), { map } = stream
    yield
    const [runs, lies] = [map.runs, map.lies].map((d) => grid(gl, 'rgba8', map.wide, map.high, d, true)) as [WebGLTexture, WebGLTexture]
    const wets = grid(gl, 'rgba16f', stream.wets.wide, stream.wets.high, stream.wets.data, true)
    yield
    const tile = yield* paints
    yield
    const nets = stream.nets.map(({ points, near, far }) => {
      const vao = array(), both = new Uint16Array(near.length + far.length)
      both.set(near)
      both.set(far, near.length)
      buffer(gl.ARRAY_BUFFER, points)
      attribute(0, 3, CORNER, 0)
      attribute(1, 3, CORNER, 3)
      buffer(gl.ELEMENT_ARRAY_BUFFER, both)
      return { vao, near: near.length, far: far.length }
    })
    const race = array()
    buffer(gl.ARRAY_BUFFER, stream.races.points)
    for (const i of [0, 1, 2]) attribute(i, 3, RACE, i * 3)
    buffer(gl.ELEMENT_ARRAY_BUFFER, stream.races.order)
    const races = { vao: race, n: stream.races.order.length }, leaps = sheets(stream), drops = many(stream.drops), mists = many(stream.mists)
    gl.bindVertexArray(null)
    made = { stream, runs, lies, wets, tile, nets, races, leaps, drops, mists }
  }
  let loading: Generator<unknown, void, void> | null = load()

  return {
    wear(style: Style): void { of(style) },
    *load(): Generator<unknown, void, void> {
      for (let x; loading && !(x = loading.next()).done;) yield x.value
      loading = null
    },
    /** `begin` gives a program what they all get. `fine`: 0 to 2, how good the picture is; at 0 nothing is copied, and one looks through it as through a pane. */
    draw(style: Style, s: State, view: View, screen: Target, fine: number, begin: (p: Pass) => void, cost: Counted, /** Who lies behind what the last pictures showed (hidden.ts). */ hides: Hides | null = null): void {
      if (loading) for (const _ of this.load());
      const { stream, nets, races, leaps, drops, mists, ...tex } = made!, see = planes(view.vp), { map } = stream
      const sees = (low: V3, top: V3): boolean => seesBox(see, low, top) && !hides?.box(low, top), inside = nets.filter((_, i) => seesBox(see, stream.nets[i]!.low, stream.nets[i]!.high)), here = inside.filter((net) => { const { low, high } = stream.nets[nets.indexOf(net)]!; return !hides?.box(low, high) })
      // Whoever has none of it in sight pays nothing for it.
      const falling = stream.leaps.map(({ edge, falls }) => sees([edge[0]![0] - REACH, edge[0]![1] - falls - 2, edge[0]![2] - REACH], [edge[0]![0] + REACH, edge[0]![1] + 3, edge[0]![2] + REACH]))
      const away = ({ low, high: top }: Stream['nets'][number]): number => Math.hypot(Math.max(low[0] - view.at[0], 0, view.at[0] - top[0]), Math.max(low[2] - view.at[2], 0, view.at[2] - top[2]))
      // (What is wet beside it may look out from behind what hides the water.)
      const near = Math.min(...inside.map((net) => away(stream.nets[nets.indexOf(net)]!)), Infinity)
      if (!here.length && !falling.includes(true) && near >= WETS) return
      const p = of(style), plain = fine < 1, [wide, high] = [screen.w, screen.h]
      const told = (q: Pass): void => {
        begin(q)
        const all = { runs: tex.runs, lies: tex.lies, tile: tex.tile, behind: plain ? tex.tile : behind.color, deep: plain ? tex.tile : behind.depth, wets: tex.wets }
        for (const [name, slot] of Object.entries(SLOT)) if (q.at(name)) {
          bindTexture(gl, slot, all[name as keyof typeof SLOT])
          q.int(name, slot)
        }
        gl.uniform4f(q.at('lay_'), map.x, map.z, map.wide * map.cell, map.high * map.cell)
        gl.uniform2f(q.at('size'), wide, high)
        gl.uniform1f(q.at('plain'), +plain)
        gl.uniform3fv(q.at('right'), view.right)
        gl.uniform3fv(q.at('up'), view.up)
      }
      // What is there without the water.
      if (!plain) {
        behind.begin(wide, high)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, screen.frame)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, behind.frame)
        gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST)
      }
      const open = (deep: boolean): void => {
        if (deep) return gl.bindFramebuffer(gl.FRAMEBUFFER, screen.frame)
        gl.bindFramebuffer(gl.FRAMEBUFFER, loose)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, screen.color, 0)
      }
      gl.viewport(0, 0, wide, high)
      if (!plain && near < WETS) {
        open(false)
        gl.disable(gl.DEPTH_TEST)
        told(p.wetted)
        gl.uniformMatrix3fv(p.wetted.at('rays'), false, rays(view))
        whole(gl)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        cost.calls++
      }
      open(true)
      gl.enable(gl.DEPTH_TEST)
      gl.depthMask(!plain)
      if (plain) {
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      }
      told(p.skin)
      gl.uniformMatrix4fv(p.skin.at('vp'), false, view.vp)
      foams(gl, p.skin, s)
      for (const net of here) {
        const far = plain || away(stream.nets[nets.indexOf(net)]!) > AFAR
        gl.bindVertexArray(net.vao)
        gl.drawElements(gl.TRIANGLES, far ? net.far : net.near, gl.UNSIGNED_SHORT, far ? net.near * 2 : 0)
        cost.triangles += (far ? net.far : net.near) / 3
        cost.calls++
      }
      told(p.race)
      gl.uniformMatrix4fv(p.race.at('vp'), false, view.vp)
      foams(gl, p.race, s)
      gl.bindVertexArray(races.vao)
      gl.drawElements(gl.TRIANGLES, races.n, gl.UNSIGNED_SHORT, 0)
      cost.triangles += races.n / 3
      cost.calls++
      // What is in the air throws nothing on what is behind it, and is thin where it touches something: for that it asks how far off everything is, the water too.
      gl.depthMask(false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      if (!plain) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, screen.frame)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, behind.frame)
        gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
        open(false)
        gl.disable(gl.DEPTH_TEST)
      }
      gl.colorMask(true, true, true, false)
      const flies = (q: Pass, n: number, vao: WebGLVertexArrayObject, corners: boolean, first = 0): void => {
        told(q)
        gl.uniformMatrix4fv(q.at('vp'), false, view.vp)
        gl.bindVertexArray(vao)
        if (corners) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
        else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, first * 2)
        cost.triangles += corners ? n * 2 : n / 3
        cost.calls++
      }
      // Of the sheets only those that are in the picture, each is as long as the next in that net.
      for (let i = 0, each = leaps.n / falling.length; i < falling.length; i++) if (falling[i]) {
        let to = i + 1
        while (falling[to]) to++
        flies(p.leap, each * (to - i), leaps.vao, false, each * i)
        i = to
      }
      flies(p.drop, plain ? Math.ceil(drops.n / 3) : drops.n, drops.vao, true)
      if (!plain) {
        // Where they are is another place in every picture: that is said after them.
        gl.colorMask(false, false, false, true)
        gl.disable(gl.BLEND)
        p.drop.use()
        gl.uniform1f(p.drop.at('flits'), 1)
        flies(p.drop, drops.n, drops.vao, true)
        gl.uniform1f(p.drop.at('flits'), 0)
        gl.enable(gl.BLEND)
        gl.colorMask(true, true, true, false)
      }
      flies(p.mist, plain ? Math.ceil(mists.n / 2) : mists.n, mists.vao, true)
      gl.colorMask(true, true, true, true)
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.depthMask(true)
    },
    dispose(): void {
      behind.dispose()
      gl.deleteFramebuffer(loose)
      for (const b of buffers) gl.deleteBuffer(b)
      for (const a of arrays) gl.deleteVertexArray(a)
      if (made) for (const t of [made.runs, made.lies, made.wets, made.tile]) gl.deleteTexture(t)
      for (const p of programs.values()) for (const q of Object.values(p)) q.dispose()
    },
  }
}
