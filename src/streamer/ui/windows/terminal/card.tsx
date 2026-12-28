// A terminal off the stream, a card in the work row: Claude at work on one thick bar, what it builds with the seconds
// left, what he does now, and the line to type. A permission prompt or a wrong turn takes the card; the loud one
// (live/loud.ts) is solid amber and wears its key. A finished feature, a crash and ONESHOT take it whole.
import type { CSSProperties } from 'react'
import { CRASHES, WRONG_TURNS } from '../../../content/coding'
import { AGENTS, showingTurn, termOf } from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { Hand, Num } from '../../desk/AltKeys'
import type { Lift } from '../../desk/Row'
import { keyCap } from '../../KeyCap'
import { Answers } from './body'
import { Crash } from './scenes/Crash'
import { Guy } from './scenes/Guy'
import { OneShot } from './scenes/OneShot'
import { finishedIn, flashOf } from './events'
import { Finish, Left, Length, PromptLine, Tools, Work, handsSay, jobName, turnLeft } from './parts'
import { useTypist } from './typist'
import { lastSaid, questionOf, termState, toolParts } from './view'

/** What Claude is at, in its own words: the last line that says something. */
function nowOf(t: Terminal): string {
  const says = (l: Line): boolean => l.kind !== 'you' && l.kind !== 'receipt' && l.text !== ''
  const last = t.job ? ([...t.lines].reverse().find(says) ?? lastSaid(t)) : lastSaid(t)
  const p = last.kind === 'tool' ? toolParts(last.text) : null
  const text = p ? p.rest || p.arg : questionOf(last)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const KEEP = 30

/** What it asks, in the larger type while that keeps it whole. */
const bigOf = (text: string, most = 34): string => `big${text.length > most ? ' long' : ''}`

export function TermCard({ s, pane, loud, small = false, onLift }: { s: GameState; pane: TermId; loud: boolean; small?: boolean; onLift: Lift }) {
  const typist = useTypist(pane)
  const t = termOf(s, Number(pane.slice(5)))
  if (!t) return null
  const state = termState(s, t)
  const focused = s.desk.focus === pane
  const asks = state === 'ask' || state === 'steer'
  const name = jobName(s, t)
  const scene = t.scene && { kind: t.scene.kind, pick: t.scene.pick, sec: AGENTS.sceneSec - t.scene.left }
  const done = !t.job && t.lines.length > 0
  const cls = `sm-place term${focused ? ' focus' : ''}${asks ? ' ask' : ''}${loud ? ' loud' : ''}${done ? ' done' : ''}${small ? ' small' : ''}`
  const press = {
    'data-pane': pane,
    'data-row': pane,
    onPointerDown: (e: React.PointerEvent) => onLift(e, pane),
  }
  if (small)
    return (
      <div className={cls} {...press}>
        <div className="job">
          <b>{name}</b>
          <Left s={s} t={t} />
        </div>
        <Num pane={pane} />
      </div>
    )
  const made = scene ? null : finishedIn(s, t.id)
  if (made || scene?.kind === 'oneshot')
    return (
      <div className={cls} {...press}>
        {made ? <Finish s={s} f={made} /> : <OneShot sec={scene!.sec} />}
        <Num pane={pane} />
      </div>
    )
  if (state === 'ask' && !scene)
    return (
      <div className={cls} data-state={state} {...press}>
        <div className="head">
          Allow?
          {!focused && loud && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
        </div>
        <b className={bigOf(t.job!.pass.ask!.command)}>{t.job!.pass.ask!.command}</b>
        <Answers s={s} t={t} keys={focused} />
        <Num pane={pane} />
        {focused && <Hand onAir={false} />}
      </div>
    )
  const turn = state === 'steer' ? showingTurn(t.job)! : null
  const wrong = WRONG_TURNS.find((w) => w.id === turn?.id)?.turn ?? ''
  if (turn && !scene)
    return (
      <div className={cls} data-state={state} {...press}>
        <div className="head turn">
          <span>Wrong turn</span>
          <div className="tm-work">
            <Guy s={s} t={t} />
            <span className="run" style={{ '--f': turnLeft(t).toFixed(3) } as CSSProperties} />
          </div>
          <em>{Math.ceil(turn.left)} s</em>
          {!focused && loud && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
        </div>
        <b className={bigOf(wrong, 56)}>{wrong}</b>
        <PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />
        <Num pane={pane} />
        {focused && <Hand onAir={false} />}
      </div>
    )
  // The line under the bar: a moment, else what the hands should know, else the name.
  const flash = flashOf(s, t.id)
  const hands = focused ? handsSay(s, t, typist) : null
  return (
    <div className={cls} data-state={state} {...press}>
      <Work s={s} t={t} />
      <div className="job">
        {flash ? <b className={`flash ${flash.tone}`}>{flash.head}</b> : hands ? <b className="warn">{hands}</b> : <b>{name}</b>}
        <Left s={s} t={t} />
      </div>
      <p className="now" data-nofit>
        {flash?.line ?? nowOf(t)}
      </p>
      <PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />
      {focused && !hands && <Length t={t} />}
      <Tools s={s} />
      {scene && <Crash words={CRASHES[scene.pick]!} sec={scene.sec} card />}
      <Num pane={pane} />
      {focused && <Hand onAir={false} />}
    </div>
  )
}
