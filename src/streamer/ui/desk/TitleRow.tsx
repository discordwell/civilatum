// The stream title, at the top of chat's column. His real titles run past 120 characters: a long one fades out at the row's end and scrolls
// through once when the stream starts, and again whenever the pointer rests on it. It never loops on its own, since
// look.md keeps that for the rainbow names alone.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { pickTitle, stageOfTier, titleAfter } from '../../content/titles'
import { afterwards } from '../../sim/afterwards'
import type { GameState } from '../../sim/types'
import { onEvents, useGame } from '../store'

/** Scroll speed, so a title reads like a ticker, not a blur. */
const PX_PER_SEC = 42
/** The part of the run spent scrolling (desk.css sm-title-scroll, 12% to 80%): the rest holds at each end. */
const SCROLLING = 0.68
/** The first scroll waits this long after the row appears, so the start is read first. */
const FIRST_RUN_MS = 1800

/** Today's title, picked once per day as the stream goes live, so a tier reached mid-stream does not retitle it. */
const picked = new Map<string, string>()
const keyOf = (s: GameState): string => `${s.seed}:${s.clock.day}`

function pick(s: GameState): string {
  if (afterwards(s)) return titleAfter(s.clock.day - s.shop.from!, s.clock.day)
  const broke = s.money.balance < 20
  const event = s.clock.deadStreak > 0 ? 'afterDeadStream' : broke ? 'broke' : null
  return pickTitle(s.clock.day, stageOfTier(s.audience.inputs.tier), event)
}

export function todaysTitle(s: GameState): string {
  const key = keyOf(s)
  let t = picked.get(key)
  if (t === undefined) {
    t = pick(s)
    picked.set(key, t)
  }
  return t
}

if (typeof window !== 'undefined') {
  onEvents((ev, s) => {
    if (ev.type === 'clock/live') picked.set(keyOf(s), pick(s))
  })
}

/** The words of a title of his, in the order Claude likes them in. */
const sorted = (title: string): string =>
  title
    .split(/[^\p{L}\p{N}'’?! -]+/u)
    .map((x) => x.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .join(', ')

/** Claude takes the old one up like this long, and then he types. */
const TAKES_SEC = 0.9
const TYPES_PER_SEC = 17
/** His cursor stays for so long after the last letter, and the row is bright for so long. */
const STAYS_SEC = 2.5

/**
 * Claude has given the stream another title (sim/systems/agents/own.ts): the old one is selected, and he types his own over
 * it, before everybody's eyes, with his name on the cursor.
 */
function Writes({ was, text, sec }: { was: string; text: string; sec: number }) {
  const clip = useRef<HTMLSpanElement>(null)
  const typed = Math.floor((sec - TAKES_SEC) * TYPES_PER_SEC)
  // His cursor is always in sight.
  useLayoutEffect(() => {
    if (clip.current) clip.current.scrollLeft = typed <= 0 ? 0 : clip.current.scrollWidth
  })
  return (
    <div className="sm-title-row writes" title={text} data-title-row>
      <span className="sm-title-clip" ref={clip} data-nofit>
        {typed <= 0 ? <mark>{was}</mark> : text.slice(0, typed)}
        <i className="sm-title-pen">
          <b>claude</b>
        </i>
      </span>
    </div>
  )
}

export function TitleRow() {
  const s = useGame()
  const own = todaysTitle(s)
  const his = s.clock.phase === 'live' ? s.agents.title : null
  if (!his) return <Title title={own} />
  const text = his.text ?? sorted(own)
  const sec = s.clock.sec - his.at
  return sec < TAKES_SEC + text.length / TYPES_PER_SEC + STAYS_SEC ? <Writes was={own} text={text} sec={sec} /> : <Title title={text} quiet />
}

function Title({ title, quiet = false }: { title: string; quiet?: boolean }) {
  const clip = useRef<HTMLSpanElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  const [over, setOver] = useState(0)
  const [run, setRun] = useState(false)

  // How far the title runs past the row, again whenever the row changes width.
  useLayoutEffect(() => {
    const el = clip.current
    if (!el) return
    const measure = (): void => setOver(Math.max(0, Math.ceil((text.current?.scrollWidth ?? 0) - el.clientWidth)))
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [title])

  useEffect(() => {
    const t = window.setTimeout(() => setRun(true), FIRST_RUN_MS)
    return () => window.clearTimeout(t)
  }, [title])

  const long = over > 0
  const dur = over / PX_PER_SEC / SCROLLING
  const style = { '--d': `${over}px`, '--dur': `${dur.toFixed(2)}s` } as CSSProperties
  return (
    <div
      className={`sm-title-row${long ? ' long' : ''}${quiet ? ' quiet' : ''}`}
      title={title}
      data-title-row
      onPointerEnter={() => setRun(true)}
    >
      <span className="sm-title-clip" ref={clip} data-nofit>
        <span
          ref={text}
          className={`sm-title-text${long && run ? ' run' : ''}`}
          style={style}
          onAnimationEnd={() => setRun(false)}
        >
          {title}
        </span>
      </span>
    </div>
  )
}
