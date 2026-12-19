// play-first10: with Gacha Gamblor on the frame's top half, the facecam (top right) hid the right of "Legendary!".
import { describe, expect, it } from 'vitest'
import { bannerAt } from './banner'

// Gacha on the top half of an 830 px frame: an 810x270 board under the logo, the facecam's 228x200 in the top right.
const board = { x: 10, y: 54, w: 810, h: 270 }
const cam = { x: 602, y: 0, w: 228, h: 200 }
const clear = (at: { x: number; y: number }, w: number, h: number): boolean => {
  const c = { x: cam.x - board.x, y: cam.y - board.y, w: cam.w, h: cam.h }
  return at.x + w / 2 <= c.x || at.x - w / 2 >= c.x + c.w || at.y - h / 2 >= c.y + c.h || at.y + h / 2 <= c.y
}

describe('a big win banner', () => {
  it('moves out from under the facecam, staying on the board', () => {
    const at = bannerAt(board, cam, 420, 110)!
    expect(at).not.toBeNull()
    expect(clear(at, 420, 110)).toBe(true)
    expect(at.x - 210).toBeGreaterThanOrEqual(0)
    expect(at.y + 55).toBeLessThanOrEqual(board.h)
  })

  it('stays in the middle when nothing covers its row', () => {
    expect(bannerAt(board, null, 420, 110)).toBeNull()
    expect(bannerAt({ x: 10, y: 54, w: 810, h: 700 }, { x: 602, y: 0, w: 228, h: 120 }, 420, 110)).toBeNull()
  })

  it('goes under the cover when neither side has room', () => {
    const narrow = { x: 10, y: 54, w: 480, h: 400 }
    const at = bannerAt(narrow, { x: 200, y: 0, w: 228, h: 200 }, 420, 110)!
    expect(at.fit).toBe(1)
    expect(at.y - 55).toBeGreaterThanOrEqual(200 - 54)
  })
})

describe('a big win banner a little too wide for the room beside the facecam', () => {
  it('shrinks to fit beside it, at its row, rather than drop over the bins', () => {
    const at = bannerAt(board, { x: 488, y: 0, w: 228, h: 200 }, 520, 66)!
    expect(at.fit).toBeLessThan(1)
    expect(at.fit).toBeGreaterThanOrEqual(0.7)
    expect(at.y).toBe(board.h * 0.4)
    expect(at.x + (520 * at.fit) / 2).toBeLessThanOrEqual(488 - board.x)
  })
})
