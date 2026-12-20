import { describe, expect, it } from 'vitest'
import { fixtureState } from '../../sim/fixtures'
import { windowOf } from '../../sim/systems/desk'
import { act, newGame } from '../../sim/testkit'
import { GACHA_DROP, ROBLOX_SKY } from '../desk/camFit'
import { camCover } from './camCover'

describe('camCover', () => {
  it('is the facecam over a window body, in the body pixels', () => {
    const s = newGame()
    act(s, { type: 'desk/preset', slot: 1 }) // Split: Gacha in the frame's right half, the facecam over its top
    const c = camCover(s, 'gacha')!
    // Gacha spans c3..c5 (346 px), the facecam c4..c5: drawn 4 px under Gacha's title bar, which it leaves whole
    // (play-w3d), in the body's top-right corner, right of the board's middle where the balls drop (play3, camFit).
    expect(c.y).toBe(4)
    expect(c.x + c.w).toBe(346)
    expect(c.x).toBeGreaterThanOrEqual(346 / 2 + 346 * GACHA_DROP)
    expect(c.h).toBeGreaterThan(100)
  })

  it('is null for a window the facecam does not reach, and once the facecam is minimised', () => {
    const s = newGame()
    act(s, { type: 'desk/preset', slot: 1 })
    expect(camCover(s, 'chat')).toBeNull()
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'facecam')!.id })
    expect(camCover(s, 'gacha')).toBeNull()
  })

  it('is the facecam over the playtest, so a bug that shows only under it is not counted as on screen', () => {
    // The playtest stage as the game lays it out: the Roblox window's body is 818 x 480 and the facecam sits on its
    // top right. The Roblox window hands this to BuildView as `cover` (verify-buildsfix-w3c-r2).
    // It keeps above the playtest's sky line (play3: it lay over the course ahead), in the body's top-right corner.
    const c = camCover(fixtureState('playtest'), 'roblox')!
    expect(c.y).toBe(4)
    expect(c.x + c.w).toBe(818)
    expect(c.y + c.h).toBeLessThanOrEqual(480 * ROBLOX_SKY)
  })
})
