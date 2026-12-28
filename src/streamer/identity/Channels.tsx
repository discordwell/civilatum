// The directory belongs to the login. None of its streams touches the sim, the camera or the microphone.
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { graphemes } from '../../../nickname-server/rules.mjs'
import { CHANNELS, CHANNEL_TEXT, YOURS } from '../content/login'
import type { PoseInput } from '../senses/avatar/types'
import { character } from '../senses/vtuber/cast'
import { Vtuber } from '../senses/vtuber/Vtuber'
import { useGrid } from '../ui/desk/grid'
import { fmtInt, fmtMoney } from '../ui/format'
import { Icon } from '../ui/icons'
import { DEFAULT_CHANNEL, fillChannel, localChannel } from './channel'
import { Slots, Studio, Terminal } from './ChannelArt'
import './channels.css'

const Preview = memo(Vtuber)
const TALK = { talk: 0.85 }
const YELL = { talk: 1, yell: true }
const FROZEN: PoseInput = {
  eyes: { openScreenLeft: 0.12, openScreenRight: 0.6, lookX: 0.4, lookY: 0.8 },
  mouth: { open: 0.75, smile: 0, frown: 0.2, shiftX: 0.8 },
  brows: { raiseScreenLeft: 0, raiseScreenRight: 0.8, furrow: 0 },
  head: { yaw: -14, pitch: 6, roll: -9 },
}

// One turn at a time, in fifths of a second. Leave the last turn a little longer for the getaway.
const START = { gary: 0, bigTony: 10, lagsalot: 19, chum: 28, slots: 38, code: 46 }
const LOOP = 60

type Feed = keyof typeof CHANNELS

function Live({ id, on, viewers, children }: {
  id: Feed
  on?: boolean
  viewers?: number
  children: ReactNode
}) {
  const info = CHANNELS[id]
  return (
    <div className="lg-feed" data-on={on || undefined}>
      <div className={`lg-video lg-${id}`}>
        {children}
        <span className="lg-status">LIVE</span>
        <span className="lg-count"><Icon name="eye" /> {fmtInt(viewers ?? info.viewers)}</span>
      </div>
      <div className="lg-caption">
        <strong>{info.title}</strong>
        <div>
          {'name' in info ? info.name : character(id).name}
          <svg width="15" height="15" viewBox="0 0 16 16">
            <path fill="#b589ff" d="M8 0l2 1.7 2.7-.2.7 2.6 2.2 1.5-.9 2.5.9 2.4-2.2 1.5-.7 2.6-2.7-.2L8 16
              l-2-1.6-2.7.2-.7-2.6-2.2-1.5.9-2.4-.9-2.5 2.2-1.5.7-2.6 2.7.2Z" />
            <path d="M4.5 8L7 10.5l4.7-5" fill="none" stroke="#211439" strokeWidth="2" />
          </svg>
        </div>
      </div>
    </div>
  )
}

// Each speaker has a little face so even a two-word chat reads as a conversation.
const HUES = ['#68ebff', '#fb9dde', '#ffe37f', '#b398ff', '#80ffc6']
export function Lines({ lines, start }: { lines: readonly string[]; start: number }) {
  return (
    <div className="lg-lines">
      {lines.map((text, i) => {
        const id = start + i
        return (
          <div key={id}>
            <svg viewBox="0 0 16 16" fill={HUES[id % HUES.length]}>
              <path d={id % 2 ? 'M1 1L6 4H10L15 1V11L12 14H4L1 11Z' : 'M3 2H13V4H15V12H13V14H3V12H1V4H3Z'} />
              <path fill="#190e31" d="M4 6H6V9H4ZM10 6H12V9H10ZM6 10H10V11.5H6Z" />
            </svg>
            <span>{text}</span>
          </div>
        )
      })}
    </div>
  )
}

/** A fixed frame right down to the tips of his leaves. Just the pupils dart to the message and back. */
function Gary({ beat }: { beat: number }) {
  const boss = beat >= START.gary && beat < START.bigTony
  const caught = boss && beat < 7
  const left = beat >= 7 && beat < 34
  const look = beat < 1 ? 0 : beat < 4 ? -1 : beat < 5 ? 0.85 : -0.6
  const pose: PoseInput = {
    eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: look, lookY: -0.65 },
    brows: { raiseScreenLeft: 0.7, raiseScreenRight: 0.7 },
    mouth: { open: 0.05, smile: 0.1, frown: 0.5 },
    head: { yaw: 6, pitch: 4, roll: 0 },
  }
  return (
    <Live id="gary" on={boss} viewers={left ? 2 : undefined}>
      <Preview who="gary" previewAt={0} at={caught ? 1.5 : undefined} pose={caught ? pose : undefined}
        mood={caught ? 'neutral' : left && beat < 12 ? 'happy' : 'bored'} />
      {caught && <div className="lg-mail"><b>{CHANNEL_TEXT.boss.from}</b> {CHANNEL_TEXT.boss.text}</div>}
    </Live>
  )
}

function Tony({ beat }: { beat: number }) {
  const teaching = beat >= START.bigTony && beat < START.lagsalot
  return (
    <Live id="bigTony" on={teaching}>
      <Preview who="bigTony" previewAt={3} mood="happy" voice={teaching ? TALK : undefined} />
      {teaching && (
        <div className="lg-board">
          <div><b>Step 1</b> {CHANNEL_TEXT.taxes[0]}</div>
          {beat >= START.bigTony + 3 && <div><b>Step 2</b> {CHANNEL_TEXT.taxes[1]}</div>}
        </div>
      )}
    </Live>
  )
}

function Lagsalot({ beat }: { beat: number }) {
  const froze = beat >= START.lagsalot && beat < START.chum
  const yell = beat >= START.lagsalot - 5 && beat < START.lagsalot
  return (
    <Live id="lagsalot" on={froze}>
      <Preview who="lagsalot" previewAt={1} mood={froze ? 'neutral' : 'frustrated'} voice={yell ? YELL : undefined}
        at={froze ? 3 : undefined} pose={froze ? FROZEN : undefined} />
      {froze && (
        <div className="lg-install">
          <i /> {CHANNEL_TEXT.install.what} <b>{CHANNEL_TEXT.install.left}</b>
        </div>
      )}
    </Live>
  )
}

function Chum({ beat, lap }: { beat: number; lap: number }) {
  const on = beat >= START.chum && beat < START.slots
  const n = Math.floor((beat - START.chum) / 2)
  const lines = CHANNEL_TEXT.shark
  const end = Math.min(n + 1, 4) + (lap % 2) * 2
  const start = Math.max(0, end - 4)
  return (
    <Live id="chum" on={on}>
      <Preview who="chum" previewAt={5} mood={on && n >= 3 ? 'frustrated' : 'neutral'} voice={TALK} />
      {on && <Lines lines={lines.slice(start, end)} start={start} />}
    </Live>
  )
}

function Jackpot({ tick, quiet }: { tick: number; quiet: boolean }) {
  const lap = Math.max(0, Math.floor(tick / LOOP))
  const at = tick % LOOP - START.slots
  const won = !quiet && at >= 0 && tick % LOOP < START.code
  const total = 41208 + lap * 220 + Math.min(220, Math.max(0, at) * 40)
  const { asleep } = CHANNEL_TEXT
  const first = (lap * 2) % asleep.length
  return (
    <Live id="slots" on={won}>
      <Slots pull={at >= -4 && at < 0} />
      <b className="lg-total">+{fmtMoney(total)}</b>
      {won && <Lines lines={asleep.slice(first, first + (at < 3 ? 1 : 2))} start={first} />}
    </Live>
  )
}

function Build({ beat }: { beat: number }) {
  const at = beat - START.code
  const step = at < -7 ? 0 : at < 6 ? 1 : 2
  const done = step === 0 || (step === 1 ? at >= 0 : at >= 8)
  return (
    <Live id="code" on={at >= 0}>
      <Terminal step={step} done={done} />
    </Live>
  )
}

const Telly = memo(function Telly() {
  const [sec, setSeconds] = useState(0)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (!document.hidden && !reduced.matches) setSeconds((n) => n + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])
  const elapsed = (22364 + sec) % 36000
  const clock = [elapsed / 3600, (elapsed / 60) % 60, elapsed % 60]
    .map((x) => String(Math.floor(x)).padStart(2, '0')).join(':')
  return (
    <Live id="telly">
      <Preview who="telly" mood={sec % 12 < 5 ? 'happy' : sec % 12 < 9 ? 'neutral' : 'bored'} previewAt={0} />
      <div className="lg-play">
        {clock} / 10:00:00
        <i style={{ width: `${elapsed / 360}%` }} />
      </div>
    </Live>
  )
})

/** Typing interrupts the show. Come back on a full turn, even if they stopped halfway through a joke. */
const Broadcasts = memo(function Broadcasts({ quiet }: { quiet: boolean }) {
  const [tick, setTick] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : -5,
  )
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (quiet) {
      if (reduced.matches) return
      setTick((n) => {
        const beat = n % LOOP
        const next = Object.values(START).find((at) => at > beat) ?? LOOP
        return n - beat + next
      })
      return
    }
    const timer = window.setInterval(() => {
      if (!document.hidden && !reduced.matches) setTick((n) => n + 1)
    }, 200)
    return () => window.clearInterval(timer)
  }, [quiet])
  const beat = quiet ? -1 : tick % LOOP
  const lap = Math.max(0, Math.floor(tick / LOOP))
  return (
    <>
      <Gary beat={beat} />
      <Lagsalot beat={beat} />
      <Chum beat={beat} lap={lap} />
      <Jackpot tick={tick} quiet={quiet} />
      <Tony beat={beat} />
      <Build beat={beat} />
      <Telly />
    </>
  )
})

/** A few viewers already like the name. Reuse six hearts even if someone types very fast. */
function Reactions({ name }: { name: string }) {
  const hearts = useRef<HTMLDivElement>(null)
  const last = useRef(name)
  const next = useRef(0)
  useEffect(() => {
    const changed = last.current !== name
    last.current = name
    if (!changed || !name || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const i = next.current++ % 6
    const heart = hearts.current!.children[i]!
    const drift = [12, -7, 5, -15, 20, -2][i]
    heart.animate([
      { transform: 'scale(.25)', opacity: 0 },
      { transform: `translate(${drift / 2}px, -1.4em) scale(1.1)`, opacity: 1, offset: .18 },
      { transform: `translate(${drift}px, -3em) rotate(${drift}deg)`, opacity: 1, offset: .5 },
      { transform: `translate(0, -6em) scale(.7)`, opacity: 0 },
    ], 680)
  }, [name])
  return (
    <div className="lg-hearts" ref={hearts}>
      {['#63ffeb', '#ffa4ef', '#ffe883', '#dfc7ff', '#59fff4', '#ff8cd5'].map((fill) => (
        <svg key={fill} viewBox="0 0 24 24">
          <path d="M12 21L3 12C-2 5 7-1 12 6C17-1 26 5 21 12Z" stroke="#231334" strokeWidth="2" fill={fill} />
        </svg>
      ))}
    </div>
  )
}

type Reply = 'typing' | 'cleared'

/** A saved name is already in the field when the page opens. Only an edit gets a reaction. */
function useReply(typed: string) {
  const [reply, setReply] = useState<Reply | null>(null)
  const before = useRef(typed)
  useEffect(() => {
    if (typed === before.current) return
    before.current = typed
    setReply(typed ? 'typing' : 'cleared')
    const timer = window.setTimeout(() => setReply(null), 2800)
    return () => window.clearTimeout(timer)
  }, [typed])
  return reply
}

function Audience({ reply, name }: { reply: Reply | null; name: string | null }) {
  const [idle, setIdle] = useState(0)
  const [next, setNext] = useState(0)
  useEffect(() => {
    setNext(0)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (document.hidden || reduced.matches) return
      if (reply) setNext((n) => n + 1)
      else setIdle((n) => n + 1)
    }, reply ? 1700 : 2600)
    return () => window.clearInterval(timer)
  }, [reply])
  const pool = YOURS[reply ?? 'idle']
  const chat = name ? pool : pool.filter((line) => !line.includes('{ch}'))
  const start = !reply ? idle : reply === 'cleared' ? Math.min(1, next) : next * 2
  const channel = name && localChannel(name)
  const lines = [start, start + 1].map((i) => {
    const line = chat[i % chat.length]!
    return channel ? fillChannel(line, channel) : line
  })
  return <Lines key={reply} lines={lines} start={start} />
}

/** Leave two lines for the whole name, even for 25 emoji. Chat only repeats it if it fits on one. */
function useHandle(name: string) {
  const label = useRef<HTMLElement>(null)
  const grid = useGrid()
  const [wraps, setWraps] = useState(false)
  useLayoutEffect(() => {
    const el = label.current!
    const fit = () => {
      el.classList.remove('long')
      el.style.fontSize = ''
      const lines = () => Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight))
      const rows = lines()
      setWraps(rows > 1)
      if (rows <= 2) return
      el.classList.add('long')
      for (const size of ['5.3cqw', '4.5cqw']) {
        if (lines() <= 2) break
        el.style.fontSize = size
      }
    }
    fit()
    document.fonts.addEventListener('loadingdone', fit)
    return () => document.fonts.removeEventListener('loadingdone', fit)
  }, [grid, name])
  return { label, wraps }
}

export function Channels({ name, typed }: { name: string; typed: string }) {
  const reply = useReply(typed)
  const handle = name || DEFAULT_CHANNEL
  const { label, wraps } = useHandle(handle)
  const waiting = 40000 + 31 * graphemes(typed).length
  return (
    <div className="lg-directory" aria-hidden>
      <div className="lg-browse">
        <h2><em>Live channels</em> we think you’ll like</h2>
        <span>Sort by <b>Recommended ⌄</b></span>
      </div>
      <div className="lg-page">
        <Broadcasts quiet={!!reply} />
        <div className={`lg-feed lg-mine${name ? ' named' : ''}`} data-reply={reply}>
          <div className="lg-video">
            <Studio />
            <span className="lg-note">{YOURS.note}</span>
            <Reactions name={name} />
            <span className="lg-status">{YOURS.offline}</span>
            <Audience name={wraps ? null : handle} reply={reply} />
          </div>
          <div className="lg-caption">
            <strong>
              <bdi ref={label}>{handle}</bdi>
              <b>YOU</b>
            </strong>
            <div><Icon name="eye" /> {YOURS.waiting.replace('{n}', fmtInt(waiting))}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
