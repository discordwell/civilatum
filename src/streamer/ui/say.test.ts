// The Say box's shout-out line greets a rainbow name only while that name waits in chat, and its reply to a guest
// answers them only while their line is open.
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../content/mail'
import { dispatch } from '../sim/core'
import { openLine, startVisit } from '../sim/systems/guests'
import { act, goLive, newGame, playUntil } from '../sim/testkit'
import type { GameState } from '../sim/types'
import { MASH_CHARS, lastSaid, offerBugLine, prefillSay, sayKey, sayLine, shoutLine } from './say'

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

/** Keys only, live, with a guest just on call: their first line opens GUESTS_TUNING.firstLineSec from now. */
function guestOnCall(): GameState {
  const s = newGame(5)
  act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  startVisit(s, { guest: ROSTER[0].id, seconds: 180, credit: 0, interest: 0, workers: 0 })
  return s
}

function guestAsking(): GameState {
  const s = guestOnCall()
  playUntil(s, (x) => openLine(x) !== null)
  return s
}

/** The reply that reads the open line right, as the call card lists it, and where the Say box sends it. */
function rightReply(s: GameState): { text: string; to: string } {
  const line = openLine(s)!
  const { replies, wrong } = line.def.ask
  return { text: replies[wrong === 0 ? 1 : 0]!, to: `guest:${line.id}` }
}

const press = (s: GameState, key: string): void => {
  for (const a of sayKey(key, s) ?? []) dispatch(s, a)
}

// Regressions: the call card says "or send the Say line to them". verify-events-w3c-r2: the box took the reply, but the
// first key dropped it as a shout-out to a name not in chat. verify-polish-w3e-r1: the reply was put in the box once,
// as the line opened, and only into an empty box, so a player mid-line when the guest spoke could not answer that line.
describe("a reply to a guest's line in the Say box", () => {
  it('is in the box while the line is open, and Enter answers the guest with it', () => {
    const s = guestAsking()
    const reply = rightReply(s)
    expect(sayLine(s)).toEqual(reply)
    const enter = mashAndEnter(s, Math.ceil(reply.text.length / MASH_CHARS))
    expect(enter).toEqual([{ type: 'stream/sayEnter', to: reply.to }])
    for (const a of enter!) dispatch(s, a)
    expect(s.guests.visit!.answered).toBe(1)
    expect(s.guests.visit!.open).toBeNull()
  })

  it('comes up next when the guest speaks while a line of your own is being mashed', () => {
    const s = guestOnCall()
    press(s, 'a')
    press(s, 'a') // mid-line as the guest speaks
    const mine = sayLine(s)
    playUntil(s, (x) => openLine(x) !== null)
    expect(sayLine(s)).toEqual(mine) // a line being mashed holds still
    press(s, 'Enter')
    expect(s.guests.visit!.open).not.toBeNull()
    expect(sayLine(s)).toEqual(rightReply(s))
    expect(mashAndEnter(s, 30)).toEqual([{ type: 'stream/sayEnter', to: rightReply(s).to }])
  })

  it('lapses once the line is answered some other way, even half mashed, and the box goes back to the stream', () => {
    const s = guestAsking()
    const reply = rightReply(s)
    press(s, 'a')
    press(s, 'a')
    expect(sayLine(s)).toEqual(reply)
    const line = openLine(s)!
    act(s, { type: 'guests/answer', id: line.id, option: line.def.ask.wrong === 0 ? 1 : 0 })
    expect(sayLine(s).to).toBeUndefined()
    expect(sayLine(s).text).not.toBe(reply.text)
    expect(mashAndEnter(s, 5)).toEqual([{ type: 'stream/sayEnter' }])
  })

  // The play-test's player (play-w3d): talking all the time by keys, 14 letters, Enter, a breath of 0.6 s.
  it('lets a keys player who keeps talking answer every line of a visit', () => {
    const s = guestOnCall()
    let keys = 0
    let breathUntil = 0
    playUntil(
      s,
      (x) => x.guests.visit === null,
      (x) => {
        if (x.clock.sec < breathUntil) return
        if (keys < 14) {
          keys++
          press(x, 'a')
        } else {
          press(x, 'Enter')
          keys = 0
          breathUntil = x.clock.sec + 0.6
        }
      },
    )
    const day = s.guests.today
    expect(day.lines).toBeGreaterThanOrEqual(8)
    expect(day.missed).toBe(0)
    expect(day.answered).toBe(day.lines)
  })
})

// (play-w3f) A Say line could report no bug on the desk: the box now offers a line naming the bug on screen in a
// playtest, and keeps what Enter said for the playtest to hear.
describe("the Say box during a playtest's bug", () => {
  it('offers the line the Roblox window gives it, and Enter says what was mashed of it', () => {
    const s = newGame(5)
    act(s, { type: 'stream/senses', mic: 'off', camera: false })
    goLive(s)
    offerBugLine('BUG. the horn never stops')
    try {
      expect(sayLine(s).text).toBe('BUG. the horn never stops')
      for (let i = 0; i < 3; i++) for (const a of sayKey('a', s) ?? []) dispatch(s, a)
      for (const a of sayKey('Enter', s) ?? []) dispatch(s, a)
      expect(lastSaid(s)).toBe('BUG. the ') // three keys of three characters
      s.clock.sec += 1
      expect(lastSaid(s)).toBe(null) // a while ago: some other line's
    } finally {
      offerBugLine(null)
    }
    expect(sayLine(s).text).not.toContain('BUG')
  })
})
