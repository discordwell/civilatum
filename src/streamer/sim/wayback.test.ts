// The free way back is Deadwatch (user, 2026-12-19): "you do have to play deadwatch to build up a critical audience
// again. but you can do that". From the floor (no money, AUDIENCE.fanFloor fans) nothing a player can put on stream
// without money wins fans back faster than Deadwatch played with the same talk, reactions and face: not a terminal
// whose start is refused for want of money, not one whose jobs are all on hold for money, not chat, the inbox, an
// unbuilt Roblox window or an unspun Gacha Gamblor. Regression (play3-climb, by hand in Chrome: runs/codestay.json):
// with no money and the job refused, a terminal on stream counted as fresh code, and a floored channel climbed 2,000 to
// 5,033 fans in a day on it where Deadwatch gave +712.
import { describe, expect, it } from 'vitest'
import { CODE_STYLES, PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch, step } from './core'
import { fixtureState } from './fixtures'
import { harnessOf, startCost } from './systems/agents'
import type { PaneId } from './systems/desk/types'
import type { GameState } from './types'

/**
 * How the climbers play Deadwatch: a person's ordinary aim, as the play-test measured it (systems/deadwatch/hand.ts).
 */
const HAND = 'ordinary' as const

/** The stream every kind shares: the keys player's talk, reactions and grin; no asks, no shout-outs, no shop or mail. */
const STREAM: BotProfile = { ...PROFILES.keys, answers: 0, shouts: 0, code: undefined, shop: undefined, mail: undefined }

const KINDS = ['deadwatch', 'refused', 'held', 'chat', 'inbox', 'roblox', 'gacha'] as const
type Kind = (typeof KINDS)[number] | 'idle'

/** What each kind keeps on stream all day, and with what hands. */
function profileOf(kind: Kind): BotProfile {
  switch (kind) {
    case 'deadwatch':
      return { ...STREAM, content: 'deadwatch', deadwatch: HAND }
    case 'refused': // prompts typed and sent into the one terminal, every start refused while the money is short; no
      // playtest (a built game's playtest is the Roblox window, not the terminal)
      return { ...STREAM, content: 'terminal', deadwatch: null, code: { ...CODE_STYLES.keys, terminals: 1, setup: false, fast: false, playtest: false } }
    case 'held': // the jobs on hold for money, left as they are
    case 'idle': // the terminal on stream, nothing typed into it
      return { ...STREAM, content: 'terminal', deadwatch: null }
    case 'gacha': // the machine on stream, never spun
      return { ...STREAM, content: 'gacha', deadwatch: null, spin: 0 }
    default: // chat, the inbox, the Roblox window with nothing built: filling the frame, the keys on chat's Say box
      return { ...STREAM, content: 'keep', deadwatch: null }
  }
}

/** The day's bench for this kind: its window filling the frame, as the player left it. */
function benchFor(bench: GameState, kind: Kind): GameState {
  const s = structuredClone(bench)
  if (kind === 'chat' || kind === 'inbox' || kind === 'roblox') {
    dispatch(s, { type: 'desk/air', pane: kind as PaneId, zone: 'fill' })
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
  }
  return s
}

/**
 * Fans one day of this kind gains from the bench (a dead stream's loss included). `broke`: the money and credit stay
 * at 0 all day, whatever comes in, so nothing on the bench can be paid for. `hands`: what else the player does each tick.
 */
function gain(bench: GameState, kind: Kind, botSeed: number, broke = false, hands?: (s: GameState) => void): number {
  const s = benchFor(bench, kind)
  const before = s.audience.fans
  const spent = (x: GameState): void => void Object.assign(x.money, { balance: 0, credit: 0 })
  playDay(s, makeBot(profileOf(kind), botSeed), (x) => {
    if (broke) spent(x)
    hands?.(x)
  })
  return s.audience.fans - before
}

/** A prompt key into terminal 1 every `sec` seconds, the prompt taken back whenever it is full; never sent. */
function typeAndTakeBack(sec: number): (s: GameState) => void {
  let next = 0
  return (s) => {
    const t = s.agents.terminals[0]!
    if (s.clock.phase !== 'live' || t.job || s.clock.sec < next) return
    next = s.clock.sec + sec
    if (t.prompt.at >= t.prompt.text.length - 1) dispatch(s, { type: 'agents/back', term: t.id, to: 0 })
    else dispatch(s, { type: 'agents/mash', term: t.id, keys: 1 })
  }
}

/**
 * The keys player's bench of day 2 or day 4 on seed 841 with the money and credit gone, the jobs it left overnight on
 * hold (verify-money-w3g-r3's saves d2-bench-841 and d4-broke-841, made the same way by its mkstate.ts).
 */
function brokeBench(day: 2 | 4): GameState {
  const s = createGame(841)
  const keys = makeBot({ ...PROFILES.keys, mail: 'answer' }, 841)
  for (let d = 1; d < day; d++) playDay(s, keys)
  dispatch(s, { type: 'clock/nextDay' })
  Object.assign(s.money, { balance: 0, credit: 0 })
  return s
}

/** A bench whose one job is on hold for money: started live on the last of the money, then the stream ended. */
function withHeldJob(bench: GameState): GameState {
  const s = structuredClone(bench)
  dispatch(s, { type: 'clock/goLive' })
  const t = s.agents.terminals[0]!
  s.money.balance = startCost(s, harnessOf(s, t.chip)) + 1
  dispatch(s, { type: 'agents/mash', term: t.id, keys: 30 })
  dispatch(s, { type: 'agents/send', term: t.id })
  s.money.balance = 0
  step(s)
  expect(t.job?.wait).toBe('money')
  dispatch(s, { type: 'clock/endStream' })
  dispatch(s, { type: 'clock/nextDay' })
  s.money.balance = 0
  return s
}

describe('the free way back is Deadwatch', () => {
  // Regression (play3-climb codestay): fixture floored, seed 2111, the terminal on stream all day with no job ever run,
  // talking and the face keys: 2,000 to 5,033 fans in one day, against +712 on Deadwatch by hand.
  it('a terminal that cannot run wins fewer fans back than Deadwatch (fixture floored, seed 2111)', () => {
    const bench = fixtureState('floored', 2111)
    const code = gain(bench, 'refused', 2111)
    const deadwatch = gain(bench, 'deadwatch', 2111)
    expect(code, `terminal +${Math.round(code)}, Deadwatch +${Math.round(deadwatch)}`).toBeLessThan(deadwatch)
  })

  it('from the floor, a day of Deadwatch wins more fans back than anything else free, on every seed', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const floored = fixtureState('floored', seed)
      const benches: Record<Kind, GameState> = Object.fromEntries(KINDS.map((k) => [k, floored])) as Record<Kind, GameState>
      benches.held = withHeldJob(floored)
      const ol = gain(floored, 'deadwatch', seed)
      const got = KINDS.filter((k) => k !== 'deadwatch').map((k) => [k, gain(benches[k], k, seed)] as const)
      const why = `seed ${seed}: deadwatch +${Math.round(ol)}, ${got.map(([k, g]) => `${k} ${Math.round(g)}`).join(', ')}`
      expect(ol, why).toBeGreaterThan(0)
      for (const [, g] of got) expect(g, why).toBeLessThan(ol)
    }
  })

  // Regression (verify-comeback-w3j-r1): with a start the money could pay, a terminal with no job and nothing typed was
  // fresh code; from the floor with $1,000 in hand it won +6,000 fans a day against Deadwatch's +2,100 to +2,900, and
  // by hand in Chrome +11,125 against +6,759. And (fix-comeback-w3j-r1) one prompt key every 2 s, the prompt taken back
  // whenever it was full and never sent, held fresh code all day under the 10 s grace: +4,000.
  it('with money in hand, a terminal where nothing is sent wins fewer fans back than Deadwatch (fixture floored)', () => {
    for (const seed of [2111, 1, 2, 3, 4]) {
      const bench = fixtureState('floored', seed)
      bench.money.balance = 1000
      const ol = gain(bench, 'deadwatch', seed)
      const idle = gain(bench, 'idle', seed)
      const loop = gain(bench, 'idle', seed, false, typeAndTakeBack(2))
      const why = `seed ${seed}: deadwatch +${Math.round(ol)}, idle terminal +${Math.round(idle)}, prompt typed and taken back +${Math.round(loop)}`
      expect(idle, why).toBeLessThan(ol)
      expect(loop, why).toBeLessThan(ol)
    }
  })

  // Over the start (40,000 fans) nothing wins fans back and every stream bleeds some: Deadwatch bleeds the least.
  it('from a broke bench with jobs on hold, a day of Deadwatch keeps more fans than anything else free', () => {
    for (const day of [2, 4] as const) {
      const bench = brokeBench(day)
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const ol = gain(bench, 'deadwatch', seed, true)
        const got = KINDS.filter((k) => k !== 'deadwatch').map((k) => [k, gain(bench, k, seed, true)] as const)
        const why = `day ${day}, seed ${seed}: deadwatch ${Math.round(ol)}, ${got.map(([k, g]) => `${k} ${Math.round(g)}`).join(', ')}`
        for (const [, g] of got) expect(g, why).toBeLessThan(ol)
      }
    }
  })
})
