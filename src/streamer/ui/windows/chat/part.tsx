// Chat alone, live, at the sizes the desk gives it: `?game=streamer&only=ui-windows-chat` (add `&fixture=midRun` or any
// fixture). Four windows share one stream: the default 3x8, the 2x8 strip of preset 3, preset 4's 4x4 and the
// narrowest the desk allows, 2x3. The panel on the right holds chat at a speed, brings a rainbow name or an ask now,
// sends money, and measures the page's frames, so 20 lines a second can be watched and timed. The keys work as live:
// 1 2 3 answer, Up and Down pick, Alt+S shouts out, letters go in the Say box, Enter says it.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { chatBurst } from '../../../sim/systems/chat'
import { lineRate } from '../../../sim/systems/chat/feed'
import { openMoment } from '../../../sim/systems/audience'
import { earn } from '../../../sim/systems/money'
import type { Mic } from '../../../sim/systems/senses/types'
import { SayRow } from '../../desk/SayRow'
import { Icon } from '../../icons'
import { installKeys } from '../../keys'
import { KeyCap } from '../../KeyCap'
import { Root } from '../../Root'
import { act, getState, refresh, startTicker, useGame } from '../../store'
import ChatBody from './body'
import '../../desk/desk.css'

function setUp(): void {
  const s = getState()
  if (s.clock.phase === 'offline') act({ type: 'clock/goLive' })
  if (s.clock.phase === 'live') act({ type: 'desk/focus', pane: 'chat' })
  refresh()
}
setUp()

/** A chat window at a size in cells, drawn with the desk's own chrome classes. */
function Window({ w, h, focused }: { w: number; h: number; focused: boolean }) {
  return (
    <section
      className={`sm-win${focused ? ' focus' : ''}`}
      style={{ position: 'relative', width: 118 * w - 8, height: 104 * h - 8, flex: 'none' }}
      data-cells={`${w}x${h}`}
    >
      <header className="sm-win-bar">
        <Icon className="sm-win-icon" name="chat" />
        <span className="sm-win-title">
          Chat <small>{`${w}x${h}`}</small>
        </span>
        <KeyCap pane="chat" />
        <span className="sm-win-gap" />
      </header>
      <div className="sm-win-body">
        <ChatBody pane="chat" cells={{ w, h }} onAir={false} focused={focused} />
      </div>
      <SayRow focused={focused} />
    </section>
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
    </aside>
  )
}

export default function ChatPart() {
  useEffect(() => installKeys(), [])
  useEffect(() => startTicker(), [])
  return (
    <Root>
      <div className="sm-screen" style={{ padding: 16, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <Window w={3} h={8} focused />
        <Window w={2} h={8} focused={false} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Window w={4} h={4} focused={false} />
          <Window w={2} h={3} focused={false} />
        </div>
        <Panel />
      </div>
    </Root>
  )
}
