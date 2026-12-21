// Why interest falls, as the top bar says it: each case the play-test met (play-first10), and that the fix the line
// names for a keys player typing a prompt is one the stream rewards.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../bot'
import { dispatch } from '../../core'
import { fixtureState } from '../../fixtures'
import { act, goLive, newGame, nextDay, playSec, playStream, playUntil } from '../../testkit'
import { canCode } from '../agents'
import type { Script } from '../../testkit'
import type { GameState } from '../../types'
import { interestWhy } from './why'

const spin: Script = (s) => {
  const last = s.gacha.machine.lastRelease
  if (s.audience.share.gacha > 0 && (last === null || s.clock.sec - last >= 1)) dispatch(s, { type: 'gacha/spin', count: 1 })
}
/** T every `sec` seconds while the hands play: a keys player's mouth. */
const callout = (sec: number): Script => {
  let next = 0
  return (s) => {
    if (s.clock.sec < next) return
    next = s.clock.sec + sec
    dispatch(s, { type: 'stream/callout' })
  }
}
const grin: Script = (s) => {
  if (Math.round(s.clock.sec * 10) % 80 === 0) dispatch(s, { type: 'stream/emote', expr: 'happy' })
}
/** A prompt typed into terminal 1, a key every 0.3 s, till it is full. */
const typing: Script = (s) => {
  if (Math.round(s.clock.sec * 10) % 3 === 0) dispatch(s, { type: 'agents/mash', term: 1, keys: 1 })
}
const all =
  (...f: Script[]): Script =>
  (s) =>
    f.forEach((g) => g(s))

/** Day `day` live with Gacha Gamblor on stream (Alt+2), spun, called out and grinned at for a minute. */
function spinning(day: 1 | 2, seed = 1): GameState {
  const s = newGame(seed)
  if (day === 2) {
    goLive(s)
    act(s, { type: 'desk/show', pane: 'gacha' })
    playUntil(s, () => false, all(spin, callout(3), grin))
    nextDay(s)
  }
  goLive(s)
  act(s, { type: 'desk/show', pane: 'gacha' })
  playSec(s, 60, all(spin, callout(3), grin))
  return s
}

describe('why interest falls', () => {
  it('says nothing while a spun, talked-over, grinned-at Gacha Gamblor holds chat', () => {
    const s = spinning(1)
    expect(interestWhy(s)).toBeNull()
  })

  // play-first10 (A t140-163, t474, t594; B t125): typing a prompt with Gacha Gamblor idle on stream cost 10-40 each time.
  it('names the idle Gacha Gamblor while the keys type in a terminal', () => {
    const s = spinning(2)
    act(s, { type: 'desk/focus', pane: 'term:1' }) // Alt+4
    playSec(s, 10) // the machine's drop rate runs down: chat hears silence, then code is worth more, then it idles
    expect(interestWhy(s)).toMatchObject({ kind: 'idle', source: 'gacha', hands: 'terminal', broke: false })
  })

  it('and its fix, the code on stream while he types, loses less than leaving the machine idle or taking it off', () => {
    const after12 = (fix: (s: GameState) => void): number => {
      const s = spinning(2, 3)
      act(s, { type: 'desk/focus', pane: 'term:1' })
      fix(s)
      playSec(s, 12, typing) // a prompt typed: no ball, no talk
      return s.audience.interest
    }
    const idle = after12(() => {})
    const code = after12((s) => act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })) // Alt+Enter
    const off = after12((s) => act(s, { type: 'desk/air', pane: 'gacha', zone: 'off' })) // Alt+Backspace
    expect(code).toBeGreaterThan(idle + 4)
    expect(code).toBeGreaterThan(off + 4)
  })

  it('names nobody talking when the machine is spun and the face grins in silence', () => {
    const s = spinning(2)
    playSec(s, 14, all(spin, grin))
    expect(interestWhy(s)?.kind).toBe('quiet')
  })

  it('names a bored face when the machine is spun and called out with no face shown', () => {
    const s = spinning(2)
    playSec(s, 25, all(spin, callout(3)))
    expect(interestWhy(s)?.kind).toBe('bored')
  })

  // play-first10 (A t277-289): Gacha Gamblor spun the whole time and interest sat at 13-19, neither falling nor said.
  it('still names what holds interest low once it has stopped falling there', () => {
    const s = spinning(2)
    playSec(s, 90, spin) // spun, never a word or a face
    expect(s.audience.interest).toBeLessThan(25)
    expect(Math.abs(s.audience.interest - 16)).toBeLessThan(10)
    expect(interestWhy(s)?.kind).toMatch(/^(quiet|bored)$/)
  })

  it('names an empty frame', () => {
    const s = spinning(2)
    act(s, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    playSec(s, 2, all(callout(3), grin))
    expect(interestWhy(s)?.kind).toBe('empty')
  })

  // play-first10 (B t147-434): interest sat at exactly 10, "+0.0/s", for five minutes and nothing said why.
  it("says when day 1's floor holds interest, and what holds it there", () => {
    const s = newGame(2)
    goLive(s)
    playSec(s, 150) // the empty frame, nobody talking
    expect(s.audience.interest).toBeCloseTo(10, 5)
    expect(interestWhy(s)).toMatchObject({ kind: 'empty', floor: 10 })
  })

  // verify-day1-w3h-r1: "Code would hold chat better [Alt 4][Alt ↵]" while Gacha Gamblor was spun and called out; the
  // keys in a terminal silence the call-outs, and following it took interest from 57 to 37 in a minute.
  it('never sends a player who spins and calls out to the code, which would silence him', () => {
    for (const seed of [1, 2, 3]) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'desk/show', pane: 'gacha' })
      playUntil(s, () => false, all(spin, callout(3), grin))
      nextDay(s)
      goLive(s)
      playSec(s, 3)
      act(s, { type: 'desk/show', pane: 'gacha' }) // Alt+2
      const kinds = new Set<string>()
      for (let i = 0; i < 40; i++) {
        playSec(s, 0.5, all(spin, callout(2)))
        kinds.add(interestWhy(s)?.kind ?? '-')
      }
      expect([...kinds]).not.toContain('better')
    }
  })

  // verify-day1-w3h-r1: in day 1's first 30 s interest is held at 55 ("Chat waits 0:29"), yet five reasons came and went.
  it("says nothing while day 1's opening grace holds the needle", () => {
    const s = newGame(2)
    goLive(s)
    playSec(s, 20) // the empty frame, nobody talking: held where it opened
    expect(s.audience.interest).toBeCloseTo(55, 5)
    expect(interestWhy(s)).toBeNull()
    playSec(s, 15)
    expect(interestWhy(s)?.kind).toBe('empty')
  })

  // Regression (play3-climb): on the floor, with $22 to $104 and every start refused ("This job needs $352 to start"),
  // "Code would hold chat better [Alt 4][Alt ↵] on stream" was the most shown line of every day, 100 to 240 s of 360,
  // while the terminal, the night and the bench said "Deadwatch is free". (user, 2026-12-19) "you do have to play
  // deadwatch to build up a critical audience again"
  it('never names code that cannot run, nor a Gacha Gamblor the money cannot spin, as what would do better', () => {
    for (const seed of [1, 2, 3]) {
      const s = fixtureState('floored', seed)
      // Deadwatch on stream, played, with T now and then and no face: chat sits low and the line has its say all day.
      const quiet = { talk: 0.4, grin: false, code: undefined, shop: undefined }
      const bot = makeBot({ ...PROFILES.keys, ...quiet, content: 'deadwatch', deadwatch: 'ordinary' }, seed)
      let lines = 0
      playDay(s, bot, (x) => {
        const why = interestWhy(x)
        if (why) lines++
        if (why?.kind !== 'better') return
        const at = `seed ${seed} at ${x.clock.sec.toFixed(1)} s, balance ${Math.round(x.money.balance)}`
        if (why.source === 'terminal') expect(canCode(x), at).toBe(true)
        if (why.source === 'gacha') expect(x.money.balance, at).toBeGreaterThanOrEqual(x.gacha.bet)
      })
      expect(lines, `seed ${seed}: the line had its say`).toBeGreaterThan(100)
    }
  })

  // Regression (verify-comeback-w3j-r1): with $465 to $1,402 in hand and the terminal idle, "Code would hold chat
  // better" was the most shown line on the climb's stream days 2 to 6, for a terminal where nothing happened; a player
  // who followed it and typed the prompt gained less than on Deadwatch.
  it('never names a terminal where nothing is happening, whatever the money', () => {
    for (const seed of [1, 2, 3]) {
      const s = fixtureState('floored', seed)
      s.money.balance = 1000
      const quiet = { talk: 0.4, grin: false, code: undefined, shop: undefined }
      const bot = makeBot({ ...PROFILES.keys, ...quiet, content: 'deadwatch', deadwatch: 'ordinary' }, seed)
      let better = 0
      playDay(s, bot, (x) => {
        const why = interestWhy(x)
        if (why?.kind !== 'better') return
        better++
        expect(why.source, `seed ${seed} at ${x.clock.sec.toFixed(1)} s, balance ${Math.round(x.money.balance)}`).not.toBe('terminal')
      })
      expect(better, `seed ${seed}: the line named something better`).toBeGreaterThan(0)
    }
  })

  it('is quiet on the bench and the summary', () => {
    const s = newGame(2)
    expect(interestWhy(s)).toBeNull()
    playStream(s)
    expect(interestWhy(s)).toBeNull()
  })
})
