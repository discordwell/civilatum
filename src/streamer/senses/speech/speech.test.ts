// The speech sense, driven through its public interface on the pretend browser (fake.ts), with fake timers.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NAMES } from './corpus'
import { createFakeSpeech, fakeTrack, LAG_MS, SETTLE_MS, WORD_MS, type FakeOptions, type FakeTrack } from './fake'
import type { SpeechEvent, SpeechSense } from './types'

// No test here waits on a real timer: the timers and Date are vitest's fake ones, `wait` moves them, and the pretend
// browser (fake.ts) runs on them. Real time only measures the CPU the sense spends, most of it in the name matcher
// (match.ts) on every interim result: about 0.3 s for the whole file on a quiet machine. Vitest's 5 s budget a test, a
// real clock, ran out under load 35-55 and at macOS background priority (the "restarts" tests: verify-voicefix-w3-r2,
// build-buildsfix-w3c, build-polish-w3d). The budget here guards against a hang; it is not a speed check.
vi.setConfig({ testTimeout: 60_000 })

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function setup(o: FakeOptions = {}) {
  const sense = createFakeSpeech({ now: () => Date.now(), ...o })
  const events: SpeechEvent[] = []
  sense.subscribe((e) => events.push(e))
  sense.setNames(NAMES)
  const of = <T extends SpeechEvent['type']>(type: T) =>
    events.filter((e): e is Extract<SpeechEvent, { type: T }> => e.type === type)
  return { sense, events, of, record: sense.record }
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)
/** Starts the sense and lets the pretend recognizer come up; true once it listens. */
async function begin(sense: SpeechSense, track?: FakeTrack): Promise<boolean> {
  const started = sense.start(track as unknown as MediaStreamTrack | undefined)
  await wait(100)
  return started
}
/** When the fake says word `k` of a line that starts `at` ms after listening starts (the fake starts in 30 ms). */
const wordAt = (at: number, k: number) => 30 + at + k * WORD_MS
/** When word `k` of that line reaches the results: as in Chrome, LAG_MS after it is said. */
const shownAt = (at: number, k: number) => wordAt(at, k) + LAG_MS
/** When a line of `n` words that starts at `at` settles. */
const settledAt = (at: number, n: number) => shownAt(at, n - 1) + SETTLE_MS

describe('shout-outs', () => {
  it('fires from the interim words, before the line settles, once', async () => {
    const { sense, of } = setup({ script: [{ at: 500, text: 'yo shout out to Glitch Wizard thank you for the sub' }] })
    const t0 = Date.now()
    expect(await begin(sense, fakeTrack())).toBe(true)
    await wait(shownAt(500, 5) - 100 - 1)
    expect(of('shoutout')).toEqual([])
    await wait(1)
    expect(of('shoutout')).toEqual([
      { type: 'shoutout', id: 'glitch', heard: 'glitch wizard', sure: 1, final: false, at: t0 + shownAt(500, 5) },
    ])
    expect(of('caption').filter((c) => c.final)).toEqual([])
    await wait(settledAt(500, 11) - shownAt(500, 5))
    expect(of('shoutout')).toHaveLength(1)
    expect(of('caption').filter((c) => c.final).map((c) => c.text)).toEqual([
      'yo shout out to Glitch Wizard thank you for the sub',
    ])
  })

  it('stays quiet on talk that holds a name-like word but no cue', async () => {
    const { sense, of } = setup({
      script: [
        { at: 0, text: 'there is a weird shadow on my camera' },
        { at: 3000, text: 'lord of the rings is the best movie ever' },
      ],
    })
    await begin(sense)
    await wait(8000)
    expect(of('caption').filter((c) => c.final)).toHaveLength(2)
    expect(of('shoutout')).toEqual([])
  })
})

describe('on the device only', () => {
  it.each([
    ['no-on-device', 'no-on-device'],
    ['prefixed-only', 'no-on-device'],
    ['no-api', 'no-api'],
    ['unavailable', 'no-on-device'],
  ] as const)('refuses to start in a browser with %s, says why, and opens nothing', async (browser, why) => {
    const { sense, of, record } = setup({ browser })
    expect(await begin(sense)).toBe(false)
    expect(sense.support()).toEqual({ kind: 'unsupported', why })
    expect(of('listening')).toEqual([{ type: 'listening', on: false, why: 'not-ready', at: expect.any(Number) }])
    expect(record.mics).toEqual([])
    expect(record.sessions).toEqual([])
  })

  it('runs every session on the device, with the names on screen as phrases but not the everyday words', async () => {
    const { sense, record } = setup({ sessionMs: 3000 })
    await begin(sense)
    await wait(7000)
    expect(record.sessions.length).toBeGreaterThanOrEqual(2)
    for (const s of record.sessions) {
      expect(s.processLocally).toBe(true)
      expect(s.phrases).toEqual(expect.arrayContaining(['glitch wizard', 'zix quinn', 'gacha']))
      expect(s.phrases).not.toContain('shadow')
    }
  })
})

describe('the model download', () => {
  it('starts nothing until the model is installed, then installs it on request and listens', async () => {
    const { sense, of, record } = setup({ browser: 'downloadable', installMs: 5000 })
    expect(await sense.check()).toEqual({ kind: 'downloadable', bytes: 220_000_000 })
    expect(await begin(sense)).toBe(false)
    expect(record.mics).toEqual([])
    const done = sense.install()
    await wait(0)
    expect(sense.support()).toEqual({ kind: 'downloading', bytes: 220_000_000, since: expect.any(Number) })
    await wait(5000)
    expect(await done).toEqual({ kind: 'ready' })
    expect(of('support').map((e) => e.support.kind)).toEqual(['downloadable', 'downloading', 'ready'])
    expect(await begin(sense)).toBe(true)
  })

  it('says so when the browser refuses the download', async () => {
    const { sense } = setup({ browser: 'downloadable', install: 'refused' })
    await sense.check()
    expect(await sense.install()).toEqual({ kind: 'downloadable', bytes: 220_000_000, failed: 'refused' })
  })
})

describe('the microphone', () => {
  it('says so when the microphone is refused, or there is none', async () => {
    const denied = setup({ mic: 'deny' })
    expect(await begin(denied.sense)).toBe(false)
    expect(denied.of('listening').map((e) => !e.on && e.why)).toEqual(['not-allowed'])
    const none = setup({ mic: 'none' })
    expect(await begin(none.sense)).toBe(false)
    expect(none.of('listening').map((e) => !e.on && e.why)).toEqual(['no-microphone'])
  })

  it('listens on the track it is given and leaves it running when stopped', async () => {
    const { sense, of, record } = setup()
    const meter = fakeTrack('the voice meter’s microphone')
    await begin(sense, meter)
    expect(record.sessions[0].track).toBe(meter)
    expect(record.mics).toEqual([])
    sense.stop()
    expect(meter.readyState).toBe('live')
    expect(of('listening').map((e) => e.on || e.why)).toEqual([true, 'stopped'])
  })

  it('closes a microphone it opened itself, and can start again', async () => {
    const { sense, of, record } = setup()
    await begin(sense)
    sense.stop()
    expect(record.mics.map((m) => m.readyState)).toEqual(['ended'])
    expect(await begin(sense)).toBe(true)
    expect(record.mics.map((m) => m.readyState)).toEqual(['ended', 'live'])
    expect(of('listening').map((e) => e.on || e.why)).toEqual([true, 'stopped', true])
  })

  it('stops, saying so, when the microphone is unplugged', async () => {
    const { sense, of } = setup()
    const track = fakeTrack()
    await begin(sense, track)
    track.unplug()
    expect(of('listening').map((e) => e.on || e.why)).toEqual([true, 'no-microphone'])
  })
})

describe('restarts', () => {
  it('starts recognition again whenever the browser ends it, and keeps hearing', async () => {
    const { sense, of, record } = setup({
      sessionMs: 5000,
      script: [{ at: 12_000, text: 'thanks for the five gifted Sleepy Panda' }],
    })
    await begin(sense)
    await wait(20_000)
    expect(record.sessions.length).toBeGreaterThanOrEqual(4)
    expect(of('listening').map((e) => e.on)).toEqual([true])
    expect(of('shoutout').map((e) => e.id)).toEqual(['panda'])
  })

  it('gives up, saying so, when recognition keeps ending at once', async () => {
    const { sense, of } = setup({ sessionMs: 50 })
    await begin(sense)
    await wait(30_000)
    expect(of('listening').map((e) => e.on || e.why)).toEqual([true, 'failed'])
  })

  it('brings new names in a second session beside the first, which hands over between sentences', async () => {
    const line = 'okay so this is a long line about nothing much at all and it keeps going on and on'
    const { sense, of, record } = setup({
      script: [
        { at: 9000, text: line },
        { at: 16_000, text: 'yo welcome in moon dad' },
      ],
    })
    const t0 = Date.now()
    await begin(sense)
    await wait(9400)
    sense.setNames([...NAMES, { id: 'moonDad', display: 'MoonDad', say: 'moon dad' }])
    // The next tick brings a session with the new name in, while the first is mid-sentence and keeps listening.
    await wait(t0 + 10_100 - Date.now())
    expect(record.sessions.map((x) => x.phrases.includes('moon dad'))).toEqual([false, true])
    expect(record.sessions.map((x) => x.ended)).toEqual([false, false])
    // Once the line settles in both, the first session stops and the second carries on alone.
    await wait(t0 + settledAt(9000, line.split(' ').length) + 50 - Date.now())
    expect(record.sessions.map((x) => x.ended)).toEqual([true, false])
    await wait(10_000)
    expect(of('caption').filter((c) => c.final).map((c) => c.text)).toEqual([line, 'yo welcome in moon dad'])
    expect(of('shoutout').map((e) => e.id)).toEqual(['moonDad'])
    expect(of('listening').map((e) => e.on)).toEqual([true])
  })

  it('keeps the sentence when the browser ends the old session mid-sentence while the new one comes up', async () => {
    const line = 'okay so this is a long line about nothing much at all and it keeps going on and on and on'
    // Every session ends after 4 s. The second comes up at the 2 s tick, before the line; the first ends at 4 s,
    // halfway through the line, which never settles there.
    const { sense, of, record } = setup({ sessionMs: 4000, script: [{ at: 2100, text: line }] })
    const t0 = Date.now()
    await begin(sense)
    await wait(1300)
    sense.setNames([...NAMES, { id: 'moonDad', display: 'MoonDad', say: 'moon dad' }])
    // The line settles in the second session alone.
    await wait(t0 + settledAt(2100, line.split(' ').length) + 50 - Date.now())
    expect(record.sessions.map((x) => [x.phrases.includes('moon dad'), x.ended])).toEqual([
      [false, true],
      [true, false],
    ])
    expect(of('caption').filter((c) => c.final).map((c) => c.text)).toEqual([line])
  })

  it('hears the whole of a line that began just before the second session came up, cue word and all', async () => {
    // Chrome reports a line only about 0.7 s after it begins, so the first session looks between sentences when the
    // second comes up 0.3 s into the line. Ending the first then lost 'shout out' (verify-speech-r2, clip1).
    const line = 'shout out to Taco Tuesday you rock'
    const { sense, of, record } = setup({ script: [{ at: 9700, text: line }] })
    const t0 = Date.now()
    await begin(sense)
    await wait(9500)
    sense.setNames([...NAMES, { id: 'moonDad', display: 'MoonDad', say: 'moon dad' }])
    // The 10 s tick brings the second session in, 0.27 s after the line's first word.
    await wait(t0 + 10_100 - Date.now())
    expect(record.sessions.map((x) => x.phrases.includes('moon dad'))).toEqual([false, true])
    await wait(5000)
    expect(of('shoutout').map((e) => e.id)).toEqual(['taco'])
    expect(of('caption').filter((c) => c.final).map((c) => c.text)).toEqual([line])
    expect(record.sessions.map((x) => x.ended)).toEqual([true, false])
  })

  it('fires a name once though both sessions hear it while they overlap', async () => {
    const { sense, of, record } = setup({
      script: [{ at: 4000, text: 'thanks for the raid moon dad and now let me keep on talking for a while longer' }],
    })
    await begin(sense)
    await wait(3000)
    sense.setNames([...NAMES, { id: 'moonDad', display: 'MoonDad', say: 'moon dad' }])
    await wait(2500)
    expect(record.sessions.map((x) => x.ended)).toEqual([false, false])
    expect(of('shoutout').map((e) => e.id)).toEqual(['moonDad'])
  })
})

describe('talk and topic', () => {
  it('reports the topic when it changes, and lets it go after 15 quiet seconds', async () => {
    const { sense, of } = setup({ script: [{ at: 0, text: 'okay one more spin on the gacha I need that legendary' }] })
    await begin(sense)
    await wait(3000)
    expect(of('topic').map((e) => e.topic)).toEqual(['gacha'])
    await wait(16_000)
    expect(of('topic').map((e) => e.topic)).toEqual(['gacha', null])
  })

  it('reports words per minute over 15 s, and the quiet since the last word, once a second', async () => {
    const { sense, of } = setup({ script: [{ at: 0, text: 'one two three four five six seven eight nine ten' }] })
    await begin(sense)
    await wait(3000)
    const talk = of('talk')
    expect(talk.length).toBeGreaterThanOrEqual(2)
    // 10 words in a 15 s window is 40 a minute.
    expect(talk.at(-1)!.wordsPerMinute).toBe(40)
    await wait(5000)
    expect(of('talk').at(-1)!.quietMs).toBeGreaterThan(5000)
  })
})

describe('never throws into the game', () => {
  it('keeps telling the other listeners when one of them throws', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    const sense = createFakeSpeech({ now: () => Date.now(), script: [{ at: 0, text: 'welcome in Taco Tuesday' }] })
    sense.setNames(NAMES)
    sense.subscribe(() => {
      throw new Error('a bug in the game')
    })
    const seen: string[] = []
    sense.subscribe((e) => e.type === 'shoutout' && seen.push(e.id))
    await begin(sense)
    await wait(2000)
    expect(seen).toEqual(['taco'])
    quiet.mockRestore()
  })
})
