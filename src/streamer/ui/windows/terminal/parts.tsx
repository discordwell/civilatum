// The parts a terminal is made of, on the stream and as a card: Claude at work on the bar of his prompt, what it
// builds with its seconds, the line that is typed, and what the hands can do to it.
import type { CSSProperties } from 'react'
import { FEATURES } from '../../../builds'
import { AGENTS, jobLeft, promptPower, showingTurn } from '../../../sim/systems/agents'
import type { Terminal } from '../../../sim/systems/agents/types'
import type { GameState } from '../../../sim/types'
import { Icon } from '../../icons'
import { act, getState } from '../../store'
import { refusalOf } from './events'
import type { Finished } from './events'
import { Guy, Made } from './scenes/Guy'
import type { Typist } from './typist'
import { markOn } from './typist'
import { canSend, featureOf, justDone, keysToSend, promptParts, termState } from './view'
import type { Room } from './view'

/** What it builds, by name. */
export const jobName = (s: GameState, t: Terminal): string => {
  const f = featureOf(s, t)
  return f ? FEATURES[f].name : `claude ${t.id}`
}

/** Claude on the bar of his prompt. */
export function Work({ s, t }: { s: GameState; t: Terminal }) {
  return (
    <div className="tm-work">
      <Guy s={s} t={t} />
      {(t.job || justDone(t)) && <Passes t={t} />}
    </div>
  )
}

/**
 * A finished feature: he holds it up, and its name stands beside it. `at`: the part of the box that your face leaves
 * free.
 */
export function Finish({ s, f, at }: { s: GameState; f: Finished; at?: Room }) {
  const name = FEATURES[f.feature].name
  // A long word sets the size, so that it stands whole.
  const fit = Math.min(1, 9 / Math.max(...name.split(' ').map((w) => w.length)))
  return (
    <div className="tm-made" role="status" key={f.at}>
      <div className="tm-made-at" style={at && { left: at.x, top: at.y, width: at.w, height: at.h }}>
        <div>
          <Made feature={f.feature} sec={s.clock.sec - f.at} />
          <b style={{ '--fit': fit.toFixed(2) } as CSSProperties}>{name}</b>
        </div>
      </div>
    </div>
  )
}

/** The passes of the prompt as one bar in as many parts, filled as far as the work is. */
export function Passes({ t }: { t: Terminal }) {
  const job = t.job
  const n = Math.ceil((job?.sec ?? AGENTS.jobSec) / AGENTS.passSec)
  const done = job ? job.done / AGENTS.passSec : n
  return (
    <div className="tm-passes" style={{ '--n': n } as CSSProperties} aria-label="The passes of this prompt">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ '--f': Math.max(0, Math.min(1, done - i)).toFixed(3) } as CSSProperties} />
      ))}
    </div>
  )
}

/** The seconds left to work, or what holds it. */
export function Left({ s, t }: { s: GameState; t: Terminal }) {
  const state = termState(s, t)
  if (!t.job) return justDone(t) ? <em className="ok">✓</em> : null
  if (state === 'paused') return <em className="held">Paused</em>
  if (state === 'money') return <em className="held">No money</em>
  return <em>{Math.max(1, Math.ceil(jobLeft(s, t.job)))} s</em>
}

/** How far from white to gold the typed words are: all the way at a full prompt. */
const goldOf = (chars: number): number => Math.min(1, (promptPower(chars) - promptPower(0)) / (1 - promptPower(0)))

/**
 * The line to type: what is typed, over what xQc would say. It turns to gold as the prompt gets stronger, and Enter's
 * cap lands on it when it can be sent.
 */
export function PromptLine({ t, typist, focused, keep }: { t: Terminal; typist: Typist; focused: boolean; keep: number }) {
  const p = t.prompt
  const parts = promptParts(p, keep)
  const marked = markOn(typist.mark, p)
  const sends = focused && canSend(t)
  const cls = `tm-type${p.kind === 'steer' ? ' steer' : ''}${focused ? ' focus' : ''}${typist.mode === 'mash' ? ' mash' : ''}`
  return (
    <div className={cls} style={{ '--gold': `${Math.round(100 * goldOf(p.at))}%` } as CSSProperties}>
      <p data-nofit>
        <span className="tm-caret">›</span>
        {parts.cut && '…'}
        <b>
          {parts.typed}
          {parts.filled}
        </b>
        {marked && <s>{marked.key === ' ' ? '␣' : marked.key}</s>}
        {parts.next && (
          <span key={marked ? `m${marked.n}` : 'n'} className={`tm-next${focused ? ' on' : ''}${marked ? ' wrong' : ''}`}>
            {parts.next}
          </span>
        )}
        {parts.rest}
      </p>
      {sends && <kbd className="sm-cap tm-enter">↵</kbd>}
    </div>
  )
}

/** The other length of prompt, offered while the line is empty. */
export function Length({ t }: { t: Terminal }) {
  if (t.prompt.at > 0 || t.prompt.kind === 'steer') return <span />
  const long = t.form === 'long'
  const swap = (): void => act({ type: 'agents/form', term: t.id, form: long ? 'short' : 'long' })
  return (
    <button className="tm-length" data-keeps-keys onClick={swap}>
      {long ? 'shorter' : 'longer'} <kbd className="sm-key">\</kbd>
    </button>
  )
}

/** One line for the hands: why a key did nothing, or what Enter does here besides send. */
export function handsSay(s: GameState, t: Terminal, typist: Typist): string | null {
  if (typist.late) return 'Too late: the wrong turn landed'
  const refused = refusalOf(s, t.id)
  if (refused) return refused
  if (t.prompt.kind === 'steer') return '↵ before it lands'
  return t.job && t.prompt.at > 0 && keysToSend(t.prompt) === 0 ? '↵ interrupts Claude' : null
}

/** Another terminal, up to four, for nothing. It takes the keys. */
function openTerminal(): void {
  const had = new Set(getState().agents.terminals.map((t) => t.id))
  act({ type: 'agents/open' })
  const t = getState().agents.terminals.find((x) => !had.has(x.id))
  if (t) act({ type: 'desk/focus', pane: `term:${t.id}` })
}

/** The switches: Fast and PAUSE IT for every terminal, and another one. */
export function Tools({ s }: { s: GameState }) {
  const a = s.agents
  return (
    <span className="tm-tools" data-keeps-keys>
      <button
        className={a.fast ? 'on' : ''}
        aria-pressed={a.fast}
        onClick={() => act({ type: 'agents/fast', on: !a.fast })}
        title={`${a.fast ? 'Fast' : 'Regular'}, every terminal. Fast is ${AGENTS.fastSpeed}x the speed and ${AGENTS.fastCost}x the money.`}
      >
        <Icon name="bolt" size={12} />
        Fast
      </button>
      {(a.paused || a.terminals.some((x) => x.job)) && (
        <button className={a.paused ? 'on' : ''} onClick={() => act({ type: 'agents/pause', paused: !a.paused })}>
          {a.paused ? 'Resume' : 'PAUSE IT'}
        </button>
      )}
      {a.terminals.length < AGENTS.maxTerminals && (
        <button aria-label="Another terminal" title="Another terminal" onClick={openTerminal}>
          <Icon name="plus" size={12} />
        </button>
      )}
    </span>
  )
}

/** The seconds left to shout a wrong turn down, as a share. */
export const turnLeft = (t: Terminal): number => {
  const turn = showingTurn(t.job)
  return turn ? turn.left / AGENTS.steerSec : 0
}
