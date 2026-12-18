// play-first10: the inbox, opened over chat, stayed over it while the player worked elsewhere, so the asks and the
// rainbow names went unseen for half a minute at a time.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../../sim/core'
import { windowOf } from '../../../sim/systems/desk'
import type { GameState } from '../../../sim/types'
import { stepAside } from './aside'

function liveWithInbox(): GameState {
  const s = createGame(3)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/focus', pane: 'inbox' })
  return s
}

const overChat = (s: GameState): boolean => {
  const w = windowOf(s.desk, 'inbox')!
  const c = windowOf(s.desk, 'chat')!.rect
  const r = w.rect
  return !w.minimized && r.c < c.c + c.w && c.c < r.c + r.w && r.r < c.r + c.h && c.r < r.r + r.h
}

describe('the inbox over chat', () => {
  it('opens over chat, and minimizes once the keys go to another window', () => {
    const s = liveWithInbox()
    expect(overChat(s)).toBe(true)
    expect(stepAside(s)).toEqual([])
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    for (const a of stepAside(s)) dispatch(s, a)
    expect(windowOf(s.desk, 'inbox')!.minimized).toBe(true)
    expect(s.desk.focus).toBe('term:1')
    // Alt+9 brings it back where it was.
    const at = { ...windowOf(s.desk, 'inbox')!.rect }
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    expect(windowOf(s.desk, 'inbox')!.rect).toEqual(at)
  })

  it('stays while chat lies over it, and on air', () => {
    const s = liveWithInbox()
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(stepAside(s)).toEqual([])
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    expect(stepAside(s)).toEqual([])
    const t = liveWithInbox()
    dispatch(t, { type: 'desk/air', pane: 'inbox', zone: 'fill' })
    dispatch(t, { type: 'desk/focus', pane: 'term:1' })
    expect(stepAside(t)).toEqual([])
  })
})
