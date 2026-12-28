// A terminal off the stream, a card in the work row: what it builds, one thick bar with the seconds left, what it does now,
// and the line to type. A permission prompt or a wrong turn takes the card; the loud one (live/loud.ts) is solid amber and
// wears its key.
import type { CSSProperties } from 'react'
import { CRASHES, WRONG_TURNS } from '../../../content/coding'
import { AGENTS, showingTurn, termOf } from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { Hand, Num } from '../../desk/AltKeys'
import { Fit } from '../../desk/Fit'
import { lowRow, useGrid } from '../../desk/grid'
import type { Lift } from '../../desk/Row'
import { keyCap } from '../../KeyCap'
import { Answers } from './body'
import { Crash } from './scenes/Crash'
import { flashOf } from './events'
import { Left, More, Passes, PromptLine, Tools, handsSay, jobName, turnLeft } from './parts'
import { useTypist } from './typist'
import { builtLast, termState, toolParts } from './view'

/** A plain edit, "Edit(Workspace/Cheese) +12 -3", says nothing. */
const PLAIN = /\) \+\d+ -\d+$/

/** What Claude is at, in its own words: the last line that says something. */
function nowOf(t: Terminal): string {
  const says = (l: Line): boolean => l.kind !== 'you' && l.kind !== 'receipt' && l.text !== '' && !PLAIN.test(l.text)
  const last = [...t.lines].reverse().find(says)
  if (!last) return 'Tell me what to build.'
  const p = last.kind === 'tool' ? toolParts(last.text) : null
  const text = p ? p.rest || p.arg : last.text.replace(/^\?\s*/, '').replace(/\s*\[Y\] \[N\]$/, '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const KEEP = 30

interface Props {
  s: GameState
  pane: TermId
  loud: boolean
  /** Beside the open mail: its name and its seconds, or in a square the seconds alone. */
  size?: 'card' | 'small' | 'square'
  onLift: Lift
}

export function TermCard({ s, pane, loud, size = 'card', onLift }: Props) {
  const typist = useTypist(pane)
  const g = useGrid()
  const t = termOf(s, Number(pane.slice(5)))
  if (!t) return null
  const state = termState(s, t)
  const focused = s.desk.focus === pane
  const asks = state === 'ask' || state === 'steer'
  const name = jobName(s, t)
  const flash = flashOf(s, t.id)
  const done = builtLast(t) !== null
  const cls = `sm-place term${focused ? ' focus' : ''}${asks ? ' ask' : ''}${loud ? ' loud' : ''}${done ? ' done' : ''}${size === 'card' ? '' : ` ${size}`}`
  const press = {
    'data-pane': pane,
    'data-row': pane,
    onPointerDown: (e: React.PointerEvent) => onLift(e, pane),
  }
  if (size !== 'card')
    return (
      <div className={cls} title={name} {...press}>
        <div className="job">
          {size === 'small' && <b>{name}</b>}
          <Left s={s} t={t} />
        </div>
        <Num pane={pane} small />
      </div>
    )
  if (state === 'ask')
    return (
      <div className={cls} data-state={state} {...press}>
        <div className="head">
          Allow?
          {!focused && loud && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
        </div>
        <Fit text={t.job!.pass.ask!.command} most={g.t32} />
        <Answers t={t} keys={focused} />
        <Num pane={pane} />
        {focused && <Hand onAir={false} />}
      </div>
    )
  const turn = state === 'steer' ? showingTurn(t.job)! : null
  if (turn)
    return (
      <div className={cls} data-state={state} {...press}>
        <div className="head">
          Wrong turn
          <span className="run" style={{ '--f': turnLeft(t).toFixed(3) } as CSSProperties}>
            <i />
          </span>
          {Math.ceil(turn.left)} s{!focused && loud && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
        </div>
        <Fit text={WRONG_TURNS.find((w) => w.id === turn.id)?.turn ?? ''} most={g.t32} />
        {/* A low row has one line of it. */}
        <PromptLine t={t} typist={typist} focused={focused} keep={lowRow(g) ? KEEP / 3 : KEEP} />
        <Num pane={pane} />
        {focused && <Hand onAir={false} />}
      </div>
    )
  const hands = focused ? handsSay(s, t, typist) : null
  return (
    <div className={cls} data-state={state} {...press}>
      <div className="job">
        <b>{name}</b>
        <Left s={s} t={t} />
      </div>
      {t.job && <Passes t={t} />}
      <div className={`now${hands?.warn ? ' warn' : ''}`}>
        <p data-nofit>{flash ? `${flash.head} ${flash.line ?? ''}` : hands && (hands.warn || t.prompt.at > 0) ? hands.text : nowOf(t)}</p>
      </div>
      <PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />
      <span className="tools">
        <More s={s} />
        <Tools s={s} t={t} typist={typist} />
      </span>
      {t.scene?.kind === 'crash' && <Crash words={CRASHES[t.scene.pick % CRASHES.length]!} sec={AGENTS.sceneSec - t.scene.left} />}
      {t.scene?.kind === 'oneshot' && <b className="oneshot">ONESHOT</b>}
      <Num pane={pane} />
      {focused && <Hand onAir={false} />}
    </div>
  )
}
