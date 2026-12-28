// What wants the player: a permission prompt, and a wrong turn while it can be shouted down. In the log of a terminal
// on the stream each is a block in big type at the log's foot; where it has no room beside your face it takes the
// terminal whole, over your head, as it takes a card in the work row.
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { WRONG_TURNS } from '../../../content/coding'
import { AGENTS, showingTurn } from '../../../sim/systems/agents'
import type { Terminal } from '../../../sim/systems/agents/types'
import type { GameState } from '../../../sim/types'
import { Guy, Holds } from './scenes/Guy'
import { act } from '../../store'

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
export const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Type never goes under this. */
const LEAST_TYPE = 13

/** What it asks, as large as it stands whole in the room it has, up to the size in the style sheet. */
function Big({ text }: { text: string }) {
  const el = useRef<HTMLParagraphElement>(null)
  const size = useRef<number | null>(null)
  useBeforePaint(() => {
    const p = el.current
    if (!p) return
    p.style.fontSize = ''
    const most = Math.floor(parseFloat(getComputedStyle(p).fontSize))
    const fits = (px: number): boolean => {
      p.style.fontSize = `${px}px`
      return p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1
    }
    // From the size it had, up or down: most draws find it where it was.
    let px = Math.min(size.current ?? most, most)
    if (fits(px)) while (px < most && fits(px + 1)) px++
    else while (px > LEAST_TYPE && !fits(px - 1)) px--
    size.current = fits(px) ? px : Math.max(LEAST_TYPE, px - 1)
    p.style.fontSize = `${size.current}px`
  })
  return (
    <p className="tm-big" ref={el}>
      {text}
    </p>
  )
}

const commandOf = (t: Terminal): string => t.job!.pass.ask!.command
/** What the agent is doing instead. */
const turnOf = (t: Terminal): string => WRONG_TURNS.find((w) => w.id === showingTurn(t.job)!.id)?.turn ?? 'Going somewhere you did not ask for.'
const secondsOf = (t: Terminal): number => Math.ceil(showingTurn(t.job)!.left)
/** The seconds left to shout it down, as a share. */
const leftOf = (t: Terminal): number => showingTurn(t.job)!.left / AGENTS.steerSec

/**
 * Yes and No to a permission prompt, and Claude between them, holding the question up; with the keys here they are on
 * 1 and 2 (Y and N would be letters of the prompt).
 */
function Answers({ s, t, keys }: { s: GameState; t: Terminal; keys: boolean }) {
  const answer = (allow: boolean) => () => act({ type: 'agents/answer', term: t.id, allow })
  return (
    <span className="two" data-keeps-keys>
      <button className="yes" onClick={answer(true)}>
        Yes{keys && <kbd className="sm-cap">1</kbd>}
      </button>
      <Holds s={s} t={t} />
      <button className="no" onClick={answer(false)}>
        No{keys && <kbd className="sm-cap">2</kbd>}
      </button>
    </span>
  )
}

/** `cap`: the key that reaches it, on the one that is loud while the keys are elsewhere. */
interface Asks {
  s: GameState
  t: Terminal
  keys: boolean
  cap: ReactNode
}

/** A permission prompt at the log's foot: the command in big type and the two answers, by key or by click. */
export function AskCard({ s, t, keys, cap }: Asks) {
  return (
    <div className="tm-card ask" role="alert">
      <span className="tm-card-head">
        Allow?
        {cap}
      </span>
      <Big text={commandOf(t)} />
      <Answers s={s} t={t} keys={keys} />
    </div>
  )
}

/** A wrong turn at the log's foot: what he does, big, and the seconds left to shout it down. */
export function TurnCard({ t }: { t: Terminal }) {
  return (
    <div className="tm-card turn" role="alert">
      <span className="tm-card-head">
        Wrong turn <em>{secondsOf(t)} s</em>
      </span>
      <Big text={turnOf(t)} />
      <span className="tm-left">
        <i style={{ width: `${100 * leftOf(t)}%` }} />
      </span>
    </div>
  )
}

/** The insides of a card that asks (`sm-place ask`): in a wrong turn `line` is where it is shouted down. */
export function Whole({ s, t, keys, cap, line }: Asks & { line: ReactNode }) {
  if (t.job!.pass.ask?.state === 'asking')
    return (
      <>
        <div className="head" data-grip>
          Allow?
          {cap}
        </div>
        <Big text={commandOf(t)} />
        <Answers s={s} t={t} keys={keys} />
      </>
    )
  return (
    <>
      <div className="head turn" data-grip>
        <span>Wrong turn</span>
        <div className="tm-work">
          <Guy s={s} t={t} clock />
          <span className="run" style={{ '--f': leftOf(t).toFixed(3) } as CSSProperties} />
        </div>
        <em>{secondsOf(t)} s</em>
        {cap}
      </div>
      <Big text={turnOf(t)} />
      {line}
    </>
  )
}
