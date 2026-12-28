// Chat alone, live, in its column: `?game=streamer&only=ui-windows-chat` (add `&fixture=midRun` or any
// fixture). The control panel holds chat at a speed, brings a rainbow name or an ask now,
// sends money, and measures the page's frames, so 20 lines a second can be watched and timed. The keys work as live:
// 1 2 3 answer, Up and Down pick, Alt+S shouts out, letters go in the Say box, Enter says it.
// Below the live feed are the emote sizes and a sample conversation.
import { Fragment, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { fillChannel } from '../../../identity/channel'
import { useChannel } from '../../../identity/record'
import { CAST } from '../../../senses/vtuber/cast'
import { chatBurst } from '../../../sim/systems/chat'
import { lineRate } from '../../../sim/systems/chat/feed'
import { openMoment } from '../../../sim/systems/audience'
import { earn } from '../../../sim/systems/money'
import type { Mic } from '../../../sim/systems/senses/types'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { act, getState, refresh, startTicker, useGame } from '../../store'
import { ChatColumn } from '../../desk/ChatColumn'
import { setYou, useYou } from '../../senses/you'
import { HUES } from './Line'
import { EMOTE_PICTURES, Emote, isEmoteWord, type EmoteWord } from './emotes'
import '../../desk/desk.css'

function setUp(): void {
  const s = getState()
  if (s.clock.phase === 'offline') act({ type: 'clock/goLive' })
  if (s.clock.phase === 'live') act({ type: 'desk/focus', pane: 'chat' })
  refresh()
}
setUp()

/** Chat's column, as wide as the desk has it here. */
function Column({ tall }: { tall: string }) {
  return (
    <div style={{ position: 'relative', flex: 'none', width: 'var(--chat)', height: tall }} className="sm-live">
      <ChatColumn s={getState()} />
    </div>
  )
}

type Speed = 'natural' | 'slow' | 'busy' | 'flood'
/** Viewers and interest that hold chat at a speed: the feed is about 1 + viewers / 8000 lines a second, by mood. */
const HOLD: Record<Exclude<Speed, 'natural'>, { viewers: number; interest: number; burstEvery: number }> = {
  slow: { viewers: 12_000, interest: 30, burstEvery: 0 },
  busy: { viewers: 70_000, interest: 65, burstEvery: 0 },
  flood: { viewers: 160_000, interest: 92, burstEvery: 1.6 },
}

/** Frame times the page saw over the last two seconds: the longest, and how many missed two frames at 60 Hz. */
function useFrames(): { worst: number; slow: number; fps: number } {
  const [m, setM] = useState({ worst: 0, slow: 0, fps: 0 })
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let times: { at: number; dt: number }[] = []
    let shown = last
    const frame = (now: number): void => {
      times.push({ at: now, dt: now - last })
      last = now
      times = times.filter((t) => now - t.at < 2000)
      if (now - shown > 250) {
        shown = now
        const worst = Math.max(...times.map((t) => t.dt))
        setM({ worst, slow: times.filter((t) => t.dt > 33.4).length, fps: times.length / 2 })
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return m
}

/** Lines chat posted over the last two seconds, a second. */
function useLineRate(): number {
  const s = useGame()
  const seen = useRef<{ at: number; id: number }[]>([])
  const newest = s.chat.log[s.chat.log.length - 1]?.id ?? 0
  const now = performance.now()
  seen.current.push({ at: now, id: newest })
  seen.current = seen.current.filter((x) => now - x.at < 2000)
  const first = seen.current[0]!
  // Ids count every entity the sim makes, not only lines; count lines by the log instead.
  const lines = s.chat.log.filter((l) => l.id > first.id).length
  return first.at === now ? 0 : (lines * 1000) / Math.max(1, now - first.at)
}

/** Give Enter and Space to the focused button before the Say box gets them. */
function Jump({ to, children }: { to: string; children: ReactNode }) {
  return (
    <button
      className="sm-btn sm-emote-jump"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
      }}
      onClick={() => document.getElementById(to)?.scrollIntoView()}
    >
      {children}
    </button>
  )
}

function Panel() {
  const s = useGame()
  const [speed, setSpeed] = useState<Speed>('flood')
  const frames = useFrames()
  const rate = useLineRate()
  useEffect(() => {
    if (speed === 'natural') return
    const hold = HOLD[speed]
    let lastBurst = 0
    const id = window.setInterval(() => {
      const x = getState()
      if (x.clock.phase !== 'live') return
      x.audience.viewers = hold.viewers
      x.audience.interest = hold.interest
      if (hold.burstEvery > 0 && x.clock.sec - lastBurst >= hold.burstEvery) {
        lastBurst = x.clock.sec
        chatBurst(x, (['jackpot', 'hypeTrain', 'multikill', 'bigWin'] as const)[Math.floor(x.clock.sec) % 4]!, 1.4)
      }
    }, 50)
    return () => window.clearInterval(id)
  }, [speed])
  const now = (f: (x: ReturnType<typeof getState>) => void) => () => {
    const x = getState()
    if (x.clock.phase === 'live') f(x)
    refresh()
  }
  const btn = (label: string, onClick: () => void): ReactNode => (
    <button className="sm-btn" style={{ height: 32, fontSize: 13, padding: '0 12px' }} onClick={onClick}>
      {label}
    </button>
  )
  return (
    <aside
      style={{ width: 236, display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--sm-text-2)', fontSize: 13 }}
      data-panel
    >
      <b style={{ color: 'var(--sm-text)', fontSize: 16 }}>Chat, live</b>
      <label>
        Speed{' '}
        <select value={speed} onChange={(e) => setSpeed(e.target.value as Speed)} data-speed>
          <option value="natural">natural</option>
          <option value="slow">slow (bored)</option>
          <option value="busy">busy</option>
          <option value="flood">flood (20+/s)</option>
        </select>
      </label>
      <label>
        Microphone{' '}
        <select
          value={s.senses.config.mic}
          onChange={(e) => act({ type: 'stream/senses', mic: e.target.value as Mic, camera: s.senses.config.camera })}
        >
          <option value="off">off (keys)</option>
          <option value="level">level</option>
          <option value="speech">speech</option>
        </select>
      </label>
      {btn('Rainbow name now', now((x) => {
        if (!x.chat.rainbow) x.chat.nextRainbow = x.clock.sec
      }))}
      {btn('Ask now', now((x) => (x.chat.nextAsk = x.clock.sec)))}
      {btn('Donation $250', now((x) => earn(x, 250, 'donations')))}
      {btn('Jackpot', now((x) => openMoment(x, { kind: 'jackpot', valence: 1, size: 5 })))}
      {btn(s.clock.paused ? 'Resume' : 'Pause', () => act({ type: 'clock/pause', paused: !s.clock.paused }))}
      <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 10px', marginTop: 8 }} data-meter>
        <dt>Lines a second</dt>
        <dd data-lines>{rate.toFixed(1)}</dd>
        <dt>Feed (no bursts)</dt>
        <dd>{s.clock.phase === 'live' ? lineRate(s).toFixed(1) : '-'}</dd>
        <dt>Frames a second</dt>
        <dd data-fps>{frames.fps.toFixed(0)}</dd>
        <dt>Longest frame</dt>
        <dd data-worst>{frames.worst.toFixed(0)} ms</dd>
        <dt>Slow frames (2 s)</dt>
        <dd data-slow>{frames.slow}</dd>
        <dt>Interest</dt>
        <dd>{s.audience.interest.toFixed(0)}</dd>
        <dt>Asks open</dt>
        <dd>{s.chat.asks.length}</dd>
      </dl>
      <Jump to="emotes">
        <span aria-hidden="true"><Emote word="LOL" /> <Emote word="SAJ" /> <Emote word="GAMBA" /></span>
        Chat emotes ↓
      </Jump>
    </aside>
  )
}

// Show the first word for each picture in bold, and all its aliases beside it.
const words = Object.keys(EMOTE_PICTURES).filter(isEmoteWord)
const groups = [...new Set(Object.values(EMOTE_PICTURES))].map((picture) =>
  words.filter((word) => EMOTE_PICTURES[word] === picture),
)
const sizes = [22, 33, 66]

function Samples({ rows }: { rows: EmoteWord[][] }) {
  const channel = useChannel()
  return (
    <div>
      <h3>
        {sizes.map((size) => <span key={size}>{size} px</span>)}
        <span>Words</span>
      </h3>
      {rows.map(([word, ...others]) => (
        <figure key={word}>
          {sizes.map((size) => <Emote key={size} word={word} size={size} />)}
          <figcaption>
            <b>{fillChannel(word, channel)}</b> {others.map((w) => fillChannel(w, channel)).join(' ')}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

const conversation = [
  ['lurker9000', 'waga how was the first spin'],
  ['brokeviewer', 'LOL LO LOL LOL'],
  ['toast_3', 'he lost money in the tutorial LOL'],
  ['fizzypop', 'LMAO OMEGALUL'],
  ['rent_day', 'SAJ SAJ SAJ'],
  ['waffle', 'that was my sub money sadE'],
  ['tokenburner', 'o7'],
  ['parkinglotpro', 'Clueless is he reading the odds'],
  ['pixelchef', 'Bedge Bedge Bedge'],
  ['still_here', 'wake me up when he spins'],
  ['modem', 'ResidentSleeper Bedge'],
  ['frenchfry', 'Wokege I HEARD A COIN'],
  ['rent_day', 'GAMBA GAMBA GAMBA'],
  ['doubleclick', 'MAX BET MONKA'],
  ['crunchymage', 'OOOO MAXWIN OOOO MAXWIN'],
  ['waffle', 'I CAN SUB AGAIN {chemote}L'],
  ['juicebox_jim', 'BAND Clap W BAND'],
]

function MockChat() {
  return (
    <aside className="sm-chat-col sm-emote-chat">
      <h3>In chat</h3>
      {conversation.map(([name, text], i) => {
        const tokens = text.split(' ')
        const size = tokens.every(isEmoteWord) ? '3em' : '1.5em'
        const hue = conversation.findIndex(([from]) => from === name) % HUES.length
        return (
          <div key={i} className="sm-chat-msg">
            <b className="u" style={{ color: HUES[hue] }}>{name}</b>
            <span className="colon">: </span>
            {tokens.map((token, j) => (
              <Fragment key={j}>
                {j > 0 && ' '}
                {isEmoteWord(token) ? <Emote word={token} size={size} /> : token}
              </Fragment>
            ))}
          </div>
        )
      })}
    </aside>
  )
}

function EmoteSheet() {
  const { vtuber } = useYou()
  return (
    <section className="sm-emote-sheet" id="emotes">
      <header>
        <h2>Chat emotes</h2>
        <label>
          <span aria-hidden="true"><Emote word="{chemote}L" size={33} /></span>
          Channel heart
          <select value={vtuber} onChange={(e) => setYou({ vtuber: e.target.value })}>
            {CAST.map(({ name, id }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <Jump to="live-chat">Live chat ↑</Jump>
      </header>
      <div className="sm-emote-sizes">
        <Samples rows={groups.slice(0, 8)} />
        <Samples rows={groups.slice(8)} />
      </div>
      <MockChat />
    </section>
  )
}

export default function ChatPart() {
  // This part has only one pane. Let Tab reach the controls instead of cycling through hidden desk windows.
  useEffect(() => {
    const tab = (e: KeyboardEvent) => {
      if (e.key === 'Tab') e.stopPropagation()
    }
    document.addEventListener('keydown', tab)
    return () => document.removeEventListener('keydown', tab)
  }, [])
  useEffect(() => installKeys(), [])
  useEffect(() => startTicker(), [])
  return (
    <Root>
      <div className="sm-screen sm-chat-part">
        <div id="live-chat">
          <Column tall="92%" />
          <Panel />
        </div>
        <EmoteSheet />
      </div>
    </Root>
  )
}
