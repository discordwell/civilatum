// The parts a terminal is made of, on the stream and as a card: Claude at work on the bar of his prompt, what it
// builds with its seconds, the line that is typed, and what the hands can do to it.
import type { CSSProperties } from 'react'
import { FEATURES } from '../../../builds'
import { JOB_PARTS } from '../../../content/coding'
import { AGENTS, burnRate, jobLeft, promptPower } from '../../../sim/systems/agents'
import type { Slip as SlipOf, Terminal } from '../../../sim/systems/agents/types'
import type { GameState } from '../../../sim/types'
import { Fit } from '../../desk/Fit'
import { Icon } from '../../icons'
import { MINUS, fmtMoney } from '../../format'
import { altCap } from '../../KeyCap'
import { act, getState } from '../../store'
import { refusalOf } from './events'
import type { Finished } from './events'
import { Guy, Made } from './scenes/Guy'
import type { Typist } from './typist'
import { markOn } from './typist'
import { anotherTerminal, canSend, featureOf, justDone, keysToSend, promptParts, termState } from './view'
import type { Room } from './view'

/** What it builds, by name. */
export const jobName = (s: GameState, t: Terminal): string => {
  const f = featureOf(s, t)
  if (!f) return `claude ${t.id}`
  // Two of them on one thing have a part of it each: "Car" and "Wheels". A stranger had two cards that both said Car (2026-12-29).
  const before = s.agents.terminals.filter((o) => o.id < t.id && featureOf(s, o) === f).length
  return before ? JOB_PARTS[f][Math.min(before, 3) - 1]! : FEATURES[f].name
}
/** The same with how far it is, and over a sleeping Claude, who has just said something about what was before, what is next: two newcomers saw no link between a
 * card's name and its words (2026-12-29). */
export function headName(s: GameState, t: Terminal): string {
  const f = featureOf(s, t), name = jobName(s, t)
  if (!f) return name
  // Begun and not finished: how far it is. Whoever had sent two prompts for it saw no sign of either (a stranger, 2026-12-29).
  const { done } = s.build.features[f], pct = Math.floor((100 * done) / FEATURES[f].points)
  // At work too: "Car, 1 s", and then he slept, and she thought that the car game was finished (a newcomer, 2026-12-29). A part of it has no share of its own.
  if (t.job || justDone(t)) return pct < 100 && name === FEATURES[f].name ? `${name}, ${pct}%` : name
  return done > 0 && pct < 100 ? `${name}, ${pct}%. Go on?` : `Next: ${name}`
}

/** That name as it stands on a card: where it is too long the name gives way and not how far it is. */
export function Head({ text }: { text: string }) {
  const [, name, pct] = /^(.*), (\d+%)$/.exec(text) ?? []
  return pct ? (
    <>
      <span className="of">{name}</span>
      <span className="pct">{pct}</span>
    </>
  ) : (
    <>{text}</>
  )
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

/** The sheet he has just stamped, held out for you to read (content/allowed.ts). It wants nothing: no key, no colour of what asks. */
export function Slip({ slip: { text, sum }, most }: { slip: SlipOf; most: number }) {
  return (
    <div className="tm-slip" role="status" key={text}>
      <Fit className="tm-slip-text" text={text} most={most} />
      <i>
        {sum !== undefined && <b className={sum < 0 ? 'out' : ''}>{`${sum < 0 ? MINUS : '+'}${fmtMoney(Math.abs(sum))}`}</b>}
        <span aria-hidden>OK</span>
      </i>
    </div>
  )
}

/** The seconds left to work, or what holds it. */
export function Left({ s, t }: { s: GameState; t: Terminal }) {
  if (t.scene?.kind === 'crash') return <em aria-label="Crashed">:(</em>
  const state = termState(s, t)
  if (!t.job) return justDone(t) ? <em className="ok">✓</em> : null
  if (state === 'paused') return <em className="held">Paused</em>
  // With $681 in hand and "No money" on three cards a stranger did not know what they were waiting for (2026-12-29).
  if (state === 'money') return <em className="held">{t.job.needs ? <><span>Needs </span>{fmtMoney(t.job.needs)}</> : 'No money'}</em>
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

/** So many wrong keys in a row: he does not know that it takes these letters. */
const LOST = 6

/** One line for the hands: why a key did nothing, or what Enter does here besides send. */
export function handsSay(s: GameState, t: Terminal, typist: Typist): string | null {
  if (typist.late) return 'Too late: the wrong turn landed'
  // The first prompt took any key; whoever goes on like that hits nothing but red (three newcomers, 2026-12-29).
  if ((markOn(typist.mark, t.prompt)?.n ?? 0) >= LOST) return `Type the letters you see. Or ${altCap('T')}: then any key will do.`
  const refused = refusalOf(s, t.id)
  if (refused) return refused
  if (t.prompt.kind === 'steer') return '↵ before it lands'
  if (!t.job || t.job.own || t.prompt.at === 0 || keysToSend(t.prompt) > 0) return null
  return t.next ? '↵ interrupts Claude' : '↵ he does it next'
}

/** What he typed ahead, in line behind what Claude is at. */
export const InLine = ({ t }: { t: Terminal }) =>
  t.next ? (
    <p className="tm-inline" data-nofit>
      <b>Next</b> {t.next.text}
    </p>
  ) : null

/** A switch's key, with Alt: on it while Alt is held. */
const Key = ({ k }: { k: string }) => (
  <kbd className="tm-key" aria-hidden="true">
    {k}
  </kbd>
)

/** The switches: Fast and PAUSE IT for every terminal, and another one while there is room for it. */
export function Tools({ s }: { s: GameState }) {
  const a = s.agents
  return (
    <span className="tm-tools" data-keeps-keys>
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
        <button
          className={a.paused ? 'on' : ''}
          title={`Every terminal: ${altCap('P')}`}
          onClick={() => act({ type: 'agents/pause', paused: !a.paused })}
        >
          <Key k="P" />
          {a.paused ? 'Resume' : 'PAUSE IT'}
        </button>
      )}
      {a.terminals.length < AGENTS.maxTerminals && (
        <button
          aria-label="Another terminal"
          title={`Another terminal: ${altCap('C')}. Each one at work costs this.`}
          onClick={() => anotherTerminal(getState()).forEach(act)}
        >
          <Key k="C" />
          <Icon name="plus" size={12} />
          Terminal <i>−{fmtMoney(burnRate(s))}/s</i>
        </button>
      )}
    </span>
  )
}
