// Type mode's text to type (user, 2026-11-30: "type the words instead of keyboard mashing"), drawn after what a prompt
// or a reply has typed: the next letter in a box (it is the cursor), a wrong key struck through in red before it until
// a right key or Backspace, a hungry fumble as a wobble, and the rest of a word Space would finish for you underlined.
// The screen draws what is typed; this draws what is not.
import { cx } from '../kit'
import { completesTo, cursorAt } from './model'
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
  /** The last fumble's number on this letter, to replay its wobble; null for none. */
  fumble: number | null
  /** Show at most this many characters ahead. */
  max?: number
  className?: string
}

export function TypeAhead({ text, at, credit, ratio, mark, fumble, max = 120, className }: TypeAheadProps) {
  if (at >= text.length) return null
  const c = cursorAt(text, at)
  const end = Math.min(text.length, at + max)
  const filled = text.slice(at, c) // punctuation the next key fills in on its way
  const next = text[c] ?? ''
  const done = completesTo(text, at, credit, ratio)
  const finish = done !== null ? text.slice(c + 1, done) : ''
  const restFrom = done !== null ? done : c + 1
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
          key={mark ? `m${mark.n}` : fumble !== null ? `f${fumble}` : 'n'}
          className={cx('tt-next', next === ' ' && 'tt-space', mark && 'tt-wrong', !mark && fumble !== null && 'tt-fumble', done !== null && 'tt-finish')}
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
      {restFrom < end && <span className="tt-rest">{text.slice(restFrom, end)}</span>}
      {end < text.length && <span className="tt-rest">…</span>}
    </span>
  )
}
