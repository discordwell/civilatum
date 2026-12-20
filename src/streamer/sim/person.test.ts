// The person profiles have one pair of hands (sim/person.ts). This reads the actions a profile sends over whole days
// and holds them to a person's: every key goes to the window that has the keys, nothing is typed faster than PERSON
// states, and the hands' seconds never overlap. The check knows only what each action costs a person at the least (a
// key, a switch, a letter, a mashed key, a beat of driving) and where the keys must be: it does not read the
// scheduler, so a profile with a second pair of hands, or the keys profile that spins while it types, fails it.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame } from './core'
import { PERSON } from './person'
import { handsOnGame } from './systems/senses'
import type { PaneId } from './systems/desk/types'
import type { Action, GameState } from './types'
import { TICK_SEC } from './types'

interface Sent {
  t: number // clock sec of the tick
  a: Action
  focus: PaneId // where the keys were as it went
  game: boolean // a game had the keys (T is a call-out there)
}

function play(profile: BotProfile, seed: number, days: number): Sent[][] {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const out: Sent[][] = []
  for (let d = 0; d < days; d++) {
    const day: Sent[] = []
    playDay(s, bot, undefined, (x: GameState, a: Action) => {
      day.push({ t: x.clock.sec, a, focus: x.desk.focus, game: handsOnGame(x) !== null })
    })
    out.push(day)
    if (s.clock.phase === 'won') break
  }
  return out
}

/** Sent by the game or the devices, not the hands: the microphone, the camera, a playtest's moments and report. */
const NOT_HANDS = new Set<Action['type']>(['stream/voice', 'stream/face', 'build/moment', 'build/report', 'overlock/report', 'stream/senses'])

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
      if (a.type === 'overlock/report' && a.report.focused && x.focus !== 'overlock')
        out.push(`${x.t.toFixed(1)}: Overlock played with the keys in ${x.focus}`)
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
