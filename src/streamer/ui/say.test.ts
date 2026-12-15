// The Say box's shout-out line greets a rainbow name only while that name waits in chat.
import { describe, expect, it } from 'vitest'
import { dispatch } from '../sim/core'
import { act, goLive, newGame, playUntil } from '../sim/testkit'
import type { GameState } from '../sim/types'
import { prefillSay, sayKey, sayLine, shoutLine } from './say'

function rainbowWaiting(): GameState {
  const s = newGame(5)
  act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  playUntil(s, (x) => x.chat.rainbow !== null)
  return s
}

/** What a keys player does: mash the Say box (its actions go to the sim) and press Enter. */
function mashAndEnter(s: GameState, keys: number): ReturnType<typeof sayKey> {
  for (let i = 0; i < keys; i++) for (const a of sayKey('a', s) ?? []) dispatch(s, a)
  return sayKey('Enter', s)
}

// Regressions (verify-chat-w2-r1): the line stayed, name and all, after its viewer had gone, and Enter said it to no one.
describe('a shout-out line in the Say box', () => {
  it('lapses when the rainbow name leaves, and the box goes back to a line about the stream', () => {
    const s = rainbowWaiting()
    const r = s.chat.rainbow!
    prefillSay(shoutLine(r.name), r.name)
    expect(sayLine(s)).toEqual({ text: shoutLine(r.name), to: r.name })
    playUntil(s, (x) => x.chat.rainbow === null) // nobody talks: the viewer leaves
    expect(s.chat.today.rainbowsMissed).toBe(1)
    expect(sayLine(s).to).toBeUndefined()
    expect(sayLine(s).text).not.toContain(r.name)
    expect(mashAndEnter(s, 5)).toEqual([{ type: 'stream/sayEnter' }])
  })

  it('lapses when the name was shouted out some other way while the line waited', () => {
    const s = rainbowWaiting()
    const r = s.chat.rainbow!
    prefillSay(shoutLine(r.name), r.name)
    act(s, { type: 'stream/heard', words: r.say.split(' '), final: false })
    expect(s.chat.today.shoutouts).toBe(1)
    expect(sayLine(s).text).not.toContain(r.name)
    expect(mashAndEnter(s, 5)).toEqual([{ type: 'stream/sayEnter' }])
  })

  it('still goes to the name while it waits', () => {
    const s = rainbowWaiting()
    const r = s.chat.rainbow!
    prefillSay(shoutLine(r.name), r.name)
    expect(mashAndEnter(s, 5)).toEqual([{ type: 'stream/sayEnter', to: r.name }])
  })
})
