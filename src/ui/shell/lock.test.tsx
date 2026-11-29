// (user, 2026-11-27) "[the feed] has the advantage that you don't have to get up and get back in." What the screen
// shows of a locked work laptop: from the home laptop, a dark edge tab with a padlock and the word; sat at it, the
// lock screen instead of the desktop, with the code on your phone (user, 2026-11-28), so the inbox cannot be read
// until you have typed it.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { viewTripSec } from '../../sim/world'
import { BASE_MODS } from '../../sim/systems/upgrades'
import { WORK, workLocked } from '../../sim/systems/work'
import { TICK_SEC } from '../../sim/types'
import type { GameState } from '../../sim/types'
import { act, loadState } from '../store'
import { WRONG_MS } from '../work/LockScreen'
import { DayScreen } from './DayScreen'
import { addViewKeys, onKeyDown, UNLOCK_HOLD_MS } from './keys'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function play(s: GameState, sec: number): void {
  for (let t = 0; t < sec - 1e-9; t += TICK_SEC) step(s, TICK_SEC)
}

/** Day 1 with an email waiting, at the home laptop until the work laptop locks. */
function lockedWithMail(): { s: GameState; subject: string } {
  const s = createGame(3)
  s.mods.probeRate = 0
  s.mods.emailTimeMult = 100
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'home' })
  play(s, BASE_MODS.awayGraceSec + 1)
  expect(workLocked(s)).toBe(true)
  const email = s.work.emails.find((e) => e.state === 'open')
  expect(email).toBeDefined()
  loadState(s)
  return { s, subject: email!.subject }
}

const tabOf = (html: string) => html.match(/<button[^>]*class="lap-tab[^"]*"[^>]*>.*?<\/button>/s)?.[0] ?? ''
/** The lock screen's four boxes: their row's opening tag, then each box's class. */
const boxesOf = (html: string) => ({
  row: html.match(/<div[^>]*class="wl-boxes[^"]*"/)?.[0] ?? '',
  boxes: [...html.matchAll(/class="(wl-box(?: [^"]*)?)"/g)].map((m) => m[1]),
})
/** A key pressed on the real keyboard listener. */
const press = (key: string) =>
  onKeyDown({ key, repeat: false, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault() {} } as unknown as KeyboardEvent)
/** Sat at the locked work laptop with the code on the phone; the clock (performance.now) held at `at` ms. */
function atLockScreen(at: number): { s: GameState; code: string; clock: (ms: number) => void } {
  const { s } = lockedWithMail()
  dispatch(s, { type: 'player/look', view: 'work' })
  play(s, DESK_TO_BED + WORK.presence.codeSec + TICK_SEC)
  const now = vi.spyOn(performance, 'now').mockReturnValue(at)
  return { s, code: s.work.signin!.code, clock: (ms) => now.mockReturnValue(ms) }
}
const typeDigit = (digit: number) => act({ type: 'work/codeDigit', digit })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the locked work laptop on screen', () => {
  it('shows a dark edge tab with a padlock and "locked" from the home laptop, and no lamp', () => {
    const { s } = lockedWithMail()
    const tab = tabOf(renderToStaticMarkup(<DayScreen />))
    expect(tab).toContain('aria-label="Look at the work laptop: locked"')
    expect(tab).toContain('lap-locked')
    expect(tab).not.toContain('lap-lamp')
    expect(tab).not.toContain('lap-alert')
    s.mods.crossAlerts = true // the labelled alerts still come through
    expect(tabOf(renderToStaticMarkup(<DayScreen />))).toMatch(/lap-locked.*lap-alert/s)
  })

  it('covers the desktop with the lock screen when you sit down, shows the code on the phone, then hands you the inbox', () => {
    const { s, subject } = lockedWithMail()
    dispatch(s, { type: 'player/look', view: 'work' })
    play(s, DESK_TO_BED + TICK_SEC)
    expect(s.work.signin).not.toBeNull()
    const waiting = renderToStaticMarkup(<DayScreen />)
    expect(waiting).toContain('ws-locked')
    expect(waiting).toContain('wl-dots') // the code is on its way
    expect(waiting).not.toContain(subject)
    play(s, WORK.presence.codeSec)
    const code = s.work.signin!.code
    const shown = renderToStaticMarkup(<DayScreen />)
    expect(shown).toContain(`Your code is ${code.split('').join(' ')}`)
    expect(shown.match(/class="wl-box[ "]/g)).toHaveLength(WORK.presence.codeDigits)
    expect(shown).not.toContain(subject)
    for (const d of code) act({ type: 'work/codeDigit', digit: Number(d) })
    const inside = renderToStaticMarkup(<DayScreen />)
    expect(inside).not.toContain('ws-locked')
    expect(inside).toContain(subject)
  })

  // Regression (walk check): after one wrong digit every box stayed red for the rest of the visit, through the right
  // digits typed after it, so the screen said you were wrong when you were not.
  it('flashes the boxes red after a wrong digit only until the next digit, or a moment later', () => {
    const { code, clock } = atLockScreen(20_000)
    const otherThan = (d: string) => (Number(d) + 1) % 10
    typeDigit(otherThan(code[0]!))
    expect(boxesOf(renderToStaticMarkup(<DayScreen />)).row).toContain('wl-wrong')
    typeDigit(Number(code[0]))
    const oneIn = boxesOf(renderToStaticMarkup(<DayScreen />))
    expect(oneIn.row).not.toContain('wl-wrong') // the right digit ends it at once
    expect(oneIn.boxes).toEqual(['wl-box wl-box-on', 'wl-box wl-box-next', 'wl-box', 'wl-box'])
    typeDigit(otherThan(code[1]!))
    clock(20_000 + WRONG_MS - 1)
    expect(boxesOf(renderToStaticMarkup(<DayScreen />)).row).toContain('wl-wrong')
    clock(20_000 + WRONG_MS)
    const after = boxesOf(renderToStaticMarkup(<DayScreen />))
    expect(after.row).not.toContain('wl-wrong')
    expect(after.boxes).toEqual(['wl-box wl-box-next', 'wl-box', 'wl-box', 'wl-box']) // back to the first box, unblamed
  })

  it('lets a digit pressed before the code arrives flash and pass, so the code finds the boxes ready', () => {
    const { s } = lockedWithMail()
    dispatch(s, { type: 'player/look', view: 'work' })
    play(s, DESK_TO_BED + TICK_SEC)
    const now = vi.spyOn(performance, 'now').mockReturnValue(30_000)
    typeDigit(5)
    expect(boxesOf(renderToStaticMarkup(<DayScreen />)).row).toContain('wl-wrong')
    play(s, WORK.presence.codeSec)
    now.mockReturnValue(30_000 + WRONG_MS)
    const shown = renderToStaticMarkup(<DayScreen />)
    expect(shown).toContain(`Your code is ${s.work.signin!.code.split('').join(' ')}`)
    expect(boxesOf(shown).row).not.toContain('wl-wrong')
    expect(boxesOf(shown).boxes[0]).toBe('wl-box wl-box-next')
  })

  // Regression (walk check): the hold was tested only as a clock, so deleting it from the key path broke nothing.
  it('lets no digit reach the work laptop for a moment after the code goes in, so a fifth press answers no ping', () => {
    const { s, code, clock } = atLockScreen(10_000)
    const seen: string[] = []
    const off = addViewKeys('work', {
      current: (e) => {
        seen.push(e.key)
        return true
      },
    })
    try {
      for (const d of code) typeDigit(Number(d))
      expect(s.work.signin).toBeNull()
      clock(10_000 + UNLOCK_HOLD_MS - 1)
      press('1')
      expect(seen).toEqual([]) // the fifth digit: held
      press('a')
      expect(seen).toEqual(['a']) // only digits are held
      clock(10_000 + UNLOCK_HOLD_MS)
      press('1')
      expect(seen).toEqual(['a', '1'])
    } finally {
      off()
    }
  })
})
