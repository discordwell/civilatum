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
import { keyCap } from '../../KeyCap'
import { act, getState, onEvents, useGame } from '../../store'
import type { BodyProps } from '../types'
import { HUES, Line, Words } from './Line'
import { fillChannel } from '../../../identity/channel'
import { channel } from '../../../identity/record'
import { typedText } from '../../say'
import { shoutOut } from './shout'
import { trayCards, trayStep } from './tray'
import './chat.css'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

/** Lines kept on screen: more than the tallest chat shows, so the top is always cut, never empty. */
const SHOWN = 48

/** The shout-out button (Alt+S is the shell's: ui/keys.ts). */
function startShoutOut(): void {
  for (const a of shoutOut(getState()) ?? []) act(a)
}

/** Chat's own keys while it has focus: 1, 2, 3 say a reply to the ask in front; Up and Down walk the tray. */
export function chatKey(k: KeyPress): boolean {
  if (k.repeat) return false
  const digit = /^(?:Digit|Numpad)([1-3])$/.exec(k.code)?.[1]
  if (digit) {
    // Once a line is begun a digit is part of it.
    if (getState().chat.asks.length === 0 || typedText() !== '') return false
    act({ type: 'chat/reply', option: Number(digit) - 1 })
    return true
  }
  if (k.code === 'ArrowUp' || k.code === 'ArrowDown') {
    const step = trayStep(getState().chat, k.code === 'ArrowUp' ? -1 : 1)
    if (step) act(step)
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
  // (play-first10) A bare "Misread" was read as a mystery: the reply picked misread what was asked (content/chat.ts).
  misread: 'Misread: the reply missed the ask',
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
  deadwatch: { label: 'Deadwatch on stream', key: `${ALT}3` },
  roblox: { label: 'the game on stream', key: `${ALT}8` },
  terminal: { label: 'the code on stream', key: `${ALT}↵` },
  cam: { label: 'your face filling the stream', key: `${ALT}0` },
  bet: { label: 'a bigger bet' },
  anything: { label: 'anything on stream', key: `${ALT}2` },
}

const KIND: Record<Ask['kind'], string> = { question: 'asks', demand: 'wants', guest: 'guest' }

/**
 * An ask's card. `more` counts the asks waiting behind it, off screen: shown under its clock, it costs no height. While
 * chat does not have the keys (`keys`), the front card names the key that gives them, since 1, 2 and 3 answer only
 * then (play-first10: pressed with the terminal's keys, they did nothing and nothing said why).
 */
export function AskCard({
  ask,
  now,
  front,
  selected,
  more,
  keys,
  seed = 0,
}: {
  ask: Ask
  now: number
  front: boolean
  selected: boolean
  more: number
  keys: boolean
  /** The run's seed: with the ask's id (its line's) it calls the channel as its line in the feed does. */
  seed?: number
}) {
  const want = ask.wants ? WANTS[ask.wants] : null
  return (
    <div
      className={`sm-ask${front ? ' front' : ''}${selected ? ' sel' : ''}${more > 0 ? ' stacked' : ''}`}
      data-kind={ask.kind}
      data-ask={ask.id}
      onPointerEnter={() => act({ type: 'chat/point', id: ask.id })}
      onPointerLeave={() => act({ type: 'chat/point', id: null })}
      onClick={() => act({ type: 'chat/select', id: selected ? null : ask.id })}
    >
      <div className="sm-ask-side">
        <Ring left={(ask.until - now) / (ask.until - ask.at)} />
        {more > 0 && (
          <span className="sm-ask-more" title={`${more} more waiting: Up and Down bring one to the front`}>
            +{more}
            <i>↑↓</i>
          </span>
        )}
      </div>
      <TalkBar done={ask.talk / CHAT.answerTalkSec} />
      <div className="sm-ask-main">
        <div className="sm-ask-head">
          <b style={{ color: HUES[ask.hue % HUES.length] }}>{fillChannel(ask.from, channel())}</b>
          <span className={`sm-ask-kind ${ask.kind}`}>{KIND[ask.kind]}</span>
          {front && !keys && (
            <span className="sm-ask-keys" data-ask-keys>
              <kbd className="sm-key">{keyCap('chat')}</kbd> then 1-3
            </span>
          )}
        </div>
        {/* Clamped to two lines on purpose (data-nofit): the whole ask is in the feed once it closes. */}
        <div className="sm-ask-text" data-nofit>
          <Words text={ask.text} at={{ seed, id: ask.id }} />
        </div>
        {want && (
          <div className="sm-ask-want">
            Wants {want.label}
            {want.key && <kbd className="sm-key game">{want.key}</kbd>}
          </div>
        )}
        {front && (
          // Each reply wraps whole, in a narrow chat too (play-first10: cut with "…", the misreading one could not be
          // told from the others).
          // A press on a reply answers it and leaves the keys with the game being played (data-keeps-keys, desk Win).
          <ol className={`sm-ask-replies${keys ? '' : ' off'}`} data-keeps-keys>
            {ask.replies.map((r, i) => (
              // The press answers, not the release (verify-day1-w3h: while chat lacked the keys, the press gave them
              // to it, the replies lost their "off" look and moved in the narrow strip, and a held click's release
              // landed off the reply, so it answered nothing). The click after it only stays off the card.
              <li
                key={i}
                onPointerDown={(e) => {
                  if (e.button !== 0) return
                  e.preventDefault()
                  e.stopPropagation()
                  act({ type: 'chat/reply', id: ask.id, option: i })
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <kbd className="sm-key">{i + 1}</kbd>
                <span>{r}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

/** The rainbow name's card. Slim, it is one strip, the name and its button, and what they wrote stays in the feed. */
function RainbowCard({ r, now, s, slim }: { r: Rainbow; now: number; s: GameState; slim: boolean }) {
  const mic = s.senses.config.mic
  const hint =
    mic === 'speech' ? `or say “${r.say}”` : mic === 'level' ? 'or point here and talk' : 'or type their name'
  const shout = (
    <button className="sm-shout" onClick={startShoutOut}>
      Shout out <kbd>{ALT}S</kbd>
    </button>
  )
  return (
    <div
      className={`sm-rainbow${slim ? ' slim' : ''}${s.chat.selected === r.id ? ' sel' : ''}`}
      data-rainbow={r.id}
      onPointerEnter={() => act({ type: 'chat/point', id: r.id })}
      onPointerLeave={() => act({ type: 'chat/point', id: null })}
    >
      <Ring rainbow left={(r.until - now) / (r.until - r.at)} />
      <TalkBar done={r.talk / CHAT.shoutTalkSec} />
      <div className="sm-ask-main">
        <div className="sm-ask-head">
          <b className="sm-rb">{r.name}</b>
          {slim ? shout : <span className="sm-ask-kind rainbow">new face</span>}
        </div>
        {!slim && (
          <>
            <div className="sm-ask-text" data-nofit>
              <Words text={r.text} at={{ seed: s.seed, id: r.id }} />
            </div>
            <div className="sm-rainbow-act">
              {shout}
              <span className="sm-rainbow-hint">{hint}</span>
            </div>
          </>
        )}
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

export default function ChatBody({ cells, focused }: BodyProps) {
  const s = useGame()
  const c = s.chat
  const now = s.clock.sec
  usePaneKeys('chat', chatKey)
  const outcomes = useOutcomes()
  const { frozen, hold, letGo } = useFreeze(c.log)

  // The ask a reply key answers: the selected one, else the oldest. It is always on screen with its replies, so the
  // keys never answer what the player cannot read. The tray leaves the feed room: a window five rows tall or less shows
  // only that ask (Up and Down bring another to the front), and one four rows tall or less draws the rainbow name as a
  // slim strip beside it, so neither hides while the other waits.
  const front = c.asks.find((a) => a.id === c.selected) ?? c.asks[0]
  const short = cells.h <= 4
  const asks = cells.h <= 5 ? c.asks.filter((a) => a === front) : c.asks
  const hidden = c.asks.length - asks.length
  // Newest on top, the order Up and Down walk (tray.ts).
  const cards = trayCards(c).filter((x) => x === c.rainbow || asks.includes(x as Ask))

  // What waits in the tray is not also in the feed, but for a slim rainbow name's message, which the strip leaves out.
  const open = new Set<number>(c.asks.map((a) => a.id))
  if (c.rainbow && !short) open.add(c.rainbow.id)
  const shown = (frozen ?? c.log.slice(-SHOWN)).filter((l) => !open.has(l.id))
  const lastFrozen = frozen?.[frozen.length - 1]?.id ?? 0
  const newer = frozen ? c.log.filter((l) => l.id > lastFrozen).length : 0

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
          <Line key={l.id} line={l} seed={s.seed} />
        ))}
        {frozen && (
          <button className="sm-chat-paused" onClick={letGo}>
            Chat paused{newer > 0 ? ` · ${newer > 99 ? '99+' : newer} new` : ''}
          </button>
        )}
      </div>
      {(cards.length > 0 || outcomes.length > 0) && (
        <div className="sm-chat-tray">
          {outcomes.map((o) => (
            <div key={`o${o.id}`} className={`sm-outcome${o.good ? ' good' : ' bad'}`}>
              {o.good ? '✓' : '✕'} {o.text}
            </div>
          ))}
          {cards.map((x) =>
            x === c.rainbow ? (
              <RainbowCard key={x.id} r={x} now={now} s={s} slim={short} />
            ) : (
              <AskCard
                key={x.id}
                ask={x as Ask}
                now={now}
                front={x === front}
                selected={x.id === c.selected}
                more={x === front ? hidden : 0}
                keys={focused}
                seed={s.seed}
              />
            ),
          )}
        </div>
      )}
    </div>
  )
}
