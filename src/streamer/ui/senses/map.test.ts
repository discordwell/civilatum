import { describe, expect, it } from 'vitest'
import { RESTING_POSE } from '../../senses/camera/pose'
import type { VoiceReading } from '../../senses/voice/types'
import { createGame, dispatch } from '../../sim/core'
import { avatarPose, faceAction, heardAction, namesOnScreen, voiceAction } from './map'

const reading = (o: Partial<VoiceReading>): VoiceReading => ({
  atMs: 0, talking: false, level: 0, overNormalDb: 0, yelling: false, silentMs: 0, talkMs: 0, liveliness: 0,
  pitchHz: null, db: -60, peakDb: -60, floorDb: -70, normalDb: -30, calibrated: false, ...o,
})

describe("the bridge's mapping from senses to the sim's actions", () => {
  it("sends the voice meter as talking, level and yell, at the meter's own clock", () => {
    expect(voiceAction(reading({ atMs: 1234, talking: true, level: 0.62, yelling: true }))).toEqual({
      type: 'stream/voice', speaking: true, level: 0.62, yell: true, ms: 1234,
    })
  })

  it('sends a caption as its words, and nothing for an empty interim line', () => {
    expect(heardAction('  quiet  waffle ', false)).toEqual({ type: 'stream/heard', words: ['quiet', 'waffle'], final: false })
    expect(heardAction('', false)).toBeNull()
  })

  it('passes the camera mood on with its strength, for the sim to judge', () => {
    expect(faceAction('happy', 0.42)).toEqual({ type: 'stream/face', expr: 'happy', strength: 0.42 })
  })

  it("turns the camera's pose into the cartoon's: degrees, raised brows, one furrow", () => {
    expect(avatarPose(RESTING_POSE)).toEqual({ present: false })
    const p = avatarPose({ ...RESTING_POSE, present: true, turn: 0.5, tilt: -1, nod: 0.2, browLeft: -0.8,
      browRight: -0.4, smile: 0.9, mouthOpen: 0.3, eyeLeft: 0.2 })
    expect(p.head).toEqual({ yaw: 20, roll: -30, pitch: 5 })
    expect(p.brows).toEqual({ raiseScreenLeft: 0, raiseScreenRight: 0, furrow: expect.closeTo(0.6, 5) })
    expect(p.mouth).toEqual({ open: 0.3, smile: 0.9 })
    expect(p.eyes).toEqual({ openScreenLeft: 0.2, openScreenRight: 1 })
    const raised = avatarPose({ ...RESTING_POSE, present: true, browLeft: 0.7, browRight: 0.1 })
    expect(raised.brows).toEqual({ raiseScreenLeft: 0.7, raiseScreenRight: 0.1, furrow: 0 })
  })

  it('hands the recognizer the rainbow name on screen, with its spoken form', () => {
    const s = createGame(3)
    dispatch(s, { type: 'clock/goLive' })
    expect(namesOnScreen(s)).toEqual([])
    s.chat.rainbow = { id: 7, viewer: 'quietWaffle', name: 'quietwaffle', say: 'quiet waffle', text: 'hi', at: 0, until: 20, talk: 0 }
    expect(namesOnScreen(s)).toEqual([{ id: '7', display: 'quietwaffle', say: 'quiet waffle', rainbow: true }])
  })
})

describe('the shooter said aloud', () => {
  // (user, 2026-12-21) "we should just preemptively match "dead * watch" to Deadwatch"
  it('is one word, so it answers an ask about Deadwatch', () => {
    expect(heardAction('ok Dead Watch after this', true)).toMatchObject({ words: ['ok', 'deadwatch', 'after', 'this'] })
  })
})
