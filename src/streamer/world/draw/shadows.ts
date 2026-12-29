// Two shadows: a sharp one round him, new in every picture, and a wide one that is kept until the eye has gone some way.
// What moves far from him has one of its own to lie in, as wide as the other.
import { add, dot, FLOATS, sub, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Weather } from '../types'
import { fromSun, type View } from './eye'
import type { GL } from './gpu'
import type { Kit } from './kit'
import type { Counted } from './still'

/** Metres to each side of its middle, metres towards the sun and away, and points across. */
const SHARP = { half: 21, deep: 90, texels: 2048 }
const WIDE = { half: 128, deep: 280, texels: 2048 }
/** How far before the eye the wide one lies, and how far that may move before it is drawn again. */
const AHEAD = 88, AGAIN = 10
export const TEXELS: readonly [number, number] = [(2 * SHARP.half) / SHARP.texels, (2 * WIDE.half) / WIDE.texels]

export type Standing = (vp: Float32Array, near: number, moving: boolean) => void

export function shadows(gl: GL, k: Kit, sky: Weather, view: View, foot: V3, live: Sink, hero: number, cost: Counted) {
  const level = Math.hypot(view.ahead[0], view.ahead[2]) || 1
  const ahead: V3 = [view.ahead[0] / level, 0, view.ahead[2] / level]
  const sharp = fromSun(sky.sun, add(foot, ahead, 6), SHARP.half, SHARP.deep, SHARP.texels)
  const middle = add([view.at[0], foot[1], view.at[2]], ahead, AHEAD)
  const old = k.shadowed
  // tools/play throws away what is drawn until it takes a picture: there nothing drawn earlier can be kept.
  const stale = !old || '__play' in window || Math.hypot(...sub(old.middle, middle)) > AGAIN || dot(old.sun, sky.sun) < 0.99999
  const wide = stale ? fromSun(sky.sun, middle, WIDE.half, WIDE.deep, WIDE.texels) : old.vp
  const moving = (vp: Float32Array, from: number, to: number) => {
    if (to <= from) return
    k.flat.live.use()
    gl.uniformMatrix4fv(k.flat.live.at('vp'), false, vp)
    k.live.draw(from, to)
    cost.triangles += (to - from) / 3
    cost.calls++
  }
  return {
    sharp, wide,
    /** `standing` draws all that stands still with a matrix; `moving` too what moves in crowds. */
    draw(standing: Standing) {
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.2, 2)
      if (stale) {
        k.wide.begin(WIDE.texels, WIDE.texels)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        standing(wide, 0.12, false)
      }
      const some = hero > 0
      if (some || stale || !old?.empty) {
        k.moving.begin(1024, 1024)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        moving(wide, 0, hero)
      }
      if (stale) k.shadowed = { sun: sky.sun, middle, vp: wide, empty: !some }
      else k.shadowed!.empty = !some
      k.sharp.begin(SHARP.texels, SHARP.texels)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      standing(sharp, 1, true)
      moving(sharp, 0, live.n / FLOATS)
      gl.disable(gl.POLYGON_OFFSET_FILL)
    },
  }
}
