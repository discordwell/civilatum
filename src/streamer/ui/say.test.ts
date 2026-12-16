// The Say box's shout-out line greets a rainbow name only while that name waits in chat, and its reply to a guest
// answers them only while their line is open.
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../content/mail'
import { dispatch } from '../sim/core'
import { openLine, startVisit } from '../sim/systems/guests'
import { act, goLive, newGame, playUntil } from '../sim/testkit'
import type { GameState } from '../sim/types'
import { MASH_CHARS, prefillSay, sayKey, sayLine, shoutLine } from './say'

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

/** Keys only, live, with a guest on call and a line of theirs open. */
function guestAsking(): GameState {
  const s = newGame(5)
  act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  startVisit(s, { guest: ROSTER[0].id, seconds: 180, credit: 0, interest: 0, workers: 0 })
  playUntil(s, (x) => openLine(x) !== null)
  return s
}

/** What the call layer puts in the box when a guest's line opens (CallLayer usePrefillAnswer): the right reply. */
function prefillReply(s: GameState): string {
  const line = openLine(s)!
  const { replies, wrong } = line.def.ask
  prefillSay(replies[wrong === 0 ? 1 : 0]!, `guest:${line.id}`)
  return `guest:${line.id}`
}

// Regression (verify-events-w3c-r2): the call card says "or send the Say line to them" and the box took the reply, but
// the first key dropped it as a shout-out to a name not in chat, and Enter said the scene's line to no one.
describe("a reply to a guest's line in the Say box", () => {
  it('stays while the line is open, and Enter answers the guest with it', () => {
    const s = guestAsking()
    const to = prefillReply(s)
    const reply = sayLine(s).text
    expect(sayLine(s).to).toBe(to)
    const enter = mashAndEnter(s, Math.ceil(reply.length / MASH_CHARS))
    expect(enter).toEqual([{ type: 'stream/sayEnter', to }])
    for (const a of enter!) dispatch(s, a)
    expect(s.guests.visit!.answered).toBe(1)
    expect(s.guests.visit!.open).toBeNull()
  })

  it('lapses once the line is answered some other way, and the box goes back to the stream', () => {
    const s = guestAsking()
    prefillReply(s)
    const line = openLine(s)!
    act(s, { type: 'guests/answer', id: line.id, option: line.def.ask.wrong === 0 ? 1 : 0 })
    expect(sayLine(s).to).toBeUndefined()
    expect(mashAndEnter(s, 5)).toEqual([{ type: 'stream/sayEnter' }])
  })
})
