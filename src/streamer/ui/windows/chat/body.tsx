// The chat window: the feed scrolling up
// from the bottom at whatever speed chat types, and under it the tray of what waits on the streamer: asks with their
// clocks and the rainbow name to shout out. The Say row under it all is the shell's (desk/SayRow.tsx). Everything here
// is drawn from the sim's chat slice; every control is an action, so a script can do what a player does.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AskOutcome, ShoutOutcome } from '../../../content/chat'
import { CHAT } from '../../../sim/systems/chat'
import type { Ask, ChatLine, Rainbow, Want } from '../../../sim/systems/chat/types'
import type { GameEvent, GameState } from '../../../sim/types'
import type { KeyPress } from '../../keys'
import { usePaneKeys } from '../../keys'
import { act, getState, onEvents, useGame } from '../../store'
import { openLine } from '../../../sim/systems/guests'
import { useGrid } from '../../desk/grid'
import { GuestAsk } from '../call/GuestAsk'
import type { BodyProps } from '../types'
import { holdBig, holdFrom, onTop } from './donations'
import { Line, Words } from './Line'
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

const WANTS: Record<Want, string> = {
  gacha: 'Gacha Gamblor on stream',
  deadwatch: 'Deadwatch on stream',
  roblox: 'the game on stream',
  terminal: 'the code on stream',
  cam: 'your face filling the stream',
  bet: 'a bigger bet',
  anything: 'anything on stream',
}

/** An ask's card. `more` counts the asks waiting behind it, off screen; `keys`: chat has the keys, so 1, 2 and 3 answer. */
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
        <small>
          {fillChannel(ask.from, channel())}
          {more > 0 && <i title={`${more} more waiting: Up and Down bring one to the front`}>+{more} ↑↓</i>}
        </small>
        <div className="sm-ask-text" data-nofit>
          <Words text={ask.text} at={{ seed, id: ask.id }} />
        </div>
        {want && (
          <div className="sm-ask-want">
            Wants {want}
          </div>
        )}
        {front && (
          // A press on a reply answers it and leaves the keys with the game being played (data-keeps-keys, ChatColumn).
          <ol className="sm-ask-replies" data-keeps-keys>
            {ask.replies.map((r, i) => (
              // The press answers, not the release (verify-day1-w3h). The click after it only stays off the card.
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
                <span>{r}</span>
                {keys && <kbd className="sm-key">{i + 1}</kbd>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

/** The rainbow name's card: who, what they wrote, and the button. */
function RainbowCard({ r, now, s }: { r: Rainbow; now: number; s: GameState }) {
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
        <b className="sm-rb" style={{ ['--n' as string]: r.name.length }}>{r.name}</b>
        <small data-nofit>
          <Words text={r.text} at={{ seed: s.seed, id: r.id }} />
        </small>
      </div>
      <button className="sm-shout" onClick={startShoutOut} title={`${ALT}S`} data-keeps-keys>
        Shout out
      </button>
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

/** In a window under this tall, chat's tray shows only the ask in front, so the feed keeps its room. */
const TALL = 800

export default function ChatBody({ focused }: BodyProps) {
  const s = useGame()
  const c = s.chat
  const now = s.clock.sec
  usePaneKeys('chat', chatKey)
  const outcomes = useOutcomes()
  const { frozen, hold, letGo } = useFreeze(c.log)

  // The ask a reply key answers: the selected one, else the oldest. It is always on screen with its replies, so the
  // keys never answer what the player cannot read. The others wait behind it, one line each, or in a low window as a
  // count (Up and Down bring another to the front).
  const front = c.asks.find((a) => a.id === c.selected) ?? c.asks[0]
  const low = useGrid().h < TALL
  const asks = low ? c.asks.filter((a) => a === front) : c.asks
  const hidden = c.asks.length - asks.length
  // Newest on top, the order Up and Down walk (tray.ts).
  const cards = trayCards(c).filter((x) => x === c.rainbow || asks.includes(x as Ask))

  // What waits in the tray is not also in the feed.
  const open = new Set<number>(c.asks.map((a) => a.id))
  if (c.rainbow) open.add(c.rainbow.id)
  const feed = frozen ?? c.log.slice(-SHOWN)
  // A big donation stays when chat has run past it, above the lines that are left, and so do the answers to a letter.
  const held = useRef(holdFrom(c.log, now)).current
  holdBig(held, c.log, now, frozen !== null)
  const top = onTop(held)
  // Each held line stops under the one before it. The lines fade out under the title, and the held ones do not: the fade
  // is no taller than what is above them.
  const feedRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const lines = [...feedRef.current!.querySelectorAll<HTMLElement>('[data-held]')]
    let at = 0
    for (const el of lines) {
      el.style.setProperty('--at', `${at}px`)
      at += el.offsetHeight + 2
    }
    const over = lines[0]?.offsetTop
    feedRef.current!.style.setProperty('--over', over === undefined ? null : `${Math.max(0, over)}px`)
  })
  const past = held.cards.map((x) => x.line).filter((l) => !feed.includes(l)).sort((a, b) => a.id - b.id)
  const shown = [...past, ...feed.filter((l) => !open.has(l.id))]
  const lastFrozen = frozen?.[frozen.length - 1]?.id ?? 0
  const newer = frozen ? c.log.filter((l) => l.id > lastFrozen).length : 0

  return (
    <div className="sm-chat" data-chat>
      <div
        ref={feedRef}
        className="sm-chat-log"
        data-nofit
        data-holds={top.length > 0 || undefined}
        onPointerEnter={hold}
        onPointerLeave={letGo}
      >
        {shown.map((l) => (
          <Line key={l.id} line={l} seed={s.seed} held={top.includes(l)} />
        ))}
        {frozen && (
          <button className="sm-chat-paused" onClick={letGo}>
            Chat paused{newer > 0 ? ` · ${newer > 99 ? '99+' : newer} new` : ''}
          </button>
        )}
      </div>
      {(cards.length > 0 || outcomes.length > 0 || openLine(s)) && (
        <div className="sm-chat-tray">
          {outcomes.map((o) => (
            <div key={`o${o.id}`} className={`sm-outcome${o.good ? ' good' : ' bad'}`}>
              {o.good ? '✓' : '✕'} {o.text}
            </div>
          ))}
          <GuestAsk s={s} />
          {cards.map((x) =>
            x === c.rainbow ? (
              <RainbowCard key={x.id} r={x} now={now} s={s} />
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
