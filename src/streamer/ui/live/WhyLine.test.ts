// The line under the interest needle: its words name keys that do what it says, and it holds still while the reason
// underneath it moves (play-first10: typing a prompt with Gacha Gamblor idle on stream, nothing said why or what to do).
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../sim/core'
import { onAir } from '../../sim/systems/desk'
import { interestWhy } from '../../sim/systems/audience/why'
import type { Why } from '../../sim/systems/audience/why'
import type { Source } from '../../sim/systems/desk/types'
import { act, goLive, newGame, nextDay, playSec, playUntil, reachTier } from '../../sim/testkit'
import type { Script } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { TICK_SEC } from '../../sim/types'
import { deadwatchStatus } from '../../sim/systems/deadwatch'
import { deadwatchHands, playDeadwatch } from '../../sim/systems/deadwatch/play'
import type { BotKind } from '../../deadwatch/bot'
import { WHY_TEXT } from '../../content/screens'
import { altCap } from '../KeyCap'
import { shellKey } from '../keys'
import { WHY_HOLD_SEC, WHY_SETTLE_SEC, holdWhy, stepWhy, whySaid } from './WhyLine'
import type { WhySaid } from './WhyLine'

const spin: Script = (s) => {
  const last = s.gacha.machine.lastRelease
  if (s.audience.share.gacha > 0 && (last === null || s.clock.sec - last >= 1)) dispatch(s, { type: 'gacha/spin', count: 1 })
}
const play: Script = (s) => {
  spin(s)
  if (Math.round(s.clock.sec * 10) % 30 === 0) dispatch(s, { type: 'stream/callout' })
  if (Math.round(s.clock.sec * 10) % 80 === 0) dispatch(s, { type: 'stream/emote', expr: 'happy' })
}

function typingOverGacha(): GameState {
  const s = newGame(1)
  goLive(s)
  act(s, { type: 'desk/show', pane: 'gacha' })
  playUntil(s, () => false, play)
  nextDay(s)
  goLive(s)
  act(s, { type: 'desk/show', pane: 'gacha' }) // Alt+2
  playSec(s, 60, play)
  act(s, { type: 'desk/focus', pane: 'term:1' }) // Alt+4: the keys type a prompt
  return s
}

describe('the line under the needle', () => {
  it('tells a typist with Gacha Gamblor on stream to put the code there, by a key that does it', () => {
    const s = typingOverGacha()
    const shown: string[] = []
    let h = null as ReturnType<typeof holdWhy> | null
    for (let i = 0; i < 120; i++) {
      playSec(s, 0.1)
      h = stepWhy(h, s)
      if (h.key !== shown[shown.length - 1]) shown.push(h.key)
    }
    // The reason underneath moves (unanswered questions, silence, code worth more, the idle machine); the line shown
    // changes at most once, to the typist's, and stays.
    expect(shown.filter((k) => k !== '').length).toBeLessThanOrEqual(2)
    const w = interestWhy(s)!
    expect(whySaid(s, w)).toEqual({ words: 'Gacha Gamblor idle while you type', keys: [altCap('↵')], fix: WHY_TEXT.fix.code })
    expect(h!.said).toEqual(whySaid(s, w))
    for (const a of shellKey({ code: 'Enter', key: 'Enter', alt: true }, s) ?? []) dispatch(s, a)
    expect(onAir(s.desk).share.terminal).toBeGreaterThan(0.9)
  })

  // verify-day1-w3h-r2: a prompt typed over Gacha Gamblor read "Questions go unanswered" for its first 6-7 s.
  it('gives a typist his own line first, whatever reason the audience names first', () => {
    for (const seed of [1, 2, 3]) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'desk/show', pane: 'gacha' })
      playSec(s, 60, play)
      act(s, { type: 'desk/focus', pane: 'term:1' }) // Alt+4: the keys type a prompt
      let h = null as ReturnType<typeof holdWhy> | null
      for (let i = 0; i < 150 && !h?.said; i++) {
        playSec(s, 0.1)
        h = stepWhy(h, s)
      }
      expect(h?.said?.words, `seed ${seed}`).toBe('Gacha Gamblor idle while you type')
    }
  })

  // verify-day1-w3h-r2: day 1's first playtest, which the game asks for, and the line said "Code would hold chat better
  // [Alt 4 Alt ↵]" all through the drive: following it ends the drive. land-day1-w3h: a build's first look is worth
  // watching now (AUDIENCE.gameLook, the unit money), so the code is no longer better on the first drive; a minute into
  // it chat's questions are the reason, and the line said "Questions go unanswered [Alt 1]". The hands drive as the
  // Roblox window says they do (stream/played twice a second), call out and react. fix-comeback-w3j-r1: an idle
  // terminal is no code to chat now (nothing typed, no job), so Gacha Gamblor is what would hold chat better once the
  // first look has worn (from about 70 s into the drive), after the questions.
  it('sends no key away from a playtest the hands drive', () => {
    const s = newGame(1)
    goLive(s)
    act(s, { type: 'desk/show', pane: 'gacha' })
    playSec(s, 40, play)
    reachTier(s, 1)
    act(s, { type: 'desk/show', pane: 'roblox' }, { type: 'desk/focus', pane: 'roblox' }, { type: 'build/playtest' })
    const drive: Script = (x) => {
      const t = Math.round(x.clock.sec * 10)
      if (t % 5 === 0) dispatch(x, { type: 'stream/played' })
      if (t % 30 === 0) dispatch(x, { type: 'stream/callout' })
      if (t % 80 === 0) dispatch(x, { type: 'stream/emote', expr: 'happy' })
    }
    const said: WhySaid[] = []
    for (let i = 0; i < 80; i++) {
      playSec(s, 1, drive)
      const w = interestWhy(s)
      if (w) said.push(whySaid(s, w))
    }
    expect(s.build.playtest).not.toBeNull()
    expect(said.length).toBeGreaterThan(0)
    for (const x of said) expect(x.keys).toEqual([])
    expect(said).toContainEqual({ words: 'Questions go unanswered', keys: [], fix: WHY_TEXT.fix.drive })
    expect(said.at(-1)).toEqual({ words: 'Gacha Gamblor would hold chat better', keys: [], fix: WHY_TEXT.fix.drive })
  })

  // land-day1-w3h: only the better source waited for the drive, so a reason the tuning put first instead sent the hands
  // away. Every reason whose key takes the hands to another window waits for the drive; keys the game takes stay.
  it('names no key that leaves a drive, whatever the reason, and names them again once the hands leave it', () => {
    const s = newGame(1)
    goLive(s)
    reachTier(s, 1)
    act(s, { type: 'desk/show', pane: 'roblox' }, { type: 'desk/focus', pane: 'roblox' }, { type: 'build/playtest' })
    const why = (kind: Why['kind'], source: Source, hands: Why['hands'] = 'other', broke = false): Why =>
      ({ kind, source, main: 'roblox', hands, broke, floor: null })
    const better = why('better', 'terminal')
    expect(whySaid(s, better)).toEqual({ words: 'Code would hold chat better', keys: [], fix: WHY_TEXT.fix.drive })
    const elsewhere = [why('asks', 'roblox'), why('empty', 'roblox'), why('idle', 'gacha'), why('idle', 'gacha', 'other', true),
      why('idle', 'deadwatch'), why('quiet', 'roblox'), why('better', 'gacha'), why('better', 'deadwatch')]
    for (const w of elsewhere) expect(whySaid(s, w), `${w.kind} ${w.source}`).toMatchObject({ keys: [], fix: WHY_TEXT.fix.drive })
    // verify-day1-w3h-r3: a drive whose hands send no input named T, and T says nothing then. Driving, it does.
    expect(whySaid(s, why('quiet', 'roblox', 'game'))).toEqual({ words: WHY_TEXT.quiet, keys: [], fix: WHY_TEXT.fix.playFirst })
    act(s, { type: 'stream/played' })
    expect(whySaid(s, why('quiet', 'roblox', 'game'))).toEqual({ words: WHY_TEXT.quiet, keys: ['T'], fix: WHY_TEXT.fix.callout })
    expect(whySaid(s, why('bored', 'roblox'))).toEqual({ words: WHY_TEXT.bored, keys: ['='], fix: WHY_TEXT.fix.grin })
    act(s, { type: 'desk/focus', pane: 'gacha' }) // Alt+2: the hands leave the drive
    expect(whySaid(s, better).keys).toEqual([altCap(4), altCap('↵')])
    for (const w of elsewhere) expect(whySaid(s, w).keys, `${w.kind} ${w.source}`).not.toEqual([])
  })

  it('tells a typist whose code is already in a half that Alt+Enter fills the stream with it', () => {
    const s = typingOverGacha()
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' }) // Alt+←
    playSec(s, 12)
    const said = whySaid(s, interestWhy(s)!)
    expect(said.keys).toEqual([altCap('↵')])
    expect(said.fix).toBe(WHY_TEXT.fix.fill)
  })

  // verify-day1-w3h-r1: Claude Auto-Spin dropping a ball a second, keys in a terminal, and the line said the machine idled.
  it('never calls a machine that Claude Auto-Spin plays idle, and names a key that makes talk for nobody talking', () => {
    const s = newGame(1)
    s.money.balance = 50_000
    act(s, { type: 'mods/buy', id: 'autoSpin' })
    goLive(s)
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'gacha/auto', on: true })
    playSec(s, 40, play)
    act(s, { type: 'desk/focus', pane: 'term:1' }) // Alt+4
    playSec(s, 6)
    const w = interestWhy(s)!
    expect(w).toMatchObject({ kind: 'quiet', hands: 'terminal' })
    const said = whySaid(s, w)
    expect(said.words).not.toMatch(/idle/)
    expect(said).toEqual({ words: WHY_TEXT.typingQuiet, keys: [altCap(1)], fix: WHY_TEXT.fix.say })
  })

  it('holds a line a few seconds, and changes only to a reason that lasts', () => {
    const a: WhySaid = { words: 'a', keys: [], fix: 'x' }
    const b: WhySaid = { words: 'b', keys: [], fix: 'y' }
    let h = holdWhy(null, a, 10 - WHY_SETTLE_SEC)
    expect(h.said).toBeNull()
    h = holdWhy(h, a, 10)
    expect(h.said).toBe(a)
    // A reason that flips every half second never replaces the line, nor does a gap.
    for (let t = 10.5; t < 20; t += 0.5) {
      h = holdWhy(h, Math.round(t * 2) % 2 ? b : null, t)
      expect(h.said).toBe(a)
    }
    // One that lasts does, once the line has held.
    h = holdWhy(h, null, 20)
    expect(h.said).toBe(a)
    const from = 20.25
    for (let t = from; t < from + WHY_SETTLE_SEC; t += 0.25) h = holdWhy(h, b, t)
    expect(h.said).toBe(a)
    h = holdWhy(h, b, from + WHY_SETTLE_SEC)
    expect(h.said).toBe(b)
    // And then it holds again, even when the reason goes away at once.
    h = holdWhy(h, null, from + WHY_SETTLE_SEC + 2)
    expect(h.said).toBe(b)
    h = holdWhy(h, null, from + WHY_SETTLE_SEC + WHY_HOLD_SEC - 0.1)
    expect(h.said).toBe(b)
    h = holdWhy(h, null, from + WHY_SETTLE_SEC + WHY_HOLD_SEC)
    expect(h.said).toBeNull()
  })

  // verify-day1-w3h-r2: a line after nothing showed at once, so a reason that dropped out for 1.5 s came back 0.1 s
  // after its line went.
  it('shows a line after nothing only once its reason lasts, so a line that went does not blink back', () => {
    const a: WhySaid = { words: 'a', keys: [], fix: 'x' }
    let h = holdWhy(null, null, 0)
    h = holdWhy(h, a, 0.5)
    h = holdWhy(h, a, 0.5 + WHY_SETTLE_SEC)
    expect(h.said).toBe(a)
    h = holdWhy(h, null, 6)
    h = holdWhy(h, null, 6 + WHY_SETTLE_SEC)
    expect(h.said).toBeNull()
    h = holdWhy(h, a, 7.6)
    expect(h.said).toBeNull()
    h = holdWhy(h, a, 7.6 + WHY_SETTLE_SEC)
    expect(h.said).toBe(a)
  })

  // verify-day1-w3h-r2 on the page: day 2, Alt+2, Space every 2 s, T every 4 s, = every 11 s, no answers. Interest crept
  // up 38 to 41 while its rate dipped to -0.3/s and back, and "Questions go unanswered" went and came back every 2-6 s.
  it('keeps a line up while the stream it explains stays as it is, for a lazy spinner on day 2', () => {
    const lazy: Script = (s) => {
      const t = Math.round(s.clock.sec * 10)
      if (t % 20 === 0 && s.money.balance >= s.gacha.bet) dispatch(s, { type: 'gacha/spin', count: 1 })
      if (t % 40 === 0) dispatch(s, { type: 'stream/callout' })
      if (t % 110 === 0) dispatch(s, { type: 'stream/emote', expr: 'happy' })
    }
    for (const seed of [1, 2, 3, 4]) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'desk/show', pane: 'gacha' })
      playUntil(s, () => false, play)
      nextDay(s)
      goLive(s)
      act(s, { type: 'desk/show', pane: 'gacha' }) // Alt+2
      let h = null as ReturnType<typeof holdWhy> | null
      let offAt = -Infinity
      const back: number[] = []
      for (let i = 0; i < 1800; i++) {
        const was = h?.said ?? null
        playSec(s, 0.1, lazy)
        h = stepWhy(h, s)
        if (was && !h.said) offAt = s.clock.sec
        if (!was && h.said && s.clock.sec - offAt < 6) back.push(s.clock.sec - offAt)
      }
      expect(back, `seed ${seed}`).toEqual([])
    }
  })
})

describe('the line under the needle on Deadwatch', () => {
  /** Day 2, Deadwatch filling the frame with the keys on it, played by one of the match's scripted players. */
  function deadwatch(kind: BotKind): GameState {
    const s = newGame(4)
    s.clock.day = 2
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/focus', pane: 'deadwatch' })
    goLive(s)
    const hands = deadwatchHands(kind, 4)
    playSec(s, 20, (x) => {
      for (const a of playDeadwatch(hands, TICK_SEC)) act(x, a)
    })
    return s
  }

  // verify-screens-w3i-r4: shots swept across the match with no aim read "Deadwatch sits idle move and shoot".
  it('says play read as autopilot looks like it, and what the hands can do, not that it sits idle', () => {
    for (const [kind, fix] of [
      ['spray', WHY_TEXT.fix.aim],
      ['frozen', WHY_TEXT.fix.moveAim],
    ] as const) {
      const s = deadwatch(kind)
      const w = interestWhy(s)!
      expect(w, kind).toMatchObject({ kind: 'idle', source: 'deadwatch', hands: 'game' })
      expect(whySaid(s, w), kind).toEqual({ words: 'Deadwatch looks like autopilot', keys: [], fix })
    }
    const idle = deadwatch('idle')
    expect(whySaid(idle, interestWhy(idle)!)).toEqual({ words: 'Deadwatch sits idle', keys: [], fix: WHY_TEXT.fix.shoot })
  })

  // verify-dip-w3o-r1: the line's hold kept "Deadwatch looks like autopilot" up 3-4 s over reports that read active
  // play again (seeds 4609, 4620, 4625, after a death that followed a trip).
  it('drops a line that calls the match autopilot the moment its report reads play again', () => {
    const s = newGame(4)
    s.clock.day = 2
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/focus', pane: 'deadwatch' })
    goLive(s)
    let hands = deadwatchHands('frozen', 4)
    let h = null as ReturnType<typeof holdWhy> | null
    for (let i = 0; i < 200; i++) {
      for (const a of playDeadwatch(hands, TICK_SEC)) act(s, a)
      playSec(s, TICK_SEC)
      h = stepWhy(h, s)
    }
    expect(h!.said?.words).toBe('Deadwatch looks like autopilot')
    hands = deadwatchHands('skilled', 4)
    let active = 0
    for (let i = 0; i < 100; i++) {
      for (const a of playDeadwatch(hands, TICK_SEC)) act(s, a)
      playSec(s, TICK_SEC)
      h = stepWhy(h, s)
      if (deadwatchStatus(s).kind !== 'active') continue
      active++
      expect(h.said?.words, `${s.clock.sec.toFixed(1)} s`).not.toBe('Deadwatch looks like autopilot')
    }
    expect(active).toBeGreaterThan(50)
  })
})

// verify-dip-w3o-r1: "Nobody talks while you type" stayed up to 3 s after the keys were back on the game.
describe('the line under the needle after a prompt', () => {
  it('drops a line about typing the moment the keys leave the terminal', () => {
    const s = typingOverGacha()
    let h = null as ReturnType<typeof holdWhy> | null
    for (let i = 0; i < 250; i++) {
      const q = s.agents.terminals[0]!.prompt
      act(s, q.at >= q.text.length ? { type: 'agents/send', term: 1 } : { type: 'agents/mash', term: 1, keys: 1 })
      playSec(s, TICK_SEC)
      h = stepWhy(h, s)
    }
    const typing = [WHY_TEXT.typingQuiet, 'Gacha Gamblor idle while you type']
    expect(typing).toContain(h!.said?.words)
    act(s, { type: 'desk/show', pane: 'gacha' }) // Alt+2: the keys are back on the machine
    for (let i = 0; i < 60; i++) {
      playSec(s, TICK_SEC, spin)
      h = stepWhy(h, s)
      expect(typing, `${(i * TICK_SEC).toFixed(1)} s back`).not.toContain(h.said?.words)
    }
  })

  // verify-dip-w3o-r2: the typing line went as the keys came back, and the needle fell 2.3 a second for 1.5 s under an
  // empty line while the next reason settled.
  it('puts the reason that stands in its place at once, so the needle never falls under an empty line', () => {
    const s = typingOverGacha()
    let h = null as ReturnType<typeof holdWhy> | null
    for (let i = 0; i < 250; i++) {
      const q = s.agents.terminals[0]!.prompt
      act(s, q.at >= q.text.length ? { type: 'agents/send', term: 1 } : { type: 'agents/mash', term: 1, keys: 1 })
      playSec(s, TICK_SEC)
      h = stepWhy(h, s)
    }
    act(s, { type: 'desk/show', pane: 'gacha' })
    for (let i = 0; i < 30; i++) {
      playSec(s, TICK_SEC, spin)
      h = stepWhy(h, s)
      const w = interestWhy(s, false)
      if (w) expect(h.said, `${(i * TICK_SEC).toFixed(1)} s back: ${w.kind}`).not.toBeNull()
    }
  })
})
