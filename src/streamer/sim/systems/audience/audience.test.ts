import { describe, expect, it } from 'vitest'
import { act, both, goLive, newGame, nextDay, playSec, playStream, playUntil, spinning, talking } from '../../testkit'
import type { Script } from '../../testkit'
import type { GameState } from '../../types'
import { dispatch } from '../../core'
import { lettersToSend } from '../agents'
import { buildTo } from '../build'
import { onAir } from '../desk'
import { SENSES } from '../senses'
import {
  AUDIENCE,
  bump,
  comeback,
  faceFactor,
  feedAudience,
  interestRate,
  interestTarget,
  openMoment,
  sourceValue,
  talkFactor,
  viewerBurst,
  viewerTarget,
} from '.'

/**
 * Terminal 1 kept at work: its prompt typed a key a tick and sent as soon as it can be, again after each job, and its
 * permission cards allowed at once.
 */
const coding: Script = (s) => {
  const t = s.agents.terminals[0]!
  if (t.job?.pass?.ask?.state === 'asking') dispatch(s, { type: 'agents/answer', term: t.id, allow: true })
  if (t.job) return
  if (lettersToSend(t.prompt) > 0) dispatch(s, { type: 'agents/mash', term: t.id, keys: 1 })
  else dispatch(s, { type: 'agents/send', term: t.id })
}

/** A stream that holds chat: Gacha Gamblor on air and played, the microphone hearing talk, a grin on camera. */
function engagedLive(day = 1): GameState {
  const s = newGame()
  act(s, { type: 'stream/senses', mic: 'level', camera: true }, { type: 'desk/show', pane: 'gacha' })
  for (let d = 1; d < day; d++) {
    playStream(s, both(talking, smile, spinning))
    nextDay(s)
  }
  goLive(s)
  act(s, { type: 'stream/face', expr: 'happy' })
  return s
}
const smile: Script = (s) => act(s, { type: 'stream/face', expr: 'happy' })

describe('what each source is worth (stream.md 3)', () => {
  it('Gacha Gamblor grows with the drop rate, steady being best per ball', () => {
    const s = newGame()
    const at = (rate: number) => {
      feedAudience(s, { gacha: { rate, bet: 0, auto: false } })
      return sourceValue(s, 'gacha')
    }
    expect([0.25, 0.5, 1, 2, 3].map((r) => +at(r).toFixed(2))).toEqual([0.43, 0.74, 1.14, 1.47, 1.56])
    expect(at(0.05)).toBe(-0.3) // an idle machine is worse than nothing
  })

  it('code is as good as Gacha on day 1 and weak once its novelty is spent', () => {
    const s = newGame()
    feedAudience(s, { codeCan: true }) // a job at work
    expect(sourceValue(s, 'terminal')).toBe(1.25)
    s.audience.novelty.code = 0.35
    expect(sourceValue(s, 'terminal')).toBeCloseTo(0.6)
    feedAudience(s, { codeCan: false }) // nothing at work and nothing typed: no more than just chatting
    expect(sourceValue(s, 'terminal')).toBe(AUDIENCE.chatValue)
  })

  it('the game window is worth little until the game is playable, then as much as Gacha while playtesting', () => {
    const s = newGame()
    expect(sourceValue(s, 'roblox')).toBeCloseTo(0.15)
    feedAudience(s, { progress: 0.85, playtesting: true })
    expect(sourceValue(s, 'roblox')).toBeCloseTo(1.45, 2)
  })

  // Regression (play-w3f): an early build was worth 0.15 on stream, the worst content on the desk, while the first
  // build's toast invites the player to play it for chat's first look.
  it('a build chat has not seen played is a first look worth watching while new, and late builds stay best', () => {
    const s = newGame()
    feedAudience(s, { progress: 0.035, playtesting: true }) // CAR GAME (1)
    expect(sourceValue(s, 'roblox')).toBeCloseTo(AUDIENCE.gameLook)
    expect(sourceValue(s, 'roblox')).toBeGreaterThan(1) // as good as a busy Gacha Gamblor
    s.audience.novelty.look = 0.1 // a minute and more of it played
    expect(sourceValue(s, 'roblox')).toBeLessThan(0.2)
    feedAudience(s, { playtesting: false }) // sitting on stream unplayed is no first look
    s.audience.novelty.look = 1
    expect(sourceValue(s, 'roblox')).toBeLessThan(0.2)
    feedAudience(s, { progress: 1, playtesting: true }) // Last Exit 1.0: its own worth is above any first look
    const late = sourceValue(s, 'roblox')
    expect(late).toBeGreaterThan(AUDIENCE.gameLook * 1.5)
    s.audience.novelty.look = 0
    expect(sourceValue(s, 'roblox')).toBe(late)
  })

  // Regression (verify-money-w3g-r1): the first look wore from its first second, so by hand a first playtest of Cone
  // Rally (a 45 s lap) took interest from 77 to 44 while code on stream from the same moment held 77 to 68.
  it("holds a build's first look through its first laps of playtesting on stream, then wears it", () => {
    const s = newGame()
    buildTo(s, 1_000) // Cone Rally
    goLive(s)
    act(s, { type: 'build/playtest' }, { type: 'desk/show', pane: 'roblox' })
    const played: Script = (x) => act(x, { type: 'stream/played' })
    playSec(s, 50, played)
    expect(s.build.playtest, 'still driving its first lap').not.toBeNull()
    expect(s.audience.share.roblox).toBeGreaterThan(0.9)
    expect(sourceValue(s, 'roblox')).toBeCloseTo(AUDIENCE.gameLook)
    // As fresh code: no worse on stream than the code it took the frame from.
    expect(AUDIENCE.gameLook).toBeGreaterThanOrEqual(AUDIENCE.codeBase + AUDIENCE.codeFresh)
    s.audience.novelty.look = 1
    feedAudience(s, { playtesting: true })
    playSec(s, 60, played)
    if (s.build.playtest) expect(sourceValue(s, 'roblox')).toBeLessThan(AUDIENCE.gameLook * 0.5)
  })

  it('Deadwatch left idle is worse than an empty frame', () => {
    const s = newGame()
    feedAudience(s, { deadwatch: { perf: 0.7, autopilot: false, idle: false, away: false } })
    expect(sourceValue(s, 'deadwatch')).toBeCloseTo(1.15) // 0.45 + 1.0 x 0.7, fresh (build-comeback-w3j; was 0.25 + 1.2 x 0.7, 1.09)
    feedAudience(s, { deadwatch: { perf: 0, autopilot: false, idle: true, away: false } })
    expect(sourceValue(s, 'deadwatch')).toBeLessThan(sourceValue(s, 'empty'))
  })

  it('with a guest in chat code is worth at least guestsCode, and their leaving freshens it', () => {
    const s = newGame()
    s.audience.novelty.code = 0.2
    feedAudience(s, { guests: true })
    expect(sourceValue(s, 'terminal')).toBe(AUDIENCE.guestsCode)
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
    goLive(s)
    playSec(s, 60, talking)
    expect(s.audience.novelty.code).toBeCloseTo(0.2)
    feedAudience(s, { guests: false })
    playSec(s, 0.1, talking)
    expect(s.audience.novelty.code).toBeCloseTo(0.5, 2)
  })
})

it('sees the frame change on the bench, before the stream starts', () => {
  const s = newGame()
  act(s, { type: 'desk/show', pane: 'gacha' })
  expect(s.audience.share.gacha).toBe(1)
})

describe('novelty', () => {
  it('wears while a source is on air and comes back off air, code only up to where the day opened', () => {
    const s = newGame()
    s.money.balance = 1e5
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
    goLive(s)
    playSec(s, 300, both(talking, coding)) // code wears while chat sees it written and at work
    expect(s.audience.novelty.code).toBeCloseTo(Math.exp(-1), 2)
    act(s, { type: 'desk/show', pane: 'gacha' })
    playSec(s, 59, talking)
    expect(s.audience.novelty.code).toBeCloseTo(Math.exp(-1) + 59 / 900, 2)
    expect(s.audience.novelty.gacha).toBeLessThan(1)
    playUntil(s, () => false, talking)
    nextDay(s)
    goLive(s)
    expect(s.audience.novelty.gacha).toBe(1) // fresh each morning
    expect(s.audience.novelty.code).toBeLessThan(0.6) // code is not: it is the run's
  })

  it('makes the game window fresh at each new tier', () => {
    const s = newGame()
    s.audience.novelty.game = 0.5
    buildTo(s, 300) // the build reaches tier 1: CAR GAME (1)
    goLive(s)
    playSec(s, 0.1)
    expect(s.audience.novelty.game).toBe(1)
  })
})

describe('interest', () => {
  it('settles where S puts it: S 1.0 at 60, never pinned at 100', () => {
    expect(interestTarget(1)).toBeCloseTo(59.7, 0)
    expect(interestTarget(0.5)).toBeCloseTo(36.5, 0)
    expect(interestTarget(2.2)).toBeLessThan(90)
  })

  it('shows a change on stream within about ten seconds', () => {
    const s = engagedLive(2)
    playSec(s, 60, both(talking, spinning))
    const settled = s.audience.interest
    expect(settled).toBeGreaterThan(55)
    act(s, { type: 'desk/air', pane: 'gacha', zone: 'off' }) // the frame goes empty
    playSec(s, 10, talking)
    expect(s.audience.interest).toBeLessThan(settled / 2)
  })

  // (user, 2026-12-15) "Silence doesn't end a stream": the talk factor falls to its silent value and stays there.
  it('drops when nobody talks, to where the stream holds it in silence: silence alone never ends a stream', () => {
    const s = engagedLive(2)
    playSec(s, 30, both(talking, smile, spinning))
    const talked = s.audience.interest
    playUntil(s, () => false, both(smile, spinning)) // silence from here to midnight
    expect(s.clock.endedBy).toBe('time')
    expect(talkFactor(s)).toBeCloseTo(AUDIENCE.talkSilent)
    expect(s.audience.interest).toBeLessThan(talked - 15)
    expect(s.audience.interest).toBeGreaterThan(20)
  })

  it('ends the stream after 15 s at zero, and day 1 cannot die', () => {
    const one = newGame()
    playStream(one)
    expect(one.clock.endedBy).toBe('time')
    expect(one.audience.today.closeInterest).toBe(AUDIENCE.day1Floor)
    nextDay(one)
    goLive(one)
    const events = playUntil(one, () => false)
    const zeroAt = events.findIndex((e) => e.type === 'audience/zero')
    expect(zeroAt).toBeGreaterThan(-1)
    expect(one.clock.endedBy).toBe('dead')
    expect(one.audience.deadSec).toBeCloseTo(15, 0)
  })

  // Regression (w3e-open desk, tidysim-w3f): the moment the grace ended interest fell at its usual 12 s lag, 13 points
  // in 3 s and 32 in 9 s with Gacha Gamblor idle on stream, faster than a new player reads the top bar's arrow. Day 1
  // now eases down: the fall starts at a quarter of the speed and steepens over 45 s. Rises and later days are as fast.
  it("eases day 1's interest down as the grace ends, so the fall is seen coming", () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' }) // on stream, and nobody spins it
    goLive(s)
    playSec(s, AUDIENCE.day1GraceSec)
    const atEnd = s.audience.interest
    expect(interestRate(s)).toBeLessThan(-0.5) // the arrow says it is coming
    expect(interestRate(s)).toBeGreaterThan(-2)
    playSec(s, 3)
    expect(atEnd - s.audience.interest).toBeLessThan(6)
    playSec(s, 6)
    expect(atEnd - s.audience.interest).toBeLessThan(16)
    playSec(s, 50)
    expect(s.audience.interest).toBe(AUDIENCE.day1Floor)

    // A rise is not slowed: from well under an engaged stream's target, interest climbs at the usual lag.
    const r = engagedLive()
    playSec(r, AUDIENCE.day1GraceSec + 3, both(talking, smile, spinning))
    r.audience.interest = 20
    const gap = interestTarget(r.audience.ent) - 20
    playSec(r, 3, both(talking, smile, spinning))
    expect(gap).toBeGreaterThan(10)
    expect(r.audience.interest - 20).toBeGreaterThan(0.8 * gap * (1 - Math.exp(-3 / AUDIENCE.interestTau)))
  })

  // play-w3d: on day 1 the empty frame took interest from 55 to the floor and viewers from 39,000 to 24,000 in 20 s,
  // before a new player had read the screen.
  it('gives day 1 time to read: an empty frame holds interest and viewers for 30 s, and only then do they fall', () => {
    const s = newGame()
    goLive(s)
    const opened = { interest: s.audience.interest, viewers: s.audience.viewers }
    expect(onAir(s.desk).share.empty).toBe(1)
    playSec(s, AUDIENCE.day1GraceSec - 1)
    expect(s.audience.interest).toBe(opened.interest)
    expect(s.audience.viewers).toBeGreaterThan(opened.viewers * 0.98)
    playSec(s, 20)
    expect(s.audience.interest).toBeLessThan(opened.interest - 20)
    playSec(s, 40)
    expect(s.audience.interest).toBe(AUDIENCE.day1Floor)
    const day2 = newGame()
    playStream(day2)
    nextDay(day2)
    goLive(day2)
    const open2 = day2.audience.interest
    playSec(day2, 10)
    expect(day2.audience.interest).toBeLessThan(open2 - 5) // only day 1 waits
  })

  // (user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience each time":
  // a dead stream costs a share of the fans at once, every time, and that is the whole penalty.
  it('a dead stream costs a fifth of the fans at once, before the close, never under the floor, and no money', () => {
    for (const fans of [40_000, AUDIENCE.fanFloor + 300]) {
      const s = newGame()
      playStream(s)
      nextDay(s)
      s.audience.fans = fans
      goLive(s)
      let last = { fans: 0, money: 0 }
      playUntil(s, () => false, (x) => void (last = { fans: x.audience.fans, money: x.money.balance }))
      expect(s.clock.endedBy).toBe('dead')
      // The last tick's own leaving is a hair; the cut is the fifth.
      const cut = last.fans * (1 - AUDIENCE.deadStreamFans)
      if (cut <= AUDIENCE.fanFloor) expect(s.audience.fans).toBe(AUDIENCE.fanFloor)
      else expect(s.audience.fans / cut).toBeGreaterThan(0.999)
      expect(s.audience.fans).toBeLessThanOrEqual(Math.max(AUDIENCE.fanFloor, cut))
      expect(s.audience.today.closeFans).toBe(s.audience.fans)
      expect(s.audience.today.openFans - s.audience.today.closeFans).toBeGreaterThan(0)
      expect(s.money.balance).toBeGreaterThanOrEqual(last.money)
    }
    // A stream that lives to midnight pays nothing of the kind.
    const t = newGame()
    playStream(t)
    expect(t.clock.endedBy).toBe('time')
    expect(t.audience.today.closeFans).toBeGreaterThan(t.audience.today.openFans * 0.7)
  })

  it('wins fans back under a new channel while chat likes the stream, none while it is bored or over the start', () => {
    const s = engagedLive(2)
    const at = (fans: number, interest: number): number => {
      s.audience.fans = fans
      s.audience.interest = interest
      return comeback(s)
    }
    expect(at(AUDIENCE.fanFloor, 0)).toBe(0)
    expect(at(AUDIENCE.fanFloor, AUDIENCE.comebackFrom)).toBe(0) // a bored chat brings nobody back
    expect(at(AUDIENCE.fanFloor, 40)).toBeGreaterThan(0)
    expect(at(AUDIENCE.fanFloor, 70)).toBeGreaterThan(at(AUDIENCE.fanFloor, 40))
    expect(at(10_000, 60)).toBeGreaterThan(at(AUDIENCE.fanFloor, 60)) // more fans bring more back
    expect(at(AUDIENCE.startFans, 90)).toBe(0)
    expect(at(AUDIENCE.startFans * 2, 90)).toBe(0)
  })

  it('opens each day from how the last one closed: 55 on day 1, 30 after a dead stream', () => {
    const s = newGame()
    goLive(s)
    expect(s.audience.interest).toBe(55)
    playUntil(s, () => false)
    nextDay(s)
    goLive(s)
    expect(s.audience.interest).toBeCloseTo(50 + 0.4 * (AUDIENCE.day1Floor - 50))
    playUntil(s, () => false)
    nextDay(s)
    goLive(s)
    expect(s.audience.interest).toBe(30)
  })
})

describe('engagement', () => {
  it('a face kept off stream earns no more than a neutral one', () => {
    const s = engagedLive()
    playSec(s, 30, both(talking, smile))
    expect(faceFactor(s)).toBe(1)
    act(s, { type: 'desk/minimize', window: s.desk.windows.find((w) => w.tabs[0] === 'facecam')!.id })
    playSec(s, 0.1, both(talking, smile))
    expect(faceFactor(s)).toBe(AUDIENCE.faceHidden)
  })

  it('answering chat is worth more than ignoring it', () => {
    // Chat sets the share of asks answered (systems/chat): answer each ask with a right reply key, or leave them all.
    const run = (answer: boolean) => {
      const s = engagedLive()
      const reply: Script = (x) => {
        if (answer)
          for (const ask of x.chat.asks)
            act(x, { type: 'chat/reply', id: ask.id, option: ask.replies.findIndex((_, i) => i !== ask.wrong) })
      }
      playSec(s, 60, both(talking, smile, spinning, reply))
      return s.audience.interest
    }
    expect(run(true)).toBeGreaterThan(run(false) + 5)
  })
})

describe('viewer bursts', () => {
  it('bring their viewers over their seconds, and a quarter of them follow', () => {
    const s = engagedLive()
    playSec(s, 5, both(talking, smile))
    const control = structuredClone(s)
    const viewers = s.audience.viewers
    viewerBurst(s, 0.08, 10) // a raid
    playSec(s, 5, both(talking, smile))
    playSec(control, 5, both(talking, smile))
    const halfway = s.audience.viewers - control.audience.viewers
    expect(halfway).toBeGreaterThan(viewers * 0.02)
    expect(halfway).toBeLessThan(viewers * 0.05)
    playSec(s, 5, both(talking, smile))
    playSec(control, 5, both(talking, smile))
    expect(s.audience.viewers - control.audience.viewers).toBeGreaterThan(viewers * 0.04)
    expect(s.audience.fans - control.audience.fans).toBeCloseTo(viewers * 0.08 * AUDIENCE.burstFollow, -2)
  })

  it('do nothing off stream', () => {
    const s = newGame()
    viewerBurst(s, 0.5, 10)
    expect(s.audience.bursts).toEqual([])
  })
})

describe('moments', () => {
  it('pay a matching reaction its size and a mismatched one half', () => {
    const s = engagedLive()
    playSec(s, 5, talking)
    openMoment(s, { kind: 'jackpot', valence: 1, size: 5 })
    let before = s.audience.interest
    act(s, { type: 'stream/emote', expr: 'happy' })
    expect(s.audience.interest - before).toBeCloseTo(5)
    expect(s.audience.today.clip).toMatchObject({ kind: 'jackpot', size: 5, expr: 'happy' })
    openMoment(s, { kind: 'death', valence: -1, size: 2 })
    before = s.audience.interest
    act(s, { type: 'stream/emote', expr: 'happy' }) // smiling through a death is a good sport
    expect(s.audience.interest - before).toBeCloseTo(1)
  })

  it('cost interest when a big one passes with no reaction', () => {
    const s = engagedLive()
    const control = engagedLive()
    // Past day 1's reading grace, where interest cannot fall under where it opened.
    playSec(s, AUDIENCE.day1GraceSec + 5, talking)
    playSec(control, AUDIENCE.day1GraceSec + 5, talking)
    openMoment(s, { kind: 'near miss', valence: -1, size: 3 })
    const events = playSec(s, 3, talking)
    playSec(control, 3, talking)
    expect(events.map((e) => e.type)).toContain('audience/missed')
    expect(control.audience.interest - s.audience.interest).toBeGreaterThan(1)
  })

  it('from a source off air are not seen', () => {
    const s = engagedLive()
    playSec(s, 1, talking)
    expect(openMoment(s, { kind: 'agent', valence: 1, size: 2, source: 'terminal', minShare: AUDIENCE.agentMinShare })).toBe(false)
    expect(openMoment(s, { kind: 'epic', valence: 1, size: 1, source: 'gacha' })).toBe(true)
  })

  it('a bump never takes interest outside its range', () => {
    const s = engagedLive()
    playSec(s, AUDIENCE.day1GraceSec, talking)
    bump(s, 500)
    expect(s.audience.interest).toBe(100)
    bump(s, -500)
    expect(s.audience.interest).toBe(AUDIENCE.day1Floor)
  })
})

describe('viewers and fans', () => {
  /** Hold interest at a level, as if chat sat there, and watch viewers follow. */
  const holdAt = (level: number): Script => (s) => {
    s.audience.interest = level
  }

  it('follow interest, and leave twice as fast as they come back', () => {
    const gainOf = (level: number) => {
      const s = engagedLive()
      playSec(s, 120, holdAt(50))
      const from = s.audience.viewers
      const to = viewerTarget(s.audience.fans, level)
      playSec(s, 10, holdAt(level))
      return (s.audience.viewers - from) / (to - from)
    }
    const up = gainOf(80)
    const down = gainOf(20)
    expect(up).toBeCloseTo(1 - Math.exp(-10 / 20), 1)
    expect(down).toBeCloseTo(1 - Math.exp(-10 / 10), 1)
  })

  it('fans grow while viewers outnumber them, carry to the next day, and stop at the cap', () => {
    // Talking through it: a long silence costs fans of its own (the silence tests below).
    const s = engagedLive()
    const fans0 = s.audience.fans
    playSec(s, 120, both(talking, holdAt(90)))
    expect(s.audience.fans).toBeGreaterThan(fans0)
    playUntil(s, () => false, both(talking, holdAt(90)))
    const carried = s.audience.fans
    nextDay(s)
    goLive(s)
    expect(s.audience.fans).toBe(carried)
    s.audience.fans = AUDIENCE.fanCap
    playSec(s, 30, both(talking, holdAt(100)))
    expect(s.audience.fans).toBeLessThanOrEqual(AUDIENCE.fanCap)
  })
})

// (user, 2026-12-15) "You'll start losing followers": what silence costs is fans, and only past AUDIENCE.silenceFansSec.
describe('silence', () => {
  const quiet = both(smile, spinning)
  const loud = both(talking, smile, spinning)

  it('costs no fans for its first 40 s, then a share of them each second, and none once the player talks', () => {
    // The microphone's talk counts once it has held SENSES.talkHoldSec (a blip of talk does not end a silence).
    const s = engagedLive(2)
    playSec(s, 5, loud)
    playSec(s, AUDIENCE.silenceFansSec - 0.5, quiet)
    expect(s.audience.today.silenceFans).toBe(0)
    expect(s.audience.silenceLoss).toBe(0)
    const atMark = s.audience.fans
    playSec(s, 20.5, quiet) // 20 s past the mark
    const expected = atMark * AUDIENCE.silenceFanRate * 20
    expect(s.audience.today.silenceFans).toBeGreaterThan(expected * 0.95)
    expect(s.audience.today.silenceFans).toBeLessThan(expected * 1.05)
    expect(s.audience.silenceLoss).toBe(s.audience.today.silenceFans) // the top bar's count of this silence
    playSec(s, SENSES.talkHoldSec, loud)
    expect(s.audience.silenceLoss).toBe(0)
    const total = s.audience.today.silenceFans
    playSec(s, 60, loud)
    expect(s.audience.today.silenceFans).toBe(total)
  })

  it('counts each silence on its own in the top bar and all of them in the day', () => {
    const s = engagedLive(2)
    playSec(s, AUDIENCE.silenceFansSec + 10, quiet)
    playSec(s, SENSES.talkHoldSec, loud)
    expect(s.audience.silenceLoss).toBe(0)
    const first = s.audience.today.silenceFans
    playSec(s, AUDIENCE.silenceFansSec + 5, quiet)
    expect(s.audience.silenceLoss).toBeGreaterThan(0)
    expect(s.audience.silenceLoss).toBeLessThan(first)
    expect(s.audience.today.silenceFans).toBeCloseTo(first + s.audience.silenceLoss, 6)
    playUntil(s, () => false, quiet)
    nextDay(s)
    goLive(s)
    expect(s.audience.silenceLoss).toBe(0)
    expect(s.audience.today.silenceFans).toBe(0)
  })

  it('never takes the channel under its floor of fans', () => {
    const s = engagedLive(2)
    s.audience.fans = AUDIENCE.fanFloor + 10
    playUntil(s, () => false, quiet)
    expect(s.clock.endedBy).toBe('time')
    expect(s.audience.fans).toBeGreaterThanOrEqual(AUDIENCE.fanFloor)
  })
})
