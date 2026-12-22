// The words on the frame's edge say how the window with the keys goes on stream and comes off (play-w3d: Alt+digit
// put a game on stream but only focused chat, a terminal or the inbox, and nothing on screen said what then).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { camCorner, deskProblems, onAir, windowOf } from '../../sim/systems/desk'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { liveKey } from '../keys'
import type { KeyPress } from '../keys'
import { paneOfKey } from '../panes'
import { AirHint, airKeys, halfArrows } from './AirHint'

function live(): GameState {
  const s = createGame(3)
  dispatch(s, { type: 'clock/goLive' })
  return s
}

const press = (s: GameState, code: string): void => {
  const k: KeyPress = { code, key: code, alt: true }
  for (const a of liveKey(k, s) ?? []) dispatch(s, a)
}

/** The share of the frame the pane holds. */
const held = (s: GameState, pane: PaneId): number =>
  (onAir(s.desk).panes[pane] ?? 0) / (s.desk.frame.w * s.desk.frame.h)

/** The words for each key, as the edge shows them. */
const said = (s: GameState): string[] => airKeys(s).map((k) => `${k.key} ${k.words}`)

describe('the on-air words', () => {
  // play-w3d: Alt+Enter on a window that already filled the frame took it off air and left the frame empty.
  it('say, for a tool Alt+digit only focused, how Alt+Enter puts it on stream and Alt+Backspace takes it off', () => {
    const s = live()
    press(s, 'Digit4')
    expect(held(s, 'term:1')).toBe(0)
    expect(said(s)).toEqual(['↵ put claude 1 on air'])
    press(s, 'Enter')
    expect(held(s, 'term:1')).toBeGreaterThan(0.8)
    expect(said(s)).toEqual(['⌫ take claude 1 off air'])
    press(s, 'Enter')
    expect(held(s, 'term:1')).toBeGreaterThan(0.8) // Alt+Enter never empties the frame
    press(s, 'Backspace')
    expect(held(s, 'term:1')).toBe(0)
    press(s, 'Digit1')
    expect(said(s)).toEqual(['↵ put Chat on air'])
  })

  it('say a game half on stream fills it, and Alt+Enter does', () => {
    const s = live()
    press(s, 'Digit4')
    press(s, 'ArrowLeft')
    press(s, 'Digit2')
    const half = held(s, 'gacha')
    expect(half).toBeGreaterThan(0.3)
    expect(half).toBeLessThan(0.6)
    expect(said(s)).toEqual(['↵ fill the stream with Gacha Gamblor', '⌫ off'])
    press(s, 'Enter')
    expect(held(s, 'gacha')).toBeGreaterThan(0.8)
  })

  // verify-tidyui-w3f-r1: mid-prompt, Alt+Backspace edits the prompt, and with claude 1 filling the frame the edge then
  // said nothing at all, though the arrows still put it in half the stream.
  it('drop the off-air key while text is typed, and keep the arrows, named, when nothing else is left', () => {
    const s = live()
    press(s, 'Digit4')
    press(s, 'Enter')
    dispatch(s, { type: 'agents/key', term: 1, key: 'o' })
    expect(said(s)).toEqual([])
    const html = renderToStaticMarkup(<AirHint s={s} />)
    expect(html).not.toContain('⌫')
    expect(html).toMatch(/(⌥|Alt )←→<\/kbd><span class="w">claude 1 in half<\/span>/)
    press(s, 'ArrowLeft')
    expect(held(s, 'term:1')).toBeGreaterThan(0.3)
    expect(held(s, 'term:1')).toBeLessThan(0.6)
  })

  it('are drawn with their keys while live, and not on the bench', () => {
    const s = live()
    press(s, 'Digit4')
    const html = renderToStaticMarkup(<AirHint s={s} />)
    expect(html).toMatch(/<kbd class="sm-key">(⌥|Alt )↵<\/kbd><span class="w">put claude 1 on air<\/span>/)
    expect(html).toContain('half')
    expect(renderToStaticMarkup(<AirHint s={createGame(3)} />)).toBe('')
  })

  // verify-keysplay-w3e-r1: with the face filling the frame the words said "take claude 1 off air" while claude 1 lay
  // hidden under it, and pressing Alt+Enter as they said, twice, left only the face on air.
  it('say, with the face filling the frame, that Alt+Enter puts the focused window on air, and it then shows', () => {
    const s = live()
    press(s, 'Digit4')
    press(s, 'Enter')
    press(s, 'Digit0') // the face fills the frame
    expect(held(s, 'term:1')).toBe(0)
    expect(said(s)).toEqual(['↵ put claude 1 on air'])
    press(s, 'Enter')
    expect(held(s, 'term:1')).toBeGreaterThan(0.8)
    expect(windowOf(s.desk, 'facecam')!.rect).toEqual(camCorner(s.desk.frame))
    expect(said(s)).toEqual(['⌫ take claude 1 off air'])
  })

  // verify-keysplay-w3e-r1: "⌥←→ half" was offered for the inbox, Deadwatch and the Roblox window, too wide for the
  // 6-column frame's left half: the arrows only said "That part of the frame is too small".
  it('offer only the arrows that put the focused window in half the stream', () => {
    const s = live()
    press(s, 'Digit4')
    expect(halfArrows(s)).toBe('←→')
    press(s, 'Digit9')
    expect(s.desk.focus).toBe('inbox')
    expect(halfArrows(s)).toBe('↑↓')
    expect(renderToStaticMarkup(<AirHint s={s} />)).not.toContain('←→')
    press(s, 'ArrowUp')
    expect(held(s, 'inbox')).toBeGreaterThan(0.3)
  })

  // verify-keysplay-w3e-r2: in the 7-column frame Deadwatch's home crosses the frame's last column, and the build
  // swapped in from minimized remembered cells inside the frame: "take X off air" left X on air, and the words then
  // said to fill the stream with it again.
  it('take a window off air when they say so, in the 7-column frame too', () => {
    for (const keys of [['Digit3'], ['Digit3', 'Digit8']]) {
      const s = fixtureState('playtest', 7)
      expect(s.desk.frame.w).toBe(7)
      for (const k of keys) press(s, k)
      const pane = s.desk.focus
      press(s, 'Enter')
      expect(said(s)[0]).toMatch(/^⌫ take .* off air$/)
      press(s, 'Backspace')
      expect(held(s, pane)).toBe(0)
      expect(said(s)[0]).toMatch(/^↵ put .* on air$/)
    }
  })

  it('name what their first key then does, for every window of every live fixture', () => {
    for (const name of ['midRun', 'lateRun', 'playtest'] as const) {
      const base = fixtureState(name, 7)
      for (let digit = 1; digit <= 9; digit++) {
        const s = structuredClone(base)
        press(s, `Digit${digit}`)
        if (s.desk.focus !== paneOfKey(digit)) continue // not on this desk
        for (let round = 0; round < 3; round++) {
          const pane = s.desk.focus // a window taken off with nowhere to go minimizes, and the keys move on
          const first = airKeys(s)[0]
          if (!first) break
          press(s, first.key === '↵' ? 'Enter' : 'Backspace')
          const at = `${name}, ${pane}, round ${round}: ${first.key} ${first.words}`
          if (first.key === '⌫') expect(held(s, pane), at).toBe(0)
          else expect([windowOf(s.desk, pane)!.rect, held(s, pane) > 0], at).toEqual([s.desk.frame, true])
          expect(deskProblems(s.desk), at).toEqual([])
        }
      }
    }
  })

  // verify-keysplay-w3e-r2: from a half the words said "fill the stream with Chat", so off air took two presses.
  it('offer Alt+Backspace off air in one press from a half, and it takes the window off', () => {
    const s = live()
    press(s, 'Digit1')
    press(s, 'ArrowLeft')
    expect(held(s, 'chat')).toBeGreaterThan(0.3)
    expect(said(s)).toEqual(['↵ fill the stream with Chat', '⌫ off'])
    expect(renderToStaticMarkup(<AirHint s={s} />)).toMatch(/<kbd class="sm-key">(⌥|Alt )⌫<\/kbd><span class="off">off<\/span>/)
    press(s, 'Backspace')
    expect(held(s, 'chat')).toBe(0)
    expect(said(s)).toEqual(['↵ put Chat on air']) // off air: Alt+Enter's is the one way
    press(s, 'Digit1')
    press(s, 'Enter')
    expect(said(s)).toEqual(['⌫ take Chat off air']) // filling the frame: Alt+Backspace's is the one way
  })
})
