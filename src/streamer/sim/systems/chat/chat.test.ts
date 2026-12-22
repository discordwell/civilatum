// Chat, played through actions only: asks and how each is answered, rainbow names and every way to shout one out,
// the alerts for the money coming in, and the owner's intent for chat as a whole.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { createGame } from '../../core'
import { act, both, goLive, newGame, playSec, playUntil, spinning, stateProblems, talking } from '../../testkit'
import type { Script } from '../../testkit'
import type { GameState } from '../../types'
import { ANY_MOMENT_CHAT, SHAPE_TARGET } from '../../../content/chat'
import { MOMENTS } from '../../../content/coding'
import { AUDIENCE, openMoment } from '../audience'
import { earn } from '../money'
import { CHAT } from '.'
import { CUE_WORDS, matchWords } from './match'
import type { Ask, ChatMessage } from './types'

/** Gacha Gamblor on air, live, the microphone hearing talk. */
function live(seed = 1): GameState {
  const s = newGame(seed)
  act(s, { type: 'stream/senses', mic: 'level', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  return s
}

/** Talking, and dropping a ball a second while Gacha Gamblor is on air: an unplayed machine sinks the stream. */
const streaming: Script = both(talking, spinning)
const rainbowUp = (s: GameState): void => void playUntil(s, (x) => x.chat.rainbow !== null, streaming)
const askUp = (s: GameState, kind: Ask['kind'] = 'question'): Ask => {
  playUntil(s, (x) => x.chat.asks.some((a) => a.kind === kind), streaming)
  return s.chat.asks.find((a) => a.kind === kind)!
}
const rightReply = (a: Ask): number => a.replies.findIndex((_, i) => i !== a.wrong)
const shoutouts = (s: GameState): number => s.chat.today.shoutouts

describe('rainbow names', () => {
  // What a shout-out draws is dice (gift subs, a donation, a raid, a hype train), so its money, viewers and fans are the
  // pool's: on seed 1 it drew no viewers once every dollar doubled and the donations' chat took other draws.
  it('come now and then, and a shout-out in time pays interest, money and viewers at once', () => {
    const pool = { money: 0, viewers: 0, fans: 0 }
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = live(seed)
      rainbowUp(s)
      const r = s.chat.rainbow!
      expect(s.chat.log.some((l) => l.kind === 'msg' && l.id === r.id && l.paint === 'rainbow')).toBe(true)
      const given = (x: GameState): number => x.money.today.income.gifts + x.money.today.income.donations
      const interest = s.audience.interest
      const control = structuredClone(s) // the same stream, where nobody shouts the name out
      act(s, { type: 'stream/heard', words: r.say.split(' '), final: false })
      expect(shoutouts(s)).toBe(1)
      expect(s.chat.rainbow).toBeNull()
      expect(s.audience.interest).toBeGreaterThanOrEqual(Math.min(100, interest + CHAT.shoutPoints) - 0.01)
      // The viewer thanks him at once, and chat floods after.
      expect(s.chat.log.some((l) => l.kind === 'msg' && l.id > r.id && l.from === r.name)).toBe(true)
      playSec(s, CHAT.burstSec, talking)
      playSec(control, CHAT.burstSec, talking)
      pool.money += given(s) - given(control)
      pool.viewers += s.audience.viewers / control.audience.viewers - 1
      pool.fans += s.audience.fans - control.audience.fans
    }
    expect(pool.money).toBeGreaterThan(0)
    expect(pool.viewers / 6).toBeGreaterThan(0.02)
    expect(pool.fans).toBeGreaterThan(0)
  })

  it('a missed one leaves, and costs a little', () => {
    const s = live()
    rainbowUp(s)
    const r = s.chat.rainbow!
    let low = Infinity
    playUntil(s, (x) => x.chat.rainbow === null, (x) => (low = Math.min(low, x.audience.interest)))
    expect(s.chat.today.rainbowsMissed).toBe(1)
    expect(s.clock.sec).toBeGreaterThanOrEqual(r.until)
    expect(s.chat.log.some((l) => l.kind === 'msg' && l.from === r.name && l.at > r.at)).toBe(true)
  })

  // (user, 2026-12-14) "Also shoutouts should be fairly generous about name recognition."
  it('are shouted out by either word, a near miss, or the name with no cue word, heard or typed', () => {
    const tries: { words?: string[]; to?: string }[] = [
      { words: ['quiet', 'waffel'] }, // a near miss of the whole name
      { words: ['kwiet', 'waffle'] },
      { words: ['waffles'] }, // one word, one letter off
      { words: ['okay', 'quiet', 'chat'] }, // one word in a sentence, no cue word
      { to: 'quietwaffle' }, // typed in a Say line
      { to: 'quiet wafle' },
    ]
    for (const t of tries) {
      const s = live()
      rainbowUp(s)
      s.chat.rainbow!.say = 'quiet waffle' // whoever arrived, test against this name
      s.chat.rainbow!.name = 'quietwaffle'
      if (t.words) act(s, { type: 'stream/heard', words: t.words, final: false })
      else act(s, { type: 'stream/say', keys: 9 }, { type: 'stream/sayEnter', to: t.to! })
      expect(shoutouts(s), JSON.stringify(t)).toBe(1)
    }
  })

  it('a wrong name or a cue word alone shouts out no one, and costs nothing', () => {
    const s = live()
    rainbowUp(s)
    s.chat.rainbow!.say = 'quiet waffle'
    const interest = s.audience.interest
    act(s, { type: 'stream/heard', words: ['thank', 'you', 'velvet', 'goose', 'welcome'], final: true })
    act(s, { type: 'stream/say', keys: 9 }, { type: 'stream/sayEnter', to: 'pocketdragon' })
    expect(shoutouts(s)).toBe(0)
    expect(s.chat.rainbow).not.toBeNull()
    expect(s.audience.interest).toBeGreaterThanOrEqual(interest - 0.5) // only drift, no cost
  })

  // (user, 2026-12-14) generous shout-outs: pointing at the name and talking always works (SPEC 6).
  it('are shouted out by pointing at the name and talking, with a microphone or a Say line', () => {
    const mic = live()
    rainbowUp(mic)
    act(mic, { type: 'chat/point', id: mic.chat.rainbow!.id })
    playSec(mic, CHAT.shoutTalkSec + 0.3, talking)
    expect(shoutouts(mic)).toBe(1)

    const keys = newGame(1)
    act(keys, { type: 'desk/show', pane: 'gacha' })
    goLive(keys)
    rainbowUp(keys)
    act(keys, { type: 'chat/point', id: keys.chat.rainbow!.id })
    playSec(keys, 2) // pointing alone, silent: nothing
    expect(shoutouts(keys)).toBe(0)
    act(keys, { type: 'stream/say', keys: 27 }, { type: 'stream/sayEnter' })
    playSec(keys, CHAT.shoutTalkSec + 0.3)
    expect(shoutouts(keys)).toBe(1)
  })
})

describe('asks', () => {
  it('a right reply answers, the wrong one misreads, and silence misses', () => {
    const s = live()
    playSec(s, AUDIENCE.day1GraceSec, streaming) // past day 1's first seconds, where interest cannot fall
    const a = askUp(s)
    let before = s.audience.interest
    act(s, { type: 'chat/reply', id: a.id, option: rightReply(a) })
    expect(s.audience.interest).toBeGreaterThan(before)
    expect(s.chat.today.answered).toBe(1)

    const b = askUp(s)
    before = s.audience.interest
    if (b.wrong !== null) {
      act(s, { type: 'chat/reply', id: b.id, option: b.wrong })
      expect(s.audience.interest).toBeLessThan(before)
      expect(s.chat.today.misread).toBe(1)
    }

    const c = askUp(s)
    playUntil(s, (x) => !x.chat.asks.includes(c))
    expect(s.chat.today.missed).toBeGreaterThanOrEqual(1)
  })

  it('a reply key with nothing selected answers the oldest ask', () => {
    const s = live()
    askUp(s)
    const a = s.chat.asks[0]!
    act(s, { type: 'chat/reply', option: rightReply(a) })
    expect(s.chat.asks.includes(a)).toBe(false)
    expect(s.chat.today.answered).toBe(1)
  })

  it('select an ask and talk into the microphone: answered; Say lines do not answer asks', () => {
    const s = live()
    const a = askUp(s)
    act(s, { type: 'chat/select', id: a.id })
    playSec(s, CHAT.answerTalkSec + 0.3, talking)
    expect(s.chat.asks.includes(a)).toBe(false)
    expect(s.chat.today.answered + s.chat.today.misread).toBe(1)

    const k = newGame(1)
    act(k, { type: 'desk/show', pane: 'gacha' })
    goLive(k)
    const b = askUp(k)
    act(k, { type: 'chat/select', id: b.id }, { type: 'stream/say', keys: 27 }, { type: 'stream/sayEnter' })
    playSec(k, 2)
    expect(k.chat.asks.includes(b)).toBe(true)
  })

  it('a heard keyword answers a question', () => {
    const s = live()
    const a = askUp(s)
    // A keyword of more than cue words: "welcome" alone is a cue, not an answer.
    const keyword = a.keywords.find((k) => matchWords(k).some((w) => !CUE_WORDS.has(w)))!
    act(s, { type: 'stream/heard', words: ['chat', ...keyword.split(' ')], final: false })
    expect(s.chat.asks.includes(a)).toBe(false)
  })

  it('an empty frame draws a demand for anything, and putting a game up meets it', () => {
    const s = newGame(1)
    act(s, { type: 'stream/senses', mic: 'level', camera: false })
    goLive(s)
    const d = askUp(s, 'demand')
    expect(d.wants).toBe('anything')
    const before = s.audience.interest
    act(s, { type: 'desk/show', pane: 'gacha' })
    playSec(s, 0.2, streaming)
    expect(s.chat.asks.includes(d)).toBe(false)
    expect(s.audience.interest).toBeGreaterThan(before + CHAT.demandPoints - 1)
  })

  it('the share of asks answered feeds the stream: chat factor up when answered, down when ignored', () => {
    const answered = live()
    const ignored = live()
    const reply: Script = (x) => {
      for (const a of x.chat.asks) act(x, { type: 'chat/reply', id: a.id, option: rightReply(a) })
    }
    playSec(answered, 60, both(talking, reply))
    playSec(ignored, 60, talking)
    expect(answered.audience.inputs.asksAnswered).toBe(1)
    expect(ignored.audience.inputs.asksAnswered).toBe(0)
  })
})

describe('alerts', () => {
  it('a donation shows as an alert with its amount and a message read aloud', () => {
    const s = live()
    playSec(s, 1, talking)
    earn(s, 250, 'donations')
    playSec(s, 0.1, talking)
    const alert = s.chat.log.find((l) => l.kind === 'alert' && l.alert === 'donation')
    expect(alert).toMatchObject({ amount: 250 })
    expect(alert && alert.kind === 'alert' && alert.message.length).toBeGreaterThan(0)
  })

  it('subs show as alerts in step with the subs money: a big, hyped chat shows more', () => {
    const count = (viewers: number, interest: number) => {
      const s = live()
      const hold: Script = (x) => {
        x.audience.viewers = viewers
        x.audience.interest = interest
      }
      // Counted as they come, not in chat's log: a busy chat scrolls its oldest lines away.
      return playSec(s, 60, both(talking, hold)).filter((e) => e.type === 'chat/alert' && e.amount === 0).length
    }
    // Subs pay with viewers and interest^0.4 (money MONEY.subPower): 80,000 viewers at 90 pay about ten times what
    // 10,000 at 30 do.
    expect(count(80_000, 90)).toBeGreaterThan(count(10_000, 30) * 3)
  })
})

describe("the agents' moments", () => {
  // Regression (integrate2): chat knew the agents' moments by the names the spine's hand-off guessed, so a steer, a
  // Judge's send-back, going broke, PAUSE IT, "how to escape my owner", a permission prompt and a full cap drew the
  // lines any moment draws, and the lines written for them were never said.
  it('each draw lines written for that moment, not only the ones any moment draws', () => {
    const any = new Set(Object.values(ANY_MOMENT_CHAT).flatMap((m) => [...m.warm, ...m.cold]))
    for (const kind of new Set(MOMENTS.map((m) => m.kind))) {
      const s = live()
      s.chat.echoes = []
      openMoment(s, { kind, valence: -1, size: 3 })
      act(s, { type: 'stream/voice', speaking: true, level: 0.6, yell: false }) // events reach chat when an act ends
      const said = s.chat.echoes.map((e) => e.text)
      expect(said.length, kind).toBeGreaterThan(0)
      expect(said.some((t) => !any.has(t)), `${kind}: ${said.join(' | ')}`).toBe(true)
    }
  })
})

describe('the feed', () => {
  it('stays bounded and sound over a day', () => {
    const s = createGame(3)
    playDay(s, makeBot(PROFILES.expert, 3), (x) => {
      expect(x.chat.log.length).toBeLessThanOrEqual(CHAT.logMax)
      expect(x.chat.echoes.length).toBeLessThanOrEqual(60)
    })
    expect(stateProblems(s)).toEqual([])
  })
})

/** Every chat message seen over a day, and where the stream ended. */
function dayOfChat(s: GameState, profile: BotProfile, seed: number) {
  const seen = new Map<number, ChatMessage>()
  const log = playDay(s, makeBot(profile, seed), (x) => {
    for (const l of x.chat.log) if (l.kind === 'msg') seen.set(l.id, l)
  })
  return { log, lines: [...seen.values()] }
}

describe("the owner's intent for chat", () => {
  // (user, 2026-12-14) "You have to respond to your audience also. Occasionally some audience member will show up with
  // a rainbow name. And if you shout out to that audience member, generally good things happen."
  it('answering chat and shouting out rainbow names beats ignoring them', () => {
    const ignoring = { ...PROFILES.keys, answers: 0, shouts: 0 } satisfies BotProfile
    for (const seed of [1, 2, 3, 4]) {
      const a = createGame(seed)
      const b = createGame(seed)
      let interestA = 0
      let interestB = 0
      for (let d = 1; d <= 3; d++) {
        interestA += dayOfChat(a, PROFILES.keys, seed).log.avgInterest
        interestB += dayOfChat(b, ignoring, seed).log.avgInterest
      }
      expect(a.chat.today.shoutouts + (a.chat.yesterday?.shoutouts ?? 0)).toBeGreaterThan(0)
      expect(interestA).toBeGreaterThan(interestB + 3 * 5)
      expect(a.audience.fans).toBeGreaterThan(b.audience.fans)
      expect(a.money.earned).toBeGreaterThan(b.money.earned)
    }

    // Shout-outs alone, with asks answered alike: more fans and more money. Three days of one seed are one sample of
    // their dice: over seeds 1-12 the fans ran 1.040 to 1.286 times (mean 1.124) and the money 1.112 to 1.993 times
    // (mean 1.41), and seeds 4, 8 and 12 fell under 1.05 (tidysim-w3f). So more on every seed, and 5% more fans and
    // 10% more money on the eight together.
    const fans: number[] = []
    const money: number[] = []
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const quiet = createGame(seed)
      const loud = createGame(seed)
      for (let d = 1; d <= 3; d++) {
        dayOfChat(quiet, { ...PROFILES.keys, shouts: 0 }, seed)
        dayOfChat(loud, PROFILES.keys, seed)
      }
      expect(loud.audience.fans, `seed ${seed}`).toBeGreaterThan(quiet.audience.fans)
      expect(loud.money.earned, `seed ${seed}`).toBeGreaterThan(quiet.money.earned)
      fans.push(loud.audience.fans / quiet.audience.fans)
      money.push(loud.money.earned / quiet.money.earned)
    }
    const mean = (xs: number[]): number => xs.reduce((x, y) => x + y, 0) / xs.length
    expect(mean(fans)).toBeGreaterThan(1.05)
    expect(mean(money)).toBeGreaterThan(1.1)
  }, 120_000)

  // (user, 2026-12-14) "running out of audience interest is much more brutal" — and chat says so first. A stream dies
  // of what is on it, never of silence alone (user, 2026-12-15): here nothing is on it and nobody is there.
  it('bored chat says so before the stream dies', () => {
    const bored =
      /FASTER|zzz|\?\?|dead|boring|Wokege|Bedge|o7|unwatchable|clicking off|im out|afk|asleep|leaving|Aware/i
    for (const seed of [1, 2, 3]) {
      const s = createGame(seed)
      dayOfChat(s, PROFILES.absent, seed) // day 1 cannot die
      const { log, lines } = dayOfChat(s, PROFILES.absent, seed)
      expect(log.endedBy).toBe('dead')
      const end = log.sec
      const late = lines.filter((l) => l.at >= end - 25 && l.at < end - 5)
      const share = late.filter((l) => bored.test(l.text)).length / late.length
      expect(share, `seed ${seed}`).toBeGreaterThan(0.35)
      const first = lines.find((l) => bored.test(l.text) && l.at > 5)
      expect(first!.at).toBeLessThan(end - 20)
    }
  })

  // research/chat.md, measured on 380,229 messages: 46% one word or emote, median 9 characters.
  it('keeps the measured shape: about 46% one-token lines, short messages', () => {
    const lines: ChatMessage[] = []
    for (const [profile, seed] of [
      [PROFILES.expert, 1],
      [PROFILES.keys, 2],
      [{ ...PROFILES.expert, content: 'terminal' } satisfies BotProfile, 3],
    ] as const) {
      const s = createGame(seed)
      for (let d = 1; d <= 2; d++) lines.push(...dayOfChat(s, profile, seed).lines)
    }
    const viewers = lines.filter((l) => l.paint !== 'rainbow' && l.paint !== 'guest')
    const one = viewers.filter((l) => l.text.trim().split(/\s+/).length === 1).length / viewers.length
    expect(one).toBeGreaterThan(SHAPE_TARGET.oneToken - 0.05)
    expect(one).toBeLessThan(SHAPE_TARGET.oneToken + 0.05)
    const chars = viewers.map((l) => l.text.length).sort((a, b) => a - b)
    const median = chars[Math.floor(chars.length / 2)]!
    expect(median).toBeGreaterThanOrEqual(6)
    expect(median).toBeLessThanOrEqual(13)
  })
})
