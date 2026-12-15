// The speech sense alone, at ?game=streamer&only=senses-speech: what the browser can do, the model download, made-up
// viewer names, live captions, and shout-outs as they fire.
//
// URL:
//   fake=1               the pretend browser (fake.ts) and a scripted player, instead of the real recognizer
//   fake-browser=…       available (default), downloadable, unavailable, no-on-device, prefixed-only, no-api
//   fake-mic=…           allow (default), deny, none
//   fake-session-ms=N    the pretend browser ends every recognition session after N ms, as a real one may
//   auto=1               start listening on load, without a click (the microphone permission still applies)
//   join-ms=N            a new viewer (MoonDad) joins N ms after listening starts, so a second recognition session
//                        comes up with the new name (with fake=1, join-ms=3500 lands it 0.6 s into a shout-out)
//   audio=<url>          bench: play this recording into a track and hand it to start(track), instead of a microphone
//   names=…              all (default), corpus (the spike's 20 odd names), rainbow
// window.speechPart holds every event the sense sent, where the bench recording's first sample fell, and setNames to
// put other names on screen.
import { useEffect, useMemo, useReducer, useState } from 'react'
import { stopText, supportText, PRIVACY_NOTICE } from './copy'
import { NAMES } from './corpus'
import { createFakeSpeech, type FakeLine, type FakeOptions } from './fake'
import { createSpeech } from './speech'
import type { ListenStop, SpeechEvent, SpeechSense, SpeechSupport, SpokenName } from './types'
import './part.css'

/** Rainbow names as SPEC 6 has them: common words run together, digits written and never said. */
const RAINBOW: readonly SpokenName[] = [
  { id: 'quietwaffle', display: 'quietwaffle', say: 'quiet waffle', rainbow: true },
  { id: 'grandmaster', display: 'grandmaster_click44', say: 'grandmaster click', rainbow: true },
  { id: 'pickle', display: 'PickleBaron', say: 'pickle baron', rainbow: true },
]

/** The pretend player: talk, shout-outs with and without cue words, and lines that hold a name-like word. */
const SCRIPT: readonly FakeLine[] = [
  { at: 600, text: 'okay chat we are live, lets go' },
  { at: 3400, text: 'yo shout out to Glitch Wizard thank you for the sub' },
  { at: 7600, text: 'one more spin on the gacha I need that legendary' },
  { at: 11200, text: 'quiet waffle is in the chat' },
  { at: 14400, text: 'there is a weird shadow on my camera' },
  { at: 17800, text: "what's up Zix Quinn how are you doing" },
  { at: 21600, text: 'headshot, did you see that headshot' },
  { at: 25000, text: 'big love to thick sandwich energy for the raid' },
]

/** The viewer who joins when join-ms says. */
const JOINER: SpokenName = { id: 'moonDad', display: 'MoonDad', say: 'moon dad' }

interface Params {
  fake: FakeOptions | null
  auto: boolean
  audio: string | null
  names: readonly SpokenName[]
  joinMs: number | null
}

function readParams(search: string): Params {
  const q = new URLSearchParams(search)
  const pick = <T extends string>(k: string, allowed: readonly T[], d: T): T => {
    const v = q.get(k) as T | null
    return v && allowed.includes(v) ? v : d
  }
  const browsers = ['available', 'downloadable', 'unavailable', 'no-on-device', 'prefixed-only', 'no-api'] as const
  const browser = pick('fake-browser', browsers, 'available')
  const mic = pick('fake-mic', ['allow', 'deny', 'none'], 'allow')
  const names = pick('names', ['all', 'corpus', 'rainbow'], 'all')
  const sessionMs = Number(q.get('fake-session-ms')) || undefined
  return {
    fake: q.get('fake') === '1' ? { browser, mic, script: SCRIPT, loopMs: 30_000, installMs: 6000, sessionMs } : null,
    auto: q.get('auto') === '1',
    audio: q.get('audio'),
    names: names === 'corpus' ? NAMES : names === 'rainbow' ? RAINBOW : [...RAINBOW, ...NAMES],
    joinMs: q.has('join-ms') ? Number(q.get('join-ms')) || 0 : null,
  }
}

/** Plays a recording into a mono track, as a microphone would deliver it. Returns where its first sample falls. */
async function recordingTrack(url: string): Promise<{ track: MediaStreamTrack; fileStart: number }> {
  const ctx = new AudioContext({ sampleRate: 48000 })
  const buf = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
  const dest = ctx.createMediaStreamDestination()
  dest.channelCount = 1
  const play = ctx.createBufferSource()
  play.buffer = buf
  play.connect(dest)
  const lead = 0.3
  play.start(ctx.currentTime + lead)
  return { track: dest.stream.getAudioTracks()[0], fileStart: performance.now() + lead * 1000 }
}

interface Shout {
  readonly id: string
  readonly heard: string
  readonly final: boolean
  readonly at: number
}

interface View {
  support: SpeechSupport
  listening: { on: true } | { on: false; why: ListenStop | null }
  finals: { text: string; at: number }[]
  interim: string
  shouts: Shout[]
  topic: string | null
  talk: { wordsPerMinute: number; quietMs: number } | null
}

const START: View = {
  support: { kind: 'checking' },
  listening: { on: false, why: null },
  finals: [],
  interim: '',
  shouts: [],
  topic: null,
  talk: null,
}

function reduce(v: View, e: SpeechEvent): View {
  switch (e.type) {
    case 'support':
      return { ...v, support: e.support }
    case 'listening':
      return { ...v, listening: e.on ? { on: true } : { on: false, why: e.why }, interim: e.on ? v.interim : '' }
    case 'caption':
      return e.final ? { ...v, finals: [...v.finals, { text: e.text, at: e.at }].slice(-8) } : { ...v, interim: e.text }
    case 'shoutout':
      return { ...v, shouts: [{ id: e.id, heard: e.heard, final: e.final, at: e.at }, ...v.shouts].slice(0, 10) }
    case 'topic':
      return { ...v, topic: e.topic }
    case 'talk':
      return { ...v, talk: { wordsPerMinute: e.wordsPerMinute, quietMs: e.quietMs } }
  }
}

declare global {
  interface Window {
    speechPart?: {
      sense: SpeechSense
      events: SpeechEvent[]
      fileStart: number | null
      setNames: (names: readonly SpokenName[]) => void
    }
  }
}

function useSense(p: Params) {
  const sense = useMemo(() => (p.fake ? createFakeSpeech(p.fake) : createSpeech()), [p])
  const [view, dispatch] = useReducer(reduce, START)
  const [names, setNames] = useState(p.names)
  useEffect(() => sense.setNames(names), [sense, names])
  useEffect(() => {
    const log: SpeechEvent[] = []
    window.speechPart = { sense, events: log, fileStart: null, setNames }
    let join: ReturnType<typeof setTimeout> | undefined
    const off = sense.subscribe((e) => {
      log.push(e)
      dispatch(e)
      if (e.type === 'listening' && e.on && p.joinMs !== null && join === undefined)
        join = setTimeout(() => setNames((prev) => [...prev.filter((n) => n.id !== JOINER.id), JOINER]), p.joinMs)
    })
    dispatch({ type: 'support', support: sense.support() })
    void sense.check()
    return () => {
      clearTimeout(join)
      off()
      sense.stop()
    }
  }, [sense])

  const start = async () => {
    if (!p.audio) return void sense.start()
    try {
      const { track, fileStart } = await recordingTrack(p.audio)
      if (window.speechPart) window.speechPart.fileStart = fileStart
      void sense.start(track)
    } catch (err) {
      console.error('the bench recording would not play', err)
    }
  }
  return { sense, view, names, start }
}

const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(performance.now()), 250)
    return () => clearInterval(id)
  }, [active])
  return now
}

const SUPPORT_LABEL: Record<SpeechSupport['kind'], string> = {
  checking: 'Checking',
  ready: 'Ready on this device',
  downloadable: 'Download needed',
  downloading: 'Downloading',
  unsupported: 'Not available here',
}

function SupportCard({ support, onInstall }: { support: SpeechSupport; onInstall: () => void }) {
  const now = useNow(support.kind === 'downloading')
  return (
    <section className="sp-card" aria-labelledby="sp-support">
      <h2 id="sp-support">On-device recognition</h2>
      <p className={`sp-state sp-state-${support.kind}`} data-support={support.kind}>
        <i aria-hidden /> {SUPPORT_LABEL[support.kind]}
      </p>
      <p className="sp-say">{supportText(support)}</p>
      {support.kind === 'downloadable' && (
        <button className="sp-btn" onClick={onInstall} data-act="install">
          Turn on <span className="sp-dim">up to {Math.round(support.bytes / 1e6)} MB</span>
        </button>
      )}
      {support.kind === 'downloading' && (
        <div className="sp-progress" role="progressbar" aria-label="Downloading the speech model" aria-busy>
          <div className="sp-bar">
            <i />
          </div>
          <span className="sp-mono">{clock(now - support.since)} so far</span>
        </div>
      )}
    </section>
  )
}

interface ListenProps {
  view: View
  mode: string
  onStart: () => void
  onStop: () => void
}

function ListenCard({ view, mode, onStart, onStop }: ListenProps) {
  const l = view.listening
  const canStart = view.support.kind === 'ready'
  return (
    <section className="sp-card" aria-labelledby="sp-listen">
      <h2 id="sp-listen">Microphone</h2>
      <p className="sp-notice" data-cell="privacy">
        {PRIVACY_NOTICE}
      </p>
      <div className="sp-row">
        {l.on ? (
          <button className="sp-btn sp-btn-stop" onClick={onStop} data-act="stop">
            Stop listening
          </button>
        ) : (
          <button className="sp-btn sp-btn-go" onClick={onStart} disabled={!canStart} data-act="start">
            Start listening
          </button>
        )}
        <span className={`sp-live ${l.on ? 'on' : ''}`} data-listening={l.on ? 'on' : 'off'}>
          <i aria-hidden /> {l.on ? 'Listening' : 'Off'}
        </span>
      </div>
      <p className="sp-say">{l.on ? `Hearing ${mode}.` : l.why ? stopText(l.why) : 'Nothing is open yet.'}</p>
    </section>
  )
}

function TalkCard({ view }: { view: View }) {
  const t = view.talk
  return (
    <section className="sp-card" aria-labelledby="sp-talk">
      <h2 id="sp-talk">Talk</h2>
      <dl className="sp-stats">
        <dt>Topic</dt>
        <dd data-cell="topic">
          {view.topic ? <span className="sp-topic">{view.topic}</span> : <span className="sp-dim">none clear</span>}
        </dd>
        <dt>Words a minute</dt>
        <dd className="sp-mono">{t ? t.wordsPerMinute : '–'}</dd>
        <dt>Quiet for</dt>
        <dd className="sp-mono">{t ? `${(t.quietMs / 1000).toFixed(0)} s` : '–'}</dd>
      </dl>
    </section>
  )
}

function Captions({ view }: { view: View }) {
  return (
    <section className="sp-panel sp-captions" aria-labelledby="sp-cap">
      <h2 id="sp-cap">Live captions</h2>
      <div className="sp-lines" aria-live="polite">
        {view.finals.length === 0 && !view.interim && <p className="sp-empty">Say something once listening is on.</p>}
        {view.finals.map((f, i) => (
          <p key={`${f.at}-${i}`} className="sp-final">
            {f.text}
          </p>
        ))}
        {view.interim && <p className="sp-interim">{view.interim}</p>}
      </div>
    </section>
  )
}

function Viewers({ names, view, now }: { names: readonly SpokenName[]; view: View; now: number }) {
  return (
    <section className="sp-panel" aria-labelledby="sp-names">
      <h2 id="sp-names">In chat</h2>
      <ul className="sp-names">
        {names.map((n) => {
          const lit = view.shouts.some((s) => s.id === n.id && now - s.at < 2500)
          return (
            <li key={n.id} className={`${n.rainbow ? 'sp-rainbow' : ''} ${lit ? 'lit' : ''}`} data-name={n.id}>
              <b>{n.display}</b>
              <span>{n.say.toLowerCase()}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Shouts({ names, view }: { names: readonly SpokenName[]; view: View }) {
  const display = (id: string) => names.find((n) => n.id === id)?.display ?? id
  return (
    <section className="sp-panel" aria-labelledby="sp-shouts">
      <h2 id="sp-shouts">Shout-outs</h2>
      {view.shouts.length === 0 ? (
        <p className="sp-empty">None yet. Try “shout out to” and a name from the list.</p>
      ) : (
        <ol className="sp-shouts">
          {view.shouts.map((s) => (
            <li key={`${s.id}-${s.at}`}>
              <b>{display(s.id)}</b>
              <span>heard “{s.heard}”</span>
              <em>{s.final ? 'settled' : 'interim'}</em>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default function SpeechPart() {
  const params = useMemo(() => readParams(location.search), [])
  const { sense, view, names, start } = useSense(params)
  const now = useNow(view.shouts.length > 0)
  const mode = params.fake
    ? 'the pretend player (fake=1)'
    : params.audio
      ? 'the bench recording'
      : 'your microphone, on this device'

  useEffect(() => {
    if (params.auto && view.support.kind === 'ready' && !view.listening.on && view.listening.why === null) void start()
    // Once, the first time recognition is ready; a stop stays a stop.
  }, [view.support.kind])

  return (
    <main className="sp">
      <header className="sp-head">
        <h1>Speech</h1>
        <p>Shout-outs and the topic of your talk, heard by the browser’s own recognizer on this device.</p>
        {params.fake && <span className="sp-tag">pretend browser</span>}
      </header>
      <div className="sp-grid">
        <div className="sp-col">
          <SupportCard support={view.support} onInstall={() => void sense.install()} />
          <ListenCard view={view} mode={mode} onStart={() => void start()} onStop={() => sense.stop()} />
          <TalkCard view={view} />
        </div>
        <div className="sp-col">
          <Captions view={view} />
          <Viewers names={names} view={view} now={now} />
        </div>
        <Shouts names={names} view={view} />
      </div>
    </main>
  )
}
