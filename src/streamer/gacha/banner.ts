// Where the short banner of a Legendary without a show ("Legendary!") sits on the board. It centres 57% down the board,
// under Gamblor's chin, unless what covers the view (the desk's facecam) reaches it: then it moves beside the cover, a
// little smaller if it must, or under it (play-first10: with Gacha on the frame's top half, the facecam hid the right
// of "Legendary!").
import type { Cover } from './GachaView'

/** Clear space kept between the banner and the cover or the board's edge. */
const GAP = 8
/** The banner pops in at up to this scale about its centre (GachaView.css @keyframes gg-banner). */
const POP = 1.14
/** The smallest the banner shrinks to stay beside the cover, at its row, rather than drop under it over the bins. */
const MIN_FIT = 0.7

/**
 * The banner's centre in the board's pixels. `board` is the board in the view's pixels, `cover` the cover in the view's
 * pixels, `w0` and `h0` the banner's size at rest. Null when the usual place is clear: the stylesheet's centre stands.
 */
export function bannerAt(
  board: Cover,
  cover: Cover | null,
  w0: number,
  h0: number,
): { x: number; y: number; fit: number } | null {
  if (!cover) return null
  const w = w0 * POP
  const h = h0 * POP
  const c = { x: cover.x - board.x, y: cover.y - board.y, w: cover.w, h: cover.h }
  const hits = (x: number, y: number): boolean =>
    x - w / 2 < c.x + c.w + GAP && c.x - GAP < x + w / 2 && y - h / 2 < c.y + c.h + GAP && c.y - GAP < y + h / 2
  const x = board.w / 2
  const y = board.h * 0.57
  if (!hits(x, y)) return null
  const left = c.x - GAP // the room left of the cover, and right of it
  const right = board.w - (c.x + c.w + GAP)
  const room = Math.max(left, right) - GAP
  const fit = Math.min(1, room / w)
  if (fit >= MIN_FIT && left >= right) return { x: Math.min(x, left / 2 + GAP / 2), y, fit }
  if (fit >= MIN_FIT) return { x: Math.max(x, board.w - right / 2 - GAP / 2), y, fit }
  const below = c.y + c.h + GAP + h / 2
  if (below + h / 2 <= board.h) return { x, y: below, fit: 1 }
  return null
}
