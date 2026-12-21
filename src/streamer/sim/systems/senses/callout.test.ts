// The keys player's mouth while a game has the keys: T calls out (play-w3d defect 2). A playtest, Deadwatch and Gacha
// Gamblor take every key, so the Say box, which needs chat's focus, is out of reach there.
// (user, 2026-12-14) "if you're playing and you're engaging and you're responding, you still have to talk and respond
// to people in the chat"; "if you're just sitting around in Deadwatch or if you're just playing on autopilot, people
// are just going to be so annoyed".
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { fixtureState } from '../../fixtures'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { ROSTER } from '../../../content/mail'
import { autoPlaying } from '../gacha'
import { GUESTS_TUNING, startVisit } from '../guests'
import { AUDIENCE } from '../audience'
import { deadwatchHands, playDeadwatch } from '../deadwatch/play'
import { IDLE_SEC } from '../../../deadwatch/report'
import { talkShare } from '.'
import { SENSES, handsOnGame, handsPlaying } from '.'
import type { HandsGame } from './types'

function live(seed = 3): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  dispatch(s, { type: 'clock/goLive' })
  return s
}

const tick = (s: GameState, sec: number, each?: (s: GameState) => void): void => {
  for (let i = 0; i < Math.round(sec / TICK_SEC); i++) {
    each?.(s)
    step(s, TICK_SEC)
  }
}

const callOut = (s: GameState) => {
  drainOutbox(s)
  dispatch(s, { type: 'stream/callout' })
  return drainOutbox(s).find((e) => e.type === 'stream/calledOut')
}

/**
 * Hands that play `game`, a tick at a time: Deadwatch's skilled scripted player and its reports, a ball by hand every
 * 2 s, a playtest taking a drive key (the Roblox window's stream/played).
 */
function playing(game: HandsGame, seed = 1): (s: GameState) => void {
  if (game === 'deadwatch') {
    const hands = deadwatchHands('skilled', seed)
    return (s) => {
      for (const a of playDeadwatch(hands, TICK_SEC)) dispatch(s, a)
    }
  }
  if (game === 'gacha')
    return (s) => {
      if (s.gacha.handAt === null || s.clock.sec - s.gacha.handAt >= 2) dispatch(s, { type: 'gacha/spin', count: 1 })
    }
  return (s) => dispatch(s, { type: 'stream/played' })
}

describe('a call-out (T)', () => {
  it('is a line only while a game has the keys: Deadwatch, Gacha Gamblor, or the Roblox window in a playtest', () => {
    const s = live()
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(handsOnGame(s)).toBe(null)
    expect(callOut(s)).toBeUndefined()
    expect(s.senses.say.airUntil).toBe(0)

    for (const pane of ['gacha', 'deadwatch'] as const) {
      dispatch(s, { type: 'desk/show', pane })
      tick(s, 2, playing(pane))
      expect(callOut(s)).toEqual({ type: 'stream/calledOut', game: pane, until: s.clock.sec + SENSES.calloutSec })
    }

    dispatch(s, { type: 'build/playtest' }) // the build's window comes with its first playtest
    dispatch(s, { type: 'desk/focus', pane: 'roblox' })
    dispatch(s, { type: 'stream/played' })
    expect(callOut(s)).toMatchObject({ game: 'roblox' })
    s.build.playtest = null // the playtest is over: the window's one key is Enter again
    expect(handsOnGame(s)).toBe(null)
    expect(callOut(s)).toBeUndefined()
  })

  it('is one line a press: pressing faster banks nothing, and the air runs out 3 s after the last press', () => {
    const s = live()
    dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    const hands = playing('deadwatch')
    tick(s, 2, hands)
    for (let i = 0; i < 5; i++) {
      dispatch(s, { type: 'stream/callout' })
      tick(s, 0.2, hands)
    }
    const last = s.clock.sec - 0.2
    expect(s.senses.say.airUntil).toBeCloseTo(last + SENSES.calloutSec, 6)
    tick(s, SENSES.calloutSec - 0.6, hands)
    expect(s.senses.chatHears).toBe(true)
    tick(s, 0.6, hands)
    expect(s.senses.chatHears).toBe(false)
  })

  it('is heard as talk: silence ends and the talk share counts it; two-track, the microphone with a prompt, does not', () => {
    const s = live()
    dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    tick(s, 30)
    expect(s.senses.silentSec).toBeGreaterThan(29)
    const hands = playing('gacha')
    tick(s, 10, (x) => {
      hands(x)
      if (x.senses.say.airUntil - x.clock.sec < 0.2) dispatch(x, { type: 'stream/callout' })
      // Keys going into a prompt the while (as if they could): still not two tracks, for no microphone talks.
      dispatch(x, { type: 'stream/voice', speaking: false, level: 0.02, yell: false })
    })
    expect(s.senses.silentSec).toBe(0)
    expect(talkShare(s)).toBeGreaterThan(0.95)
    expect(s.senses.twoTrack.combo).toBe(0)
  })
})

// (verify-keysplay-w3e-r1) T mashed on a playtest's pack screen, never packing or driving, held interest at 57.9 with
// no chat asking and no fans leaving, above a player who drove and called out (55.2); in Deadwatch, never aiming or
// shooting, it kept every fan. With nothing happening in the game, a call-out says nothing.
describe('a call-out with nothing happening in the game', () => {
  it('says nothing until the hands play: a playtest no key has driven, Deadwatch with no input, a machine nobody spins', () => {
    const s = live()
    dispatch(s, { type: 'build/playtest' })
    dispatch(s, { type: 'desk/focus', pane: 'roblox' })
    expect(handsPlaying(s)).toBe(false)
    expect(callOut(s)).toBeUndefined()
    expect(s.senses.say.airUntil).toBe(0)
    dispatch(s, { type: 'stream/played' }) // a drive key went in
    expect(callOut(s)).toMatchObject({ game: 'roblox' })
    tick(s, SENSES.playedSec + 0.5) // hands off the keys since
    expect(callOut(s)).toBeUndefined()

    dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    expect(callOut(s)).toBeUndefined() // no report: nobody plays it
    const idle = deadwatchHands('idle', 1)
    tick(s, IDLE_SEC + 3, (x) => {
      for (const a of playDeadwatch(idle, TICK_SEC)) dispatch(x, a)
    })
    expect(s.deadwatch.last).not.toBe(null)
    expect(callOut(s)).toBeUndefined()

    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    s.mods.owned.push('autoSpin') // bought on an earlier bench
    dispatch(s, { type: 'gacha/auto', on: true })
    tick(s, 5)
    expect(autoPlaying(s) && s.gacha.machine.lastRelease !== null).toBe(true)
    expect(callOut(s)).toBeUndefined() // auto-spin's balls are not the hands
    dispatch(s, { type: 'gacha/spin', count: 1 })
    expect(callOut(s)).toMatchObject({ game: 'gacha' })
  })

  it('leaves silence silent: T mashed four times a second with the game idle is the same as no T', () => {
    for (const [fixture, pane] of [
      ['playtest', 'roblox'],
      ['midRun', 'deadwatch'],
    ] as const) {
      const stage = fixtureState(fixture, 7)
      const run = (mash: boolean) => {
        const s = structuredClone(stage)
        dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
        dispatch(s, { type: 'desk/show', pane })
        expect(handsOnGame(s)).toBe(pane)
        const from = s.clock.sec
        tick(s, 60, (x) => {
          if (mash && Math.round((x.clock.sec - from) * 10) % 2 === 0) dispatch(x, { type: 'stream/callout' })
        })
        // Idle Deadwatch is worse than an empty frame, and chat may leave before the minute is up: the clock stops there.
        const sec = s.clock.sec - from
        return { sec, silent: s.senses.silentSec, fans: s.audience.today.silenceFans, interest: s.audience.interest }
      }
      const mashed = run(true)
      expect(mashed.silent, fixture).toBeGreaterThan(mashed.sec - 1e-6) // chat heard nothing all the while
      if (mashed.silent > AUDIENCE.silenceFansSec + 1) expect(mashed.fans, fixture).toBeGreaterThan(0)
      expect(mashed).toEqual(run(false))
    }
  })
})

/**
 * Day 11's playtest stage: Last Exit (beta) on stream, the Roblox window focused and a playtest running, the camera
 * off. Three people play it for two minutes, the same keys for the face (= every 4 s): one talks into a microphone
 * about four seconds in five, one has no microphone and presses T about every 3 to 4 s, one has none and never does.
 */
type Mouth = 'talks' | 'callsOut' | 'mute'
function playtest(mouth: Mouth, stage: GameState): { interest: number; silenceFans: number } {
  const drives = playing('roblox')
  const s = structuredClone(stage)
  dispatch(s, { type: 'stream/senses', mic: mouth === 'talks' ? 'level' : 'off', camera: false })
  dispatch(s, { type: 'desk/show', pane: 'roblox' })
  expect(handsOnGame(s)).toBe('roblox')
  const from = s.clock.sec
  let next = from
  let presses = 0
  let sum = 0
  let n = 0
  tick(s, 120, (x) => {
    const t = x.clock.sec - from
    if (Math.round(t * 10) % 40 === 0) dispatch(x, { type: 'stream/emote', expr: 'happy' })
    drives(x)
    if (mouth === 'talks') dispatch(x, { type: 'stream/voice', speaking: t % 5 < 4, level: 0.6, yell: false })
    if (mouth === 'callsOut' && x.clock.sec >= next - 1e-9) {
      dispatch(x, { type: 'stream/callout' })
      next = x.clock.sec + (presses++ % 2 === 0 ? 3 : 4)
    }
    if (t >= 30) {
      sum += x.audience.interest
      n++
    }
  })
  return { interest: sum / n, silenceFans: s.audience.today.silenceFans }
}

describe("the owner's intent: a keys player who plays on stream still has to talk", () => {
  it('holds interest about as well as a streamer talking into a microphone, where one who never calls out loses chat', () => {
    for (const seed of [7, 8]) {
      const stage = fixtureState('playtest', seed)
      const [talks, calls, mute] = (['talks', 'callsOut', 'mute'] as const).map((m) => playtest(m, stage))
      expect(calls.interest, `seed ${seed}`).toBeGreaterThan(talks.interest * 0.9)
      expect(calls.silenceFans).toBe(0)
      expect(mute.interest, `seed ${seed}`).toBeLessThan(talks.interest * 0.75)
      expect(mute.silenceFans).toBeGreaterThan(0)
    }
  })
})

// (play-w3f defect 3) With a guest on call during a playtest, every key was the build's, T called out but answered no
// one, and the call card's replies were click-only: 0 of 3 lines answered, 2 missed.
describe('T with a guest on call', () => {
  const onCall = (s: GameState): number => {
    startVisit(s, { guest: ROSTER[0].id, seconds: 180, credit: 0, interest: 0, workers: 0 })
    tick(s, GUESTS_TUNING.firstLineSec + 0.2)
    expect(s.guests.visit?.open).not.toBe(null)
    return s.guests.visit!.open!.id
  }

  it('answers the open line from any game that has the keys, playing or not, and is heard', () => {
    for (const pane of ['roblox', 'deadwatch', 'gacha'] as const) {
      const s = live()
      if (pane === 'roblox') dispatch(s, { type: 'build/playtest' })
      dispatch(s, pane === 'roblox' ? { type: 'desk/focus', pane } : { type: 'desk/show', pane })
      expect(handsOnGame(s)).toBe(pane)
      expect(handsPlaying(s)).toBe(false)
      const id = onCall(s)
      drainOutbox(s)
      dispatch(s, { type: 'stream/callout' })
      const events = drainOutbox(s)
      expect(events.find((e) => e.type === 'guests/answered'), pane).toMatchObject({ id, right: true, via: 'keys' })
      expect(events.find((e) => e.type === 'stream/calledOut'), pane).toMatchObject({ game: pane, to: `guest:${id}` })
      expect(s.guests.visit!.open).toBe(null)
      expect(s.senses.say.airUntil).toBeCloseTo(s.clock.sec + SENSES.calloutSec, 6)
    }
  })

  it('is a call-out about the game again once the line is answered, and talks only while the hands play', () => {
    const s = live()
    dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    onCall(s)
    dispatch(s, { type: 'stream/callout' })
    expect(callOut(s)).toBeUndefined() // no line open, nobody playing: says nothing
    tick(s, 2, playing('deadwatch'))
    expect(callOut(s)).toEqual({ type: 'stream/calledOut', game: 'deadwatch', until: s.clock.sec + SENSES.calloutSec })
  })
})
