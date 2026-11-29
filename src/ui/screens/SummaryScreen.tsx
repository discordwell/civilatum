// The end-of-day report, laid out like the desk at night: the government's appraisal form with the grade
// stamped on it, tomorrow's front page, the bank receipt with a running total, what Civilatum gained, and a
// grocery list for tomorrow. One timeline lands the stamp, ticks the receipt and counts the numbers up. The run
// saves when the report opens and after every purchase, so closing the tab here keeps the day.
// (user, 2026-11-28) "Too many words." The report keeps its data (the grade, the remarks, the ledger, the headlines,
// the progress) and drops the captions that explained it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { GROCERIES } from '../../content/food'
import { TIERS } from '../../content/tiers'
import { ECONOMY, foodDef } from '../../sim/systems/economy'
import type { DaySummary, GameState, LedgerEntry, SummaryLine } from '../../sim/types'
import { fmtMoney } from '../../sim/util'
import { sfx } from '../audio'
import { Button, Delta, DevPane, Kbd, NumberPop, SegmentedMeter, Stage, StatusPill, cx } from '../kit'
import { CivPreview } from '../preview/CivPreview'
import { digitOf } from '../shell/keys'
import { act, getState, useGame } from '../store'
import { TIER_WEIGHTS, gradeLetter, gradeRemark, gradeTone } from './copy'
import { KEY_GATES, stepAt, useScreenKeys, useTimeline } from './hooks'
import { ledgerRows, progressUnits, tierPosition, tierPositionBefore } from './ledger'
import { saveGame } from './save'
import { Stamp } from './Stamp'
import './screens.css'
import './SummaryScreen.css'

// The report lands in this order (ms after the screen opens).
const T_STAMP = 250
const T_NOTES = 450
const T_NOTE_STEP = 110
const T_LEDGER = 550
const T_ROW_STEP = 240 // shortened for long ledgers, see rowStep
const T_LEDGER_MAX = 1700
const T_ROW_COUNT = 200
const T_PROGRESS = 500
const T_PROGRESS_DUR = 1300

const foodName = (id: string): string => foodDef(id)?.name ?? id

/** What the report opened on: the balance and today's ledger, before any of tonight's shopping. */
interface Opened {
  summary: DaySummary | null
  money: number
  ledger: LedgerEntry[]
}
const opened = (s: GameState): Opened => ({ summary: s.summary, money: s.economy.money, ledger: s.economy.ledger.map((e) => ({ ...e })) })

function fallbackSummary(s: GameState): DaySummary {
  return { day: s.clock.day, grade: s.job.lastGrade, money: [], notes: [], headlines: [], progressGained: 0, tier: s.project.tier }
}

export function SummaryScreen() {
  const s = useGame()
  const sum = s.summary ?? fallbackSummary(s)
  // The books when this night's report opened; anything spent after that is tonight's shopping.
  const [base, setBase] = useState(() => opened(s))
  const fresh = base.summary === s.summary ? base : opened(s)
  if (fresh !== base) setBase(fresh)
  const closing = fresh.money
  const { opening, rows } = ledgerRows(sum.money, fresh.ledger, closing)
  const rowStep = Math.min(T_ROW_STEP, T_LEDGER_MAX / Math.max(1, rows.length))
  const total = Math.max(T_STAMP + 400, T_NOTES + sum.notes.length * T_NOTE_STEP, T_LEDGER + rows.length * rowStep + T_ROW_COUNT, T_PROGRESS + T_PROGRESS_DUR) + 150
  const { t, done, skip } = useTimeline(total)
  const [saved, setSaved] = useState<boolean | null>(null)
  useEffect(() => {
    setSaved(saveGame(getState()))
  }, [s.seed, s.clock.day])

  const sleep = () => {
    sfx('close', 'home')
    act({ type: 'clock/nextDay' })
  }
  const buy = (foodId: string) => {
    const before = s.economy.fridge[foodId] ?? 0
    act({ type: 'economy/buyFood', foodId, qty: 1 })
    const bought = (s.economy.fridge[foodId] ?? 0) > before
    sfx(bought ? 'click' : 'deny', 'home')
    if (bought) setSaved(saveGame(getState()))
  }
  // Enter always sleeps (the grocery buttons are out of the Tab order, so they never take it); digits buy.
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') {
      if (done) sleep()
      else skip()
      return true
    }
    const food = SHELF[digitOf(e) - 1]
    if (food) {
      buy(food.id)
      return true
    }
  }, KEY_GATES.summary)

  const broke = s.economy.money < 0
  return (
    <Stage>
      <div className={cx('sc-screen sc-summary', !ready && 'sc-keys-wait')} data-screen="summary">
        <NightLights />

        <header className="sc-sum-head">
          <div>
            <h1>Day {sum.day} is over.</h1>
            {broke && (
              <p>
                <b className="sc-broke">
                  Overdrawn: {Math.max(1, s.economy.brokeDays)} of {ECONOMY.brokeDaysToLose} broke nights.
                </b>
              </p>
            )}
          </div>
          <div className="sc-sleep">
            <Button world="game" variant="primary" size="lg" keyHint="Enter" onClick={sleep}>
              Sleep
            </Button>
            {saved !== null && (
              <small
                className={cx('sc-sum-saved', !saved && 'sc-saved-fail')}
                role="status"
                title={saved ? 'Continue on the title opens tonight.' : 'This browser would not save. Finish the night in this tab.'}
              >
                {saved ? 'Saved' : 'Unsaved'}
              </small>
            )}
          </div>
        </header>

        <Appraisal summary={sum} t={t} />
        <FrontPage summary={sum} s={s} />
        <Receipt opening={opening} rows={rows} rowStep={rowStep} t={t} money={s.economy.money} closing={closing} brokeDays={s.economy.brokeDays} />
        <Progress summary={sum} s={s} t={t} />
        <Groceries s={s} onBuy={buy} />
      </div>
    </Stage>
  )
}

function NightLights() {
  const xs = Array.from({ length: 19 }, (_, i) => 40 + i * 76)
  const y = (x: number) => 18 + 16 * Math.sin((x / 1440) * Math.PI * 3)
  return (
    <svg className="sc-lights" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 ${y(0)} ${xs.map((x) => `L${x} ${y(x) + 4}`).join(' ')} L1440 ${y(1440)}`} />
      {xs.map((x, i) => (
        <circle key={x} cx={x} cy={y(x) + 9} r={i % 3 === 0 ? 5 : 3.5} />
      ))}
    </svg>
  )
}

const MARK: Record<SummaryLine['tone'], string> = { good: '✓', bad: '✗', neutral: '•' }

function Appraisal({ summary, t }: { summary: DaySummary; t: number }) {
  const letter = gradeLetter(summary.grade)
  const tone = gradeTone(summary.grade)
  return (
    <section className={cx('sc-paper sc-form', summary.notes.length > 9 && 'sc-form-dense')} aria-label="Daily performance appraisal">
      <div className="sc-form-banner">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
      <header className="sc-form-head">
        <span>Bureau of the Public Ledger</span>
        <b>Daily Performance Appraisal</b>
      </header>
      <dl className="sc-form-fields">
        <div>
          <dt>Employee</dt>
          <dd>The CIO</dd>
        </div>
        <div>
          <dt>Rating period</dt>
          <dd>Day {summary.day}</dd>
        </div>
        <div>
          <dt>Telework status</dt>
          <dd>Approved (allegedly)</dd>
        </div>
      </dl>
      <div className="sc-form-rating">
        <span className="sc-form-label">Part I. Overall rating</span>
        <div className="sc-form-stamp">
          <Stamp tone={tone} tilt={-9} landed={t >= T_STAMP} className={cx('sc-grade-stamp', !letter && 'sc-word-stamp')}>
            {letter ? summary.grade.trim() : 'Pending'}
          </Stamp>
          <p>{letter ? gradeRemark(summary.grade) : 'Your supervisor has not filed a rating. Enjoy it while it lasts.'}</p>
        </div>
      </div>
      <div className="sc-form-notes">
        <span className="sc-form-label">Part II. Remarks</span>
        {summary.notes.length === 0 ? (
          <p className="sc-form-none">Nothing to report. Suspicious.</p>
        ) : (
          <ul>
            {summary.notes.map((n, i) => (
              <li key={i} className={cx(`sc-note-${n.tone}`, t >= T_NOTES + i * T_NOTE_STEP ? 'sc-in' : 'sc-wait')}>
                <i aria-hidden="true">{MARK[n.tone]}</i>
                <span>{n.label}</span>
                {n.amount !== undefined && <b>{n.amount.toLocaleString('en-US')}</b>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <footer className="sc-form-sign">
        <svg viewBox="0 0 150 34" aria-hidden="true">
          <path d="M4 24c10-14 16-18 18-12s-6 14 2 10 12-16 16-14-4 16 4 12 8-10 14-8 2 8 8 6 10-8 16-6 4 6 12 2 14-6 22-4 14 2 22-2" />
        </svg>
        <span>Supervisor</span>
      </footer>
    </section>
  )
}

/** Headline text with each hyphenated word kept whole, so "SEV-0" never splits at its hyphen. */
function keepHyphens(text: string): ReactNode[] {
  return text.split(/(\S+-\S+)/).map((part, i) => (i % 2 === 1 ? <span key={i} className="sc-nobr">{part}</span> : part))
}

// The lead headline takes the biggest size at which it fits three lines of the front page.
const LEAD_SIZES = [54, 50, 46, 42, 38, 34, 30]
const LEAD_MAX_H = 158

function FrontPage({ summary, s }: { summary: DaySummary; s: GameState }) {
  const [lead, ...rest] = summary.headlines
  const leadRef = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const el = leadRef.current
    if (!el) return
    for (const px of LEAD_SIZES) {
      el.style.fontSize = `${px}px`
      if (el.scrollHeight <= LEAD_MAX_H) break
    }
  }, [lead?.text])
  const masthead = lead?.outlet ?? 'The Evening Docket'
  const weather = s.incident.active ? `Weather: ${Math.round(s.incident.breach)}% chance of breach` : 'Weather: clear, suspiciously'
  return (
    <section className="sc-news" aria-label="Tomorrow's front page">
      <header className="sc-news-mast">
        <b>{masthead}</b>
        <div className="sc-news-dateline">
          <span>Day {summary.day + 1}, morning edition</span>
          <span>{weather}</span>
          <span>25¢</span>
        </div>
      </header>
      <h2 className="sc-news-lead" ref={leadRef}>
        {lead ? keepHyphens(lead.text) : 'Slow news day'}
      </h2>
      <div className="sc-news-below">
        <figure className="sc-news-photo">
          <div className="sc-halftone" aria-hidden="true">
            <i className="sc-ht-lap" />
            <i className="sc-ht-lap sc-ht-lap2" />
          </div>
        </figure>
        <div className="sc-news-more">
          {rest.slice(0, 2).map((h, i) => (
            <article key={i}>
              <span>{h.outlet}</span>
              <p>{h.text}</p>
            </article>
          ))}
          {rest.length > 2 && <small>+{rest.length - 2} more</small>}
        </div>
      </div>
    </section>
  )
}

function Receipt({
  opening,
  rows,
  rowStep,
  t,
  money,
  closing,
  brokeDays,
}: {
  opening: number
  rows: ReturnType<typeof ledgerRows>['rows']
  rowStep: number
  t: number
  money: number
  closing: number
  brokeDays: number
}) {
  // The running total counts through each row as it lands.
  let shown = opening
  let landed = 0
  rows.forEach((r, i) => {
    const k = stepAt(t, T_LEDGER + i * rowStep, T_ROW_COUNT)
    shown += r.amount * k
    if (k > 0) landed++
  })
  const settled = t >= T_LEDGER + rows.length * rowStep + T_ROW_COUNT
  // Keep the newest line in view, like a receipt feeding out of the printer.
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = list.current
    if (el) el.scrollTop = el.scrollHeight
  }, [landed, money])
  const shopping = money - closing
  const balance = settled ? money : shown
  return (
    <div className="sc-receipt-wrap">
    <section className="sc-receipt" aria-label="Today's money">
      <header>
        <b>Household ledger</b>
      </header>
      <div className="sc-rc-rows" ref={list}>
        <div className="sc-rc-row sc-rc-open">
          <span>Brought forward</span>
          <b />
          <em>{fmtMoney(opening)}</em>
        </div>
        {rows.map((r, i) => {
          const k = stepAt(t, T_LEDGER + i * rowStep, T_ROW_COUNT)
          return (
            <div key={i} className={cx('sc-rc-row', k > 0 ? 'sc-in' : 'sc-wait sc-rc-later')}>
              <span>{r.label}</span>
              <b className={r.amount >= 0 ? 'sc-pos' : 'sc-neg'}>
                <Delta value={Math.round(r.amount * k)} format={fmtMoney} />
              </b>
              <em>{fmtMoney(r.balance - r.amount * (1 - k))}</em>
            </div>
          )
        })}
        {shopping !== 0 && (
          <div className="sc-rc-row sc-in">
            <span>Groceries for tomorrow</span>
            <b className={shopping >= 0 ? 'sc-pos' : 'sc-neg'}>
              <Delta value={shopping} format={fmtMoney} />
            </b>
            <em>{fmtMoney(money)}</em>
          </div>
        )}
      </div>
      <footer className="sc-rc-total">
        <span>Balance</span>
        <b className={cx('sc-num', balance < 0 && 'sc-neg')}>{settled ? <NumberPop value={money} format={fmtMoney} upIs="good" /> : fmtMoney(balance)}</b>
      </footer>
      {settled && money < 0 && (
        <Stamp tone="bad" tilt={-14} className="sc-rc-stamp">
          Overdrawn{brokeDays > 0 ? ` ${brokeDays}/3` : ''}
        </Stamp>
      )}
    </section>
    </div>
  )
}

function Progress({ summary, s, t }: { summary: DaySummary; s: GameState; t: number }) {
  const tier = Math.max(0, Math.min(TIERS.length - 1, summary.tier))
  const def = TIERS[tier]!
  const next = TIERS[tier + 1]
  const now = tierPosition(tier, s.project.progress)
  const before = tierPositionBefore(tier, s.project.progress, summary.progressGained)
  const k = stepAt(t, T_PROGRESS, T_PROGRESS_DUR)
  const gained = Math.round(summary.progressGained * k)
  const frac = def.need > 0 ? Math.min(1, s.project.progress / def.need) : 1
  const lost = summary.progressGained < 0
  return (
    <DevPane
      className="sc-civ"
      glow={lost ? 'bad' : summary.progressGained > 0 ? 'good' : undefined}
      header={
        <>
          <StatusPill tone="hype">civilatum</StatusPill>
          <span className="sc-civ-branch">main</span>
          <span className="sc-civ-aside">{s.project.slop >= 1 ? `slop ${Math.round(s.project.slop)}` : 'no slop'}</span>
        </>
      }
    >
      <div className="sc-civ-body">
        <div className="sc-civ-main">
          <div className="sc-civ-gain">
            <b className={cx('sc-num', lost ? 'sc-neg' : 'sc-gain')}>
              {gained > 0 ? '+' : gained < 0 ? '−' : ''}
              {Math.abs(gained).toLocaleString('en-US')}
            </b>
            <span>{lost ? 'lost today' : 'shipped today'}</span>
          </div>
          <SegmentedMeter world="dev" segments={TIER_WEIGHTS} filled={before + (now - before) * k} mode="stages" tone="hype" size="md" label="Civilatum tier" />
          <p className="sc-civ-tier">
            <b>{def.era}</b> {def.name}
          </p>
          <p className="sc-civ-next">
            {next ? `${progressUnits(s.project.progress)} of ${def.need.toLocaleString('en-US')} to the ${next.era}` : 'Every tier done.'}
          </p>
          {s.job.today.visibleCommits >= 1 && (
            <p className="sc-civ-fact">
              <b>{Math.round(s.job.today.visibleCommits).toLocaleString('en-US')} units</b> went public
            </p>
          )}
        </div>
        <figure className="sc-civ-shot">
          <figcaption>localhost:5173</figcaption>
          <div className="sc-civ-preview">
            <CivPreview tier={tier} progress={frac} />
          </div>
        </figure>
      </div>
    </DevPane>
  )
}

// The shop sells what the economy sells into the fridge; a digit key buys one.
const SHELF = GROCERIES.slice(0, 9)

function Groceries({ s, onBuy }: { s: GameState; onBuy: (id: string) => void }) {
  const hunger = Math.round(s.economy.hunger)
  // Fridge food the shop does not sell (leftovers), so the list still shows everything you have.
  const other = Object.entries(s.economy.fridge).filter(([id, n]) => n > 0 && !SHELF.some((f) => f.id === id))
  return (
    <section className="sc-shop" aria-label="Groceries">
      <header>
        <h2>Groceries</h2>
        <span className={cx('sc-shop-money', s.economy.money < 0 && 'sc-shop-broke')}>
          <NumberPop value={s.economy.money} format={fmtMoney} upIs="good" />
        </span>
      </header>
      <p className="sc-shop-hunger">
        Hunger <b className={hunger < ECONOMY.hangryBelow ? 'sc-neg' : hunger < ECONOMY.hangryBelow + 20 ? 'sc-warn' : ''}>{hunger}</b>
      </p>
      <ul className="sc-shop-list">
        {SHELF.map((f, i) => {
          const have = s.economy.fridge[f.id] ?? 0
          const afford = f.price <= s.economy.money
          return (
            <li key={f.id} title={f.blurb}>
              <button
                type="button"
                tabIndex={-1} // a digit buys it; Tab never parks Enter on a purchase
                className={cx('sc-shop-item', !afford && 'sc-shop-cant')}
                aria-disabled={!afford}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onBuy(f.id)}
              >
                <Kbd k={String(i + 1)} size="md" />
                <span className="sc-shop-name">
                  <b>{f.name}</b>
                  <small>+{f.hunger}</small>
                </span>
                <span className="sc-shop-have">
                  {have > 0 && (
                    <>
                      have <NumberPop value={have} />
                    </>
                  )}
                </span>
                <span className="sc-shop-price">{fmtMoney(f.price)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {other.length > 0 && <p className="sc-shop-also">Also in the fridge: {other.map(([id, n]) => `${n} ${foodName(id)}`).join(', ')}.</p>}
    </section>
  )
}
