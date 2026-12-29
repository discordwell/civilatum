// A terminal off the stream, a card in the work row: Claude at work on one thick bar, what it builds with the seconds
// left, what he does now, and the line to type. A permission prompt or a wrong turn takes the card; the loud one
// (live/loud.ts) is solid amber and wears its key. A finished feature, a crash and ONESHOT take it whole.
import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { CRASHES, LAUNCH_NOW } from '../../../content/coding'
import { AGENTS, termOf } from '../../../sim/systems/agents'
import type { Line, Terminal } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { Hand, Num } from '../../desk/AltKeys'
import { useBeforePaint } from '../../desk/Fit'
import { useGrid } from '../../desk/grid'
import { RESTS_MS } from '../../desk/hand'
import type { Lift } from '../../desk/Row'
import { keyCap } from '../../KeyCap'
import { Whole } from './asks'
import { Crash } from './scenes/Crash'
import { Guy } from './scenes/Guy'
import { OneShot } from './scenes/OneShot'
import { finishedIn, flashOf, flashSec, partsOf } from './events'
import type { Flash } from './events'
import { Finish, Head, InLine, Left, PromptLine, Slip, Tools, Work, handsSay, headName, jobName } from './parts'
import { useTypist } from './typist'
import { justDone, lastSaid, questionOf, slipOf, termState, toolParts } from './view'

/** A plain edit, "Edit(Workspace/Cheese) +12 -3", says nothing. */
const PLAIN = /\) \+\d+ -\d+$/

/** What Claude is at, in its own words: the last line that says something. */
function nowOf(t: Terminal): string {
  const says = (l: Line): boolean => l.kind !== 'you' && l.kind !== 'receipt' && l.kind !== 'own' && l.text !== '' && !PLAIN.test(l.text)
  const last = t.job ? ([...t.lines].reverse().find(says) ?? lastSaid(t)) : lastSaid(t)
  const p = last.kind === 'tool' ? toolParts(last.text) : null
  const text = p ? p.rest || p.arg : questionOf(last)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** A long report comes sentence by sentence, each for so many seconds: "I kept the trash." was behind three dots. */
const PART_SEC = 3.6
const partNow = (text: string, sec: number): string => {
  const parts = partsOf(text)
  return parts[Math.floor(sec / PART_SEC) % parts.length]!
}
/** What a headline quotes, once through while it stands. */
const partOf = (f: Flash, sec: number): string | null => {
  if (!f.line) return null
  const parts = partsOf(f.line)
  return parts[Math.min(parts.length - 1, Math.floor(((sec - f.at) / flashSec(f)) * parts.length))]!
}

const KEEP = 30

/** A scene, what he has made, what he asks, or him at work. */
const whichCard = (s: GameState, t: Terminal): string => {
  const state = termState(s, t)
  return t.scene?.kind ?? (finishedIn(s, t.id) ? 'made' : state === 'ask' || state === 'steer' ? state : 'work')
}

/**
 * The pointer has come to the card as it is now: onto it, or out of a rest on it. Only then has it the switches. Where the card has changed
 * under the hand, they stood in the place of the answer it had just clicked, and over what he said to it (2026-12-29). And for a moment a press goes through them to
 * the card: whoever moves there and clicks means him, and had opened a third terminal and paused them all (a newcomer, 2026-12-29).
 */
const ARMS_MS = 600
function usePointer(which: string) {
  const [came, setCame] = useState(false)
  const moved = useRef(-Infinity)
  const at = useRef(-Infinity)
  useBeforePaint(() => setCame(false), [which])
  return {
    came,
    armed: came && performance.now() - at.current > ARMS_MS,
    on: {
      onPointerMove: () => {
        if (performance.now() - moved.current > RESTS_MS) {
          if (!came) at.current = performance.now()
          setCame(true)
        }
        moved.current = performance.now()
      },
      onPointerLeave: () => void (moved.current = -Infinity),
    },
  }
}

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
  const { t14, t32 } = useGrid()
  const t = termOf(s, Number(pane.slice(5)))
  const pointer = usePointer(t ? whichCard(s, t) : '')
  if (!t) return null
  const state = termState(s, t)
  const focused = s.desk.focus === pane
  const asks = state === 'ask' || state === 'steer'
  const name = jobName(s, t)
  const scene = t.scene && { kind: t.scene.kind, pick: t.scene.pick, sec: AGENTS.sceneSec - t.scene.left }
  const done = !t.job && t.lines.length > 0
  const cls = `sm-place term${pointer.came ? ' came' : ''}${pointer.armed ? ' armed' : ''}${focused ? ' focus' : ''}${asks ? ' ask' : ''}${loud ? ' loud' : ''}${done ? ' done' : ''}${size === 'card' ? '' : ` ${size}${scene?.kind === 'crash' ? ' crashed' : ''}`}`
  const press = {
    'data-pane': pane,
    'data-row': pane,
    onPointerDown: (e: React.PointerEvent) => onLift(e, pane),
    ...pointer.on,
  }
  if (size !== 'card')
    return (
      <div className={cls} title={name} {...press}>
        {scene?.kind !== 'crash' && (
          <span className={`mini${t.job || justDone(t) ? '' : ' low'}`}>
            <Guy s={s} t={t} />
          </span>
        )}
        <div className="job">
          {size === 'small' && <b><Head text={headName(s, t)} /></b>}
          <Left s={s} t={t} />
        </div>
        <Num pane={pane} small />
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
  if (asks && !scene)
    return (
      <div className={cls} data-state={state} {...press}>
        <Whole
          s={s}
          t={t}
          keys={focused}
          cap={!focused && loud && <kbd className="sm-cap">{keyCap(pane)}</kbd>}
          line={<PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />}
          most={t32}
        />
        <Num pane={pane} />
        {focused && <Hand onAir={false} />}
      </div>
    )
  // The line under the bar: a moment, else what the hands should know, else the name.
  const flash = flashOf(s, t.id), head = headName(s, t)
  const hands = focused ? handsSay(s, t, typist) : null
  const slip = scene ? null : slipOf(s, t)
  return (
    <div className={cls} data-state={state} {...press}>
      <Work s={s} t={t} />
      <div className="job">
        {flash ? <b className={`flash ${flash.tone}`} style={{ '--n': flash.head.length } as CSSProperties}>{flash.head}</b> : hands ? <b className="warn">{hands}</b> : <b style={{ '--n': head.length } as CSSProperties}><Head text={head} /></b>}
        {t.next && !focused && <i className="tm-plus" title={t.next.text}>+1</i>}
        <Left s={s} t={t} />
      </div>
      <p className="now" data-nofit>
        {s.build.launch ? LAUNCH_NOW[t.id - 1] : (flash && partOf(flash, s.clock.sec)) ?? partNow(nowOf(t), s.clock.sec)}
      </p>
      {focused && <InLine t={t} />}
      <PromptLine t={t} typist={typist} focused={focused} keep={KEEP} />
      {slip && <Slip slip={slip} most={focused ? 1.25 * t14 : 1.2 * t32} />}
      <Tools s={s} />
      {scene && <Crash words={CRASHES[scene.pick % CRASHES.length]!} sec={scene.sec} card />}
      <Num pane={pane} />
      {focused && <Hand onAir={false} />}
    </div>
  )
}
