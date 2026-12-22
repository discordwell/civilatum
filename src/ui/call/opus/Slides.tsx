// What Patrice shares: an HR slide with one thing done right. The causes, worst first, as bars to scale; then the
// plan, as boxes to tick and the one number that matters. Her own mouse pointer sits on the row she is on.
import { cx } from '../../kit'
import type { Beat } from './acting'
import type { CallScript } from '../script'
import { WORK } from '../../../sim/systems/work'

interface SlideProps {
  script: CallScript
  at: number | null // the row she is on
  beat: Beat
}

/** What a right answer puts back at the last minute, and at once: the two green bars are to scale. */
const [LATE, PROMPT] = WORK.email.right

export function CausesSlide({ script, at, beat }: SlideProps) {
  const worst = Math.max(1, ...script.causes.map((r) => r.points))
  const helps = beat === 'helps'
  return (
    <Slide title="What took the points" page={1} side={<Fall from={script.start} to={script.now} />}>
      <ul className={cx('oc-causes', at !== null && 'oc-picking', helps && 'oc-past')}>
        {script.causes.map((r, i) => (
          <li key={r.cause} className={cx(at === i && 'oc-on')} style={{ ['--v' as string]: r.points / worst, ['--i' as string]: i }}>
            <span className="oc-cause">{r.label}</span>
            <i className="oc-bar" />
            <b className="oc-lost">−{r.points}</b>
            {at === i && <Pointer />}
          </li>
        ))}
      </ul>
      <div className={cx('oc-helps', helps && 'oc-on')}>
        <span>What puts them back</span>
        <b>Answered</b>
        <b style={{ ['--early' as string]: PROMPT / LATE }}>Answered early</b>
      </div>
    </Slide>
  )
}

function Fall({ from, to }: { from: number; to: number }) {
  return (
    <span className="oc-fall">
      {from}
      <Arrow />
      <b>{to}</b>
    </span>
  )
}

export function PlanSlide({ script, at, beat }: SlideProps) {
  const number = beat === 'due' || beat === 'stakes' || beat === 'boss'
  return (
    <Slide title="Performance improvement plan" page={2} side={script.nth > 1 ? <span className="oc-nth">Second and last</span> : null}>
      <ul className={cx('oc-goals', at !== null && 'oc-picking', number && 'oc-past')}>
        {script.goals.map((g, i) => (
          <li key={g.kind} className={cx(at === i && 'oc-on')} style={{ ['--i' as string]: i }}>
            <i className="oc-box" />
            <span>{g.ask}</span>
            <b>+{g.points}</b>
            {at === i && <Pointer />}
          </li>
        ))}
      </ul>
      <div className={cx('oc-target', number && 'oc-on')}>
        <span className="oc-target-n">
          {script.now}
          <Arrow />
          <b>{script.pass}</b>
        </span>
        <span className="oc-target-by">
          by five o'clock
          <b>{script.due}</b>
        </span>
        <span className="oc-gauge" style={{ ['--now' as string]: script.now / 100, ['--pass' as string]: script.pass / 100 }}>
          <i />
        </span>
      </div>
    </Slide>
  )
}

function Slide({ title, page, side, children }: { title: string; page: number; side: JSX.Element | null; children: React.ReactNode }) {
  return (
    <article className="oc-page">
      <header>
        <Seal />
        <h2>{title}</h2>
        {side}
      </header>
      <div className="oc-page-body">{children}</div>
      <footer>
        <span>Office of Human Capital</span>
        <span>Form HC-207, do not fold</span>
        <span>{page} of 2</span>
      </footer>
    </article>
  )
}

/** The agency's seal: a ledger, some laurel, and a motto nobody has translated. */
function Seal() {
  return (
    <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#fbfaf6" />
      <circle cx="24" cy="24" r="19" fill="none" stroke="#b8923c" strokeWidth="2" strokeDasharray="2.4 2" />
      <path d="M11 17 C16 14 21 15 24 18 C27 15 32 14 37 17 V32 C32 29 27 30 24 33 C21 30 16 29 11 32 Z" fill="#1b2f55" />
      <path d="M24 18 V33 M15 21 H20 M15 25 H20 M28 21 H33 M28 25 H33" stroke="#fbfaf6" strokeWidth="1.8" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg className="oc-arrow" viewBox="0 0 40 24" aria-label="to">
      <path d="M2 12 H34 M25 3 L35 12 L25 21" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Pointer() {
  return (
    <svg className="oc-pointer" viewBox="0 0 24 34" aria-hidden="true">
      <path d="M2 2 V26 L8 20.5 L12.4 31 L17 29 L12.6 18.8 H21 Z" fill="#fff" stroke="#1f1f1f" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  )
}
