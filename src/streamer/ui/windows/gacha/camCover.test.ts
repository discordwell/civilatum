import { describe, expect, it } from 'vitest'
import { windowOf } from '../../../sim/systems/desk'
import { act, newGame } from '../../../sim/testkit'
import { camCover } from './camCover'

describe('camCover', () => {
  it('is the facecam over a window body, in the body pixels', () => {
    const s = newGame()
    act(s, { type: 'desk/preset', slot: 1 }) // Split: Gacha in the frame's right half, the facecam over its top
    const c = camCover(s, 'gacha')!
    // Gacha spans c3..c5 (346 px), the facecam c4..c5 (228 px): it covers the body's right 228 px, under the bar.
    expect(c).toEqual({ x: 118, y: 0, w: 228, h: 200 - 32 })
  })

  it('is null for a window the facecam does not reach, and once the facecam is minimised', () => {
    const s = newGame()
    act(s, { type: 'desk/preset', slot: 1 })
    expect(camCover(s, 'chat')).toBeNull()
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'facecam')!.id })
    expect(camCover(s, 'gacha')).toBeNull()
  })
})
