// The chat window (look.md section 9; stream.md section 7): the stream title pinned at the top, the feed scrolling up
// from the bottom at whatever speed chat types, and under it the tray of what waits on the streamer: asks with their
// clocks and the rainbow name to shout out. The Say row under it all is the shell's (desk/SayRow.tsx). Everything here
// is drawn from the sim's chat slice; every control is an action, so a script can do what a player does.
import { useEffect, useRef, useState } from 'react'
import type { AskOutcome, ShoutOutcome } from '../../../content/chat'
import { CHAT } from '../../../sim/systems/chat'
import type { Ask, ChatLine, Rainbow, Want } from '../../../sim/systems/chat/types'
import type { GameEvent, GameState } from '../../../sim/types'
import type { KeyPress } from '../../keys'
import { usePaneKeys } from '../../keys'
import { prefillSay, shoutLine } from '../../say'
import { act, getState, onEvents, useGame } from '../../store'
import type { BodyProps } from '../types'
import { HUES, Line, Words } from './Line'
import './chat.css'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

/** Lines kept on screen: more than the tallest chat shows, so the top is always cut, never empty. */
const SHOWN = 48

/**
 * The shout-out by keys (and the button): aim at the rainbow name, fill the Say box with a line to it, and give chat
 * the keys, so mashing the line and Enter says it to them (stream.md section 7).
 */
export function startShoutOut(): void {
  const s = getState()
  const r = s.chat.rainbow
  if (!r || s.clock.phase !== 'live' || s.clock.paused) return
  act({ type: 'chat/select', id: r.id })
  prefillSay(shoutLine(r.name), r.name)
  if (s.desk.focus !== 'chat') act({ type: 'desk/focus', pane: 'chat' })
}

/** Alt+S shouts out from any window, like the face keys: chat is where the name is, not where the hands are. */
function useShoutKey(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyS') return
      e.preventDefault()
      if (!e.repeat) startShoutOut()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** Chat's own keys while it has focus: 1, 2, 3 say a reply to the ask in front; Up and Down pick another. */
function chatKey(k: KeyPress): boolean {
  if (k.repeat) return false
  const digit = /^(?:Digit|Numpad)([1-3])$/.exec(k.code)?.[1]
  if (digit) {
    if (getState().chat.asks.length === 0) return false
    act({ type: 'chat/reply', option: Number(digit) - 1 })
    return true
  }
  if (k.code === 'ArrowUp' || k.code === 'ArrowDown') {
    act({ type: 'chat/cycle', dir: k.code === 'ArrowUp' ? -1 : 1 })
    return true
  }
  return false
}

/** How an ask or a shout-out closed, shown for a moment where its card was. */
interface Outcome {
  id: number
  text: string
  good: boolean
}

const ASK_END: Record<AskOutcome, string> = {
  answered: 'Answered',
  demandMet: 'Done',
  talkedOut: 'Talked out of it',
  misread: 'Misread',
  missed: 'Missed',
}
const SHOUT_DREW: Record<ShoutOutcome, string> = {
  giftSubs: 'gift subs',
  donation: 'a donation',
  raid: 'a raid',
  hypeTrain: 'a hype train',
  copypasta: 'a copypasta',
}

function outcomeOf(ev: GameEvent): Outcome | null {
  switch (ev.type) {
    case 'chat/askClosed': {
      const pts = `${ev.points >= 0 ? '+' : '−'}${Math.abs(ev.points).toFixed(1)}`
      const what = ASK_END[ev.end]
      return { id: ev.id, text: `${what} ${pts}`, good: ev.points >= 0 }
    }
    case 'chat/shoutout': {
      return { id: ev.id, text: `Shouted out ${ev.name}: ${SHOUT_DREW[ev.outcome]}`, good: true }
    }
    case 'chat/rainbowLeft':
      return { id: ev.id, text: `${ev.name} left`, good: false }
    default:
      return null
  }
}

function useOutcomes(): Outcome[] {
  const [list, setList] = useState<Outcome[]>([])
  useEffect(
    () =>
      onEvents((ev) => {
        const o = outcomeOf(ev)
        if (!o) return
        setList((xs) => [...xs, o].slice(-3))
        window.setTimeout(() => setList((xs) => xs.filter((x) => x !== o)), 1800)
      }),
    [],
  )
  return list
}

/** A clock that empties as an ask or a name runs out of time. */
function Ring({ left, rainbow }: { left: number; rainbow?: boolean }) {
  return (
    <span
      className={`sm-ring${rainbow ? ' rb' : ''}${left < 0.3 ? ' low' : ''}`}
      style={{ ['--left' as string]: Math.max(0, left).toFixed(3) }}
    />
  )
}

/** Talking at a card (pointed at or selected) fills this bar; full, it is answered or shouted out. */
function TalkBar({ done }: { done: number }) {
  if (done <= 0) return null
  return <i className="sm-talkbar" style={{ ['--done' as string]: Math.min(1, done).toFixed(3) }} />
}

const WANTS: Record<Want, { label: string; key?: string }> = {
  gacha: { label: 'Gacha Gamblor on stream', key: `${ALT}2` },
  overlock: { label: 'Overlock on stream', key: `${ALT}3` },
  roblox: { label: 'the game on stream', key: `${ALT}8` },
  terminal: { label: 'the code on stream', key: `${ALT}↵` },
  cam: { label: 'your face filling the stream', key: `${ALT}0` },
  bet: { label: 'a bigger bet' },
  anything: { label: 'anything on stream', key: `${ALT}2` },
}

const KIND: Record<Ask['kind'], string> = { question: 'asks', demand: 'wants', guest: 'guest' }

function AskCard({ ask, now, front, selected }: { ask: Ask; now: number; front: boolean; selected: boolean }) {
  const want = ask.wants ? WANTS[ask.wants] : null
  return (
    <div
      className={`sm-ask${front ? ' front' : ''}${selected ? ' sel' : ''}`}
      data-kind={ask.kind}
      data-ask={ask.id}
      onPointerEnter={() => act({ type: 'chat/point', id: ask.id })}
      onPointerLeave={() => act({ type: 'chat/point', id: null })}
      onClick={() => act({ type: 'chat/select', id: selected ? null : ask.id })}
    >
      <Ring left={(ask.until - now) / (ask.until - ask.at)} />
      <TalkBar done={ask.talk / CHAT.answerTalkSec} />
      <div className="sm-ask-main">
        <div className="sm-ask-head">
          <b style={{ color: HUES[ask.hue % HUES.length] }}>{ask.from}</b>
          <span className={`sm-ask-kind ${ask.kind}`}>{KIND[ask.kind]}</span>
        </div>
        {/* Clamped to two lines on purpose (data-nofit): the whole ask is in the feed once it closes. */}
        <div className="sm-ask-text" data-nofit>
          <Words text={ask.text} />
        </div>
        {want && (
          <div className="sm-ask-want">
            Wants {want.label}
            {want.key && <kbd className="sm-key game">{want.key}</kbd>}
          </div>
        )}
        {front && (
          <ol className="sm-ask-replies">
            {ask.replies.map((r, i) => (
              <li
                key={i}
                onClick={(e) => {
                  e.stopPropagation()
                  act({ type: 'chat/reply', id: ask.id, option: i })
                }}
              >
                <kbd className="sm-key">{i + 1}</kbd>
                <span data-nofit>{r}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

function RainbowCard({ r, now, s }: { r: Rainbow; now: number; s: GameState }) {
  const mic = s.senses.config.mic
  const hint =
    mic === 'speech' ? `or say “${r.say}”` : mic === 'level' ? 'or point here and talk' : 'then mash it, ↵'
  return (
    <div
      className={`sm-rainbow${s.chat.selected === r.id ? ' sel' : ''}`}
      data-rainbow={r.id}
      onPointerEnter={() => act({ type: 'chat/point', id: r.id })}
      onPointerLeave={() => act({ type: 'chat/point', id: null })}
    >
      <Ring rainbow left={(r.until - now) / (r.until - r.at)} />
      <TalkBar done={r.talk / CHAT.shoutTalkSec} />
      <div className="sm-ask-main">
        <div className="sm-ask-head">
          <b className="sm-rb">{r.name}</b>
          <span className="sm-ask-kind rainbow">new face</span>
        </div>
        <div className="sm-ask-text" data-nofit>
          <Words text={r.text} />
        </div>
        <div className="sm-rainbow-act">
          <button className="sm-shout" onClick={startShoutOut}>
            Shout out <kbd>{ALT}S</kbd>
          </button>
          <span className="sm-rainbow-hint">{hint}</span>
        </div>
      </div>
    </div>
  )
}

/** The feed holds still while the pointer is over it, as Twitch's does, so a line can be read at 20 a second. */
function useFreeze(log: readonly ChatLine[]) {
  const [frozen, setFrozen] = useState<readonly ChatLine[] | null>(null)
  const logRef = useRef(log)
  logRef.current = log
  return {
    frozen,
    hold: () => setFrozen(logRef.current.slice(-SHOWN)),
    letGo: () => setFrozen(null),
  }
}

export default function ChatBody({ cells }: BodyProps) {
  const s = useGame()
  const c = s.chat
  const now = s.clock.sec
  usePaneKeys('chat', chatKey)
  useShoutKey()
  const outcomes = useOutcomes()
  const { frozen, hold, letGo } = useFreeze(c.log)

  const open = new Set<number>(c.asks.map((a) => a.id))
  if (c.rainbow) open.add(c.rainbow.id)
  const shown = (frozen ?? c.log.slice(-SHOWN)).filter((l) => !open.has(l.id))
  const lastFrozen = frozen?.[frozen.length - 1]?.id ?? 0
  const newer = frozen ? c.log.filter((l) => l.id > lastFrozen).length : 0

  // The ask a reply key answers: the selected one, else the oldest. The tray leaves the feed room: a short window
  // holds one card (the rainbow name while it waits, it is worth the most), a middling one the front ask and the name.
  const front = c.asks.find((a) => a.id === c.selected) ?? c.asks[0]
  const short = cells.h <= 4
  const onlyFront = c.asks.filter((a) => a === front)
  const asks = short ? (c.rainbow ? [] : onlyFront) : cells.h <= 5 ? onlyFront : c.asks
  const hidden = c.asks.length - asks.length

  return (
    <div className={`sm-chat${cells.w <= 2 ? ' narrow' : ''}${short ? ' short' : ''}`} data-chat>
      {c.title && !short && (
        <div className="sm-chat-pin" title={c.title}>
          <svg viewBox="0 0 12 12" aria-hidden>
            <path d="M4 1.5h4l-.6 3.2L9.5 6.6v.9h-3V11L6 11.5 5.5 11V7.5h-3v-.9l2.1-1.9Z" fill="currentColor" />
          </svg>
          <span data-nofit>{c.title}</span>
        </div>
      )}
      <div className="sm-chat-log" data-nofit onPointerEnter={hold} onPointerLeave={letGo}>
        {shown.map((l) => (
          <Line key={l.id} line={l} />
        ))}
        {frozen && (
          <button className="sm-chat-paused" onClick={letGo}>
            Chat paused{newer > 0 ? ` · ${newer > 99 ? '99+' : newer} new` : ''}
          </button>
        )}
      </div>
      {(asks.length > 0 || c.rainbow || outcomes.length > 0) && (
        <div className="sm-chat-tray">
          {outcomes.map((o) => (
            <div key={`o${o.id}`} className={`sm-outcome${o.good ? ' good' : ' bad'}`}>
              {o.good ? '✓' : '✕'} {o.text}
            </div>
          ))}
          {asks.map((a) => (
            <AskCard key={a.id} ask={a} now={now} front={a === front} selected={a.id === c.selected} />
          ))}
          {hidden > 0 && <div className="sm-chat-more">+{hidden} more waiting · ↑↓</div>}
          {c.rainbow && <RainbowCard r={c.rainbow} now={now} s={s} />}
        </div>
      )}
    </div>
  )
}
