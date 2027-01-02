// Two shadows: a sharp one round him, new in every picture, and a wide one that is kept until the eye has gone some way.
// What moves far from him has one of its own to lie in, as wide as the other.
import { add, dot, sub, type V3 } from '../../deadwatch/ending/mesh'
import type { Weather } from '../types'
import type { Piece } from './cuts'
import { fromSun, planes, SHARP, WIDE, type Falls, type View } from './eye'
import type { GL } from './gpu'
import type { Kit } from './kit'
import { TINY } from './moving'
import { FAR, NEARBY, type Counted, type Much, type Part } from './still'
import type { Turn } from './turns'

/** How far before the eye the wide one lies, and how far that may move before it is drawn again; on a weak machine. */
const AHEAD = 88, AGAIN = 10, SELDOM = 22
/** Where the sun goes round with him (roll/hours.ts) the wide one may be this much behind it: a degree and a half. */
const LAGS = 0.9997
/** What moves throws its far shadow anew in every picture, on a weak machine in every other: whoever is fast would leave it behind. */
const WAITS = (fine: number, easy: number): number => (easy ? easy : fine ? 0 : 1)
export const TEXELS: readonly [number, number] = [(2 * SHARP.half) / SHARP.texels, (2 * WIDE.half) / WIDE.texels]

/** The same of what stands still in the sharp one, on a weaker machine; and in how many parts each is drawn there, by how weak it is (turns.ts). On a good one the sharp one is drawn whole in every picture, and the other three came in one now and then: 870,000 triangles on top of 1,400,000 at the rocks, and that one was late (2027-01-01). */
const NEAR_AGAIN = 4
export interface InParts { near: number; wide: number; above: number; cover: number }
export const PARTS: readonly InParts[] = [{ near: 1, wide: 3, above: 2, cover: 2 }, { near: 2, wide: 5, above: 3, cover: 2 }, { near: 3, wide: 6, above: 4, cover: 3 }, { near: 4, wide: 8, above: 4, cover: 3 }]
/** And where somebody wants this one picture, or sees the first one of another place. */
export const AT_ONCE: InParts = { near: 1, wide: 1, above: 1, cover: 1 }
/** `piece`: only that one, wherever the arrow has it now. `only`: what stands still for good, or what may not; `part` of it. */
export type Standing = (what: string, vp: Float32Array, much: Much, moving: boolean, how?: { piece?: Piece; only?: 'stays' | 'stirs'; part?: Part; falls?: Falls | null }) => void

/** `easy`: how weak the machine is, 1 to 3, where that is made easier for it (the alp); 0: everything is drawn when it is due. */
export function shadows(gl: GL, k: Kit, sky: Weather, view: View, foot: V3, fine: number, cost: Counted, turns: boolean, easy: number, parts: InParts, turn: Turn, /** What of the sharp one is worth having: null, all of it. */ falls: Falls | null = null) {
  const level = Math.hypot(view.ahead[0], view.ahead[2]) || 1
  const ahead: V3 = [view.ahead[0] / level, 0, view.ahead[2] / level]
  // (Half as many points on a side are a quarter of what the weakest has to fill.)
  const dots = easy > 2 ? SHARP.texels / 2 : SHARP.texels, round = add(foot, ahead, 6)
  const middle = add([view.at[0], foot[1], view.at[2]], ahead, AHEAD)
  // What has been cut out of the world, or has been put back, throws its shadow anew.
  const gone = k.cuts.gone(), flat = gone ? k.holed : k.flat
  const turned = (sun: V3): boolean => dot(sun, sky.sun) < (turns ? LAGS : 0.99999)
  const was = k.wide.of
  // tools/play throws away what is drawn until it takes a picture: there nothing drawn earlier can be kept.
  const far = was ? Math.hypot(...sub(was.middle, middle)) : Infinity, stale = !was || was.gone !== gone || '__play' in window || far > (fine ? AGAIN : SELDOM) || k.wide.old || turned(was.sun)
  // What lies round him has the first turn: that he comes to the edge of soonest.
  const near = k.near.of, own = easy > 0, off = near ? Math.hypot(...sub(near.middle, round)) : Infinity
  if (own) k.near.plan(!near || near.gone !== gone || k.near.shown.w !== dots || off > NEAR_AGAIN || k.near.old || turned(near.sun) ? { sun: sky.sun, middle: round, vp: fromSun(sky.sun, round, SHARP.half, SHARP.deep, dots), gone } : null,
    near?.gone === gone && k.near.shown.w === dots && off < SHARP.half / 2 ? parts.near : 1, turn, (it) => it.gone === gone && Math.hypot(...sub(it.middle, round)) < SHARP.half / 2)
  k.wide.plan(stale ? { sun: sky.sun, middle, vp: fromSun(sky.sun, middle, WIDE.half, WIDE.deep, WIDE.texels), gone } : null, was?.gone === gone && far < WIDE.half / 2 ? parts.wide : 1, turn, (it) => it.gone === gone && Math.hypot(...sub(it.middle, middle)) < WIDE.half / 2)
  const wide = k.wide.of!.vp, sharp = own ? k.near.of!.vp : fromSun(sky.sun, round, SHARP.half, SHARP.deep, SHARP.texels)
  /** Another one is shown than in the last picture. */
  const other = was !== k.wide.of
  /** What moves, as far as it can throw a shadow there. */
  const moving = (vp: Float32Array, far: number) => {
    flat.live.use()
    k.cuts.only(flat.live, 0)
    gl.uniformMatrix4fv(flat.live.at('vp'), false, vp)
    k.live.seen(planes(vp), view.at, far, cost)
    if (far !== Infinity) k.troupe.shadow(vp, cost, true, easy > 1)
  }
  return {
    sharp, wide, flat, texels: [(2 * SHARP.half) / dots, TEXELS[1]] as const,
    /** The wide one is drawn again for this picture: whatever else can wait does. */
    wider: stale,
    /** `standing` draws all that stands still with a matrix; `moving` too what moves in crowds. `was` is told what the triangles were for. */
    draw(standing: Standing, was: (what: string) => void) {
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.2, 2)
      const plain: Much = easy ? { ...FAR, leaner: easy, grain: [FAR_GRAIN[easy]!, 0] } : FAR
      k.wide.draw((to, fresh) => {
        to.begin(WIDE.texels, WIDE.texels)
        if (fresh) gl.clear(gl.DEPTH_BUFFER_BIT)
      }, ({ vp }, part) => standing('wide shadow', vp, plain, false, { part }))
      const some = k.live.some(), pieces = k.cuts.pieces(view.at), { empty, waits } = k.stirred
      if (other || pieces.length > 0 || ((some || !empty) && waits <= 0)) {
        k.moving.begin(1024, 1024)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        moving(wide, TINY.shade * (fine ? 1 : 0.5))
        for (const piece of pieces) standing('wide shadow', wide, FAR, false, { piece })
        was('wide shadow of what moves')
        k.stirred = { empty: !some, waits: WAITS(fine, easy) }
      } else k.stirred.waits--
      const nearby: Much = fine ? NEARBY : FAR
      if (own) {
        k.near.draw((to, fresh) => {
          to.begin(dots, dots)
          if (fresh) gl.clear(gl.DEPTH_BUFFER_BIT)
        }, ({ vp }, part) => standing('sharp shadow', vp, { ...nearby, leaner: easy, grain: [NEAR_GRAIN[easy]!, 0] }, false, { only: 'stays', part }))
        k.sharp.take(k.near.shown)
        standing('sharp shadow', sharp, nearby, true, { only: 'stirs' })
      } else {
        k.sharp.begin(SHARP.texels, SHARP.texels)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        standing('sharp shadow', sharp, nearby, true, { falls })
      }
      for (const piece of pieces) standing('sharp shadow', sharp, nearby, true, { piece })
      moving(sharp, Infinity)
      k.live.hero(cost)
      k.skin.shadow(sharp, cost)
      k.snowed.shadow(sharp, cost)
      k.troupe.shadow(sharp, cost, false, easy > 1)
      was('sharp shadow of what moves')
      gl.disable(gl.POLYGON_OFFSET_FILL)
    },
  }
}
/** Corners that lie closer together than so many metres are one in the shadows of a weaker machine: a point of the wide one is 12 centimetres, and one of the sharp one 2, and 4 on the weakest. */
const FAR_GRAIN = [0.1, 0.2, 0.3, 0.5] as const, NEAR_GRAIN = [0, 0.03, 0.05, 0.08] as const
