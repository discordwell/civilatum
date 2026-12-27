// What she asks for, and three days later how it went. (user, 2026-12-22) "they can say the percentages that you get
// and that you need." Red is you and yellow is what she needs, as on the chart.
import { DECK } from '../../../../content/hr'
import { cx } from '../../../kit'
import type { CallView } from '../../useCall'
import type { CallScript } from '../../script'
import { Balloons, StockPhoto } from './ClipArt'
import { reached } from './cues'
import { PEN, Page, Slide } from './Template'

const IS_YOU = /\bis you\b/
const WHAT_WE_NEED = /\bwhat we need\b/

export function GoalsSlide({ script, c, n }: { script: CallScript; c: CallView; n: number }) {
  // The columns go up as she names them. On its way out, under the next slide, they are up.
  const here = c.line.slide === 'goals'
  const you = !here || reached(c, IS_YOU)
  const need = !here || reached(c, WHAT_WE_NEED)
  return (
    <Slide>
      <Page title={DECK.titles.goals} n={n} />
      <svg className="dk-art" viewBox="0 0 1048 630" aria-hidden="true">
        <g transform="translate(838 8) rotate(2.5)">
          <StockPhoto />
        </g>
      </svg>
      <div className="dk-table" data-rows={script.goals.length}>
        <b className={cx('dk-col dk-col-you', !you && 'dk-wait')}>{DECK.you}</b>
        <b className={cx('dk-col dk-col-need', !need && 'dk-wait')}>{DECK.need}</b>
        {script.goals.map((g, i) => (
          <div key={g.kind} className="dk-goal" style={{ ['--i' as string]: i }}>
            <span className="dk-bullet">{i + 1}</span>
            <span className="dk-ask">{g.ask}</span>
            <span className={cx('dk-cell', g.you === null ? 'dk-none' : g.you >= g.need ? 'dk-good' : 'dk-short', !you && 'dk-wait')}>
              {g.you === null ? <small>Nothing on file</small> : `${g.you}%`}
            </span>
            <span className={cx('dk-cell dk-need', !need && 'dk-wait')}>{g.need}%</span>
          </div>
        ))}
      </div>
    </Slide>
  )
}

const STAYING = /\bstaying\b/

/** Her second meeting: a tick or a cross for each, and the balloons that came with the slide. */
export function ResultsSlide({ script, c, n }: { script: CallScript; c: CallView; n: number }) {
  // She only ever ticks one of them. The other she says to your face.
  const said = script.lines.slice(0, c.index).some((l) => STAYING.test(l.text))
  const staying = script.passed === true && (said || (STAYING.test(c.line.text) && reached(c, STAYING)))
  return (
    <Slide>
      <Page title={DECK.titles.results} n={n} />
      <svg className="dk-art" viewBox="0 0 1048 630" aria-hidden="true">
        <g transform="translate(884 98)">
          <Balloons />
        </g>
      </svg>
      <div className="dk-table dk-results" data-rows={script.goals.length}>
        <b className="dk-col dk-col-you">{DECK.you}</b>
        <b className="dk-col dk-col-need">{DECK.need}</b>
        {script.goals.map((g, i) => (
          <div key={g.kind} className="dk-goal" style={{ ['--i' as string]: i }}>
            <Mark met={g.met === true} />
            <span className="dk-ask">{g.ask}</span>
            <span className={cx('dk-cell', g.met ? 'dk-good' : g.you === null ? 'dk-none' : 'dk-short')}>
              {g.you === null ? <small>Nothing on file</small> : `${g.you}%`}
            </span>
            <span className="dk-cell dk-need">{g.need}%</span>
          </div>
        ))}
      </div>
      <p className="dk-outcome">
        <b>Outcome</b>
        <Tick on={staying} /> Staying
        <Tick on={false} /> Not staying
      </p>
    </Slide>
  )
}

function Mark({ met }: { met: boolean }) {
  return (
    <svg className={cx('dk-mark', met ? 'dk-yes' : 'dk-no')} viewBox="0 0 80 80" role="img" aria-label={met ? 'Met' : 'Not met'}>
      {met ? (
        <>
          <path d="M12 42 L32 64 L68 14" stroke="#14551c" strokeWidth="19" transform="translate(2 4)" opacity="0.35" />
          <path d="M12 42 L32 64 L68 14" stroke="#1d7427" strokeWidth="18" />
          <path d="M12 42 L32 64 L68 14" stroke="#55bb4b" strokeWidth="11" />
          <path d="M14 40 L32 59 L65 14" stroke="#c4f0a4" strokeWidth="3" />
        </>
      ) : (
        <>
          <path d="M16 16 L64 64 M64 16 L16 64" stroke="#6b0d0a" strokeWidth="19" transform="translate(2 4)" opacity="0.35" />
          <path d="M16 16 L64 64 M64 16 L16 64" stroke="#93130f" strokeWidth="18" />
          <path d="M16 16 L64 64 M64 16 L16 64" stroke="#e8392c" strokeWidth="11" />
          <path d="M16 14 L40 38 L62 15" stroke="#ffb0a3" strokeWidth="3" />
        </>
      )}
    </svg>
  )
}

/** A box, and her pen in it. */
function Tick({ on }: { on: boolean }) {
  return (
    <svg className="dk-tick" viewBox="0 0 44 44" role="img" aria-label={on ? 'Ticked' : 'Not ticked'}>
      <rect x="4" y="8" width="32" height="32" fill="#fff" stroke="#1b1d33" strokeWidth="3" />
      {on && <path className="dk-pen" pathLength="1" d="M9 22 C13 26 16 30 18 35 C22 22 30 10 43 3" fill="none" stroke={PEN} strokeWidth="6.5" strokeLinecap="round" />}
    </svg>
  )
}
