// Regression (play3): the facecam lay over the play: Deadwatch's targets and HUD, a playtest's course ahead, Gacha
// Gamblor's drop and a full-frame terminal's log. It now shrinks in its corner until the window under it is clear.
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { PaneId, Zone } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { CAM_MIN_SCALE, GACHA_DROP, ROBLOX_SKY, deadwatchKeep, underCam } from './camFit'
import { faceBox, meets } from './geometry'

const BAR = 32

/** The late run, built once: every pane a run can have (a fixture takes seconds to play up to). */
let late: GameState | null = null
const lateRun = (): GameState => structuredClone((late ??= fixtureState('lateRun', 7)))

function onAir(pane: PaneId, zone: Zone): GameState {
  const s = lateRun()
  dispatch(s, { type: 'desk/preset', slot: 0 })
  dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  dispatch(s, { type: 'desk/air', pane, zone })
  return s
}

/** The cam, and the body of the window under it, in stage px. */
function camOver(s: GameState) {
  const face = windowOf(s.desk, 'facecam')!
  const cam = faceBox(s.desk)!
  const under = underCam(s.desk, face)!
  const r = rectPx(under.rect)
  const body = { x: r.x, y: r.y + BAR, width: r.width, height: r.height - BAR }
  return { cam, under, body, local: { ...cam, x: cam.x - body.x, y: cam.y - body.y } }
}

describe('the facecam over the play', () => {
  it.each(['fill', 'left', 'right', 'top', 'bottom', 'tl', 'tr', 'bl', 'br'] as const)(
    'Deadwatch at %s: neither the level the dead walk at, nor the HUD, under it',
    (zone) => {
      const s = onAir('deadwatch', zone)
      const { under, body, local } = camOver(s)
      if (under.active !== 'deadwatch') return // the zone is too small for it: refused
      expect(deadwatchKeep(body.width, body.height).some((b) => meets(b, local))).toBe(false)
    },
  )

  it('Deadwatch filling a 6-column frame: the cam keeps its size, in the room over the dead', () => {
    const { cam } = camOver(onAir('deadwatch', 'fill'))
    expect(cam.width).toBe(228)
  })

  it.each(['fill', 'top', 'left', 'tr'] as const)('a playtest at %s: the cam stays in its sky', (zone) => {
    const s = onAir('roblox', zone)
    const { under, body, local } = camOver(s)
    if (under.active !== 'roblox') return
    expect(local.y + local.height).toBeLessThanOrEqual(body.height * ROBLOX_SKY)
  })

  it("Gacha Gamblor in the Split layout: the cam keeps right of the board's middle, standing taller", () => {
    const s = lateRun()
    dispatch(s, { type: 'desk/preset', slot: 1 })
    const { under, body, local } = camOver(s)
    expect(under.active).toBe('gacha')
    expect(local.x).toBeGreaterThanOrEqual(body.width / 2 + body.width * GACHA_DROP)
    expect(local.height).toBeGreaterThan(local.width)
  })

  it("a terminal under it: it takes at most half the log's height", () => {
    const s = lateRun()
    dispatch(s, { type: 'desk/preset', slot: 0 })
    dispatch(s, { type: 'desk/air', pane: 'gacha', zone: 'fill' })
    dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'top' })
    const { under, body, cam } = camOver(s)
    expect(under.active).toBe('term:1')
    expect(cam.height).toBeLessThanOrEqual((body.height - 28 - 96) / 2)
  })

  it('over chat it keeps its size, and never goes under its smallest', () => {
    const s = onAir('chat', 'fill')
    expect(camOver(s).cam.width).toBe(228)
    for (const zone of ['top', 'tr', 'right'] as const) {
      const { cam } = camOver(onAir('deadwatch', zone))
      expect(cam.width).toBeGreaterThanOrEqual(Math.round(228 * CAM_MIN_SCALE))
    }
  })
})

// Regression (verify-desk-w3k-r1): moved by the player over a full-frame Deadwatch, the cam shrank in its corner and still
// covered the score and kills (top left), the health (bottom left) or the gun (bottom right), and in the middle the
// targets. Where its corner cannot be cleared it slides off the play, inside the frame.
describe('the facecam moved over a full-frame Deadwatch', () => {
  const corners = { 'top left': [0, 0], 'bottom left': [0, 6], 'bottom right': [4, 6], middle: [2, 3] } as const
  it.each(Object.keys(corners) as (keyof typeof corners)[])('at the %s: neither the level the dead walk at, nor the HUD, under it, on air', (where) => {
    const s = onAir('deadwatch', 'fill')
    const face = windowOf(s.desk, 'facecam')!
    const [c, r] = corners[where]
    face.rect = { c, r, w: 2, h: 2 }
    const { under, body, local, cam } = camOver(s)
    expect(under.active).toBe('deadwatch')
    expect(deadwatchKeep(body.width, body.height).some((b) => meets(b, local))).toBe(false)
    const F = rectPx(s.desk.frame)
    expect(cam.x >= F.x && cam.y >= F.y && cam.x + cam.width <= F.x + F.width && cam.y + cam.height <= F.y + F.height).toBe(true)
    expect(cam.width).toBeGreaterThanOrEqual(Math.round(rectPx(face.rect).width * CAM_MIN_SCALE))
  })
})
