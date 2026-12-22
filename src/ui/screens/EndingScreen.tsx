// The end of a run, won or lost: the ending's title and text over the game you built, the run's numbers, the
// government's paperwork stamped with the verdict, the best time on this mode, a line to share, and Play again,
// which goes back to the title to pick the next run's mode.
// (user, 2026-11-28) "Too many words." The ending keeps the score, the run's numbers and what got you fired, and
// drops the captions that explained them.
import { useEffect, useState } from 'react'
import type { Achievement, Ending, GameState } from '../../sim/types'
import { sfx } from '../audio'
import { Button, Stage, cx } from '../kit'
import { inputMode, useGame } from '../store'
import { AchievementCard } from './Achievement'
import { GameBackdrop } from './Backdrop'
import { bestText, eraOf, shareLine } from './copy'
import { KEY_GATES, stepAt, useScreenKeys, useTimeline } from './hooks'
import { clearSave, keepAchievement, readBest, recordWin } from './save'
import type { WinRecord } from './save'
import { Stamp } from './Stamp'
import { TitleScreen } from './TitleScreen'
import './screens.css'
import './EndingScreen.css'

interface Verdict {
  kicker: string
  action: string // nature of action on the personnel form
  stamp: string
}
const VERDICT: Record<Ending['kind'], Verdict> = {
  won: { kicker: 'Civilatum 1.0 shipped', action: 'Promotion', stamp: 'Approved' },
  fired: { kicker: 'Run over: fired', action: 'Removal', stamp: 'Removed' },
  breach: { kicker: 'Run over: total breach', action: 'Indefinite suspension', stamp: 'Compromised' },
  broke: { kicker: 'Run over: broke', action: 'Resignation (financial)', stamp: 'Declined' },
}

function fallbackEnding(s: GameState): Ending {
  const won = s.clock.phase === 'won'
  return { kind: won ? 'won' : 'fired', title: won ? 'Shipped' : 'Run over', text: '', days: s.clock.day, rank: '' }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // fall through to the old way
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

// A win is recorded once per run. StrictMode and remounts render the same run's ending again, and a second
// record of it would read as a tie with itself.
const recorded = new WeakMap<GameState, WinRecord>()
function recordOnce(s: GameState, ending: Ending): WinRecord {
  const r = recorded.get(s) ?? recordWin(s.realism, ending.days, ending.rank, s.seed, Date.now(), inputMode())
  recorded.set(s, r)
  return r
}

const earned = new WeakMap<GameState, boolean>()
/** Whether what this run earned is new to this browser, asked once a run like the record. */
function isNewOnce(s: GameState, a: Achievement): boolean {
  const isNew = earned.get(s) ?? keepAchievement(a)
  earned.set(s, isNew)
  return isNew
}

/** The ending, until Play again; then the title, which starts the next run (and so leaves this screen). */
export function EndingScreen() {
  const [title, setTitle] = useState(false)
  return title ? <TitleScreen onStart={() => {}} /> : <EndingView onPlayAgain={() => setTitle(true)} />
}

function EndingView({ onPlayAgain }: { onPlayAgain: () => void }) {
  const s = useGame()
  const ending = s.ending ?? fallbackEnding(s)
  const won = ending.kind === 'won'
  const v = VERDICT[ending.kind]
  const [record] = useState<WinRecord | null>(() => (won ? recordOnce(s, ending) : null))
  const [isNew] = useState(() => !!ending.achievement && isNewOnce(s, ending.achievement))
  const [best] = useState(() => readBest(inputMode())[s.realism])
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const { t } = useTimeline(1600)

  // A finished run has nothing to continue.
  useEffect(() => clearSave(), [])

  const line = shareLine(ending, s.realism, s.project.tier, inputMode())
  const bestLine = bestText(s.realism, ending.days, record, best?.days, inputMode())
  const copy = () => {
    sfx('click', 'center')
    void copyText(line).then((ok) => {
      setCopied(ok ? 'yes' : 'no')
      if (!ok) sfx('deny', 'center')
    })
  }
  const playAgain = () => {
    sfx('send', 'center')
    onPlayAgain()
  }
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') {
      playAgain()
      return true
    }
    if (e.key === 'c' || e.key === 'C') {
      copy()
      return true
    }
  }, KEY_GATES.ending)

  const decisions = s.stats.decisionsRight + s.stats.decisionsWrong
  const stats: { label: string; value: number; of?: number; none?: string }[] = [
    { label: 'prompts', value: s.stats.prompts },
    { label: 'right calls', value: s.stats.decisionsRight, of: decisions, none: 'calls asked' },
    { label: 'emails handled', value: s.stats.emailsDone },
    { label: 'systems contained', value: s.stats.nodesContained },
    { label: 'off the rails', value: s.stats.offRails },
  ]
  const count = (n: number, i: number) => Math.round(n * stepAt(t, 300 + i * 110, 700))
  const days = count(ending.days, 0)

  return (
    <Stage>
      <div className={cx('sc-screen sc-ending', won ? 'sc-won' : 'sc-lost', !ready && 'sc-keys-wait')} data-screen="ending">
        <GameBackdrop tier={won ? 6 : s.project.tier} progress={won ? 1 : 0.5} muted={!won} className="sc-back-wide" />

        <section className="sc-end-main">
          <span className="sc-end-kicker">{v.kicker}</span>
          <h1 className={cx('sc-end-title', ending.title.length > 26 && 'sc-long')}>{ending.title}</h1>
          {ending.text && <p className="sc-end-text">{ending.text}</p>}
          {ending.cause && <p className="sc-end-cause">{ending.cause}</p>}

          <div className="sc-end-days">
            <b className="sc-num">{days}</b>
            <span>
              {ending.days === 1 ? 'day' : 'days'}
              {!won && <small>{eraOf(s.project.tier)}</small>}
            </span>
          </div>

          <ul className="sc-end-stats">
            {stats.map((st, i) => (
              <li key={st.label}>
                <b className="sc-num">
                  {st.of === 0 ? '0' : count(st.value, i + 1).toLocaleString('en-US')}
                  {st.of !== undefined && st.of > 0 && <small>/{st.of}</small>}
                </b>
                <span>{st.of === 0 && st.none ? st.none : st.label}</span>
              </li>
            ))}
          </ul>

          {bestLine && <p className={cx('sc-end-best', (record?.kind === 'first' || record?.kind === 'faster') && 'sc-new')}>{bestLine}</p>}

          <div className="sc-share">
            <span className="sc-share-line">{line}</span>
            <Button world="game" keyHint="C" onClick={copy} className="sc-share-copy">
              {copied === 'yes' ? 'Copied' : 'Copy'}
            </Button>
            {copied === 'no' && <small>This browser blocked the clipboard. Select the line and copy it.</small>}
          </div>

          <div className="sc-again">
            <Button world="game" variant="primary" size="lg" keyHint="Enter" onClick={playAgain}>
              Play again
            </Button>
          </div>
        </section>

        <PersonnelForm ending={ending} verdict={v} s={s} landed={t >= 500} />
        {ending.achievement && <AchievementCard earned={ending.achievement} isNew={isNew} />}
      </div>
    </Stage>
  )
}

function PersonnelForm({ ending, verdict, s, landed }: { ending: Ending; verdict: Verdict; s: GameState; landed: boolean }) {
  const won = ending.kind === 'won'
  return (
    <section className="sc-paper sc-sf50" aria-label="Notification of personnel action">
      <div className="sc-sf50-banner">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
      <header>
        <span>Office of Human Capital</span>
        <b>Notification of Personnel Action</b>
      </header>
      <dl>
        <div>
          <dt>Effective</dt>
          <dd>Day {ending.days}</dd>
        </div>
        <div>
          <dt>Action</dt>
          <dd>{verdict.action}</dd>
        </div>
        <div className="sc-wide">
          <dt>Position</dt>
          <dd>{ending.rank || (won ? 'Chief Information Officer' : 'Chief Information Officer (60 remain)')}</dd>
        </div>
        <div className="sc-wide sc-remarks">
          <dt>Remarks</dt>
          <dd>
            Job security {won ? 'at promotion' : 'at separation'}: {Math.round(s.job.security)}. Public heat: {Math.round(s.job.heat)}. Bureau
            systems compromised: {Math.round(s.incident.breach)}%. {won ? 'Employee credits "the team."' : 'Employee states the agents did most of the work.'}
          </dd>
        </div>
      </dl>
      <div className="sc-sf50-stamp" style={{ fontSize: Math.min(46, Math.round(330 / (verdict.stamp.length * 0.86))) }}>
        <Stamp tone={won ? 'good' : 'bad'} tilt={won ? -7 : -11} landed={landed}>
          {verdict.stamp}
        </Stamp>
      </div>
      <footer>
        <svg viewBox="0 0 150 34" aria-hidden="true">
          <path d="M4 22c8-12 14-16 16-10s-4 12 4 8 10-14 14-12-2 14 6 10 6-8 12-6 4 8 10 4 12-10 16-6 2 6 10 2 16-6 26-2" />
        </svg>
      </footer>
    </section>
  )
}
