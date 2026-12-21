// Leaving Deadwatch's gun a moment (user, 2026-12-19): "you do have to play deadwatch to build up a critical audience
// again. but you can do that". A climb is Deadwatch all day, and a player on it still has to type a prompt, answer a
// card or answer an ask now and then: with Deadwatch on stream and the keys away, its reports say "unfocused"
// (DeadwatchView's focused()), and for DEADWATCH.awaySec chat reads a paused game, not an idle one. Regression
// (play3-climb, climb2 day 22, by hand in Chrome): at interest 22.5 a 12-s prompt and the asks clicked on the way back
// took interest to 0 within 5 s of leaving (idle Deadwatch reads -0.5 at once) and chat left 15 s later: -6,980 fans.
// Idle for a minute still ends the stream.
import { describe, expect, it } from 'vitest'
import { CLIMBERS, botActions, makeBot } from '../../bot'
import type { Bot } from '../../bot'
import { dispatch, step } from '../../core'
import { fixtureState } from '../../fixtures'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { deadwatchHands, playDeadwatch } from './play'

type Away = 'prompt' | 'ask' | 'still'

/**
 * A day of the ordinary hand's climb from the floor; at 200 s interest is where `at` puts it and the hands leave the
 * gun for `sec` seconds: a prompt typed into terminal 1 (the desk's focus there, a key every quarter second), an ask
 * answered in chat (the focus on chat), or the hands still on Deadwatch's window and doing nothing. Deadwatch stays on
 * stream, its match running; then the keys come back (Alt+3) and the hand plays on. How the stream ended.
 */
function leave(seed: number, at: number, sec: number, how: Away): string {
  const s = fixtureState('floored', seed)
  const bot = makeBot(CLIMBERS.ordinary, seed)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  for (const a of botActions(s, bot)) dispatch(s, a)
  dispatch(s, { type: 'clock/goLive' })
  const term = s.agents.terminals[0]!
  let from: number | null = null
  let nextKey = 0
  while (s.clock.phase === 'live') {
    const now = s.clock.sec
    if (from === null && now >= 200) {
      from = now
      s.audience.interest = at
      if (how === 'prompt') dispatch(s, { type: 'desk/focus', pane: `term:${term.id}` })
      if (how === 'ask') dispatch(s, { type: 'desk/focus', pane: 'chat' })
    }
    const away = from !== null && now < from + sec
    if (from !== null && !away && now - TICK_SEC < from + sec) dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    if (away) awayTick(s, bot, how, term.id, now >= nextKey ? (nextKey = now + 0.25) : 0)
    else for (const a of botActions(s, bot)) dispatch(s, a)
    step(s, TICK_SEC)
  }
  return s.clock.endedBy ?? 'none'
}

/** A tick with the hands off the gun: the match runs on with nobody at it, reporting where the keys are. */
function awayTick(s: GameState, bot: Bot, how: Away, term: number, key: number): void {
  bot.deadwatch ??= deadwatchHands('ordinary', 1)
  for (const a of playDeadwatch(bot.deadwatch, TICK_SEC, how === 'still' ? 'still' : 'away')) dispatch(s, a)
  if (how === 'prompt' && key > 0) dispatch(s, { type: 'agents/mash', term, keys: 1 })
}

describe('leaving Deadwatch a moment', () => {
  it('keeps a climbing stream alive through 20 s away for a prompt or an ask, from interest 20 (climb2 day 22)', () => {
    for (const seed of [1, 2, 3, 2111]) {
      expect(leave(seed, 22.5, 20, 'prompt'), `seed ${seed}, prompt, 22.5`).toBe('time')
      expect(leave(seed, 20, 20, 'prompt'), `seed ${seed}, prompt, 20`).toBe('time')
      expect(leave(seed, 20, 20, 'ask'), `seed ${seed}, ask, 20`).toBe('time')
    }
  })

  it('still ends a stream left a minute: the keys away, or the hands still on the gun', () => {
    for (const seed of [1, 2]) {
      expect(leave(seed, 30, 60, 'prompt'), `seed ${seed}, prompt`).toBe('dead')
      expect(leave(seed, 30, 60, 'still'), `seed ${seed}, still`).toBe('dead')
    }
  })
})
