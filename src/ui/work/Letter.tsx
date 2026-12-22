// A letter from Congress in the inbox. (user, 2026-12-22) "letters from congress are kind of like the boss of emails lol": the
// Subcommittee's name over a bar that shortens with every proper answer, one question at a time, three answers, no mashing.
import { LETTER, LETTER_QUESTIONS } from '../../content/letter'
import { WORK } from '../../sim/systems/work'
import type { Email, GameState } from '../../sim/types'
import { Choice, cx } from '../kit'
import './Letter.css'

/** What stands at each place of a question: the proper answer or a slip, as the letter shuffled them. */
function answersOf(q: { id: string; order: number[] }): { ask: string; answers: string[] } {
  const def = LETTER_QUESTIONS.find((x) => x.id === q.id)!
  const texts = [def.proper, ...def.slips]
  return { ask: def.ask, answers: q.order.map((n) => texts[n]!) }
}

export function LetterCard({ e, s, onAnswer }: { e: Email; s: GameState; onAnswer: (e: Email, choice: number) => void }) {
  const l = e.letter!
  const q = l.questions[l.at]
  if (!q) return null
  const { ask, answers } = answersOf(q)
  const said = l.said
  const arming = said !== null && s.clock.elapsedSec - said.sec < WORK.letter.armSec
  const left = l.questions.length - l.at
  return (
    <section key={said && !said.ok ? `slip ${said.sec}` : 'letter'} className={cx('cong', said && !said.ok && 'cong-slip')} data-letter={l.at} aria-label="A letter from Congress">
      <header className="cong-boss">
        <Gavel />
        <b>{LETTER.by}</b>
        <span className="cong-bar" role="meter" aria-label="Questions left" aria-valuemin={0} aria-valuemax={l.questions.length} aria-valuenow={left}>
          {l.questions.map((x, i) => (
            <i key={x.id} className={i < left ? '' : 'cong-gone'} />
          ))}
        </span>
      </header>
      <p className="cong-opener">{l.opener}</p>
      <h3 key={q.id} className="cong-ask">
        {ask}
      </h3>
      <div className="cong-answers">
        {answers.map((text, place) => {
          const struck = l.struck.includes(place)
          return (
            <Choice
              key={text}
              world="gov"
              k={String(place + 1)}
              label={text}
              mark={struck ? 'wrong' : undefined}
              disabled={struck || arming}
              onClick={(ev) => {
                ev.stopPropagation()
                onAnswer(e, place)
              }}
            />
          )
        })}
      </div>
      <p className={cx('cong-said', said && (said.ok ? 'cong-ok' : 'cong-bad'))} role="status">
        {said?.text ?? 'It goes on the record.'}
      </p>
    </section>
  )
}

/** Drawn here: a gavel over a spreadsheet's grid. Nobody's seal. */
function Gavel() {
  return (
    <svg viewBox="0 0 48 48" className="cong-gavel" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#f4ecd8" />
      <path d="M10 18h28M10 26h28M10 34h28M18 11v28M30 11v28" stroke="#cdbf9d" strokeWidth="1.6" />
      <g transform="rotate(-38 24 24)" fill="#6b2a1c">
        <rect x="12" y="15" width="17" height="12" rx="2" />
        <rect x="10" y="14" width="4" height="14" rx="1.5" fill="#8a3a26" />
        <rect x="27" y="14" width="4" height="14" rx="1.5" fill="#8a3a26" />
        <rect x="18.5" y="27" width="4" height="17" rx="2" fill="#a5532f" />
      </g>
      <circle cx="24" cy="24" r="22" fill="none" stroke="#8a1c1c" strokeWidth="2.5" />
    </svg>
  )
}
