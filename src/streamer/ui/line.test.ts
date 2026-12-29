// T takes the keys from the game under his hands (line.ts, keys.ts), and the match, the playtest and midnight wait on what the
// simulation is told of it (senses gameWaits, midLine). Regression (three newcomers, 2026-12-29): they typed "GET WRECKED ZOMBIE"
// after T and it reloaded the gun.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { QUESTIONS } from '../content/asks'
import { createGame, dispatch, step } from '../sim/core'
import { AGENTS } from '../sim/systems/agents'
import { openAsk } from '../sim/systems/chat'
import { CLOCK } from '../sim/systems/clock'
import { gameWaits } from '../sim/systems/senses'
import type { GameState } from '../sim/types'
import { liveKey } from './keys'
import { backToTheGame, goesOn, letUp } from './line'
import { cutTyped, typedText } from './say'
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

/** A key goes down, as the page hands it on; true when the desk took it and the game never saw it. */
function down(key: string): boolean {
  const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key
  const out = goesOn({ key }, getState()) ?? liveKey({ code, key }, getState())
  out?.forEach(act)
  return out !== null
}

/** One key after the other, `ms` from each to the next; true when the game saw none of them. */
function pressAt(ms: number, ...keys: string[]): boolean {
  let taken = true
  for (const key of keys) {
    if (key === '…') vi.advanceTimersByTime(3000)
    else taken = down(key) && taken
    vi.advanceTimersByTime(80)
    letUp({ key })
    vi.advanceTimersByTime(ms - 80)
  }
  return taken
}
const press = (...keys: string[]): boolean => pressAt(120, ...keys)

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

// Regression (a tester, 2026-12-29): "there" typed slowly was WATCH THIS, and its r reloaded the gun.
it.each([
  ['at an even pace', 380, 380, 'there', []],
  ['with one finger', 850, 850, 'there', []],
  ['with a t at once and a look for each of the others', 200, 900, 'there', ['the ready line']],
  ['with letters the gun takes for its own', 200, 900, 'trash', ['the ready line']],
  ['with one he walks with', 380, 380, 'take', []],
])('a sentence that begins with a t, typed %s, goes into the line', (_, first, then, text, before) => {
  const s = atDeadwatch()
  pressAt(first, 't')
  pressAt(then, ...text)
  expect([typedText(), gameWaits(s)]).toEqual([text, true])
  down('Enter')
  expect(said).toEqual([...before, 'his own'])
})

it('whoever shouts and runs has said the ready line and no "tw"', () => {
  const s = atDeadwatch()
  press('t')
  down('t')
  down('w')
  letUp({ key: 't' })
  vi.advanceTimersByTime(400)
  expect([said, gameWaits(s), typedText()]).toEqual([['the ready line'], false, ''])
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

// Regression (a tester, 2026-12-29): Enter said them, and the line stood open again, with the game still waiting for him.
it('what a click on the game has interrupted is said by T and Enter, and the game has its keys again', () => {
  const s = atDeadwatch()
  press('t', ...'wait for')
  backToTheGame(s).forEach(act)
  expect([gameWaits(s), typedText(), press('w')]).toEqual([false, 'wait for', false])
  press('t', 'Enter')
  for (let i = 0; i < 20; i++) step(s)
  expect([said, gameWaits(s), typedText(), press('w')]).toEqual([['his own'], false, '', false])
})

// Regression (a newcomer, 2026-12-29, twice): she pressed T to answer, the question was just gone, the line opened, and "wwawtw" stood in it while the game waited.
it('a T for a question opens no line, though it is held down or comes a moment late', () => {
  const s = atDeadwatch()
  const asked = (): void => void (openAsk(s, QUESTIONS.deadwatch[0]!), vi.advanceTimersByTime(100))
  asked()
  liveKey({ code: 'KeyT', key: 't' }, s)
  vi.advanceTimersByTime(700)
  press('t')
  for (let i = 0; i < 3; i++) liveKey({ code: 'KeyT', key: 't', repeat: true }, s)?.forEach(act)
  expect([s.chat.ask, gameWaits(s)]).toEqual([null, false])
  vi.advanceTimersByTime(5000)
  asked()
  s.chat.ask!.until = 0
  step(s)
  act({ type: 'desk/focus', pane: 'deadwatch' }) // the page hears of it
  expect(s.chat.ask).toBe(null)
  press('t')
  expect(gameWaits(s)).toBe(false)
  // And a while later it is his mouth again; W held down in the empty line is a walk.
  vi.advanceTimersByTime(3000)
  press('t', 'w')
  expect(gameWaits(s)).toBe(true)
  liveKey({ code: 'KeyW', key: 'w', repeat: true }, s)?.forEach(act)
  expect([gameWaits(s), typedText()]).toEqual([false, ''])
})

// Regression (a tester, 2026-12-29): he looked for a word for six seconds, and the receipt was there.
it('midnight lets him finish the line he is typing, and pays nothing for it', () => {
  const s = atDeadwatch()
  const wait = (sec: number): void => {
    for (let i = 0; i < sec * 10; i++) step(s)
  }
  s.clock.sec = CLOCK.liveSec - 1
  press('t', 'b', 'y')
  wait(2)
  const { balance } = s.money
  // Half a minute, for somebody who looks for every key.
  for (let i = 0; i < 6; i++) {
    wait(5)
    press('b')
  }
  expect([s.clock.phase, s.money.balance]).toEqual(['live', balance])
  press('e', 'Enter')
  wait(6)
  expect(s.clock.phase).toBe('summary')
})

// Regression (a stranger, 2026-12-29): a "3" meant for a question that had gone stood in the Say box, and midnight waited for her for 36 seconds.
it('midnight does not wait for a line that nobody goes on with', () => {
  const s = atDeadwatch()
  s.clock.sec = CLOCK.liveSec - 1
  press('t', 'b')
  for (let i = 0; i < 120; i++) step(s)
  expect(s.clock.phase).toBe('summary')
  cutTyped(0) // as the page does at the day's end
})

// Regression (three newcomers, 2026-12-29): the button and T opened a line, the game stood still, and their driving keys were written into it; before that the keys had gone to chat.
it.each(['T', 'the button'])('%s shouts a name out at once, and no game waits or loses its keys', (how) => {
  const s = atDeadwatch()
  const named = (from: 'deadwatch' | 'gacha' | 'chat'): [string, boolean] => {
    dispatch(s, { type: 'desk/focus', pane: from })
    s.chat.rainbow = { id: s.nextId++, viewer: 'quietWaffle', name: 'quietwaffle', say: 'quiet waffle', text: '', at: s.clock.sec, until: s.clock.sec + 20, talk: 0 }
    if (how === 'T' && from !== 'chat') press('t', ...(from === 'gacha' ? ['x', 'x'] : ['w', 'a']))
    else shoutOut(s)!.forEach(act)
    vi.advanceTimersByTime(3000)
    return [s.desk.focus, gameWaits(s)]
  }
  expect(named('deadwatch')).toEqual(['deadwatch', false])
  expect(named('gacha')).toEqual(['gacha', false])
  expect(named('chat')).toEqual(['chat', false])
  expect(said).toEqual(['to quietwaffle', 'to quietwaffle', 'to quietwaffle'])
  expect(typedText()).toBe('')
})

// Regression (five newcomers of three panels, 2026-12-29): the lesson has any key write the line for a name, and at the next name what they mashed or wrote was said
// to nobody, and the name left.
it.each([['over his face', 'deadwatch'], ['in the Say box', 'chat']] as const)('whatever he types while a name waits is said to that name, %s', (_, pane) => {
  const s = atDeadwatch()
  dispatch(s, { type: 'desk/focus', pane })
  s.chat.rainbow = { id: s.nextId++, viewer: 'quietWaffle', name: 'quietwaffle', say: 'quiet waffle', text: '', at: s.clock.sec, until: s.clock.sec + 20, talk: 0 }
  if (pane === 'deadwatch') press('t')
  press('a', 's', 'd', 'f', 'Enter')
  // T has shouted it already, and what he writes after it he says as well.
  expect(said).toEqual(pane === 'deadwatch' ? ['to quietwaffle', 'his own'] : ['to quietwaffle'])
})

// Regression (a stranger, 2026-12-29): with the keys at a crashed Claude she typed I MADE YOU WITH MY OWN HANDS CLAUDE, and it went nowhere.
it('what is typed at a crashed Claude is said', () => {
  const s = atDeadwatch()
  dispatch(s, { type: 'desk/focus', pane: 'term:1' })
  s.agents.terminals[0]!.scene = { kind: 'crash', pick: 0, left: AGENTS.sceneSec }
  press('w')
  expect(s.desk.focus, 'the letter he was at when it came').toBe('term:1')
  s.agents.terminals[0]!.scene.left -= 3
  press('w', 'h', 'y', 'Enter')
  expect(said).toEqual(['his own'])
})
