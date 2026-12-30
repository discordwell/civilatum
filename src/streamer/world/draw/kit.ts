// Everything the painter keeps on the graphics card: the programs of a style, what is new in every picture, and the parts
// of one map.
import { FLOATS, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Style, World } from '../types'
import { cover } from './cover'
import { crowd } from './crowd'
import { MOTES, POLLEN } from './dust'
import { seesBox, type Planes } from './eye'
import { FULL, pass, target, type GL } from './gpu'
import { ground } from './ground'
import { BOKEH, CORNERS, PRINT, SCATTER } from './ink'
import { air } from './light'
import { marks } from './marks'
import { OLD_COLOURS, OLD_SCREEN } from './old'
import type { Pace } from './pace'
import { SKY, SKY_VERTEX } from './sky'
import { LAND_FRAGMENT, LAND_VERTEX } from './soil'
import { blocks, copies, loose, type Counted } from './still'
import { FRAGMENT, NOTHING, styled, VERTEX } from './surface'
import { TUFT_FRAGMENT, TUFT_VERTEX, tufts } from './tufts'
import { wind } from './wind'
import { WATER_FRAGMENT, WATER_VERTEX } from './waves'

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
    print: pass(gl, FULL, PRINT, s),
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
  return {
    /** `hero`: at which corner he begins. All before him moves somewhere on the map. */
    fill(m: Sink, hero: number) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STREAM_DRAW, 0, m.n)
      moving = hero
      const v = m.data, until = hero * FLOATS
      for (let k = 0, j = 0; j < until; k++) {
        const { low, high } = boxes[k] ??= { low: [0, 0, 0], high: [0, 0, 0] }
        const end = Math.min(until, j + BIT * FLOATS)
        let x0 = Infinity, y0 = Infinity, z0 = Infinity
        let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
        for (; j < end; j += FLOATS) {
          const x = v[j]!, y = v[j + 1]!, z = v[j + 2]!
          x0 = Math.min(x0, x)
          y0 = Math.min(y0, y)
          z0 = Math.min(z0, z)
          x1 = Math.max(x1, x)
          y1 = Math.max(y1, y)
          z1 = Math.max(z1, z)
        }
        low[0] = x0
        low[1] = y0
        low[2] = z0
        high[0] = x1
        high[1] = y1
        high[2] = z1
      }
    },
    draw(from: number, to: number, coats = 0) {
      if (to <= from) return
      gl.bindVertexArray(vao)
      if (coats) gl.drawArraysInstanced(gl.TRIANGLES, from, to - from, coats + 1)
      else gl.drawArrays(gl.TRIANGLES, from, to - from)
    },
    /** All that moves and is in sight. A bit further from the eye than `far` times its size is too small to be missed. */
    seen(see: Planes, eye: V3, far: number, cost: Counted) {
      gl.bindVertexArray(vao)
      for (let k = 0, first = -1; k * BIT < moving; k++) {
        const { low, high } = boxes[k]!
        const dx = low[0] + high[0] - 2 * eye[0]
        const dy = low[1] + high[1] - 2 * eye[1]
        const dz = low[2] + high[2] - 2 * eye[2]
        const span = (high[0] - low[0]) ** 2 + (high[1] - low[1]) ** 2 + (high[2] - low[2]) ** 2
        const near = far === Infinity || dx * dx + dy * dy + dz * dz < span * (far + 1) ** 2
        const on = near && seesBox(see, low, high)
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

export function kit(gl: GL, pace: Pace) {
  const styles = new Map<Style, Programs>()
  const flat = {
    still: pass(gl, VERTEX, NOTHING), copy: pass(gl, VERTEX, NOTHING, ['COPY']), live: pass(gl, VERTEX, NOTHING, ['LIVE']),
    land: pass(gl, LAND_VERTEX, NOTHING),
  }
  const plain = gl.createSampler()
  gl.samplerParameteri(plain, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.samplerParameteri(plain, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  const drawing = marks(gl)
  let tiles: WebGLTexture | null = null
  const parts = {
    air: air(gl), live: stream(gl), grass: tufts(gl), cover: cover(gl), wind: wind(gl),
    dust: pass(gl, POLLEN, MOTES),
    sharp: target(gl, 'shadow'), wide: target(gl, 'shadow'), moving: target(gl, 'shadow'),
    screen: target(gl, 'picture'), corners: target(gl, 'colour'), ao: pass(gl, FULL, CORNERS),
    soft: target(gl, 'colour'), blur: pass(gl, FULL, BOKEH),
    scatter: target(gl, 'colour'), scatterLight: pass(gl, FULL, SCATTER),
    // The mirror's own, so that nothing is made anew when the size changes twice a picture.
    small: target(gl, 'picture'),
    // For what is not finished when he is on it.
    done: target(gl, 'colour'), few: target(gl, 'colour'),
  }
  return {
    ...parts, flat, pace, plain,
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
      gl.deleteSampler(plain)
      gl.deleteTexture(tiles)
      for (const p of Object.values(parts)) p.dispose()
      for (const p of [...Object.values(flat), ...[...styles.values()].flatMap((s) => Object.values(s))]) p?.dispose()
    },
  }
}
export type Kit = ReturnType<typeof kit>
