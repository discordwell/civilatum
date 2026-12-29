// T takes the keys from the game under his hands (line.ts, keys.ts), and the match, the playtest and midnight wait on what the
// simulation is told of it (senses gameWaits, midLine). Regression (three newcomers, 2026-12-29): they typed "GET WRECKED ZOMBIE"
// after T and it reloaded the gun.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { createGame, dispatch, step } from '../sim/core'
import { CLOCK } from '../sim/systems/clock'
import { gameWaits } from '../sim/systems/senses'
import type { GameState } from '../sim/types'
import { liveKey } from './keys'
import { typedText } from './say'
import { act, getState, loadState, onEvents } from './store'
import { shoutOut } from './windows/chat/shout'

const said: string[] = []
onEvents((ev) => {
  if (ev.type === 'stream/calledOut') said.push('the ready line')
  if (ev.type === 'stream/said') said.push(ev.to ? `to ${ev.to}` : 'his own')
})

/** Day 3, live, his hands on Deadwatch, and nobody wants anything of him. */
function atDeadwatch(): GameState {
  const s = createGame(5)
  dispatch(s, { type: 'clock/skipTutorial' })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  s.chat.nextAsk = s.chat.nextRainbow = 1e6
  loadState(s)
  return getState()
}

/** Presses as the page hands them on; true when the desk took it and the game never saw it. */
function press(...keys: string[]): boolean {
  let taken = true
  for (const key of keys) {
    if (key === '…') {
      vi.advanceTimersByTime(3000)
      continue
    }
    const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key
    const out = liveKey({ code, key }, getState())
    taken &&= out !== null
    out?.forEach(act)
    vi.advanceTimersByTime(120)
  }
  return taken
}

beforeAll(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }))
beforeEach(() => {
  vi.advanceTimersByTime(5000)
  said.length = 0
})
afterAll(() => void vi.useRealTimers())

it.each([
  ['tt', ['the ready line']],
  ['ttt', ['the ready line']],
  ['tttttt', ['the ready line']],
  ['t…t', ['the ready line']], // read first, then said
  ['t⏎', ['the ready line']],
  ['t⎋', []],
  ['twasd⎋', []],
  ['tGET WRECKED⏎', ['his own']],
  ['tthat was close⏎', ['his own']],
])('after %s the game has its keys again', (keys, says) => {
  const s = atDeadwatch()
  const list = [...keys].map((k) => (k === '⏎' ? 'Enter' : k === '⎋' ? 'Escape' : k))
  press(list[0]!)
  expect(gameWaits(s)).toBe(true)
  expect(press(...list.slice(1))).toBe(true)
  vi.advanceTimersByTime(2000)
  for (let i = 0; i < 20; i++) step(s)
  expect(said).toEqual(says)
  expect([gameWaits(s), s.desk.focus, s.clock.paused, typedText()]).toEqual([false, 'deadwatch', false, ''])
  expect(press('w')).toBe(false)
})

it('what is begun in the line is still there when the keys went elsewhere in between', () => {
  const s = atDeadwatch()
  press('t', 'h', 'i')
  dispatch(s, { type: 'desk/focus', pane: 'chat' })
  step(s)
  expect(gameWaits(s)).toBe(false)
  press(' ', 'm')
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  press('t', 'o', 'm')
  expect(typedText()).toBe('hi mom')
  press('Escape')
})

it('midnight lets him finish the line he is typing', () => {
  const s = atDeadwatch()
  s.clock.sec = CLOCK.liveSec - 1
  press('t', 'b', 'y')
  for (let i = 0; i < 40; i++) step(s)
  expect(s.clock.phase).toBe('live')
  press('e', 'Enter')
  for (let i = 0; i < 60; i++) step(s)
  expect(s.clock.phase).toBe('summary')
})

// Regression (a newcomer, 2026-12-29): after a shout-out her X X for the machine became "xx" in the Say box.
it('a shout-out gives the keys back to the game that lent them, and to nobody when he came to chat himself', () => {
  const s = atDeadwatch()
  const named = (from: 'deadwatch' | 'chat'): string => {
    dispatch(s, { type: 'desk/focus', pane: from })
    s.chat.rainbow = { id: s.nextId++, viewer: 'quietWaffle', name: 'quietwaffle', say: 'quiet waffle', text: '', at: s.clock.sec, until: s.clock.sec + 20, talk: 0 }
    shoutOut(s)!.forEach(act)
    press('x', 'x', 'Enter')
    return s.desk.focus
  }
  expect(named('deadwatch')).toBe('deadwatch')
  expect(named('chat')).toBe('chat')
  expect(said).toEqual(['to quietwaffle', 'to quietwaffle'])
})
