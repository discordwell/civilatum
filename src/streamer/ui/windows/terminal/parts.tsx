// The parts a terminal is made of, on the stream and as a card: the job with its seconds, the line that is typed, and what
// the hands can do to it.
import type { CSSProperties } from 'react'
import { AGENTS, jobLeft, showingTurn } from '../../../sim/systems/agents'
import type { Terminal } from '../../../sim/systems/agents/types'
import type { GameState } from '../../../sim/types'
import { Icon } from '../../icons'
import { altCap } from '../../KeyCap'
import { act, getState } from '../../store'
import { refusalOf } from './events'
import { flipTypingMode } from './typing'
import type { Typist } from './typist'
import { markOn } from './typist'
import { anotherTerminal, busyNote, featureOf, keysToSend, promptParts, termState, ticketLabel } from './view'

/** What it builds, by name. */
export const jobName = (s: GameState, t: Terminal): string => {
  const f = featureOf(s, t)
  return f ? ticketLabel(f).name : `claude ${t.id}`
}

/** The passes of the prompt as one bar in as many parts, filled as far as the work is. */
export function Passes({ t }: { t: Terminal }) {
  const job = t.job
  const n = Math.ceil((job?.sec ?? AGENTS.jobSec) / AGENTS.passSec)
  const done = job ? job.done / AGENTS.passSec : t.lines.length > 0 ? n : 0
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
  if (!t.job) return t.lines.length > 0 ? <em className="ok">✓</em> : <em />
  if (state === 'paused') return <em className="held">Paused</em>
  if (state === 'money') return <em className="held">No money</em>
  return <em>{Math.max(1, Math.ceil(jobLeft(s, t.job)))} s</em>
}

/** The line to type: what is typed, white, over what xQc would say. */
export function PromptLine({ t, typist, focused, keep }: { t: Terminal; typist: Typist; focused: boolean; keep: number }) {
  const p = t.prompt
  const parts = promptParts(p, keep)
  const marked = markOn(typist.mark, p)
  return (
    <p className={`tm-type${p.kind === 'steer' ? ' steer' : ''}${focused ? ' focus' : ''}${typist.mode === 'mash' ? ' mash' : ''}`} data-nofit>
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
  )
}

const moreKeys = (n: number) => `${n} more key${n === 1 ? '' : 's'}`

/** One line for the hands: why a key did nothing, what Enter does now, and what it costs in a terminal at work. */
export function handsSay(s: GameState, t: Terminal, typist: Typist): { text: string; warn?: boolean } {
  if (typist.late) return { text: 'Too late: the wrong turn landed', warn: true }
  const refused = refusalOf(s, t.id)
  if (refused) return { text: refused, warn: true }
  const p = t.prompt
  if (p.kind === 'steer') return { text: '↵ before it lands', warn: true }
  const short = keysToSend(p)
  const note = busyNote(s, t)
  if (note) {
    // Sent into a job, the prompt is spent and Claude reads it all again.
    const cost = `↵ interrupts it: ${note.reread} s re-read, billed`
    return p.at === 0 ? { text: 'Working' } : { text: short > 0 ? `${moreKeys(short)}, then ${cost}` : cost, warn: true }
  }
  return { text: short > 0 ? `${moreKeys(short)} to send` : '↵ sends' }
}

/** A switch's key, with Alt: on it while Alt is held. */
const Key = ({ k }: { k: string }) => (
  <kbd className="tm-key" aria-hidden="true">
    {k}
  </kbd>
)

/** Another terminal, while there is room for one. */
export function More({ s }: { s: GameState }) {
  if (s.agents.terminals.length >= AGENTS.maxTerminals) return null
  return (
    <span className="tm-tools" data-keeps-keys>
      <button aria-label="Another terminal" title={`Another terminal: ${altCap('C')}`} onClick={() => anotherTerminal(getState()).forEach(act)}>
        <Key k="C" />
        <Icon name="plus" size={12} />
      </button>
    </span>
  )
}

/** The switches: how the prompt is typed and how long it is, and Fast and PAUSE IT for every terminal. */
export function Tools({ s, t, typist }: { s: GameState; t: Terminal; typist: Typist }) {
  const { mode } = typist
  const a = s.agents
  return (
    <span className="tm-tools" data-keeps-keys>
      {a.everSent && (
        <button onClick={flipTypingMode} title={`${mode === 'type' ? 'Type the prompt letter by letter, or mash any keys instead' : 'Any key types the next letter, or type it yourself'}: ${altCap('T')}`}>
          <Key k="T" />
          {mode === 'type' ? 'Type' : 'Mash'}
        </button>
      )}
      <button onClick={() => act({ type: 'agents/form', term: t.id, form: t.form === 'short' ? 'long' : 'short' })} title="Shout or ramble: \">
        {t.form === 'short' ? 'Shout' : 'Ramble'}
      </button>
      <button
        className={a.fast ? 'on' : ''}
        aria-pressed={a.fast}
        onClick={() => act({ type: 'agents/fast', on: !a.fast })}
        title={`${a.fast ? 'Fast' : 'Regular'}, every terminal: ${altCap('F')}. Fast is ${AGENTS.fastSpeed}x the speed and ${AGENTS.fastCost}x the money.`}
      >
        <Key k="F" />
        <Icon name="bolt" size={12} />
        Fast
      </button>
      {(a.paused || a.terminals.some((x) => x.job)) && (
        <button className={a.paused ? 'on' : ''} title={`Every terminal: ${altCap('P')}`} onClick={() => act({ type: 'agents/pause', paused: !a.paused })}>
          <Key k="P" />
          {a.paused ? 'Resume' : 'PAUSE IT'}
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
