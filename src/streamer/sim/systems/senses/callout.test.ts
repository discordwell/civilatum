// The keys player's mouth while a game has the keys: T calls out (play-w3d defect 2). A playtest, Overlock and Gacha
// Gamblor take every key, so the Say box, which needs chat's focus, is out of reach there.
// (user, 2026-12-14) "if you're playing and you're engaging and you're responding, you still have to talk and respond
// to people in the chat"; "if you're just sitting around in Overlock or if you're just playing on autopilot, people
// are just going to be so annoyed".
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { fixtureState } from '../../fixtures'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { talkShare } from '.'
import { SENSES, handsOnGame } from '.'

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

describe('a call-out (T)', () => {
  it('is a line only while a game has the keys: Overlock, Gacha Gamblor, or the Roblox window in a playtest', () => {
    const s = live()
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(handsOnGame(s)).toBe(null)
    expect(callOut(s)).toBeUndefined()
    expect(s.senses.say.airUntil).toBe(0)

    for (const pane of ['gacha', 'overlock'] as const) {
      dispatch(s, { type: 'desk/show', pane })
      expect(callOut(s)).toEqual({ type: 'stream/calledOut', game: pane, until: s.clock.sec + SENSES.calloutSec })
    }

    dispatch(s, { type: 'build/playtest' }) // the build's window comes with its first playtest
    dispatch(s, { type: 'desk/focus', pane: 'roblox' })
    expect(callOut(s)).toMatchObject({ game: 'roblox' })
    s.build.playtest = null // the playtest is over: the window's one key is Enter again
    expect(handsOnGame(s)).toBe(null)
    expect(callOut(s)).toBeUndefined()
  })

  it('is one line a press: pressing faster banks nothing, and the air runs out 3 s after the last press', () => {
    const s = live()
    dispatch(s, { type: 'desk/show', pane: 'overlock' })
    for (let i = 0; i < 5; i++) {
      dispatch(s, { type: 'stream/callout' })
      tick(s, 0.2)
    }
    const last = s.clock.sec - 0.2
    expect(s.senses.say.airUntil).toBeCloseTo(last + SENSES.calloutSec, 6)
    tick(s, SENSES.calloutSec - 0.6)
    expect(s.senses.chatHears).toBe(true)
    tick(s, 0.6)
    expect(s.senses.chatHears).toBe(false)
  })

  it('is heard as talk: silence ends and the talk share counts it; two-track, the microphone with a prompt, does not', () => {
    const s = live()
    dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    tick(s, 30)
    expect(s.senses.silentSec).toBeGreaterThan(29)
    tick(s, 10, (x) => {
      if (x.senses.say.airUntil - x.clock.sec < 0.2) dispatch(x, { type: 'stream/callout' })
      // Keys going into a prompt the while (as if they could): still not two tracks, for no microphone talks.
      dispatch(x, { type: 'stream/voice', speaking: false, level: 0.02, yell: false })
    })
    expect(s.senses.silentSec).toBe(0)
    expect(talkShare(s)).toBeGreaterThan(0.95)
    expect(s.senses.twoTrack.combo).toBe(0)
  })
})

/**
 * Day 11's playtest stage: Last Exit (beta) on stream, the Roblox window focused and a playtest running, the camera
 * off. Three people play it for two minutes, the same keys for the face (= every 4 s): one talks into a microphone
 * about four seconds in five, one has no microphone and presses T about every 3 to 4 s, one has none and never does.
 */
type Mouth = 'talks' | 'callsOut' | 'mute'
function playtest(mouth: Mouth, stage: GameState): { interest: number; silenceFans: number } {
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
