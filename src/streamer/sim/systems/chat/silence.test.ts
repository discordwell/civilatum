// Chat's side of silence, played through actions: short quiet is free, then chat asks where he went a step at a time,
// and talking again brings one relieved wave. (user, 2026-12-15) "people do ask, 'Are you okay?' ... they'll say stuff
// in chat."
import { describe, expect, it } from 'vitest'
import * as content from '../../../content/chat'
import { SILENCE_CHAT } from '../../../content/chat'
import { act, both, goLive, newGame, playSec, spinning, talking } from '../../testkit'
import type { GameState } from '../../types'
import { CHAT } from '.'
import { askedAfter } from './silence'

/** Gacha Gamblor on air and played, the microphone on: talking is the script's to decide. */
function live(): GameState {
  const s = newGame(4)
  act(s, { type: 'stream/senses', mic: 'level', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  return s
}
const lines = (s: GameState, after: number): string[] =>
  s.chat.log.flatMap((l) => (l.kind === 'msg' && l.at >= after ? [l.text] : []))

/** Every string in a piece of content, however deep. */
const strings = (x: unknown): string[] =>
  typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []
/** The silence's lines that chat says nowhere else ('??' is chat's word for a lot of things). */
const elsewhere = new Set(strings(Object.entries(content).filter(([k]) => k !== 'SILENCE_CHAT').map(([, v]) => v)))
const ownLines = SILENCE_CHAT.steps.flat().filter((t) => !elsewhere.has(t))
/** A line only step `k` of the silence says. */
const fromStep = (k: number) => (t: string) => SILENCE_CHAT.steps[k]!.includes(t) && ownLines.includes(t)

describe('chat in a silence', () => {
  it('asks at each step, then again every so often for as long as it lasts', () => {
    const [first, second, , last] = CHAT.silence.steps
    expect(askedAfter(first - 0.1)).toBe(0)
    expect(askedAfter(first)).toBe(1)
    expect(askedAfter(second)).toBe(2)
    expect(askedAfter(last)).toBe(4)
    expect(askedAfter(last + CHAT.silence.againSec - 0.1)).toBe(4)
    expect(askedAfter(last + CHAT.silence.againSec)).toBe(5)
    expect(askedAfter(last + 3 * CHAT.silence.againSec)).toBe(7)
  })

  it('says nothing of it while the quiet is short', () => {
    const s = live()
    playSec(s, 5, both(talking, spinning))
    playSec(s, CHAT.silence.steps[0] - 1, spinning)
    expect(s.chat.asked).toBe(0)
    expect(lines(s, 5).filter((t) => ownLines.includes(t))).toEqual([])
  })

  it('wonders where he went from the first step, in the step\'s own words, and is relieved once when he talks', () => {
    const s = live()
    playSec(s, 5, both(talking, spinning))
    playSec(s, CHAT.silence.steps[0] + 3, spinning)
    expect(s.chat.asked).toBe(1)
    expect(lines(s, 5).some(fromStep(0))).toBe(true)
    expect(lines(s, 5).some(fromStep(1))).toBe(false)
    playSec(s, CHAT.silence.steps[1] - CHAT.silence.steps[0], spinning)
    expect(s.chat.asked).toBe(2)
    expect(lines(s, 5).some(fromStep(1))).toBe(true)

    const back = s.clock.sec
    playSec(s, 4, both(talking, spinning))
    expect(s.chat.asked).toBe(0)
    const relief = SILENCE_CHAT.relief.flatMap((w) => w.tokens)
    const relieved = lines(s, back).filter((t) => relief.some((r) => t.startsWith(r)) || SILENCE_CHAT.relieved.includes(t))
    expect(relieved.length).toBeGreaterThanOrEqual(3)
    // Talking on: no second wave.
    const after = s.clock.sec
    playSec(s, 10, both(talking, spinning))
    expect(lines(s, after).filter((t) => t.startsWith('HE LIVES') || t.startsWith('HE SPEAKS'))).toEqual([])
  })

  it('hears the Say box as talk, for a player with no microphone', () => {
    const s = newGame(4)
    act(s, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    playSec(s, CHAT.silence.steps[0] + 1, spinning)
    expect(s.chat.asked).toBe(1)
    act(s, { type: 'stream/say', keys: 30 }, { type: 'stream/sayEnter' })
    playSec(s, 0.2, spinning)
    expect(s.chat.asked).toBe(0)
  })
})
