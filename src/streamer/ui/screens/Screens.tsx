// The calm screens around the stream. The bench and the night summary are honest placeholders until their builders
// land: they show the numbers the sim already keeps and always offer the way onward. The endings are simple.
import type { ReactNode } from 'react'
import { dayAverages } from '../../sim/systems/audience'
import type { AudienceDay } from '../../sim/systems/audience/types'
import { scoreLabel } from '../../sim/systems/clock'
import type { PresetSlot } from '../../sim/systems/desk/types'
import type { Receipts } from '../../sim/systems/money/types'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { Thumb } from '../live/TopBar'
import { PROJECT } from '../panes'
import { act, newGame, useGame } from '../store'
import { GATES, useScreenKeys } from './useScreenKeys'
import './screens.css'

const earned = (r: Receipts): number => Object.values(r.income).reduce((a, b) => a + b, 0)
const spent = (r: Receipts): number => Object.values(r.spent).reduce((a, b) => a + b, 0)

function Stats({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="sm-stats">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function dayRows(a: AudienceDay, m: Receipts | null): [string, string][] {
  const avg = dayAverages(a)
  const fans = Math.round(a.closeFans - a.openFans)
  return [
    ['Peak viewers', fmtInt(a.peakViewers)],
    ['Average interest', fmtInt(avg.interest)],
    ['Fans', fans === 0 ? 'no change' : `${fans < 0 ? '−' : '+'}${fmtInt(Math.abs(fans))}`],
    ...(m
      ? ([
          ['Earned', fmtMoney(earned(m))],
          ['Spent', fmtMoney(spent(m) + m.creditUsed)],
        ] as [string, string][])
      : []),
  ]
}

interface OnwardProps {
  label: string
  ready: boolean // the screen takes keys yet
  onGo: () => void
  live?: boolean
}

function Onward({ label, ready, onGo, live = false }: OnwardProps) {
  return (
    <button className={`sm-btn${live ? ' live' : ''}`} onClick={onGo} aria-disabled={!ready}>
      {label}
      <kbd className="sm-key">{'↵'}</kbd>
    </button>
  )
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className="sm-screen sm-calm">
      <div className={`sm-card ${className}`}>{children}</div>
    </div>
  )
}

/** Before a stream: yesterday, the layout to go live with, Go live. The harness bench comes later. */
export function Bench() {
  const s = useGame()
  const goLive = (): void => act({ type: 'clock/goLive' })
  const pick = (slot: PresetSlot): void => {
    if (s.desk.presets[slot]) act({ type: 'desk/preset', slot })
  }
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return goLive(), true
    const n = Number(e.key)
    if (n >= 1 && n <= 4) return pick((n - 1) as PresetSlot), true
  }, GATES.bench)
  const y = s.audience.yesterday
  return (
    <Card className="sm-bench">
      <header className="sm-card-head">
        <h1>Day {s.clock.day}</h1>
        <span className="sm-card-meta">
          <b>{fmtMoney(s.money.balance)}</b> <span>{fmtInt(s.audience.fans)} fans</span>
        </span>
      </header>
      <p className="sm-lede">Before the stream. The harness bench is still being built.</p>
      {y && (
        <section>
          <h2>Yesterday</h2>
          <Stats rows={dayRows(y, s.money.yesterday)} />
        </section>
      )}
      <section>
        <h2>Go live with</h2>
        <div className="sm-layouts">
          {s.desk.presets.map((layout, i) => (
            <button
              key={i}
              className={`sm-layout${s.desk.lastPreset === i ? ' on' : ''}`}
              onClick={() => pick(i as PresetSlot)}
              disabled={!layout}
            >
              {layout ? <Thumb layout={layout} /> : <span className="mini empty" />}
              <kbd className="sm-key">{i + 1}</kbd>
            </button>
          ))}
        </div>
      </section>
      <Onward label="Go live" live ready={ready} onGo={goLive} />
    </Card>
  )
}

const ENDED_BY = {
  time: 'Midnight. Stream over.',
  dead: 'Chat left.',
  quit: 'You ended the stream.',
  won: 'Published.',
} as const

/** The night after a stream: how it went, then the next day. The full summary comes later. */
export function Summary() {
  const s = useGame()
  const next = (): void => act({ type: 'clock/nextDay' })
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return next(), true
  }, GATES.summary)
  return (
    <Card className="sm-summary">
      <header className="sm-card-head">
        <h1>Day {s.clock.day}</h1>
        <span className="sm-card-meta">
          <b>{fmtMoney(s.money.balance)}</b> <span>{fmtInt(s.audience.fans)} fans</span>
        </span>
      </header>
      <p className="sm-lede">{ENDED_BY[s.clock.endedBy ?? 'time']} The full night summary is still being built.</p>
      <Stats rows={dayRows(s.audience.today, s.money.today)} />
      {s.clock.deadStreak > 0 && <p className="sm-warn">{`Dead streams in a row: ${s.clock.deadStreak} of 3.`}</p>}
      <Onward label="Next day" ready={ready} onGo={next} />
    </Card>
  )
}

/** Won or lost: the run is over. */
export function Ended() {
  const s = useGame()
  const again = (): void => newGame()
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return again(), true
  }, GATES.ending)
  const won = s.clock.phase === 'won'
  const season = s.clock.lostBy === 'season'
  return (
    <Card className={won ? 'sm-won' : 'sm-lost'}>
      <h1 className="sm-ending">{won ? 'Published.' : season ? 'Chat moved on.' : 'Chat left.'}</h1>
      <p className="sm-lede">
        {won && s.clock.score
          ? `${PROJECT} is out. ${scoreLabel(s.clock.score)}.`
          : season
            ? `Day 20 ended and ${PROJECT} never shipped.`
            : 'Three dead streams in a row.'}
      </p>
      <Onward label="New run" ready={ready} onGo={again} />
    </Card>
  )
}

/** Over the live screen while paused: Escape comes back. */
export function Paused({ s }: { s: GameState }) {
  return (
    <div className="sm-screen sm-paused">
      <div className="sm-card">
        <h1>Paused</h1>
        <p className="sm-lede">The stream and its clock wait for you. Day {s.clock.day}.</p>
        <div className="sm-row">
          <button className="sm-btn" onClick={() => act({ type: 'clock/pause', paused: false })}>
            Resume <kbd className="sm-key">Esc</kbd>
          </button>
          <button className="sm-btn" onClick={() => act({ type: 'clock/endStream' })}>
            End the stream
          </button>
        </div>
      </div>
    </div>
  )
}
