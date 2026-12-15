// The speech sense in the browser: SpeechRecognition on the device only, fed into the pure core (ears.ts).
//
// Rules the spike measured (.drafts/streamer/notes/spike-webspeech.md, and this unit's notes, build-speech.md):
// - processLocally is always true. If the device cannot recognize English, the sense refuses to start and says why;
//   it never falls back to the cloud engine, which sends audio away (and heard 30% of shout-outs to the device's 98%).
// - The model is downloaded only by install(), from a click. Chrome reports no progress, only that it is downloading.
// - Recognition listens on a track: the voice meter's, or one this sense opens. Plain start() could open a different
//   microphone than the meter's.
// - The browser can end recognition at any time (silence, a hidden tab), so it is started again whenever it ends.
// - Phrases (the names on screen) take effect only when a session starts: set on a running session they change
//   nothing. A restart would do, but it clipped the next line's first words at all 12 restarts of a bench run. So new
//   names come in a second session started beside the first on the same track; it takes over when both are between
//   sentences. Two on-device sessions on one track run fine (measured).
// - Results trail the voice: a line's first result comes 0.4 to 1.25 s after its first sound (Chrome 158, 300 lines).
//   "Between sentences" is read from results, so it can only be trusted that long after the second session began.
import { createEars, type Ears, type Result } from './ears'
import { DEFAULT_TOPICS, phrasesFor } from './match'
import type { ListenStop, SpeechEvent, SpeechSense, SpeechSupport, SpokenName, TopicWords } from './types'

// ---------- the parts of the Web Speech API used here: TypeScript's DOM library has none of them ----------

export type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available'

export interface LangOptions {
  readonly langs: string[]
  readonly processLocally: boolean
}

export interface RecognitionResultEvent {
  readonly resultIndex: number
  readonly results: ArrayLike<ArrayLike<{ readonly transcript: string }> & { readonly isFinal: boolean }>
}

export interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  processLocally: boolean
  phrases: unknown[]
  onstart: (() => void) | null
  onresult: ((e: RecognitionResultEvent) => void) | null
  onerror: ((e: { readonly error: string }) => void) | null
  onend: (() => void) | null
  start(track: MediaStreamTrack): void
  stop(): void
  abort(): void
}

export interface RecognitionClass {
  new (): Recognition
  readonly prototype: object
  available?(o: LangOptions): Promise<Availability>
  install?(o: LangOptions): Promise<boolean>
}

export type PhraseClass = new (phrase: string, boost: number) => unknown

/** Everything the sense needs from the page, so a fake can stand in for it. */
export interface SpeechEnv {
  /** The unprefixed SpeechRecognition, if the browser has one. */
  readonly Recognition?: RecognitionClass
  /** Only a prefixed webkitSpeechRecognition exists (Safari): it cannot be kept on the device. */
  readonly prefixedOnly?: boolean
  readonly Phrase?: PhraseClass
  /** Opens the microphone; absent where the page cannot (no getUserMedia, or an insecure page). */
  readonly openMic?: () => Promise<MediaStreamTrack>
  readonly now: () => number
  readonly setTimeout: (f: () => void, ms: number) => unknown
  readonly clearTimeout: (id: unknown) => void
  readonly hidden: () => boolean
  /** Calls `f` when the page is shown again; returns the way to stop listening for it. */
  readonly onShown: (f: () => void) => () => void
}

/** The page's clock, timers and visibility. Safe to call where there is no document (tests). */
export function pageEnv(): Pick<SpeechEnv, 'now' | 'setTimeout' | 'clearTimeout' | 'hidden' | 'onShown'> {
  const doc = typeof document === 'undefined' ? null : document
  return {
    now: () => performance.now(),
    setTimeout: (f, ms) => setTimeout(f, ms),
    clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
    hidden: () => doc?.hidden ?? false,
    onShown(f) {
      if (!doc) return () => {}
      const h = () => {
        if (!doc.hidden) f()
      }
      doc.addEventListener('visibilitychange', h)
      return () => doc.removeEventListener('visibilitychange', h)
    },
  }
}

/** The real browser. */
export function browserEnv(): SpeechEnv {
  const g = globalThis as unknown as {
    SpeechRecognition?: RecognitionClass
    webkitSpeechRecognition?: unknown
    SpeechRecognitionPhrase?: PhraseClass
    navigator?: Navigator
  }
  const media = g.navigator?.mediaDevices
  return {
    ...pageEnv(),
    Recognition: g.SpeechRecognition,
    prefixedOnly: !g.SpeechRecognition && !!g.webkitSpeechRecognition,
    Phrase: g.SpeechRecognitionPhrase,
    openMic: media?.getUserMedia
      ? async () => {
          // Echo cancellation keeps the game's own sound, from speakers, out of what is heard (stream.md section 8).
          const stream = await media.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          })
          return stream.getAudioTracks()[0]
        }
      : undefined,
  }
}

// ---------- the sense ----------

const LANG = 'en-US'
const ON_DEVICE: LangOptions = { langs: [LANG], processLocally: true }
/** What Chrome 158 puts on disk for English, measured: 26 MB of engine and 194 MB of language pack. */
export const MODEL_BYTES = 220_000_000
const TICK_MS = 1000
/** A session that ends sooner than this failed at once; several in a row stop listening. */
const SHORT_SESSION_MS = 1000
const MAX_SHORT_SESSIONS = 6
/** A session is this old at least before another comes up beside it with new names. */
const MIN_SESSION_MS = 2000
/**
 * The second session takes over no sooner than this after it began to listen. A line that began just before it
 * reaches the first session's results up to 1.25 s later; until then that session looks between sentences, and ending
 * it lost the line's start, cue word and all (verify-speech-r2: 3 of 4 cued shout-outs missed).
 */
export const HANDOVER_MS = 2000

/** Recognition errors that end listening. Others ('no-speech', 'aborted') just end the session, and it restarts. */
const FATAL: Readonly<Record<string, ListenStop>> = {
  'not-allowed': 'not-allowed',
  'service-not-allowed': 'not-allowed',
  'audio-capture': 'no-microphone',
  'language-not-supported': 'not-ready',
}

/** A session coming up beside the current one, with newer phrases, until it takes over. */
interface Incoming {
  readonly rec: Recognition
  readonly id: number
  readonly phrases: string
  /** When it began to listen; null until then. */
  startedAt: number | null
  /** Its results not yet settled, and the highest index it has sent. */
  readonly open: Set<number>
  last: number
}

/** One start() until its stop: the track, the recognizer of the moment, and the timers. */
interface Run {
  readonly ears: Ears
  /** Resolves once recognition has begun, or false when this run ends first. */
  readonly started: Promise<boolean>
  readonly began: (ok: boolean) => void
  track: MediaStreamTrack | null
  ownTrack: boolean
  rec: Recognition | null
  next: Incoming | null
  on: boolean
  sessions: number
  sessionStart: number
  shortSessions: number
  /** The phrase list the current session started with. */
  phrases: string
  usePhrases: boolean
  timers: Set<unknown>
  offShown: (() => void) | null
}

const resultsOf = (e: RecognitionResultEvent): Result[] => {
  const out: Result[] = []
  for (let i = e.resultIndex; i < e.results.length; i++)
    out.push({ index: i, text: e.results[i][0]?.transcript ?? '', final: e.results[i].isFinal })
  return out
}

const detach = (rec: Recognition) => {
  rec.onstart = rec.onresult = rec.onerror = rec.onend = null
  try {
    rec.abort()
  } catch {
    // Already ended.
  }
}

const errorName = (e: unknown): string => (e && typeof e === 'object' && 'name' in e ? String(e.name) : '')

export function createSpeech(env: SpeechEnv = browserEnv()): SpeechSense {
  const listeners = new Set<(e: SpeechEvent) => void>()
  let support: SpeechSupport = { kind: 'checking' }
  let names: readonly SpokenName[] = []
  let topics: TopicWords = DEFAULT_TOPICS
  let run: Run | null = null

  function send(events: readonly SpeechEvent[]) {
    for (const e of events)
      for (const l of [...listeners])
        try {
          l(e)
        } catch (err) {
          // A listener's own bug must not stop the sense; it is the game's to fix.
          console.error(err)
        }
  }

  function setSupport(next: SpeechSupport): SpeechSupport {
    if (JSON.stringify(next) === JSON.stringify(support)) return support
    support = next
    send([{ type: 'support', support }])
    return support
  }

  /** What the browser offers now. Opens no device. */
  async function probe(): Promise<SpeechSupport> {
    const R = env.Recognition
    if (!R) return { kind: 'unsupported', why: env.prefixedOnly ? 'no-on-device' : 'no-api' }
    if (typeof R.available !== 'function' || !('processLocally' in R.prototype))
      return { kind: 'unsupported', why: 'no-on-device' }
    let a: Availability
    try {
      a = await R.available(ON_DEVICE)
    } catch {
      return { kind: 'unsupported', why: 'no-on-device' }
    }
    if (a === 'available') return { kind: 'ready' }
    if (a === 'downloadable') return { kind: 'downloadable', bytes: MODEL_BYTES }
    if (a === 'downloading') return { kind: 'downloading', bytes: MODEL_BYTES, since: env.now() }
    return { kind: 'unsupported', why: 'no-on-device' }
  }

  async function check(): Promise<SpeechSupport> {
    const downloading = () => support.kind === 'downloading'
    if (downloading()) return support
    const next = await probe()
    // An install that began while this looked has the newer word.
    return downloading() ? support : setSupport(next)
  }

  async function install(): Promise<SpeechSupport> {
    const R = env.Recognition
    if (support.kind !== 'downloadable' || !R?.install) return support
    setSupport({ kind: 'downloading', bytes: MODEL_BYTES, since: env.now() })
    let failed: 'refused' | 'failed' | null = null
    try {
      if (!(await R.install(ON_DEVICE))) failed = 'failed'
    } catch (e) {
      failed = errorName(e) === 'NotAllowedError' ? 'refused' : 'failed'
    }
    const after = await probe()
    if (after.kind === 'downloadable' && failed) return setSupport({ ...after, failed })
    return setSupport(after)
  }

  function later(r: Run, f: () => void, ms: number) {
    const id = env.setTimeout(() => {
      r.timers.delete(id)
      if (run === r) f()
    }, ms)
    r.timers.add(id)
  }

  function end(r: Run, why: ListenStop): false {
    if (run !== r) return false
    run = null
    for (const id of r.timers) env.clearTimeout(id)
    r.offShown?.()
    for (const rec of [r.rec, r.next?.rec]) if (rec) detach(rec)
    r.rec = null
    r.next = null
    if (r.track) {
      r.track.removeEventListener('ended', onTrackEnded)
      if (r.ownTrack) r.track.stop()
    }
    send([{ type: 'listening', on: false, why, at: env.now() }])
    r.began(false)
    if (why === 'not-ready') void check()
    return false
  }

  function onTrackEnded() {
    if (run) end(run, 'no-microphone')
  }

  const phraseKey = () => phrasesFor(names).map((p) => p.text).join('|')

  /** A recognizer on the device, with the names now on screen as phrases. */
  function recognizer(r: Run): { rec: Recognition; phrases: string } {
    const R = env.Recognition!
    const rec = new R()
    rec.lang = LANG
    rec.continuous = true
    rec.interimResults = true
    rec.processLocally = true
    const list = phrasesFor(names)
    if (r.usePhrases && env.Phrase) {
      const Phrase = env.Phrase
      try {
        rec.phrases = list.map((p) => new Phrase(p.text, p.boost))
      } catch {
        r.usePhrases = false
      }
    }
    return { rec, phrases: list.map((p) => p.text).join('|') }
  }

  function onError(r: Run, error: string) {
    if (error === 'phrases-not-supported') r.usePhrases = false
    const why = FATAL[error]
    if (why) end(r, why)
  }

  function listeningOn(r: Run) {
    if (r.on) return
    r.on = true
    send([{ type: 'listening', on: true, at: env.now() }])
    r.began(true)
  }

  /** Makes `rec` the run's recognizer: its results feed the ears, and its end brings the next session. */
  function adopt(r: Run, rec: Recognition, id: number, phrases: string, skipThrough = -1) {
    r.rec = rec
    r.phrases = phrases
    r.sessionStart = env.now()
    r.ears.session(id, skipThrough)
    rec.onstart = () => r.rec === rec && listeningOn(r)
    rec.onresult = (e) => {
      if (r.rec !== rec) return
      send(r.ears.hear(resultsOf(e), env.now()))
      handOver(r)
    }
    rec.onerror = (e) => r.rec === rec && onError(r, e.error)
    rec.onend = () => {
      if (r.rec !== rec) return
      r.rec = null
      if (r.next) take(r)
      else again(r)
    }
  }

  /** A new session on the run's track. */
  function session(r: Run) {
    const { rec, phrases } = recognizer(r)
    adopt(r, rec, ++r.sessions, phrases)
    try {
      rec.start(r.track!)
    } catch {
      r.rec = null
      again(r)
    }
  }

  /** Starts a session with the new names beside the current one. Until it takes over, it only spots shout-outs. */
  function bringIn(r: Run) {
    const { rec, phrases } = recognizer(r)
    const inc: Incoming = { rec, id: ++r.sessions, phrases, startedAt: null, open: new Set(), last: -1 }
    rec.onstart = () => {
      inc.startedAt = env.now()
      later(r, () => handOver(r), HANDOVER_MS)
    }
    rec.onresult = (e) => {
      if (r.next !== inc) return
      const results = resultsOf(e)
      for (const x of results) {
        if (x.final) inc.open.delete(x.index)
        else inc.open.add(x.index)
        inc.last = Math.max(inc.last, x.index)
      }
      send(r.ears.spot(inc.id, results, env.now()))
      handOver(r)
    }
    rec.onerror = (e) => r.next === inc && onError(r, e.error)
    // It ended before taking over: try again at a later tick.
    rec.onend = () => {
      if (r.next === inc) r.next = null
    }
    r.next = inc
    try {
      rec.start(r.track!)
    } catch {
      r.next = null
    }
  }

  /**
   * The incoming session takes over once both are between sentences, so no words fall between them: neither has an
   * unsettled result, and it has listened long enough that whatever the old one heard alone has reached its results.
   */
  function handOver(r: Run) {
    const inc = r.next
    if (!inc || inc.startedAt === null || env.now() - inc.startedAt < HANDOVER_MS) return
    if (inc.open.size === 0 && !r.ears.midSentence()) take(r)
  }

  function take(r: Run) {
    const inc = r.next!
    r.next = null
    // The incoming session's results so far were heard by the old one too, but for a sentence the browser cut off by
    // ending the old session before it settled: the incoming session's open results carry that one.
    const cut = r.ears.midSentence() && inc.open.size > 0
    if (r.rec) detach(r.rec)
    adopt(r, inc.rec, inc.id, inc.phrases, cut ? Math.min(...inc.open) - 1 : inc.last)
    if (inc.startedAt !== null) listeningOn(r)
  }

  /** The session ended: start the next one, at once unless it keeps failing or the page is hidden. */
  function again(r: Run) {
    const lasted = env.now() - r.sessionStart
    r.shortSessions = lasted < SHORT_SESSION_MS ? r.shortSessions + 1 : 0
    if (r.shortSessions >= MAX_SHORT_SESSIONS) return void end(r, 'failed')
    if (env.hidden()) {
      // A hidden page may not listen; wait to be shown rather than spin.
      r.offShown = env.onShown(() => {
        r.offShown?.()
        r.offShown = null
        if (run === r && !r.rec) session(r)
      })
      return
    }
    if (r.shortSessions) later(r, () => session(r), 250 * 2 ** (r.shortSessions - 1))
    else session(r)
  }

  function tick(r: Run) {
    if (r.on) send(r.ears.tick(env.now()))
    const stale = r.usePhrases && env.Phrase && phraseKey() !== (r.next?.phrases ?? r.phrases)
    if (stale && r.rec && !r.next && env.now() - r.sessionStart >= MIN_SESSION_MS) bringIn(r)
    handOver(r)
    later(r, () => tick(r), TICK_MS)
  }

  async function begin(r: Run, given: MediaStreamTrack | undefined): Promise<boolean> {
    const s = await check()
    if (run !== r) return false
    if (s.kind !== 'ready') return end(r, 'not-ready')
    let track = given
    if (!track) {
      if (!env.openMic) return end(r, 'no-microphone')
      try {
        track = await env.openMic()
      } catch (e) {
        const n = errorName(e)
        return end(r, n === 'NotAllowedError' || n === 'SecurityError' ? 'not-allowed' : 'no-microphone')
      }
      if (run !== r) {
        track.stop()
        return false
      }
      r.ownTrack = true
    }
    r.track = track
    if (track.readyState === 'ended') return end(r, 'no-microphone')
    track.addEventListener('ended', onTrackEnded)
    session(r)
    later(r, () => tick(r), TICK_MS)
    return true
  }

  function start(track?: MediaStreamTrack): Promise<boolean> {
    if (run) return run.started
    let began: (ok: boolean) => void = () => {}
    const started = new Promise<boolean>((res) => (began = res))
    const r: Run = {
      ears: createEars(names, topics, env.now()),
      started,
      began: (ok) => began(ok),
      track: null,
      ownTrack: false,
      rec: null,
      next: null,
      on: false,
      sessions: 0,
      sessionStart: env.now(),
      shortSessions: 0,
      phrases: '',
      usePhrases: true,
      timers: new Set(),
      offShown: null,
    }
    run = r
    begin(r, track).catch(() => end(r, 'failed'))
    return started
  }

  void check()

  return {
    support: () => support,
    check,
    install,
    start,
    stop() {
      if (run) end(run, 'stopped')
    },
    setNames(next) {
      names = next
      run?.ears.setNames(next)
    },
    setTopics(next) {
      topics = next
      run?.ears.setTopics(next)
    },
    subscribe(l) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
  }
}
