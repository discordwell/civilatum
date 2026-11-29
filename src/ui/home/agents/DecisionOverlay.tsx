// The decision card, large, over the home laptop's workspace. It opens when the focused agent is deciding: the
// agent's message on the left as terminal text (prose in its voice, code and shell output in a well), the question
// and the options on the right. Digits answer once the card is armed (its option numbers light up a moment after it
// appears; clicks count at once); Tab leaves it for later. After a decision it shows the call, the outcome and the
// reason for a few seconds.
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import type { DecisionCard } from '../../../content/types'
import type { Agent, GameState } from '../../../sim/types'
import { Button, Choice, cx } from '../../kit'
import { tap } from './hands'
import type { DecisionResult } from './juice'
import { cardBlocks, inlineCode } from './model'

export interface DecisionOverlayProps {
  s: GameState
  agent: Agent
  card: DecisionCard | undefined
  /** Set once the decision is made. */
  result: DecisionResult | null
  /** The keys answer it: false for a moment after it appears, so a digit meant for something else cannot. */
  armed: boolean
  /** Other agents waiting on a decision. */
  queue: Agent[]
  onPick: (optionId: string) => void
  onPunt: () => void
  onLater: () => void
  onClose: () => void
  /** The home toasts: in the space above the card, so none ever covers it or moves it. */
  toasts?: ReactNode
}

export function DecisionOverlay({ s, agent, card, result, armed, queue, onPick, onPunt, onLater, onClose, toasts }: DecisionOverlayProps) {
  const done = result !== null
  const n = card?.options.length ?? 0
  return (
    <div className="do-layer" role="dialog" aria-modal="false" aria-label={`${agent.name} needs a decision`}>
      <div className="do-backdrop" onClick={done ? onClose : undefined} />
      {/* The card sits between two equal spaces, so toasts coming and going above it never move it under the mouse. */}
      <div className="do-above">{toasts}</div>
      <article className={cx('do-card', done && (result.correct ? 'is-right' : 'is-wrong'), !done && !armed && 'is-arming')}>
        <header className="do-head">
          <span className="do-mark" aria-hidden="true">
            ◆
          </span>
          <span className="do-title">
            <b>{agent.name}</b> {done ? (result.by === 'punt' ? 'made the call for you' : 'got your call') : 'needs a decision'}
          </span>
          {card && <span className="do-topic">{card.topic}</span>}
          {card && (
            <span className="do-diff" title={`Difficulty ${card.difficulty} of 3`}>
              {[1, 2, 3].map((d) => (
                <i key={d} className={cx(d <= card.difficulty && 'is-on')} />
              ))}
            </span>
          )}
          <span className="do-gap" />
          {!done && queue.length > 0 && (
            <span className="do-queue">
              also waiting
              {queue.map((q) => (
                <button key={q.id} type="button" className="do-q" onMouseDown={(e) => e.preventDefault()} onClick={() => tap({ type: 'player/focusAgent', agentId: q.id })}>
                  {q.name}
                </button>
              ))}
            </span>
          )}
          {done ? (
            <Button size="sm" variant="primary" onClick={onClose}>
              back to work
            </Button>
          ) : (
            <Button size="sm" keyHint="Tab" onClick={onLater} title="Leave this card and move to the next pane">
              decide later
            </Button>
          )}
        </header>

        <div className="do-cols">
          <section className="do-msg" aria-label={`${agent.name} says`}>
            <div className="do-msg-head">
              <span className="do-prompt-dot" />
              {agent.name} <span>~/civilatum</span>
            </div>
            <div className="do-msg-body">{card ? <Message text={card.agent} /> : <MissingCard agent={agent} />}</div>
          </section>

          <section className="do-ask">
            {done ? (
              <div className={cx('do-verdict', result.correct ? 'is-right' : 'is-wrong')}>{result.correct ? 'Right call.' : 'Wrong call.'}</div>
            ) : (
              <h3 className="do-question">{card ? card.question : 'It lost the card it meant to show you.'}</h3>
            )}
            {done && card && <h3 className="do-question do-question-small">{card.question}</h3>}
            <div className="do-opts">
              {card?.options.map((o, i) => (
                <Choice
                  key={o.id}
                  k={String(i + 1)}
                  label={o.text}
                  disabled={done && !o.correct && result.picked !== o.id}
                  aria-disabled={done}
                  selected={done && result.picked === o.id}
                  mark={done ? (o.correct ? 'right' : result.picked === o.id ? 'wrong' : undefined) : undefined}
                  onClick={() => {
                    if (!done) onPick(o.id)
                  }}
                />
              ))}
              {!done && (
                <Choice
                  k="0"
                  className="do-punt"
                  label="You decide"
                  detail={`${agent.name} picks. It is right about ${Math.round(s.mods.puntAccuracy * 100)}% of the time.`}
                  onClick={onPunt}
                />
              )}
            </div>
            {done ? (
              <div className="do-after">
                {agent.lastOutcome && <p className="do-outcome">{agent.lastOutcome}</p>}
                {card && <p className="do-why">{card.explanation}</p>}
              </div>
            ) : (
              <p className="do-foot">{n > 0 ? `Read it, then press ${n === 2 ? '1 or 2' : `1 to ${n}`}. A right call needs no typing and runs longer.` : 'Let it decide, or come back later.'}</p>
            )}
          </section>
        </div>
      </article>
      <div className="do-below" />
    </div>
  )
}

function MissingCard({ agent }: { agent: Agent }) {
  return (
    <>
      {agent.lines.slice(-6).map((l, i) => (
        <p key={i} className="do-line">
          {l.text}
        </p>
      ))}
    </>
  )
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineCode(text).map((r, i) =>
        r.code ? (
          <code key={i} className="do-icode">
            {r.text}
          </code>
        ) : (
          <Fragment key={i}>{r.text}</Fragment>
        ),
      )}
    </>
  )
}

/** One line of a code well: a shell prompt in mint, a diff sign in its colour, a trailing comment dimmed. */
function CodeLine({ line, diff }: { line: string; diff: boolean }) {
  if (line.startsWith('$ ')) {
    return (
      <div className="do-cl do-cl-cmd">
        <span className="do-ps">$</span> {line.slice(2)}
      </div>
    )
  }
  const sign = diff && /^[+-] /.test(line) ? line[0] : ''
  const at = line.search(/\s\/\/\s/)
  const body = at > 0 ? line.slice(0, at) : line
  const comment = at > 0 ? line.slice(at) : ''
  return (
    <div className={cx('do-cl', sign === '+' && 'do-cl-add', sign === '-' && 'do-cl-del')}>
      {body}
      {comment && <span className="do-cm">{comment}</span>}
    </div>
  )
}

function dedent(lines: string[]): string[] {
  const indent = Math.min(...lines.map((l) => /^\s*/.exec(l)![0].length))
  return lines.map((l) => l.slice(indent))
}

function Message({ text }: { text: string }) {
  return (
    <>
      {cardBlocks(text).map((b, i) => {
        if (b.kind === 'prose') {
          return (
            <p key={i} className="do-p">
              {b.lines.map((l, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  <Inline text={l} />
                </Fragment>
              ))}
            </p>
          )
        }
        const lines = b.kind === 'cmd' ? [`$ ${b.cmd}`, ...(b.output.length ? dedent(b.output) : [])] : dedent(b.lines)
        const diff = lines.some((l) => l.startsWith('+ ')) && lines.some((l) => l.startsWith('- '))
        return (
          <pre key={i} className="do-code">
            {lines.map((l, j) => (
              <CodeLine key={j} line={l} diff={diff} />
            ))}
          </pre>
        )
      })}
    </>
  )
}
