// (user, 2026-12-06) While you are hangry the HUD's hunger readout is a click that opens Hungr, from anywhere: the way
// the hangry toast names ("Click Hungr up top"), since at a laptop in type mode every letter types.
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { ECONOMY, HANGRY_LINE, HUNGR } from '../../sim/systems/economy'
import { holdOthersStill } from '../../sim/testkit'
import type { GameState, SpotId } from '../../sim/types'
import { spot } from '../../sim/world'
import { sfx } from '../audio'
import { Hud } from '../shell/Hud'
import { loadState } from '../store'
import { openPhone, takePhone } from './phone'

vi.mock('../audio', async (original) => ({ ...(await original<typeof import('../audio')>()), sfx: vi.fn() }))

/** Day 1, nobody else moving, the store on it, hangry: at the work laptop, or standing at a spot. */
function hangryAt(where: 'work' | SpotId): GameState {
  const s = createGame(5)
  holdOthersStill(s)
  dispatch(s, { type: 'clock/startDay' })
  s.economy.hunger = ECONOMY.hangryBelow - 5
  if (where === 'work') {
    s.player.view = 'work'
    s.player.x = 12
  } else {
    s.player.view = spot(where).place
    s.player.x = spot(where).x
  }
  loadState(s)
  takePhone()
  return s
}

beforeEach(() => {
  vi.mocked(sfx).mockClear()
})

describe('the HUD while you are hangry', () => {
  it('is a button that says the word the hangry toast names', () => {
    const s = hangryAt('work')
    const html = renderToStaticMarkup(<Hud />)
    expect(html).toMatch(new RegExp(`<button[^>]*aria-label="Hangry. Order ${HUNGR}"`))
    expect(html).toContain(`class="hud-hungr">${HUNGR}<`)
    expect(HANGRY_LINE).toContain(`Click ${HUNGR} up top`)
    s.economy.hunger = ECONOMY.hangryBelow + 5
    expect(renderToStaticMarkup(<Hud />)).not.toContain('hud-hunger-go')
  })

  it('stands you up at a laptop and asks the world for the phone', () => {
    const s = hangryAt('work')
    openPhone()
    expect(s.player.view).toBe('room')
    expect(takePhone()).toBe(true)
    expect(takePhone()).toBe(false) // once
  })

  it('opens the phone where you stand, out in the building', () => {
    const s = hangryAt('lobby/mail')
    openPhone()
    expect(s.player.view).toBe('lobby')
    expect(takePhone()).toBe(true)
  })

  it('buzzes and opens nothing while your hands are busy', () => {
    const s = hangryAt('room/fridge')
    s.player.busy = { kind: 'eating', label: 'Eating', remaining: 3, total: 3, then: 'room', thenX: s.player.x }
    openPhone()
    expect(takePhone()).toBe(false)
    expect(vi.mocked(sfx).mock.calls.some(([name]) => name === 'deny')).toBe(true)
  })
})
