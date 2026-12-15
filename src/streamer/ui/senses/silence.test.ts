// Silence as the player's own microphone makes it: the voice meter's readings of real recordings, sent the way the
// bridge sends them, into the sim. The meter hears the game's own score through speakers as blips of talk
// (notes/voicefix-open-defects.json); the game must not take a blip for the player talking (notes/build-polish-w3d.md).
import { describe, expect, it } from 'vitest'
import { VoiceMeter } from '../../senses/voice/meter'
import breathyVoice from '../../senses/voice/test/breathy-voice.hops.json'
import creakyVoice from '../../senses/voice/test/creaky-voice.hops.json'
import scoreRoom from '../../senses/voice/test/score-room.hops.json'
import type { VoiceReading } from '../../senses/voice/types'
import { AUDIENCE } from '../../sim/systems/audience'
import { CHAT } from '../../sim/systems/chat'
import { act, goLive, newGame, playSec, spinning } from '../../sim/testkit'
import { step } from '../../sim/core'
import type { GameState } from '../../sim/types'
import { TICK_SEC } from '../../sim/types'
import { voiceAction, voiceDue, type VoiceSent } from './map'

/** The meter's readings of a fixture's hops, from a fresh meter. */
function readings(flat: readonly number[]): VoiceReading[] {
  const meter = new VoiceMeter()
  const out: VoiceReading[] = []
  for (let i = 0; i < flat.length; i += 5) {
    meter.push({ db: flat[i]!, peak: flat[i + 1]!, f0: flat[i + 2]!, clarity: flat[i + 3]!, evenOddDb: flat[i + 4]! })
    for (const e of meter.drain()) if (e.type === 'reading') out.push(e.reading)
  }
  return out
}

/** A day-1 stream with the microphone on as a meter and Gacha Gamblor on air, played by hand. */
function stream(): GameState {
  const s = newGame(3)
  act(s, { type: 'stream/senses', mic: 'level', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  return s
}

/**
 * Plays the stream while the microphone hears a recording: its reading at clock second `fromSec` onward goes to the sim
 * as the bridge sends it (at once on a change of talk or yell, else ten a second). `look` runs after every tick.
 */
function hear(s: GameState, rs: readonly VoiceReading[], fromSec: number, look: (s: GameState) => void): void {
  let last: VoiceSent = { at: -1e9, talking: false, yell: false }
  let k = 0
  const end = fromSec + rs[rs.length - 1]!.atMs / 1000
  while (s.clock.sec < end && s.clock.phase === 'live') {
    for (; k < rs.length && fromSec + rs[k]!.atMs / 1000 <= s.clock.sec + 1e-9; k++) {
      const r = rs[k]!
      if (!voiceDue(last, r, r.atMs)) continue
      last = { at: r.atMs, talking: r.talking, yell: r.yelling }
      act(s, voiceAction(r))
    }
    spinning(s)
    step(s, TICK_SEC)
    look(s)
  }
}

describe("a blip of the microphone's talk does not end a silence", () => {
  // Streamer Mode's own score at interest 60, recorded from the sound bench, played through a room at -22 dBFS peak
  // with reverb (notes/build-polish-w3d.md). The meter hears it from 6 s before the stream goes live (the bench plays
  // the score too); live, it reads 6 blips of talk of 0.4-0.5 s. Before this rule, each blip ended the silence, and the
  // longest silence was 15.6 s: chat never asked.
  it("with the game's score through speakers and nobody talking, chat asks at 20 s and fans leave after 40 s", () => {
    const rs = readings(scoreRoom.hops)
    expect(rs.filter((r, i) => r.talking && !rs[i - 1]?.talking).length).toBeGreaterThanOrEqual(6) // the meter blips
    const s = stream()
    let askedAt = -1
    let fansGoAt = -1
    hear(s, rs, -6, (x) => {
      if (askedAt < 0 && x.chat.asked > 0) askedAt = x.clock.sec
      if (fansGoAt < 0 && x.audience.silenceLoss > 0) fansGoAt = x.clock.sec
    })
    expect(s.clock.sec).toBeGreaterThan(AUDIENCE.silenceFansSec + 2)
    expect(askedAt).toBeCloseTo(CHAT.silence.steps[0]!, 0)
    expect(fansGoAt).toBeCloseTo(AUDIENCE.silenceFansSec, 0)
  })

  // Two real talkers from the voice meter's fixtures (BBC voice project, CC BY 3.0): Ronnie Corbett and Rob Brydon,
  // after 25 s of silence. Their first phrase starts 2.3 s and 1.96 s into the recording.
  for (const [who, fixture, phraseAt] of [
    ['Corbett', breathyVoice, 2.3],
    ['Brydon', creakyVoice, 1.96],
  ] as const) {
    it(`a player who starts talking ends the silence within 2 s of starting: ${who}`, () => {
      const s = stream()
      playSec(s, 25, spinning)
      expect(s.senses.silentSec).toBeGreaterThan(24)
      let endedAt = -1
      const from = s.clock.sec
      hear(s, readings(fixture.hops), from, (x) => {
        if (endedAt < 0 && x.senses.silentSec === 0) endedAt = x.clock.sec - from
      })
      expect(endedAt).toBeGreaterThan(phraseAt - 0.5) // the meter's onset may lead the phrase's label a little
      expect(endedAt).toBeLessThanOrEqual(phraseAt + 2)
    })
  }
})
