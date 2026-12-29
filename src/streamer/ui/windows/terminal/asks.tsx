// What wants the player: a permission prompt, and a wrong turn while it can be shouted down. In the log of a terminal
// on the stream each is a block in big type at the log's foot; where it has no room beside your face it takes the
// terminal whole, over your head, as it takes a card in the work row.
import { useRef } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { ALWAYS } from '../../../content/allowed'
import { WRONG_TURNS } from '../../../content/coding'
import { AGENTS, showingTurn } from '../../../sim/systems/agents'
import type { Terminal } from '../../../sim/systems/agents/types'
import type { GameState } from '../../../sim/types'
import { Guy, Holds } from './scenes/Guy'
import { Fit, useBeforePaint } from '../../desk/Fit'
import { useGrid } from '../../desk/grid'
import { answered, isEcho } from '../../desk/hand'
import { act } from '../../store'
import { settled } from './view'

const commandOf = (t: Terminal): string => t.job!.pass.ask!.command
/** What the agent is doing instead. */
const turnOf = (t: Terminal): string => WRONG_TURNS.find((w) => w.id === showingTurn(t.job)!.id)?.turn ?? 'Going somewhere you did not ask for.'
const secondsOf = (t: Terminal): number => Math.ceil(showingTurn(t.job)!.left)
/** The seconds left to shout it down, as a share. */
const leftOf = (t: Terminal): number => showingTurn(t.job)!.left / AGENTS.steerSec

/** The row makes room for a new card, and the answers are somewhere else: for this long a press there was meant for something else. */
const MOVED_MS = 400
function useStill() {
  const box = useRef<HTMLSpanElement>(null)
  const was = useRef({ x: NaN, y: NaN, at: -Infinity })
  useBeforePaint(() => {
    const { left: x, top: y } = box.current!.getBoundingClientRect()
    const w = was.current
    if (Math.abs(x - w.x) > 4 || Math.abs(y - w.y) > 4) w.at = performance.now()
    Object.assign(w, { x, y })
  })
  return { box, still: () => performance.now() - was.current.at > MOVED_MS }
}

/**
 * Yes and No to a permission prompt, and Claude between them, holding the question up; from day 3 on the button he hopes for
 * stands under him. With the keys here they are on 1, 2 and 3 (Y and N would be letters of the prompt). A question that has only
 * just come up takes no press: that was meant for what stood here before it (view.ts settled). `cap` is beside them where a low row has no line for it.
 */
function Answers({ s, t, keys, cap }: Omit<Asks, 'loud'>) {
  const { third } = t.job!.pass.ask!
  const { box, still } = useStill()
  const answer = (allow: boolean, always?: true) => (e: MouseEvent) => {
    if (!settled(s, t) || !still() || isEcho(e)) return
    answered(e)
    act({ type: 'agents/answer', term: t.id, allow, ...(always && { always }) })
  }
  return (
    <span className={`sm-yesno${third ? ' third' : ''}`} data-keeps-keys ref={box}>
      <button className="yes" onClick={answer(true)}>
        Yes{keys && <kbd className="sm-cap">1</kbd>}
      </button>
      <Holds s={s} t={t} />
      <button className="no" onClick={answer(false)}>
        No{keys && <kbd className="sm-cap">2</kbd>}
      </button>
      {cap}
      {third && (
        <button className="always" onClick={answer(true, true)}>
          {ALWAYS}
          {keys && <kbd className="sm-cap">3</kbd>}
        </button>
      )}
    </span>
  )
}

/**
 * `loud`: of all that asks, on the stream and off it, this one is (live/loud.ts); the others are outlines. `cap`: the key
 * that reaches it, on the loud one while the keys are elsewhere.
 */
interface Asks {
  s: GameState
  t: Terminal
  keys: boolean
  loud: boolean
  cap: ReactNode
}

/** A permission prompt at the log's foot: the command in big type and the two answers, by key or by click. */
export function AskCard({ s, t, keys, loud, cap }: Asks) {
  const { t32 } = useGrid()
  return (
    <div className={`tm-card ask${loud ? ' loud' : ''}`} role="alert">
      <span className="tm-card-head">
        Allow?
        {cap}
      </span>
      <Fit className="tm-big" text={commandOf(t)} most={t32} />
      <Answers s={s} t={t} keys={keys} cap={cap} />
    </div>
  )
}

/** A wrong turn at the log's foot: what he does, big, and the seconds left to shout it down. */
export function TurnCard({ t, loud, cap }: Omit<Asks, 's' | 'keys'>) {
  const { t32 } = useGrid()
  return (
    <div className={`tm-card turn${loud ? ' loud' : ''}`} role="alert">
      <span className="tm-card-head">
        Wrong turn <em>{secondsOf(t)} s</em>
        {cap}
      </span>
      <Fit className="tm-big" text={turnOf(t)} most={t32} />
      <span className="tm-left">
        <i style={{ width: `${100 * leftOf(t)}%` }} />
      </span>
    </div>
  )
}

/** The insides of a card that asks (`sm-place ask`): in a wrong turn `line` is where it is shouted down. `most`: its largest type. */
export function Whole({ s, t, keys, cap, line, most }: Omit<Asks, 'loud'> & { line: ReactNode; most: number }) {
  if (t.job!.pass.ask?.state === 'asking')
    return (
      <>
        <div className="head" data-grip>
          Allow?
          {cap}
        </div>
        <Fit className="tm-big" text={commandOf(t)} most={most} />
        <Answers s={s} t={t} keys={keys} cap={cap} />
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
      <Fit className="tm-big" text={turnOf(t)} most={most} />
      {line}
    </>
  )
}
