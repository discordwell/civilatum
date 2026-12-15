// The names bench page (`?game=streamer&only=ui-senses-bench`): Chrome's on-device recognizer hears recorded lines
// while one rainbow name shows in a live game's chat, and the game's own path takes what it hears: each caption
// becomes stream/heard through the bridge's mapping, and the sim's chat matcher shouts the name out or does not.
// names.ts drives it: `window.namesBench.show(viewerId)` puts a viewer on screen (and in the recognizer's phrase
// list, as the bridge does), `play(url)` plays a recording into the recognizer's track. Nothing leaves the page:
// the recognizer runs with processLocally, as the game's does.
import { useEffect, useState } from 'react'
import { RAINBOW_VIEWERS } from '../../../content/chat'
import { createSpeech, browserEnv } from '../../../senses/speech'
import type { SpeechEvent, SpeechSense, SpeechSupport } from '../../../senses/speech/types'
import { createGame, dispatch, drainOutbox } from '../../../sim/core'
import type { GameState } from '../../../sim/types'
import { Root } from '../../Root'
import { heardAction, namesOnScreen } from '../map'

interface Logged {
  at: number
  kind: 'caption' | 'shoutout' | 'show' | 'play' | 'listening'
  text: string
  final?: boolean
}

interface NamesBench {
  support: () => SpeechSupport
  install: () => Promise<SpeechSupport>
  start: () => Promise<boolean>
  show: (viewer: string | null) => void
  play: (url: string) => Promise<number>
  log: Logged[]
}

declare global {
  interface Window {
    namesBench?: NamesBench
  }
}

/** A live game with one rainbow viewer that never leaves on its own: the bench decides when names change. */
function benchGame(): GameState {
  const s = createGame(11)
  dispatch(s, { type: 'stream/senses', mic: 'speech', camera: false })
  dispatch(s, { type: 'clock/goLive' })
  s.chat.nextRainbow = 1e9
  drainOutbox(s)
  return s
}

export default function NamesBenchPart() {
  const [, redraw] = useState(0)
  const [shown, setShown] = useState<string | null>(null)
  const [lines, setLines] = useState<Logged[]>([])
  useEffect(() => {
    const s = benchGame()
    const sense: SpeechSense = createSpeech(browserEnv())
    const log: Logged[] = []
    const add = (l: Logged): void => {
      log.push(l)
      setLines(log.slice(-14))
    }
    const ctx = new AudioContext({ sampleRate: 48000 })
    const dest = ctx.createMediaStreamDestination()
    dest.channelCount = 1
    sense.subscribe((e: SpeechEvent) => {
      if (e.type === 'support') redraw((n) => n + 1)
      if (e.type === 'listening') add({ at: e.at, kind: 'listening', text: e.on ? 'on' : e.why })
      if (e.type !== 'caption') return
      add({ at: e.at, kind: 'caption', text: e.text, final: e.final })
      const a = heardAction(e.text, e.final)
      if (!a) return
      dispatch(s, a)
      for (const ev of drainOutbox(s))
        if (ev.type === 'chat/shoutout') add({ at: performance.now(), kind: 'shoutout', text: ev.name })
    })
    window.namesBench = {
      support: () => sense.support(),
      install: () => sense.install(),
      start: () => sense.start(dest.stream.getAudioTracks()[0]),
      show(viewer) {
        const v = RAINBOW_VIEWERS.find((x) => x.id === viewer)
        s.chat.rainbow = v
          ? { id: 9000 + RAINBOW_VIEWERS.indexOf(v), viewer: v.id, name: v.name, say: v.say, text: '', at: 0, until: 1e9, talk: 0 }
          : null
        sense.setNames(namesOnScreen(s))
        setShown(v?.name ?? null)
        add({ at: performance.now(), kind: 'show', text: v?.name ?? '' })
      },
      async play(url) {
        const buf = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
        const src = ctx.createBufferSource()
        src.buffer = buf
        src.connect(dest)
        const at = performance.now()
        add({ at, kind: 'play', text: url })
        src.start()
        return buf.duration
      },
      log,
    }
    redraw((n) => n + 1)
    return () => sense.stop()
  }, [])
  const support = window.namesBench?.support().kind ?? 'checking'
  return (
    <Root>
      <div className="sm-screen" style={{ padding: 40, display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>Names bench</h1>
        <p data-support={support}>On-device speech: {support}</p>
        <button
          className="sm-btn"
          style={{ width: 240 }}
          data-act="install"
          onClick={() => void window.namesBench?.install().then(() => redraw((n) => n + 1))}
        >
          Install the speech model
        </button>
        <p>
          On screen: <b data-shown={shown ?? ''}>{shown ?? 'nobody'}</b>
        </p>
        <ol style={{ display: 'flex', flexDirection: 'column', gap: 4, fontFamily: 'var(--sm-mono)', fontSize: 12 }}>
          {lines.map((l, i) => (
            <li key={i} style={{ color: l.kind === 'shoutout' ? 'var(--sm-good)' : 'var(--sm-text-2)' }}>
              {l.kind} {l.final ? '(final)' : ''} {l.text}
            </li>
          ))}
        </ol>
      </div>
    </Root>
  )
}
