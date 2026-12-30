// Everything the painter keeps on the graphics card: the programs of a style, what is new in every picture, and the parts
// of one map.
import { FLOATS, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type Style, type World } from '../types'
import { above, fromAbove } from './above'
import { cover } from './cover'
import { crowd } from './crowd'
import { CUT_GROUND, CUT_SHADOW, cutter } from './cuts'
import { seesBox, type Planes } from './eye'
import { FILM } from './film'
import { FULL, pass, target, troubles, type GL } from './gpu'
import { ground } from './ground'
import { lens } from './lens'
import { AIR, air } from './light'
import { marks } from './marks'
import { MOTE_FRAGMENT, MOTE_VERTEX } from './motes'
import { reliefs } from './relief'
import { FINER } from './paintwork'
import { OLD_COLOURS, OLD_SCREEN } from './old'
import { pools } from './pools'
import { puffs } from './puffs'
import { skin } from './skin'
import { TOY_FRAGMENT, TOY_VERTEX } from './toys'
import { troupe } from './troupe'
import { FIT } from './fit'
import { FELT } from './felt'
import { SKY, SKY_VERTEX } from './sky'
import { LAND_FRAGMENT, LAND_VERTEX } from './soil'
import { blocks, copies, loose, type Counted } from './still'
import { FRAGMENT, NOTHING, STYLES, styled, VERTEX } from './surface'
import { tread } from './tread'
import { TUFT_FRAGMENT, TUFT_VERTEX, tufts } from './tufts'
import { wind } from './wind'
import { WATER_FRAGMENT, WATER_VERTEX } from './waves'

/** A hobby room, a plan and a home computer have no grass. */
const BARE: readonly Style[] = ['grey', 'card', '1985']

/** All programs of one style; `cut`: those that know what the arrow does to the world (cuts.ts). */
function programs(gl: GL, style: Style, cut: boolean) {
  const s = cut ? [...styled(style), 'CUT'] : styled(style)
  return {
    still: pass(gl, VERTEX, FRAGMENT, s),
    copy: pass(gl, VERTEX, FRAGMENT, [...s, 'COPY']),
    live: pass(gl, VERTEX, FRAGMENT, [...s, 'LIVE']),
    skin: pass(gl, FIT, FELT, s),
    toy: pass(gl, TOY_VERTEX, TOY_FRAGMENT, s),
    him: pass(gl, VERTEX, FRAGMENT, [...s, 'LIVE', 'HERO']),
    land: pass(gl, LAND_VERTEX, LAND_FRAGMENT, s),
    water: pass(gl, WATER_VERTEX, WATER_FRAGMENT, s),
    grass: BARE.includes(style) ? null : pass(gl, TUFT_VERTEX, TUFT_FRAGMENT, s),
    flowers: BARE.includes(style) ? null : pass(gl, TUFT_VERTEX, TUFT_FRAGMENT, [...s, 'FLOWER']),
    sky: pass(gl, SKY_VERTEX, SKY, s),
    motes: ['grey', '1985'].includes(style) ? null : pass(gl, MOTE_VERTEX, MOTE_FRAGMENT, s),
    film: pass(gl, FULL, FILM, s),
    above: fromAbove(gl, s, FINER),
    colours: style === '1985' ? pass(gl, FULL, OLD_COLOURS) : null,
    tube: style === '1985' ? pass(gl, FULL, OLD_SCREEN) : null,
  }
}
export type Programs = ReturnType<typeof programs>

/** So many corners of what moves are drawn or left out as one. */
export const BIT = 64 * 3
/** Times its size at which such a bit is two pixels high, and at which its shadow is no more than a speck. */
export const TINY = { seen: 600, shade: 170 }

/** Corners that are new in every picture. */
function stream(gl: GL) {
  const vao = gl.createVertexArray(), vbo = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  for (const [i, size, at] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9]] as const) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, at * 4)
  }
  // The box round each bit of what moves, and how many corners all of them have.
  const boxes: { low: [number, number, number]; high: [number, number, number] }[] = []
  let moving = 0
  /** From which corner to which there is glass among it. */
  const glass = { from: 0, to: 0 }
  return {
    glass,
    /** `hero`: at which corner he begins. All before him moves somewhere on the map. */
    fill(m: Sink, hero: number) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STREAM_DRAW, 0, m.n)
      moving = hero
      glass.from = Infinity
      glass.to = 0
      for (let k = 0, i = 0; i < hero; k++) {
        const { low, high } = boxes[k] ??= { low: [0, 0, 0], high: [0, 0, 0] }, d = m.data
        let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
        for (const end = Math.min(hero, i + BIT); i < end; i++) {
          const x = d[i * FLOATS]!, y = d[i * FLOATS + 1]!, z = d[i * FLOATS + 2]!
          if (x < x0) x0 = x
          if (x > x1) x1 = x
          if (y < y0) y0 = y
          if (y > y1) y1 = y
          if (z < z0) z0 = z
          if (z > z1) z1 = z
          if (d[i * FLOATS + 9] === STUFF.pane) {
            glass.from = Math.min(glass.from, i)
            glass.to = i + 1
          }
        }
        low[0] = x0
        low[1] = y0
        low[2] = z0
        high[0] = x1
        high[1] = y1
        high[2] = z1
      }
    },
    draw(from: number, to: number) {
      if (to <= from) return
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES, from, to - from)
    },
    /** All that moves and is in sight. A bit further from the eye than `far` times its size is too small to be missed. */
    seen(see: Planes, eye: V3, far: number, cost: Counted) {
      gl.bindVertexArray(vao)
      for (let k = 0, first = -1; k * BIT < moving; k++) {
        const { low, high } = boxes[k]!
        const [dx, dy, dz] = [(low[0] + high[0]) / 2 - eye[0], (low[1] + high[1]) / 2 - eye[1], (low[2] + high[2]) / 2 - eye[2]]
        const size = Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2
        const on = dx * dx + dy * dy + dz * dz < (size * (far + 1)) ** 2 && seesBox(see, low, high)
        const end = Math.min(moving, (k + 1) * BIT)
        if (on && first < 0) first = k * BIT
        if (first < 0 || (on && end < moving)) continue
        const n = (on ? end : k * BIT) - first
        gl.drawArrays(gl.TRIANGLES, first, n)
        cost.triangles += n / 3
        cost.calls++
        first = -1
      }
    },
    dispose() {
      gl.deleteBuffer(vbo)
      gl.deleteVertexArray(vao)
    },
  }
}

/** The parts that one map needs. */
export function mapped(gl: GL, w: World) {
  const parts = { ground: ground(gl, w), blocks: blocks(gl, w.blocks), copies: copies(gl, w.copies), loose: loose(gl, w) }
  const crowds = crowd(gl)
  return {
    ...parts, crowds, w,
    *load(): Generator<void> { for (const p of Object.values(parts)) yield* p.load() },
    dispose() {
      for (const p of Object.values(parts)) p.dispose()
      crowds.dispose()
    },
  }
}

/** The slots at which a shadow is read as metres, and what things are made of. */
export const METRES = 11, RELIEF = 14

export function kit(gl: GL) {
  const styles = new Map<string, Programs>()
  const flat = {
    still: pass(gl, VERTEX, NOTHING), copy: pass(gl, VERTEX, NOTHING, ['COPY']), live: pass(gl, VERTEX, NOTHING, ['LIVE', 'DARK', 'SHADOW']),
    land: pass(gl, LAND_VERTEX, NOTHING),
  }
  /** The same of a world out of which something has been cut; made with the others, so that the first hole does not wait for them. */
  const holed: typeof flat = {
    still: pass(gl, VERTEX, AIR + CUT_SHADOW, ['CUT']), copy: pass(gl, VERTEX, AIR + CUT_SHADOW, ['CUT', 'COPY']), live: pass(gl, VERTEX, AIR + CUT_SHADOW, ['CUT', 'LIVE', 'DARK', 'SHADOW']),
    land: pass(gl, LAND_VERTEX, AIR + CUT_GROUND, ['CUT']),
  }
  // The near shadow is read twice over: as an answer, and as metres.
  const plain = gl.createSampler()!
  gl.samplerParameteri(plain, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.samplerParameteri(plain, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.samplerParameteri(plain, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.samplerParameteri(plain, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.bindSampler(METRES, plain)
  const drawing = marks(gl), baking = reliefs(gl)
  let tiles: WebGLTexture | null = null, relief: WebGLTexture | null = null
  const he = skin(gl)
  const parts = {
    skin: he, troupe: troupe(gl, he.yarn), air: air(gl), cuts: cutter(gl), live: stream(gl), grass: tufts(gl), cover: cover(gl), wind: wind(gl), tread: tread(gl), above: above(gl), lens: lens(gl), puffs: puffs(gl), pools: pools(gl, stream(gl), stream(gl)),
    sharp: target(gl, 'shadow'), wide: target(gl, 'shadow'), moving: target(gl, 'shadow'),
    screen: target(gl, 'picture'),
    // The mirror's own, so that nothing is made anew when the size changes twice a picture.
    small: target(gl, 'picture'),
    // For 1985, which makes something of the finished picture.
    done: target(gl, 'colour'), few: target(gl, 'colour'),
  }
  return {
    ...parts, flat, holed,
    /** The stack of strokes, once it is painted. */
    *load(): Generator<void> {
      parts.puffs.ready()
      yield* parts.skin.load()
      yield* parts.troupe.load()
      while (!tiles) {
        const next = drawing.next()
        if (next.done) tiles = next.value
        else yield
      }
      while (!relief) {
        const next = baking.next()
        if (next.done) relief = next.value
        else yield
      }
    },
    relief: () => relief,
    tiles() {
      for (const _ of this.load());
      return tiles
    },
    style(id: Style, cut = false): Programs {
      const key = cut ? `${id} cut` : id
      if (!styles.has(key)) styles.set(key, programs(gl, id, cut))
      return styles.get(key)!
    },
    /** Makes every program there is, also those that one moment of the game needs and no other, and says what the card has against any of them. When the arrow came, the water had two things of
     * the same name in it, and nobody had seen the arrow over the sea (2026-12-30). For scripts/smoke-page.mjs. */
    tries(): string[] {
      for (const style of Object.keys(STYLES) as Style[]) for (const cut of [false, true]) {
        this.style(style, cut)
        parts.pools.program(style, cut)
      }
      return troubles(gl)
    },
    map: null as ReturnType<typeof mapped> | null,
    /** Of what the wide shadow was drawn. */
    shadowed: null as { sun: V3; middle: V3; vp: Float32Array; empty: boolean; gone: string } | null,
    dispose() {
      this.map?.dispose()
      gl.deleteTexture(tiles)
      gl.deleteTexture(relief)
      gl.deleteSampler(plain)
      for (const p of Object.values(parts)) p.dispose()
      for (const p of [...Object.values(flat), ...Object.values(holed), ...[...styles.values()].flatMap(({ above: a, ...s }) => [...Object.values(s), ...Object.values(a ?? {})])]) p?.dispose()
    },
  }
}
export type Kit = ReturnType<typeof kit>
