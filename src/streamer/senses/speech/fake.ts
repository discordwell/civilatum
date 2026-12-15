// A pretend browser for the speech sense: a scripted SpeechRecognition, model download and microphone. The real sense
// (speech.ts) runs on it unchanged, so tests and a headless browser get the same events a player's voice would give,
// through the same matcher, restarts and refusals. It opens no device and has no network.
import { createSpeech, pageEnv } from './speech'
import type { Availability, Recognition, RecognitionClass, RecognitionResultEvent, SpeechEnv } from './speech'
import type { SpeechSense } from './types'

/** A line the pretend player says, `at` ms after listening first starts. */
export interface FakeLine {
  readonly at: number
  readonly text: string
}

export interface FakeOptions {
  /**
   * What the pretend browser offers: an availability, or 'no-api' (no recognition), 'prefixed-only' (Safari's) or
   * 'no-on-device' (recognition with no on-device switch).
   */
  readonly browser?: Availability | 'no-api' | 'prefixed-only' | 'no-on-device'
  /** How a model download goes, and how long it takes (ms). */
  readonly install?: 'ok' | 'refused' | 'failed'
  readonly installMs?: number
  /** What the microphone does when the sense asks for it. 'none': the page cannot ask. */
  readonly mic?: 'allow' | 'deny' | 'none'
  /**
   * What the player says, a word every WORD_MS. Each session listening hears the words said while it listens and
   * reports them LAG_MS later as interim results; the line settles SETTLE_MS after its last word is reported.
   */
  readonly script?: readonly FakeLine[]
  /** Say the script again every this many ms. */
  readonly loopMs?: number
  /** End every recognition session after this long, as a browser may. */
  readonly sessionMs?: number
  /** The clock and timers; the page's by default. Tests pass fake timers' clock. */
  readonly now?: () => number
}

/**
 * The on-device cadence, measured in Chrome 158 (.drafts/streamer/notes/fix-speech-r2.md): an interim result about every
 * 120 ms; a line's first result 0.4 to 1.25 s after its first sound, so a word shows about 0.7 s after it is said; the
 * final about 0.5 s after the last interim.
 */
export const WORD_MS = 120
export const LAG_MS = 700
export const SETTLE_MS = 500

/** What the fake saw, for tests: each session's settings, and the microphones it handed out. */
export interface FakeRecord {
  readonly sessions: { processLocally: boolean; phrases: string[]; track: unknown; ended: boolean }[]
  readonly mics: FakeTrack[]
}

export interface FakeTrack {
  readonly kind: 'audio'
  readonly label: string
  readyState: 'live' | 'ended'
  stop(): void
  addEventListener(type: 'ended', f: () => void): void
  removeEventListener(type: 'ended', f: () => void): void
  /** Ends the track from outside, as unplugging the microphone would. */
  unplug(): void
}

export function fakeTrack(label = 'pretend microphone'): FakeTrack {
  const ended = new Set<() => void>()
  const t: FakeTrack = {
    kind: 'audio',
    label,
    readyState: 'live',
    stop() {
      t.readyState = 'ended'
    },
    addEventListener: (_, f) => void ended.add(f),
    removeEventListener: (_, f) => void ended.delete(f),
    unplug() {
      t.readyState = 'ended'
      for (const f of [...ended]) f()
    },
  }
  return t
}

const notAllowed = () => Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })

export function fakeSpeechEnv(o: FakeOptions = {}): SpeechEnv & { readonly record: FakeRecord } {
  const page = pageEnv()
  const env = { ...page, now: o.now ?? page.now }
  const record: FakeRecord = { sessions: [], mics: [] }
  const offered = ['unavailable', 'downloadable', 'downloading', 'available'] as const
  let availability: Availability = offered.find((a) => a === o.browser) ?? 'available'
  /** Every session listening now: Chrome lets two run on one track, and the sense overlaps them to swap phrases. */
  const live = new Set<FakeRecognition>()
  let scriptStarted = false

  /** Says one line: each word reaches the sessions listening when it is said, and the line settles in them. */
  function sayLine(line: number, text: string, at: number) {
    const ws = text.split(/\s+/).filter(Boolean)
    ws.forEach((w, k) => env.setTimeout(() => [...live].forEach((rec) => rec.listen(line, w)), at + k * WORD_MS))
    const settle = at + (ws.length - 1) * WORD_MS + LAG_MS + SETTLE_MS
    env.setTimeout(() => [...live].forEach((rec) => rec.settle(line)), settle)
  }

  function playScript(offset: number) {
    const script = o.script ?? []
    script.forEach((l, i) => sayLine(offset * 1000 + i, l.text, l.at))
    if (o.loopMs) env.setTimeout(() => playScript(offset + 1), o.loopMs)
  }

  class FakeRecognition implements Recognition {
    lang = ''
    continuous = false
    interimResults = false
    phrases: unknown[] = []
    private local = false
    onstart: (() => void) | null = null
    onresult: ((e: RecognitionResultEvent) => void) | null = null
    onerror: ((e: { readonly error: string }) => void) | null = null
    onend: (() => void) | null = null
    private results: { 0: { transcript: string }; length: 1; isFinal: boolean }[] = []
    private lines = new Map<number, number>()
    /** The words of each line this session heard: only those said while it listened. */
    private heard = new Map<number, string[]>()
    private live = false
    private ended = false

    // An accessor, as in Chrome, so that 'processLocally' in the prototype says the browser has the switch.
    get processLocally() {
      return this.local
    }
    set processLocally(v: boolean) {
      this.local = v
    }

    static available(opts: { processLocally: boolean }): Promise<Availability> {
      return Promise.resolve(opts.processLocally ? availability : 'available')
    }

    static install(): Promise<boolean> {
      if (o.install === 'refused') return Promise.reject(notAllowed())
      availability = 'downloading'
      return new Promise((res) =>
        env.setTimeout(() => {
          availability = o.install === 'failed' ? 'downloadable' : 'available'
          res(o.install !== 'failed')
        }, o.installMs ?? 4000),
      )
    }

    private seen: FakeRecord['sessions'][number] | null = null

    start(track: MediaStreamTrack) {
      this.seen = {
        processLocally: this.processLocally,
        phrases: this.phrases.map((p) => (p as { phrase: string }).phrase),
        track,
        ended: false,
      }
      record.sessions.push(this.seen)
      if ((track as unknown as FakeTrack).readyState === 'ended') {
        env.setTimeout(() => {
          this.onerror?.({ error: 'audio-capture' })
          this.finish()
        }, 0)
        return
      }
      env.setTimeout(() => {
        if (this.ended) return
        this.live = true
        live.add(this)
        this.onstart?.()
        if (!scriptStarted) {
          scriptStarted = true
          playScript(0)
        }
      }, 30)
      if (o.sessionMs) env.setTimeout(() => this.finish(), o.sessionMs)
    }

    stop() {
      env.setTimeout(() => this.finish(), 0)
    }

    abort() {
      // Aborted results are dropped at once; the end event follows.
      this.live = false
      live.delete(this)
      env.setTimeout(() => this.finish(), 0)
    }

    /** A word of `line` is said: a session listening takes it in, and reports what it has of the line LAG_MS later. */
    listen(line: number, word: string) {
      if (!this.live) return
      const got = [...(this.heard.get(line) ?? []), word]
      this.heard.set(line, got)
      env.setTimeout(() => this.report(line, got.join(' '), false), LAG_MS)
    }

    /** The line is over: a session still listening settles what it heard of it. */
    settle(line: number) {
      const got = this.heard.get(line)
      if (got) this.report(line, got.join(' '), true)
    }

    private report(line: number, text: string, isFinal: boolean) {
      if (!this.live) return
      let i = this.lines.get(line)
      if (i === undefined) {
        i = this.results.length
        this.lines.set(line, i)
      }
      this.results[i] = { 0: { transcript: text }, length: 1, isFinal }
      this.onresult?.({ resultIndex: i, results: this.results })
    }

    private finish() {
      if (this.ended) return
      this.ended = true
      if (this.seen) this.seen.ended = true
      this.live = false
      live.delete(this)
      this.onend?.()
    }
  }

  class FakePhrase {
    constructor(
      readonly phrase: string,
      readonly boost: number,
    ) {}
  }

  // A browser whose recognition has no on-device switch (no available(), no processLocally) is refused before any
  // recognizer is made, so its class needs nothing in it.
  const Recognition: RecognitionClass | undefined =
    o.browser === 'no-api' || o.browser === 'prefixed-only'
      ? undefined
      : o.browser === 'no-on-device'
        ? (class {} as unknown as RecognitionClass)
        : FakeRecognition

  return {
    ...env,
    record,
    Recognition,
    prefixedOnly: o.browser === 'prefixed-only',
    Phrase: FakePhrase,
    openMic:
      o.mic === 'none'
        ? undefined
        : () => {
            if (o.mic === 'deny') return Promise.reject(notAllowed())
            const t = fakeTrack()
            record.mics.push(t)
            return Promise.resolve(t as unknown as MediaStreamTrack)
          },
  }
}

/** The speech sense on the pretend browser. */
export function createFakeSpeech(o: FakeOptions = {}): SpeechSense & { readonly record: FakeRecord } {
  const env = fakeSpeechEnv(o)
  return Object.assign(createSpeech(env), { record: env.record })
}
