// The chat window: the feed scrolling up
// from the bottom at whatever speed chat types, and under it the tray of what waits on the streamer: somebody who asks, with
// his three answers, and the rainbow name to shout out. The Say row under it all is the shell's (desk/SayRow.tsx). Everything here
// is drawn from the sim's chat slice; every control is an action, so a script can do what a player does.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Want } from '../../../content/asks'
import type { ShoutOutcome } from '../../../content/chat'
import { CHAT, tReply } from '../../../sim/systems/chat'
import type { Ask, ChatLine, Rainbow } from '../../../sim/systems/chat/types'
import type { Action, GameEvent, GameState } from '../../../sim/types'
import type { KeyPress } from '../../keys'
import { usePaneKeys } from '../../keys'
import { act, getState, onEvents, useGame } from '../../store'
import { openLine } from '../../../sim/systems/guests'
import { GuestAsk } from '../call/GuestAsk'
import { HappeningCard } from '../happening/Card'
import type { BodyProps } from '../types'
import { holdBig, holdFrom, onTop } from './donations'
import { Line, Words } from './Line'
import { fillChannel } from '../../../identity/channel'
import { channel } from '../../../identity/record'
import { answerWith, tAnswers } from '../../line'
import { cutTyped, typedText } from '../../say'
import { shoutOut } from './shout'
import { trayCards, trayStep } from './tray'
import './chat.css'
import './raid.css'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

/** Lines kept on screen: more than the tallest chat shows, so the top is always cut, never empty. */
const SHOWN = 48

/** The shout-out button (Alt+S is the shell's: ui/keys.ts). */
function startShoutOut(): void {
  for (const a of shoutOut(getState()) ?? []) act(a)
}

/** Chat's own keys while it has focus: 1, 2, 3 say a reply, to a guest first; Up and Down walk the tray. */
export function chatKey(k: KeyPress): boolean {
  if (k.repeat) return false
  const digit = /^(?:Digit|Numpad)([1-3])$/.exec(k.code)?.[1]
  if (digit) {
    // Once a line is begun a digit is part of it. Digits alone are answers that came too late: they give way to this one.
    if (!/^[1-3]*$/.test(typedText())) return false
    const say = answerWith(getState(), Number(digit) - 1)
    if (!say) return false
    cutTyped(0)
    act(say)
    return true
  }
  if (k.code === 'ArrowUp' || k.code === 'ArrowDown') {
    const step = trayStep(getState(), k.code === 'ArrowUp' ? -1 : 1)
    if (step) act(step)
    return true
  }
  return false
}

/** How a shout-out ended, shown for a moment where its card was. */
interface Outcome {
  id: number
  text: string
  good: boolean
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

/** A clock that empties as an ask or a name runs out of time. It stands while a game has both your hands. */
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

/** The card pales this long before it goes. */
const FADE_SEC = 3
/** How long the answer picked stays lit on it. */
const PICKED_MS = 700

/** For so long after the card has moved a press still goes to where it was. */
const MOVED_MS = 400
/**
 * Rows come and go under the card and shift it, and a hand already on its way would press the reply beside the one he read (a newcomer,
 * 2026-12-29). For a moment after such a move a press goes to what stood there before it.
 */
function useSteady() {
  const list = useRef<HTMLOListElement>(null)
  const was = useRef({ top: NaN, by: 0, at: -Infinity })
  useLayoutEffect(() => {
    const { top } = list.current!.getBoundingClientRect()
    const w = was.current
    if (Math.abs(top - w.top) > 4) {
      const now = performance.now()
      w.by = (now - w.at < MOVED_MS ? w.by : 0) + top - w.top
      w.at = now
    }
    w.top = top
  })
  const meant = (y: number, i: number): number => {
    const { by, at } = was.current
    if (performance.now() - at > MOVED_MS) return i
    const k = [...list.current!.children].findIndex((el) => {
      const r = el.getBoundingClientRect()
      return y + by >= r.top && y + by < r.bottom
    })
    return k < 0 ? i : k
  }
  return { list, meant }
}

/** What puts it there: somebody who was asked for the code had no idea how (a newcomer, 2026-12-29). */
function putsOn(want: Want | null): Action | null {
  switch (want) {
    case 'gacha':
    case 'deadwatch':
    case 'roblox':
      return { type: 'desk/show', pane: want }
    case 'cam':
      return { type: 'desk/show', pane: 'facecam' }
    case 'terminal':
      return { type: 'desk/air', pane: 'term:1', zone: 'right' }
    default:
      return null
  }
}

/** An ask's card. 1, 2 and 3 answer where chat has the keys (`keys`) or a game has (`inPlay`), and there T gives one of them too, now. */
export function AskCard({ ask, now, selected, keys, inPlay, picked, seed = 0 }: {
  ask: Ask
  now: number
  selected: boolean
  keys: boolean
  inPlay: boolean
  /** The reply he gave, once he has. */
  picked: number | null
  /** The run's seed: with the ask's id (its line's) it calls the channel as its line in the feed does. */
  seed?: number
}) {
  const { list, meant } = useSteady()
  const want = ask.wants ? WANTS[ask.wants] : null
  const on = picked === null ? putsOn(ask.wants) : null
  const capOf = (i: number): string | null => (inPlay && i === tReply(ask) ? 'T' : keys || inPlay ? String(i + 1) : null)
  const left = ask.until - now
  return (
    <div
      className={`sm-ask${selected ? ' sel' : ''}${picked !== null ? ' picked' : ''}`}
      data-ask={ask.id}
      style={{ opacity: picked === null && left < FADE_SEC ? Math.max(0.15, left / FADE_SEC) : undefined }}
      onPointerEnter={() => act({ type: 'chat/point', id: ask.id })}
      onPointerLeave={() => act({ type: 'chat/point', id: null })}
      onClick={() => act({ type: 'chat/select', id: selected ? null : ask.id })}
    >
      <Ring left={left / (ask.until - ask.at)} />
      <TalkBar done={ask.talk / CHAT.answerTalkSec} />
      <div className="sm-ask-main">
        <small>{fillChannel(ask.from, channel())}</small>
        <div className="sm-ask-text" data-nofit>
          <Words text={ask.text} at={{ seed, id: ask.id }} />
        </div>
        {want && (
          <div className="sm-ask-want">
            Wants {want}
            {on && (
              <button
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  act(on)
                }}
              >
                Put it on
              </button>
            )}
          </div>
        )}
        {/* A press on a reply answers it and leaves the keys with the game being played (data-keeps-keys, ChatColumn). */}
        <ol className="sm-ask-replies" data-keeps-keys ref={list}>
          {ask.replies.map(({ say }, i) => (
            // The press answers, not the release (verify-day1-w3h). The click after it only stays off the card.
            <li
              key={i}
              className={picked === i ? 'said' : undefined}
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.preventDefault()
                e.stopPropagation()
                act({ type: 'chat/reply', id: ask.id, option: meant(e.clientY, i) })
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <span>{fillChannel(say, channel())}</span>
              {capOf(i) && <kbd className="sm-key">{capOf(i)}</kbd>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/** The card of the ask he has just answered stays a moment, with what he said lit. */
function usePicked(): { ask: Ask; option: number } | null {
  const [picked, setPicked] = useState<{ ask: Ask; option: number } | null>(null)
  useEffect(() => {
    let timer = 0
    const stop = onEvents((ev) => {
      if (ev.type !== 'chat/askClosed' || !ev.reply) return
      setPicked({ ask: ev.ask, option: ev.ask.replies.indexOf(ev.reply) })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setPicked(null), PICKED_MS)
    })
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [])
  return picked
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

/**
 * The feed holds still while the pointer is over it, as Twitch's does, so a line can be read at 20 a second: once the pointer
 * moves there, and not when the feed slides under one that rests, as it does after a click on an answer.
 */
function useFreeze(log: readonly ChatLine[]) {
  const [frozen, setFrozen] = useState<readonly ChatLine[] | null>(null)
  const logRef = useRef(log)
  logRef.current = log
  // Let go by hand, it runs until the pointer has been away.
  const freed = useRef(false)
  return {
    frozen,
    over: (e: { movementX: number; movementY: number }) => {
      if (!freed.current && (e.movementX !== 0 || e.movementY !== 0)) setFrozen((f) => f ?? logRef.current.slice(-SHOWN))
    },
    out: () => {
      freed.current = false
      setFrozen(null)
    },
    letGo: () => {
      freed.current = true
      setFrozen(null)
    },
  }
}

export default function ChatBody({ focused }: BodyProps) {
  const s = useGame()
  const c = s.chat
  const now = s.clock.sec
  usePaneKeys('chat', chatKey)
  const outcomes = useOutcomes()
  const { frozen, over, out, letGo } = useFreeze(c.log)

  const picked = usePicked()
  // Newest on top, the order Up and Down walk (tray.ts).
  const cards = trayCards(s)

  // What waits in the tray is not also in the feed.
  const open = new Set(cards.map((x) => x.id))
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
        onPointerMove={over}
        onPointerLeave={out}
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
      {(cards.length > 0 || picked || outcomes.length > 0 || openLine(s) || s.happening.on) && (
        <div className="sm-chat-tray">
          {outcomes.map((o) => (
            <div key={`o${o.id}`} className={`sm-outcome${o.good ? ' good' : ' bad'}`}>
              {o.good ? '✓' : '✕'} {o.text}
            </div>
          ))}
          <GuestAsk s={s} />
          <HappeningCard s={s} />
          {cards.map((x) =>
            x === c.ask ? (
              <AskCard
                key={x.id}
                ask={x}
                now={now}
                selected={x.id === c.selected}
                keys={focused}
                inPlay={tAnswers(s)}
                picked={null}
                seed={s.seed}
              />
            ) : (
              <RainbowCard key={x.id} r={x as Rainbow} now={now} s={s} />
            ),
          )}
          {picked && !c.ask && (
            <AskCard key={picked.ask.id} ask={picked.ask} now={now} selected={false} keys={false} inPlay={false} picked={picked.option} seed={s.seed} />
          )}
        </div>
      )}
    </div>
  )
}
