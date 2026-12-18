import { describe, expect, it } from 'vitest'
import { step } from '../../../builds/engine'
import { NO_INPUT } from '../../../builds/types'
import { startPlaytest, wordsReport } from '../../../builds/playtest'
import { act, goLive, newGame, playSec, talking } from '../../testkit'
import { faceFactor } from '../audience'
import type { GameEvent, GameState } from '../../types'
import { SENSES, faceStats, heardMatch, notePromptKey, soundKey, soundsLike, talkShare } from '.'

function live(mic: 'off' | 'level' | 'speech' = 'off', camera = false): GameState {
  const s = newGame()
  act(s, { type: 'stream/senses', mic, camera })
  goLive(s)
  return s
}
const gestures = (events: GameEvent[]) => events.filter((e) => e.type === 'stream/gesture')

describe('talking', () => {
  it('from the Say box: a mashed line buys air at 8 characters a second', () => {
    const s = live()
    act(s, { type: 'stream/say', keys: 27 }, { type: 'stream/sayEnter' })
    playSec(s, 3.3)
    expect(s.senses.talking).toBe(true)
    playSec(s, 0.3)
    expect(s.senses.talking).toBe(false)
  })

  it('cannot be banked: air queues at most 8 s ahead', () => {
    const s = live()
    for (let i = 0; i < 10; i++) act(s, { type: 'stream/say', keys: 60 }, { type: 'stream/sayEnter' })
    expect(s.senses.say.airUntil).toBeLessThanOrEqual(s.clock.sec + 8)
  })

  it('from the microphone, until its reports stop', () => {
    const s = live('level')
    playSec(s, 10, talking)
    expect(talkShare(s)).toBeCloseTo(1)
    playSec(s, 0.5)
    expect(s.senses.talking).toBe(false)
    playSec(s, 5)
    expect(talkShare(s)).toBeLessThan(0.5)
  })

  it('is dead air after 5 s of silence', () => {
    const s = live()
    const events = playSec(s, 4.9)
    expect(events.map((e) => e.type)).not.toContain('stream/deadAir')
    const later = playSec(s, 0.3)
    expect(later.map((e) => e.type)).toContain('stream/deadAir')
    playSec(s, 10)
    expect(s.senses.today.deadAirSec).toBeCloseTo(10.2, 0)
  })

  it('ignores a microphone that is switched off', () => {
    const s = live('off')
    playSec(s, 3, talking)
    expect(s.senses.talking).toBe(false)
  })
})

// The voice meter hears the game's own music through speakers as blips of talk (notes/voicefix-open-defects.json), so
// its talk counts only once held the way speech is (SENSES.talkHoldSec). The same with the real meter and real
// recordings: ui/senses/silence.test.ts.
describe('what counts as talk', () => {
  const mic = (speaking: boolean) => (s: GameState) =>
    act(s, { type: 'stream/voice', speaking, level: speaking ? 0.6 : 0.03, yell: false })
  const silentFor = (sec: number, kind: 'off' | 'level' | 'speech' = 'level') => {
    const s = live(kind)
    playSec(s, sec, mic(false))
    return s
  }

  it("does not end a silence on a blip of the microphone's talk, and the silence counts on through it", () => {
    const s = silentFor(25)
    playSec(s, 0.6, mic(true))
    expect(s.senses.talking).toBe(true) // the meter hears it, and the mouth moves
    playSec(s, 2, mic(false))
    expect(s.senses.silentSec).toBeCloseTo(27.6, 1)
    expect(talkShare(s)).toBe(0) // a blip never counts as talk
    expect(s.senses.today.talkSec).toBe(0)
  })

  it('ends a silence once the talk holds 1 s, across a gap of a comma, and counts it from its first word', () => {
    const s = silentFor(25)
    playSec(s, 0.5, mic(true))
    playSec(s, SENSES.talkGapSec - 0.1, mic(false))
    playSec(s, 0.4, mic(true))
    expect(s.senses.silentSec).toBeGreaterThan(25)
    playSec(s, 0.1, mic(true))
    expect(s.senses.silentSec).toBe(0)
    expect(s.senses.today.talkSec).toBeCloseTo(1, 5)
    expect(talkShare(s)).toBeCloseTo(0.1, 5)
  })

  it('starts the stretch again after a gap longer than a comma', () => {
    const s = silentFor(25)
    for (let i = 0; i < 4; i++) {
      playSec(s, 0.5, mic(true))
      playSec(s, SENSES.talkGapSec + 0.1, mic(false))
    }
    expect(s.senses.silentSec).toBeGreaterThan(28)
  })

  it('ends a silence at once on words recognized by speech, and on a Say line', () => {
    const s = silentFor(25, 'speech')
    act(s, { type: 'stream/heard', words: ['okay', 'chat'], final: false })
    playSec(s, 0.1, mic(false))
    expect(s.senses.silentSec).toBe(0)
    const k = silentFor(25, 'off')
    act(k, { type: 'stream/say', keys: 10 }, { type: 'stream/sayEnter' })
    playSec(k, 0.1)
    expect(k.senses.silentSec).toBe(0)
  })

  it("keeps the day's longest silence", () => {
    const s = silentFor(30)
    playSec(s, 2, mic(true))
    playSec(s, 12, mic(false))
    expect(s.senses.today.longestSilentSec).toBeCloseTo(31, 0)
  })
})

// Regression (verify-polish-w3e-r1): in Chrome at a machine load of about 100, a blip of talk the meter heard as under
// a second ended a silence. The meter runs on the page's main thread, so its reports reach the sim as late as the page
// has fallen behind the audio, and under load that lag grows and shrinks while the sim's frames go on. Each report
// carries the meter's own clock, and the rule is applied in it.
describe("the microphone's talk, timed by the meter's clock", () => {
  /** A report from the meter at its own clock `ms`. */
  const meter = (speaking: boolean, ms: number) => (s: GameState) =>
    act(s, { type: 'stream/voice', speaking, level: speaking ? 0.6 : 0.03, yell: false, ms })
  /** One sim tick, after the reports that reach the sim before it. */
  const tick = (s: GameState, ...reports: ((s: GameState) => void)[]) => {
    for (const r of reports) r(s)
    playSec(s, 0.1)
  }
  /** 25 s of quiet, each report in step with the sim; returns the meter's clock after it. */
  const quiet = (s: GameState): number => {
    let ms = 0
    for (; ms < 25_000; ms += 100) tick(s, meter(false, ms))
    return ms
  }

  it('does not let a blip of 0.8 s hold because the page fell behind while it played', () => {
    const s = live('level')
    const m = quiet(s)
    for (let k = 0; k <= 7; k++) tick(s, meter(true, m + 100 * k)) // in step for 0.7 s of the talk
    for (let k = 0; k < 3; k++) tick(s) // the page stalls; the frames go on under the last report
    tick(s, meter(false, m + 800)) // the backlog: the talk had ended at 0.8 s
    for (let k = 1; k <= 20; k++) tick(s, meter(false, m + 800 + 100 * k))
    expect(s.senses.silentSec).toBeGreaterThan(28)
    expect(s.senses.today.talkSec).toBe(0)
  })

  it('does not join two blips the meter heard 0.7 s apart when the page catches up between them', () => {
    const s = live('level')
    const m = quiet(s)
    for (let k = 0; k <= 4; k++) tick(s, meter(true, m + 100 * k))
    tick(s, meter(false, m + 500))
    tick(s) // the page drains its backlog: the quiet between the blips reaches the sim in 0.2 s
    for (let k = 0; k <= 5; k++) tick(s, meter(true, m + 1200 + 100 * k))
    for (let k = 0; k <= 20; k++) tick(s, meter(false, m + 1800 + 100 * k))
    expect(s.senses.silentSec).toBeGreaterThan(28)
    expect(s.senses.today.talkSec).toBe(0)
  })

  it('still ends a silence on talk the meter heard hold 1 s, the moment the report of it arrives', () => {
    const s = live('level')
    const m = quiet(s)
    for (let k = 0; k <= 9; k++) tick(s, meter(true, m + 100 * k))
    expect(s.senses.silentSec).toBeGreaterThan(25)
    tick(s, meter(false, m + 1050)) // it stopped at 1.05 s: the last of it arrives with the stop
    expect(s.senses.silentSec).toBe(0)
    expect(s.senses.today.talkSec).toBeCloseTo(1, 5) // the ticks it waited, credited whole
  })
})

describe('the face', () => {
  it('with keys only drifts from neutral to bored after 10 s, and = holds a grin for SENSES.emoteSec', () => {
    const s = live()
    playSec(s, 9.9)
    expect(s.senses.expr).toBe('neutral')
    playSec(s, 0.3)
    expect(s.senses.expr).toBe('bored')
    act(s, { type: 'stream/emote', expr: 'happy' })
    playSec(s, SENSES.emoteSec - 0.1)
    expect(s.senses.expr).toBe('happy')
    playSec(s, 0.2)
    expect(s.senses.expr).not.toBe('happy')
  })

  // (verify-playfix-w3g-r1) A keys player's face must stay within 15% of a camera player's. On the fake camera's swings
  // (?camera=fake:swings, midRun) Chrome measures a face of 1.03. At 8 s a press, a keys player who pressed = once every
  // 15 s scored 0.88, just inside, so any retune of the face's weights could tip it out.
  it("with keys only, a grin every 15 s holds the face within 13% of the fake camera's swings", () => {
    const s = live()
    let sum = 0
    let n = 0
    for (let t = 0; t < 150; t += 15) {
      act(s, { type: 'stream/emote', expr: 'happy' })
      for (let i = 0; i < 30; i++) {
        playSec(s, 0.5)
        if (t < 30) continue // the face's window fills
        sum += faceFactor(s)
        n++
      }
    }
    expect(s.audience.faceOnAir).toBe(true)
    expect(sum / n).toBeGreaterThan(0.9)
  })

  // (play-w3f defect 1) With no camera the face's base is always neutral, and neutralSec grew through every grin, so
  // ten seconds into a stream the face went from each grin straight back to bored, for good.
  it('with keys only starts the drift to bored again after a grin, as a camera face does', () => {
    const s = live()
    playSec(s, 30)
    expect(s.senses.expr).toBe('bored')
    act(s, { type: 'stream/emote', expr: 'happy' })
    playSec(s, SENSES.emoteSec + 0.2)
    expect(s.senses.expr).toBe('neutral')
    playSec(s, SENSES.boredAfterSec - 0.4)
    expect(s.senses.expr).toBe('neutral')
    playSec(s, 0.4)
    expect(s.senses.expr).toBe('bored')
  })

  it('follows the camera, and neutral on camera turns bored too', () => {
    const s = live('off', true)
    act(s, { type: 'stream/face', expr: 'happy' })
    playSec(s, 15)
    expect(s.senses.expr).toBe('happy')
    act(s, { type: 'stream/face', expr: 'neutral' })
    playSec(s, 10.2)
    expect(s.senses.expr).toBe('bored')
  })

  it('counts swings between happy and frustrated, a short neutral gap between them still counting', () => {
    const s = live('off', true)
    for (const expr of ['happy', 'frustrated', 'neutral', 'happy', 'neutral', 'frustrated'] as const) {
      act(s, { type: 'stream/face', expr })
      playSec(s, expr === 'neutral' ? 2 : 3)
    }
    expect(faceStats(s).swings).toBe(3)
    act(s, { type: 'stream/face', expr: 'neutral' })
    playSec(s, 4)
    act(s, { type: 'stream/face', expr: 'happy' })
    playSec(s, 1)
    expect(faceStats(s).swings).toBe(3) // 4 s of neutral is too long a gap
  })
})

describe('the camera counts only big, held faces (SPEC 11)', () => {
  const read = (s: GameState, expr: 'happy' | 'frustrated' | 'neutral', strength: number) =>
    act(s, { type: 'stream/face', expr, strength })

  it('reads a polite smile as neutral, and held ten seconds, bored', () => {
    const s = live('off', true)
    read(s, 'happy', SENSES.bigFace - 0.15)
    const events = playSec(s, 5)
    expect(s.senses.expr).toBe('neutral')
    playSec(s, 5.3)
    expect(s.senses.expr).toBe('bored')
    expect(gestures(events)).toEqual([])
  })

  it('counts a big grin once it is held, and that is the reaction', () => {
    const s = live('off', true)
    read(s, 'happy', 0.95)
    const early = playSec(s, SENSES.bigFaceHoldSec - 0.2)
    expect(s.senses.expr).toBe('neutral')
    expect(gestures(early)).toEqual([])
    const later = playSec(s, 0.4)
    expect(s.senses.expr).toBe('happy')
    expect(gestures(later).map((e) => e.type === 'stream/gesture' && e.via)).toEqual(['camera'])
  })

  it('drops a grin that flashes and goes before it is held', () => {
    const s = live('off', true)
    read(s, 'happy', 0.95)
    playSec(s, SENSES.bigFaceHoldSec / 2)
    read(s, 'neutral', 0)
    playSec(s, 3)
    expect(faceStats(s).happy).toBe(0)
  })

  it('keeps a counted grin through a sentence while it stays over the keep line, and lets it go under it', () => {
    const s = live('off', true)
    read(s, 'frustrated', 0.9)
    playSec(s, SENSES.bigFaceHoldSec + 0.2)
    read(s, 'frustrated', SENSES.bigFaceKeep + 0.05)
    playSec(s, 2)
    expect(s.senses.expr).toBe('frustrated')
    read(s, 'frustrated', SENSES.bigFaceKeep - 0.05)
    playSec(s, 0.2)
    expect(s.senses.expr).toBe('neutral')
  })

  it('takes a face named outright, with no strength, at once', () => {
    const s = live('off', true)
    act(s, { type: 'stream/face', expr: 'frustrated' })
    expect(s.senses.camera?.shown).toBe('frustrated')
  })

  it('ticks off the gear check on the bench when each big face shows, and starts it over on calibration', () => {
    const s = newGame()
    act(s, { type: 'stream/senses', mic: 'off', camera: true })
    read(s, 'happy', SENSES.bigFace - 0.1)
    expect(s.senses.gear).toEqual({ excited: false, angry: false })
    read(s, 'happy', SENSES.bigFace + 0.1)
    read(s, 'frustrated', 0.9)
    expect(s.senses.gear).toEqual({ excited: true, angry: true })
    act(s, { type: 'stream/calibrate', sense: 'camera' })
    expect(s.senses.gear).toEqual({ excited: false, angry: false })
    expect(s.outbox.map((e) => e.type)).toContain('stream/calibrating')
    goLive(s)
    expect(s.senses.gear).toEqual({ excited: false, angry: false })
  })
})

describe('reactions', () => {
  it('come from a camera change, a yell, an exclamation or an emote key, each once', () => {
    const s = live('speech', true)
    act(s, { type: 'stream/face', expr: 'happy' }, { type: 'stream/face', expr: 'happy' })
    act(s, { type: 'stream/voice', speaking: true, level: 0.9, yell: true }, { type: 'stream/voice', speaking: true, level: 0.9, yell: true })
    act(s, { type: 'stream/heard', words: ['NOOO'], final: false }, { type: 'stream/heard', words: ['nooo', 'way'], final: true })
    act(s, { type: 'stream/emote', expr: 'frustrated' })
    const got = gestures(s.outbox).map((e) => e.type === 'stream/gesture' && [e.via, e.valence])
    expect(got).toEqual([
      ['camera', 1],
      ['voice', 0],
      ['speech', -1],
      ['keys', -1],
    ])
  })
})

describe('two-track: talking while typing', () => {
  const typing = (s: GameState, words = ['make', 'the', 'cars', 'fly']) => {
    act(s, { type: 'stream/voice', speaking: true, level: 0.6, yell: false })
    notePromptKey(s, { mash: false, words })
  }

  it('fills in 8 s with the microphone once its talk holds, and chat spams HOW once', () => {
    const s = live('level')
    const events = playSec(s, SENSES.talkHoldSec + 8.2, typing)
    expect(s.senses.twoTrack.combo).toBe(1)
    expect(s.senses.twoTrack.credit).toBeCloseTo(0.7)
    expect(events.filter((e) => e.type === 'stream/twoTrackFull')).toHaveLength(1)
    expect(s.senses.today.twoTrackSec).toBeGreaterThan(8)
  })

  it('is impossible with keys only: one keyboard carries one track', () => {
    const s = live('off')
    playSec(s, 8, (x) => {
      act(x, { type: 'stream/say', keys: 3 })
      notePromptKey(x, { mash: false, words: [] })
    })
    expect(s.senses.twoTrack.combo).toBe(0)
  })

  it('earns little when the player reads the prompt aloud', () => {
    const s = live('speech')
    playSec(s, 2, (x) => {
      typing(x)
      act(x, { type: 'stream/heard', words: ['make', 'the', 'cars'], final: false })
    })
    expect(s.senses.twoTrack.credit).toBeCloseTo(0.3)
    playSec(s, 2, (x) => {
      typing(x)
      act(x, { type: 'stream/heard', words: ['chat', 'this', 'machine', 'is', 'rigged'], final: false })
    })
    expect(s.senses.twoTrack.credit).toBe(1)
  })
})

describe('what was heard', () => {
  it('matches names generously and forgets them after a few seconds', () => {
    expect(soundsLike('moondad', 'MoonDad')).toBe(true)
    expect(soundsLike('moondat', 'MoonDad')).toBe(true)
    expect(soundsLike('sunday', 'MoonDad')).toBe(false)
    const s = live('speech')
    act(s, { type: 'stream/heard', words: ['yo', 'moon', 'dad', 'thanks'], final: true })
    expect(heardMatch(s, 'MoonDad', 3)).toBe(true)
    expect(heardMatch(s, 'ToasterPete', 3)).toBe(false)
    playSec(s, 6)
    expect(heardMatch(s, 'MoonDad', 10)).toBe(false)
    expect(s.senses.heard).toEqual([])
  })
})

// (privacy, docs-w3f open question) The words heard were pruned only on live ticks, so words heard in a stream's last
// seconds, or just before a pause, stayed in the state, and with it the save, through the summary and the bench.
describe('the words heard', () => {
  const hear = (s: GameState) => act(s, { type: 'stream/heard', words: ['quiet', 'waffle'], final: true })

  it('are dropped the moment the stream ends', () => {
    const s = live('speech')
    playSec(s, 100)
    hear(s)
    expect(s.senses.heard).toHaveLength(1)
    act(s, { type: 'clock/endStream' })
    expect(s.clock.phase).toBe('summary')
    expect(s.senses.heard).toEqual([])
  })

  it('are dropped the moment the stream pauses', () => {
    const s = live('speech')
    hear(s)
    act(s, { type: 'clock/pause', paused: true })
    expect(s.senses.heard).toEqual([])
    act(s, { type: 'clock/pause', paused: false })
    hear(s)
    expect(heardMatch(s, 'quietwaffle', 1)).toBe(true) // live, they count as before
  })

  // Regression (verify-playfix-w3g-r1): words said during a pause, and late results of words said before it, went
  // straight back into the state and out to the stream: "that is a bug" said 6 s into a paused playtest filed its bugs.
  it('are not taken while the stream is paused, nor anything else the player does live', () => {
    const s = live('speech')
    act(s, { type: 'clock/pause', paused: true })
    s.outbox = []
    hear(s)
    act(s, { type: 'stream/emote', expr: 'happy' })
    act(s, { type: 'stream/say', keys: 12 })
    expect(s.senses.heard).toEqual([])
    expect(s.outbox.map((e) => e.type)).not.toContain('stream/words')
    expect(s.senses.hold.until).toBeLessThanOrEqual(s.clock.sec)
    expect(s.senses.say.chars).toBe(0)
    act(s, { type: 'clock/pause', paused: false })
    hear(s)
    expect(heardMatch(s, 'quietwaffle', 1)).toBe(true)
  })

  // Regression (verify-playfix-w3g-r2): the recognizer reports words about a second after they are said, and a playtest
  // judged its 3 s to report a bug from when they came: a bug named 2 s after it left the screen was never filed.
  it("tell a playtest how late they may come, so a bug named within its 3 s is filed", () => {
    const s = live('speech')
    s.outbox = []
    act(s, { type: 'stream/heard', words: ['the', 'car', 'fell', 'through', 'the', 'floor'], final: false })
    const ev = s.outbox.find((e) => e.type === 'stream/words')
    if (ev?.type !== 'stream/words') throw new Error('no words went out')
    expect(ev.late).toBe(SENSES.heardLateSec)
    // The drive: the fall showed and left; the words were said 2 s later and came 1.1 s after that, past its 3 s.
    const d = startPlaytest({ tier: 1, seed: 3, bugs: ['fallThrough'] })
    while (!(d.seen.fallThrough && d.t >= d.seen.fallThrough.until + 2 + 1.1)) step(d, NO_INPUT)
    expect(wordsReport(d, ev.words, soundKey)).toEqual([])
    expect(wordsReport(d, ev.words, soundKey, ev.late)).toEqual(['fallThrough'])
  })
})
