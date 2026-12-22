// The person profiles have one pair of hands (sim/person.ts). This reads the actions a profile sends over whole days
// and holds them to a person's: every key goes to the window that has the keys, nothing is typed faster than PERSON
// states, and the hands' seconds never overlap. The check knows only what each action costs a person at the least (a
// key, a switch, a letter, a mashed key, a beat of driving) and where the keys must be: it does not read the
// scheduler, so a profile with a second pair of hands, or the keys profile that spins while it types, fails it.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch } from './core'
import { fixtureState } from './fixtures'
import { PERSON, personTask } from './person'
import { moneyHolds } from './systems/agents/bot'
import { AGENTS } from './systems/agents/tuning'
import { AUDIENCE } from './systems/audience/tuning'
import { onCall } from './systems/guests'
import { handsOnGame } from './systems/senses'
import type { PaneId } from './systems/desk/types'
import type { Action, GameState } from './types'
import { TICK_SEC } from './types'

interface Sent {
  t: number // clock sec of the tick
  a: Action
  focus: PaneId // where the keys were as it went
  game: boolean // a game had the keys (T is a call-out there)
  call: boolean // a guest on call
  steer: boolean // an agents action on a terminal whose prompt is a steer
}

/** playDay's `sent`: each action into `day`, with where the keys were as it went. */
const record = (day: Sent[]) => (x: GameState, a: Action): void => {
  const term = 'term' in a ? x.agents.terminals.find((t) => t.id === a.term) : undefined
  const steer = term?.prompt.kind === 'steer'
  day.push({ t: x.clock.sec, a, focus: x.desk.focus, game: handsOnGame(x) !== null, call: onCall(x), steer })
}

function play(profile: BotProfile, seed: number, days: number): Sent[][] {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const out: Sent[][] = []
  for (let d = 0; d < days; d++) {
    const day: Sent[] = []
    playDay(s, bot, undefined, record(day))
    out.push(day)
    if (s.clock.phase === 'won') break
  }
  return out
}

/** Sent by the game or the devices, not the hands: the microphone, the camera, a playtest's moments and report. */
const NOT_HANDS = new Set<Action['type']>(['stream/voice', 'stream/face', 'build/moment', 'build/report', 'deadwatch/report', 'stream/senses'])

/** Where the keys must be for this action, or null when it is a chord or a click that works from any window. */
function needs(x: Sent, chord: boolean): string | null {
  const a = x.a
  switch (a.type) {
    case 'agents/mash':
    case 'agents/key':
    case 'agents/send':
    case 'agents/answer':
    case 'agents/chip':
    case 'agents/back':
      return `term:${a.term}`
    case 'stream/say':
    case 'stream/sayEnter':
    case 'stream/sayBack':
      return 'chat'
    case 'gacha/spin':
    case 'gacha/bet':
    case 'gacha/auto':
      return 'gacha'
    case 'inbox/type':
      return 'inbox'
    case 'inbox/choose':
      return chord ? null : 'inbox'
    case 'build/playtest':
    case 'build/publish':
    case 'stream/played':
      return 'roblox'
    case 'desk/air':
      return a.pane
    default:
      return null
  }
}

/** The least a person's hands spend on an action. */
function cost(a: Action): number {
  switch (a.type) {
    case 'desk/focus':
    case 'desk/show':
      return PERSON.switchSec
    case 'agents/mash':
      return a.keys / PERSON.promptKeysPerSec
    case 'agents/key':
      return 1 / PERSON.promptKeysPerSec
    case 'stream/say':
      return 1 / PERSON.mashKeysPerSec
    case 'inbox/type':
      return a.keys / PERSON.mashKeysPerSec
    case 'stream/played':
      return PERSON.drivePulseSec
    default:
      return PERSON.pressSec
  }
}

/** One key that sends two actions: Alt+S (select the name, focus chat) and Alt+Y (open the email, accept it). */
function chordHalf(day: Sent[], i: number): boolean {
  const x = day[i]!
  const prev = day[i - 1]
  const next = day[i + 1]
  if (x.a.type === 'chat/select' && next?.t === x.t && next.a.type === 'desk/focus' && next.a.pane === 'chat') return true
  if (x.a.type === 'inbox/choose' && prev?.t === x.t && prev.a.type === 'inbox/open' && prev.a.id === x.a.id) return true
  return false
}

/** What a person could not have done, in words. Empty when the hands were one pair at a person's speed. */
function problems(days: Sent[][]): string[] {
  const out: string[] = []
  for (const day of days) {
    let busy = -Infinity
    const typed: Record<string, number[]> = {}
    day.forEach((x, i) => {
      const a = x.a
      if (a.type === 'deadwatch/report' && a.report.focused && x.focus !== 'deadwatch')
        out.push(`${x.t.toFixed(1)}: Deadwatch played with the keys in ${x.focus}`)
      if (NOT_HANDS.has(a.type)) return
      const chord = chordHalf(day, i)
      const pane = needs(x, chord)
      if (pane && x.focus !== pane) out.push(`${x.t.toFixed(1)}: ${a.type} with the keys in ${x.focus}, not ${pane}`)
      if (a.type === 'stream/callout' && !x.game) out.push(`${x.t.toFixed(1)}: T with no game holding the keys`)
      // The hands start this action no sooner than the last one ended, and within the tick it went out in. The second
      // half of a chord is the same key.
      if (chord) return
      const start = Math.max(busy, x.t)
      if (start > x.t + TICK_SEC + 1e-6) out.push(`${x.t.toFixed(1)}: ${a.type} while the hands were busy until ${busy.toFixed(2)}`)
      busy = start + cost(a)
      const kind = a.type === 'agents/mash' || a.type === 'agents/key' ? 'prompt' : a.type === 'stream/say' || a.type === 'inbox/type' ? 'mash' : null
      if (kind) (typed[kind] ??= []).push(...Array<number>(a.type === 'agents/mash' || a.type === 'inbox/type' ? a.keys : 1).fill(x.t))
    })
    // No second holds more keys than the stated rate (a tick's rounding either side).
    for (const [kind, ts] of Object.entries(typed)) {
      const rate = kind === 'prompt' ? PERSON.promptKeysPerSec : PERSON.mashKeysPerSec
      for (let i = 0, j = 0; i < ts.length; i++) {
        while (ts[i]! - ts[j]! > 1) j++
        if (i - j + 1 > rate + 1) {
          out.push(`${ts[i]!.toFixed(1)}: ${i - j + 1} ${kind} keys in a second, over ${rate}`)
          break
        }
      }
    }
  }
  return out
}

const count = (days: Sent[][], type: Action['type']): number => days.flat().filter((x) => x.a.type === type).length

/**
 * Prompts the hands took up sooner than PERSON.promptGapSec[0] after the last prompt's Enter. hands.mjs's gap (sim/
 * person.ts PERSON.promptGapSec) runs from the moment the hands take a prompt up and a prompt takes longer than the gap,
 * so the next can be taken up as soon as the hands are free, a Say line after the Enter or none. A prompt is taken up
 * with the key that moves the keys to its terminal, or, with the keys there, its chip or its look before the first
 * letter. Not on a guest's call, where the person types back to back whatever the gap (PersonPlan.codeOnCall).
 */
function straight(days: Sent[][]): number {
  let n = 0
  for (const day of days) {
    const hand = day.filter((x) => !NOT_HANDS.has(x.a.type))
    let enter = -Infinity // the last prompt's Enter
    hand.forEach((x, i) => {
      const a = x.a
      const prev = hand[i - 1]
      const first = (a.type === 'agents/mash' || a.type === 'agents/chip') && !x.steer
      if (first && !(prev?.a.type === 'agents/mash' || prev?.a.type === 'agents/chip')) {
        const moved = prev?.a.type === 'desk/focus' && prev.a.pane === `term:${a.term}`
        const up = moved ? prev.t : a.type === 'agents/chip' ? x.t : x.t - PERSON.readPromptSec
        if (!x.call && up < enter + PERSON.promptGapSec[0] - 1e-6) n++
      }
      if (a.type === 'agents/send' && !x.steer) enter = x.t
    })
  }
  return n
}

describe('a person has one pair of hands', () => {
  // Over whole days on several seeds: the opening day's one terminal, day 2's three, a guest's day 3, the playtests.
  it('never does two things at once nor types faster than PERSON says, on keys alone', () => {
    for (const seed of [11, 12, 13]) {
      const days = play(PROFILES.person, seed, 4)
      expect(problems(days), `seed ${seed}`).toEqual([])
      // And it played: prompts, steers or not, Say lines, spins, a playtest driven, mail answered.
      expect(count(days, 'agents/send')).toBeGreaterThan(20)
      expect(count(days, 'stream/sayEnter')).toBeGreaterThan(50)
      expect(count(days, 'gacha/spin')).toBeGreaterThan(100)
      expect(count(days, 'stream/played')).toBeGreaterThan(20)
      expect(count(days, 'inbox/choose')).toBeGreaterThan(10)
    }
  })

  it('with a microphone and a camera, which are not hands', () => {
    const days = play(PROFILES.personMic, 11, 3)
    expect(problems(days)).toEqual([])
    expect(count(days, 'agents/send')).toBeGreaterThan(15)
    expect(count(days, 'stream/say')).toBe(0) // its mouth is the microphone
    expect(days.flat().some((x) => x.a.type === 'stream/voice' && x.a.speaking)).toBe(true)
  })

  // Regression (verify-person-w3m-r2): PERSON.promptGapSec was credited to hands.mjs, but the person timed the gap from
  // the Enter (3 to 7 s after it, so never straight on to the next terminal); hands.mjs times it from the prompt's start.
  it("times the gap between prompts from the last one's start, as hands.mjs did", () => {
    // 5, 10 and 8 on seeds 11, 12 and 13 (9, 10 and 8 before build-personfix-w3o, whose way back to Deadwatch moved a
    // broke day of seed 11); with the gap from the Enter (notes/fix-personfix-w3o-r1/d1-gap-from-enter.patch), 0, 1
    // and 0. Counted by notes/build-personfix-w3o/straight.ts.
    for (const seed of [11, 12, 13])
      expect(straight(play(PROFILES.person, seed, 6)), `seed ${seed}`).toBeGreaterThanOrEqual(2)
  })

  // Regression (verify-person-w3m-r3): broke, the person's home is Deadwatch, and nothing brought the keys back to it
  // once a task took them (the go-live mail, a refused prompt's Enter, a shout-out): its hands rested with the keys in
  // chat, the inbox or a terminal while Deadwatch idled on stream, and chat left. From the floor on cf53a015, seeds
  // 4501-4503 over three days, they rested off Deadwatch on day 12 of every seed (2 to 26 s for person, 4 to 32 s for
  // personMic; 85 s on personMic's 4502 day 13), and seed 4502 had two of person's streams and one of personMic's end
  // dead with Deadwatch filling the frame. (user, 2026-12-19) "you do have to play deadwatch to build up a critical
  // audience again. but you can do that"
  it('broke, it plays the Deadwatch it puts on stream: from the floor, no stream dies of an idle Deadwatch', () => {
    for (const name of ['person', 'personMic'] as const) {
      for (const seed of [4501, 4502, 4503]) {
        const s = fixtureState('floored', seed)
        const bot = makeBot(PROFILES[name], seed)
        for (let d = 0; d < 3; d++) {
          let away = 0 // seconds with Deadwatch filling the frame, the keys elsewhere and the hands free
          // Of the dead chat that ends a stream (AUDIENCE.deadSec at interest 0), the seconds Deadwatch filled the
          // frame. Regression (verify-personfix-w3o-r1): read at the last tick only, a stream that died on Gacha Gamblor
          // counted when the money ran out in its last second and Deadwatch went up.
          let deadOnDeadwatch = 0
          const sent: Sent[] = []
          const log = playDay(
            s,
            bot,
            (x) => {
              const up = x.audience.share.deadwatch > PERSON.homeUpShare
              deadOnDeadwatch = x.audience.deadSec > 0 ? deadOnDeadwatch + (up ? TICK_SEC : 0) : 0
              const free = personTask(bot) === null
              if (up && x.desk.focus !== 'deadwatch' && free) away += TICK_SEC
            },
            record(sent),
          )
          const day = `${name} ${seed}: day ${log.day}`
          expect(away, `${day}: free hands off Deadwatch`).toBe(0)
          expect(log.endedBy === 'dead' && deadOnDeadwatch > AUDIENCE.deadSec / 2, `${day} dead on Deadwatch`).toBe(false)
          expect(problems([sent]), day).toEqual([]) // the way back is one pair of hands too
        }
      }
    }
  })

  // Regression (verify-personfix-w3o-r1): money short (agents/bot.ts moneyHolds, the season script's `short`) counts
  // fast mode a profile wants and its money cannot carry, but only codeActions wrote it. personBest's bench leaves fast
  // mode off while the money in hand does not carry yesterday's tokens at its price (personBench), which on seeds
  // 4601-4608 was every building day, and its money short was only its money stopped (1.4% of its live seconds).
  it("counts as money short the fast mode personBest's money keeps it out of, and only that", () => {
    const seed = 4201
    const s = createGame(seed)
    const bot = makeBot(PROFILES.personBest, seed)
    const under = (x: GameState): boolean => {
      const y = x.money.yesterday
      return y !== null && x.money.balance + x.money.credit < AGENTS.fastCost * (y.spent.tokens + y.creditUsed)
    }
    let kept = 0 // ticks in Regular with the money under the bench's bar
    for (let d = 0; d < 3; d++) {
      playDay(s, bot, (x) => {
        if (x.agents.fast || !under(x)) return
        kept++
        expect(moneyHolds(x, bot.coder), `day ${x.clock.day} at ${x.clock.sec.toFixed(1)} s`).toBe(true)
      })
    }
    expect(kept).toBeGreaterThan(0)
    // Given the money on the bench, it streams in fast mode and nothing counts it as held out of it.
    dispatch(s, { type: 'clock/nextDay' })
    s.money.balance += 1e7
    let held = 0
    playDay(s, bot, (x) => {
      expect(x.agents.fast).toBe(true)
      if (bot.coder.heldFast) held++
    })
    expect(held).toBe(0)
  })

  it('the check finds a second pair of hands', () => {
    const plan = PROFILES.person.person
    const two: BotProfile = { ...PROFILES.person, person: { ...plan, pairs: 2 } }
    const found = problems(play(two, 11, 2))
    expect(found.some((x) => x.includes('while the hands were busy'))).toBe(true)
    expect(found.some((x) => x.includes('with the keys in'))).toBe(true)
    // The keys profile is the sketch: it clicks the machine and mashes the Say box while it types a prompt.
    expect(problems(play(PROFILES.keys, 11, 2)).length).toBeGreaterThan(0)
  })
})
