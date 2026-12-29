// Everything the painter keeps on the graphics card: the programs of a style, what is new in every picture, and the parts
// of one map.
import { FLOATS, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Style, World } from '../types'
import { cover } from './cover'
import { crowd } from './crowd'
import { FULL, pass, target, type GL } from './gpu'
import { ground } from './ground'
import { INK, STICKER } from './ink'
import { air } from './light'
import { marks } from './marks'
import { OLD_COLOURS, OLD_SCREEN } from './old'
import { SKY, SKY_VERTEX } from './sky'
import { LAND_FRAGMENT, LAND_VERTEX } from './soil'
import { blocks, copies, loose } from './still'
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
    ink: pass(gl, FULL, INK, s),
    sticker: pass(gl, FULL, STICKER, s),
    colours: style === '1985' ? pass(gl, FULL, OLD_COLOURS) : null,
    tube: style === '1985' ? pass(gl, FULL, OLD_SCREEN) : null,
  }
}
export type Programs = ReturnType<typeof programs>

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

export function kit(gl: GL) {
  const styles = new Map<Style, Programs>()
  const flat = {
    still: pass(gl, VERTEX, NOTHING), copy: pass(gl, VERTEX, NOTHING, ['COPY']), live: pass(gl, VERTEX, NOTHING, ['LIVE']),
    land: pass(gl, LAND_VERTEX, NOTHING),
  }
  const drawing = marks(gl)
  let tiles: WebGLTexture | null = null
  const parts = {
    air: air(gl), live: stream(gl), grass: tufts(gl), cover: cover(gl), wind: wind(gl),
    sharp: target(gl, 'shadow'), wide: target(gl, 'shadow'), moving: target(gl, 'shadow'),
    screen: target(gl, 'picture'), him: target(gl, 'picture'),
    // The mirror's own, so that nothing is made anew when the size changes twice a picture.
    small: target(gl, 'picture'), smallHim: target(gl, 'picture'),
    // For what is not finished when he is on it.
    done: target(gl, 'colour'), few: target(gl, 'colour'),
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
export type Kit = ReturnType<typeof kit>
