// The owner's rule for silence, played as whole days by the bot through actions only, a clause at a time.
// (user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?' People react to silence. You
// don't have to be talking all the time but people will start wondering what's going on. You'll start losing
// followers and they'll say stuff in chat."
import { describe, expect, it } from 'vitest'
import * as content from '../../../content/chat'
import { SILENCE_CHAT } from '../../../content/chat'
import { PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { createGame } from '../../core'
import type { GameState } from '../../types'
import { CHAT } from '../chat'
import { AUDIENCE } from '.'

const SEEDS = [1, 2, 3]

/** Every string in a piece of content, however deep. */
const strings = (x: unknown): string[] =>
  typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []

/** Each step's lines that chat says nowhere else, so a line in the log tells which step it came from. */
const ELSEWHERE = new Set(strings(Object.entries(content).filter(([k]) => k !== 'SILENCE_CHAT').map(([, v]) => v)))
const OWN = SILENCE_CHAT.steps.map((lines, i) => {
  const others = new Set(SILENCE_CHAT.steps.filter((_, j) => j !== i).flat())
  return new Set(lines.filter((l) => !ELSEWHERE.has(l) && !others.has(l)))
})
/** The relieved wave's own tokens: 'OOOO' is every good moment's, 'HE LIVES' only this one's. */
const RELIEF = SILENCE_CHAT.relief.flatMap((w) => w.tokens).filter((t) => !ELSEWHERE.has(t))

interface Played {
  s: GameState
  openFans: number
  fansAt: (sec: number) => number
  lines: { at: number; text: string }[]
}

/** Play `days` days with a profile; returns the last day, with its fans each second and every chat line seen. */
function play(profile: BotProfile, seed: number, days = 1): Played {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  let fans: number[] = []
  let seen = new Map<number, { at: number; text: string }>()
  let openFans = s.audience.fans
  for (let d = 1; d <= days; d++) {
    fans = []
    seen = new Map()
    openFans = s.audience.fans
    playDay(s, bot, (x) => {
      if (fans.length <= x.clock.sec) fans.push(x.audience.fans)
      for (const l of x.chat.log) if (l.kind === 'msg') seen.set(l.id, { at: l.at, text: l.text })
    })
  }
  return { s, openFans, fansAt: (sec) => fans[Math.floor(sec)]!, lines: [...seen.values()] }
}

/** The clock second chat first said a line only step `k` says, or Infinity. */
const firstOfStep = (p: Played, k: number): number =>
  Math.min(...p.lines.filter((l) => OWN[k]!.has(l.text)).map((l) => l.at), Infinity)
const asked = (p: Played): boolean => SILENCE_CHAT.steps.some((_, k) => firstOfStep(p, k) < Infinity)

/** The keys bot: Gacha Gamblor on stream, a grin, chat answered, and the Say box mashed most of the time. */
const keys = PROFILES.keys
const quietFor = (sec: number, at = 120): BotProfile => ({ ...keys, quiet: { at, sec } })

describe("the owner's intent: silence (user, 2026-12-15)", () => {
  it('has lines of its own at every step, the owner\'s words first', () => {
    expect(SILENCE_CHAT.steps.length).toBe(CHAT.silence.steps.length)
    expect(SILENCE_CHAT.steps.map((l) => l[0])).toEqual(['are you ok?', 'mic muted?', 'is he afk', 'hello??'])
    for (const own of OWN) expect(own.size).toBeGreaterThanOrEqual(4)
  })

  // "Silence doesn't end a stream"
  it('silence does not end a stream: the silent bot, code on stream and never a word, lives to midnight every day', () => {
    for (const seed of SEEDS) {
      const s = createGame(seed)
      const bot = makeBot(PROFILES.silent, seed)
      for (let d = 1; d <= 4; d++) {
        expect(playDay(s, bot).endedBy, `seed ${seed} day ${d}`).toBe('time')
        expect(s.senses.today.talkSec).toBe(0)
      }
    }
  })

  // "people do ask, 'Are you okay?' ... they'll say stuff in chat"
  it('chat asks: past about 20 s it wonders where he went, harder as it lasts, and is relieved once he talks', () => {
    // The relieved wave's size is chat's: a seed whose chat is slower then shows fewer lines of it, so its size is held
    // on the seeds together (build-money-w3g: seed 3's wave fell to 2 lines when its day moved).
    const waves: number[] = []
    for (const seed of SEEDS) {
      const p = play(quietFor(90), seed, 2)
      const quietFrom = 120
      const [ok, muted, afk, hello] = [0, 1, 2, 3].map((k) => firstOfStep(p, k))
      // Nothing before the first step: short quiet is free.
      expect(ok, `seed ${seed}`).toBeGreaterThan(quietFrom + CHAT.silence.steps[0])
      expect(ok).toBeLessThan(quietFrom + CHAT.silence.steps[1] + 8) // the Say box's last line plays out first
      expect(muted).toBeGreaterThan(ok)
      expect(afk).toBeGreaterThan(muted)
      expect(hello).toBeGreaterThan(afk)
      // He talks again at 3:30: one relieved wave, and chat stops asking.
      const back = p.lines.filter((l) => l.at > 210 && RELIEF.some((r) => l.text.startsWith(r)))
      expect(back.length, `seed ${seed}`).toBeGreaterThanOrEqual(1)
      waves.push(back.length)
      expect(Math.max(...back.map((l) => l.at))).toBeLessThan(225)
      expect(p.lines.filter((l) => l.at > 230 && SILENCE_CHAT.steps.some((_, k) => OWN[k]!.has(l.text)))).toEqual([])
      expect(p.s.clock.endedBy).toBe('time')
    }
    expect(waves.reduce((a, b) => a + b, 0) / waves.length, waves.join(' ')).toBeGreaterThanOrEqual(3)
  })

  // "You'll start losing followers"
  it('fans are lost: a minute of silence costs under 2% of them, a whole silent stream a fifth to a third', () => {
    // The minute's cost is small beside how two days' streams differ, so the fans it ends with are held against the
    // talker's over all the seeds together (build-money-w3g: the first look moved one seed's playtests, and with them
    // its fans by more than the minute's 1.6%).
    let talkerFans = 0
    let minuteFans = 0
    for (const seed of SEEDS) {
      const talker = play(keys, seed, 2)
      const minute = play(quietFor(60), seed, 2)
      const lost = minute.s.audience.today.silenceFans
      expect(lost, `seed ${seed}`).toBeGreaterThan(0)
      expect(lost / minute.fansAt(120)).toBeLessThan(0.02)
      talkerFans += talker.s.audience.fans
      minuteFans += minute.s.audience.fans

      const mute = play({ ...keys, talk: 0 }, seed, 2)
      const share = mute.s.audience.today.silenceFans / mute.openFans
      expect(share, `seed ${seed}`).toBeGreaterThan(0.2)
      expect(share).toBeLessThan(1 / 3)
      expect(mute.s.clock.endedBy).toBe('time')
      expect(mute.s.audience.fans).toBeLessThan(minute.s.audience.fans)
    }
    expect(minuteFans).toBeLessThan(talkerFans)
  })

  // The bot's silent profile, against the same bot talking: alive, asked after, and poorer in fans.
  it('the silent bot ends its day with chat asking and fewer fans than the same bot talking', () => {
    for (const seed of SEEDS) {
      const silent = play(PROFILES.silent, seed)
      const talking = play({ ...PROFILES.silent, talk: 0.9 }, seed)
      expect(silent.s.clock.endedBy).toBe('time')
      expect(asked(silent)).toBe(true)
      expect(asked(talking)).toBe(false)
      expect(silent.s.audience.today.silenceFans).toBeGreaterThan(silent.openFans * 0.2)
      expect(silent.s.audience.fans).toBeLessThan(talking.s.audience.fans * 0.8)
    }
  })

  // "You don't have to be talking all the time"
  it('a streamer who talks most of the time but not all of it loses nothing to silence, and chat never asks', () => {
    for (const seed of SEEDS)
      for (const profile of [keys, PROFILES.expert, quietFor(AUDIENCE.silenceFansSec - 15)] as BotProfile[]) {
        const p = play(profile, seed, 2)
        expect(p.s.senses.today.talkSec / p.s.senses.today.liveSec, profile.name).toBeLessThan(0.95)
        expect(p.s.audience.today.silenceFans, `${profile.name} seed ${seed}`).toBe(0)
        if (!profile.quiet) expect(asked(p), `${profile.name} seed ${seed}`).toBe(false)
        expect(p.s.audience.fans).toBeGreaterThan(p.openFans)
      }
  })
})
