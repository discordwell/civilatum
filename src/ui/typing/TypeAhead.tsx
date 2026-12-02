// Type mode's text to type (user, 2026-11-30: "type the words instead of keyboard mashing"), drawn after what a prompt
// or a reply has typed: the next letter in a box (it is the cursor), a wrong key struck through in red before it until
// a right key or Backspace, the rest of a word Space would finish for you underlined, and hangry, fog past the word you
// are on. The screen draws what is typed; this draws what is not.
import { cx } from '../kit'
import { clearTo, completesTo, cursorAt } from './model'
import type { Mark } from './hands'
import './typing.css'

export interface TypeAheadProps {
  /** The whole text: what is typed, then what is not. */
  text: string
  /** How many characters of it are typed. */
  at: number
  credit: number
  ratio: number
  mark: Mark | null
  /** Hangry: the text past the word you are on is fog, so you cannot read ahead. */
  fog?: boolean
  /** Show at most this many characters ahead. */
  max?: number
  className?: string
}

export function TypeAhead({ text, at, credit, ratio, mark, fog = false, max = 120, className }: TypeAheadProps) {
  if (at >= text.length) return null
  const c = cursorAt(text, at)
  const end = Math.min(text.length, at + max)
  const filled = text.slice(at, c) // punctuation the next key fills in on its way
  const next = text[c] ?? ''
  const done = completesTo(text, at, credit, ratio)
  const finish = done !== null ? text.slice(c + 1, done) : ''
  const restFrom = done !== null ? done : c + 1
  const fogFrom = fog ? Math.max(restFrom, Math.min(end, clearTo(text, at))) : end
  return (
    <span className={cx('tt', className)}>
      {filled && <span className="tt-rest">{filled}</span>}
      {mark && (
        <s key={mark.n} className="tt-typo">
          {mark.key === ' ' ? '␣' : mark.key}
        </s>
      )}
      {next && (
        <span
          key={mark ? `m${mark.n}` : 'n'}
          className={cx('tt-next', next === ' ' && 'tt-space', mark && 'tt-wrong', done !== null && 'tt-finish')}
        >
          {next}
        </span>
      )}
      {finish && <span className="tt-finish">{finish}</span>}
      {done !== null && (
        <span className="tt-space-hint" aria-hidden="true">
          ␣
        </span>
      )}
      {restFrom < fogFrom && <span className="tt-rest">{text.slice(restFrom, fogFrom)}</span>}
      {fogFrom < end && (
        <span className="tt-fog" aria-hidden="true">
          {text.slice(fogFrom, end)}
        </span>
      )}
      {end < text.length && <span className={fog ? 'tt-fog' : 'tt-rest'}>…</span>}
    </span>
  )
}
