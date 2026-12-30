// Two shadows: a sharp one round him, new in every picture, and a wide one that is kept until the eye has gone some way.
// What moves far from him has one of its own to lie in, as wide as the other.
import { add, dot, sub, type V3 } from '../../deadwatch/ending/mesh'
import type { Weather } from '../types'
import type { Piece } from './cuts'
import { fromSun, planes, SHARP, WIDE, type View } from './eye'
import type { GL } from './gpu'
import type { Kit } from './kit'
import { TINY } from './moving'
import { FAR, NEARBY, type Counted, type Much } from './still'

/** How far before the eye the wide one lies, and how far that may move before it is drawn again; on a weak machine. */
const AHEAD = 88, AGAIN = 10, SELDOM = 22
/** Where the sun goes round with him (roll/hours.ts) the wide one may be this much behind it: a degree and a half. */
const LAGS = 0.9997
/** What moves throws its far shadow anew in every picture, on a weak machine in every other: whoever is fast would leave it behind. */
const WAITS = (fine: number): number => (fine ? 0 : 1)
export const TEXELS: readonly [number, number] = [(2 * SHARP.half) / SHARP.texels, (2 * WIDE.half) / WIDE.texels]

/** `piece`: only that one, wherever the arrow has it now. */
export type Standing = (what: string, vp: Float32Array, much: Much, moving: boolean, piece?: Piece) => void

export function shadows(gl: GL, k: Kit, sky: Weather, view: View, foot: V3, fine: number, cost: Counted, turns = false) {
  const level = Math.hypot(view.ahead[0], view.ahead[2]) || 1
  const ahead: V3 = [view.ahead[0] / level, 0, view.ahead[2] / level]
  const sharp = fromSun(sky.sun, add(foot, ahead, 6), SHARP.half, SHARP.deep, SHARP.texels)
  const middle = add([view.at[0], foot[1], view.at[2]], ahead, AHEAD)
  const old = k.shadowed
  // tools/play throws away what is drawn until it takes a picture: there nothing drawn earlier can be kept.
  // What has been cut out of the world, or has been put back, throws its shadow anew.
  const gone = k.cuts.gone(), flat = gone ? k.holed : k.flat
  const stale = !old || old.gone !== gone || '__play' in window || Math.hypot(...sub(old.middle, middle)) > (fine ? AGAIN : SELDOM) || dot(old.sun, sky.sun) < (turns ? LAGS : 0.99999)
  const wide = stale ? fromSun(sky.sun, middle, WIDE.half, WIDE.deep, WIDE.texels) : old.vp
  /** What moves, as far as it can throw a shadow there. */
  const moving = (vp: Float32Array, far: number) => {
    flat.live.use()
    k.cuts.only(flat.live, 0)
    gl.uniformMatrix4fv(flat.live.at('vp'), false, vp)
    k.live.seen(planes(vp), view.at, far, cost)
    if (far !== Infinity) k.troupe.shadow(vp, cost, true)
  }
  return {
    sharp, wide, flat,
    /** The wide one is drawn again for this picture: whatever else can wait does. */
    wider: stale,
    /** `standing` draws all that stands still with a matrix; `moving` too what moves in crowds. `was` is told what the triangles were for. */
    draw(standing: Standing, was: (what: string) => void) {
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.2, 2)
      if (stale) {
        k.wide.begin(WIDE.texels, WIDE.texels)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        standing('wide shadow', wide, FAR, false)
      }
      const some = k.live.some()
      const pieces = k.cuts.pieces(view.at)
      const now = stale || pieces.length > 0 || ((some || !old.empty) && old.waits <= 0)
      if (now) {
        k.moving.begin(1024, 1024)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        moving(wide, TINY.shade * (fine ? 1 : 0.5))
        for (const p of pieces) standing('wide shadow', wide, FAR, false, p)
        was('wide shadow of what moves')
      }
      if (stale) k.shadowed = { sun: sky.sun, middle, vp: wide, empty: !some, gone, waits: WAITS(fine) }
      else if (now) Object.assign(old, { empty: !some, waits: WAITS(fine) })
      else old.waits--
      k.sharp.begin(SHARP.texels, SHARP.texels)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      const near = fine ? NEARBY : FAR
      standing('sharp shadow', sharp, near, true)
      for (const p of pieces) standing('sharp shadow', sharp, near, true, p)
      moving(sharp, Infinity)
      k.live.hero(cost)
      k.skin.shadow(sharp, cost)
      k.troupe.shadow(sharp, cost)
      was('sharp shadow of what moves')
      gl.disable(gl.POLYGON_OFFSET_FILL)
    },
  }
}
