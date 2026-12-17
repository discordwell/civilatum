// The night after a stream (stream.md section 19): how it ended and one funny line about the day, then three panels:
// the viewers and fans it won or lost, what happened, and the day's receipt. Under them the build's progress and,
// once it means something, the meter that brings the next guest. Outside the panels it keeps to look.md's 45 words.
import { tierAt } from '../../builds/ladder'
import { CLIP_NAMES, DAY_RECEIPT, SILENCE_TEXT, SUMMARY_MAIL_TEXT as LAPSED, SUMMARY_TEXT, TURN_LINES } from '../../content/screens'
import type { TurnWhen } from '../../content/screens'
import { dayAverages } from '../../sim/systems/audience'
import { clockLabel } from '../../sim/systems/clock'
import { waiting } from '../../sim/systems/inbox'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { BUILDS, PROJECT } from '../panes'
import { act, useGame } from '../store'
import { XqcFace } from '../../senses/avatar/XqcFace'
import { GATES, useScreenKeys } from './useScreenKeys'
import '../windows/facecam/facecam.css'
import './summary.css'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))
const signed = (n: number): string => `${n < 0 ? '−' : '+'}${fmtInt(Math.abs(n))}`
const pct = (p: number): number => Math.floor(Math.max(0, Math.min(1, p)) * 100)
const buildOf = (p: number): string => BUILDS[tierAt(p * 10_000)]!

/** The headline: how the stream ended. */
export function headline(s: GameState): string {
  const at = clockLabel(s.clock.sec)
  const by = s.clock.endedBy
  return by === 'dead' ? fill(SUMMARY_TEXT.headline.dead, { clock: at })
    : by === 'quit' ? fill(SUMMARY_TEXT.headline.quit, { clock: at })
    : SUMMARY_TEXT.headline.time
}

/** The one funny line: what defined the day, the first case that holds (content/screens.ts TURN_LINES). */
export function turnLine(s: GameState): string {
  const a = s.audience.today
  const tokens = (s.money.today.spent.tokens ?? 0) + s.money.today.creditUsed
  const tierUp = tierAt(s.audience.inputs.progress * 10_000) > tierAt(a.openProgress * 10_000)
  const cases: [TurnWhen, boolean][] = [
    ['died', s.clock.endedBy === 'dead'],
    ['guests', s.guests.today.visitSec > 0],
    ['scammed', s.inbox.today.scammed > 0],
    ['tierUp', tierUp],
    ['silent', Math.round(a.silenceFans) > 0],
    ['bigSpend', tokens >= 10_000],
    ['bestDay', s.audience.yesterday !== null && a.peakViewers > s.audience.yesterday.peakViewers * 1.05],
    ['ended', s.clock.endedBy === 'quit'],
    ['quiet', true],
  ]
  const when = cases.find(([, holds]) => holds)![0]
  return fill(TURN_LINES[when], {
    clock: clockLabel(s.clock.sec),
    amount: fmtMoney(s.inbox.today.scammed),
    build: buildOf(s.audience.inputs.progress),
    fans: fmtInt(a.silenceFans),
    spent: fmtMoney(tokens),
    peak: fmtInt(a.peakViewers),
    guest: s.guests.today.guests.join(' and '),
  })
}

/** What happened today, most telling first, at most six lines. */
export function happened(s: GameState): string[] {
  const a = s.audience.today
  const g = s.guests.today
  const box = s.inbox.today
  const e = SUMMARY_TEXT.events
  const out: string[] = []
  if (tierAt(s.audience.inputs.progress * 10_000) > tierAt(a.openProgress * 10_000))
    out.push(fill(e.tier, { build: buildOf(s.audience.inputs.progress) }))
  if (g.visitSec > 0) out.push(fill(e.guests, { guest: g.guests.join(' and '), answered: g.answered, lines: g.lines }))
  if (box.lapsed > 0) out.push(fill(box.lapsed === 1 ? LAPSED.lapsedOne : LAPSED.lapsed, { n: box.lapsed }))
  if (box.dealsDone + box.dealsMissed > 0) out.push(fill(e.deals, { done: box.dealsDone, missed: box.dealsMissed }))
  if (box.scammed > 0) out.push(fill(e.scams, { amount: fmtMoney(box.scammed) }))
  const v = s.senses.today
  const talk = v.liveSec > 0 ? Math.round((v.talkSec / v.liveSec) * 100) : 0
  out.push(fill(e.talk, { talk, deadAir: Math.round(v.deadAirSec) }))
  if (a.moments > 0) out.push(fill(e.reacted, { reacted: a.reacted, moments: a.moments }))
  out.push(fill(box.arrived === 1 ? e.mailOne : e.mail, { n: box.arrived, open: waiting(s).length }))
  return out.slice(0, 6)
}

export interface ReceiptLine {
  label: string
  amount: number
  note?: string
}

/** The day's till slip: what came in and went out, the zero lines left off, and the net. */
export function receipt(s: GameState): { lines: ReceiptLine[]; net: number; footer: string } {
  const r = s.money.today
  const L = DAY_RECEIPT.lines
  const all: ReceiptLine[] = [
    { label: L.subs, amount: r.income.subs },
    { label: L.tips, amount: r.income.donations, note: r.donations > 0 ? `×${r.donations}` : undefined },
    { label: L.gifts, amount: r.income.gifts },
    { label: L.sponsors, amount: r.income.sponsors },
    { label: L.payouts, amount: r.income.payouts },
    { label: L.gacha, amount: r.income.gacha - r.spent.gacha },
    { label: L.tokens, amount: -r.spent.tokens },
    { label: L.credit, amount: 0, note: r.creditUsed > 0 ? fmtMoney(r.creditUsed) : undefined },
    { label: L.upgrades, amount: -r.spent.upgrades },
    { label: L.scams, amount: -(r.spent.scams ?? 0) },
  ]
  const shown = (l: ReceiptLine, i: number): boolean =>
    i === 0 || Math.round(l.amount) !== 0 || (l.label === L.credit && l.note !== undefined)
  const lines = all.filter(shown)
  const footer = DAY_RECEIPT.footers[s.clock.day % DAY_RECEIPT.footers.length]!
  return { lines, net: r.closeBalance - r.openBalance, footer }
}

/** A day's samples as a smooth line and the area under it, in a w x h box. */
function spark(
  values: readonly number[],
  w: number,
  h: number,
  lo: number,
  hi: number,
): { line: string; area: string } {
  if (values.length < 2) return { line: '', area: '' }
  const span = Math.max(hi - lo, 1e-9)
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - lo) / span) * (h - 6)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return { line, area: `${line} L${w} ${h} L0 ${h} Z` }
}

/**
 * The fans the day's guests brought (the day's-end bonus), under the day's Fans figure. The stream can lose fans the
 * same day, so the bonus is called a part of the gain only when it is one; otherwise the note gives both parts, which
 * add up to the figure (verify-polish-w3e-r1: "+3,937 of them came with Potoooooooo" under "Fans +3,304").
 */
export function guestFans(s: GameState): string | null {
  const a = s.audience.today
  const bonus = Math.round(a.bonusFans)
  if (bonus <= 0) return null
  const fans = Math.round(a.closeFans - a.openFans)
  const guest = s.guests.today.guests.join(' and ')
  return bonus <= fans
    ? fill(SUMMARY_TEXT.guestFans, { fans: signed(bonus), guest })
    : fill(SUMMARY_TEXT.guestFansOver, { fans: signed(bonus), guest, rest: signed(fans - bonus) })
}

function Viewers({ s }: { s: GameState }) {
  const a = s.audience.today
  const avg = dayAverages(a)
  const fans = Math.round(a.closeFans - a.openFans)
  const v = a.trace.viewers
  const lo = Math.min(...v) * 0.96
  const hi = Math.max(...v) * 1.02
  const viewers = spark(v, 300, 74, lo, hi)
  const mood = spark(a.trace.interest, 300, 74, 0, 100)
  const guest = guestFans(s)
  return (
    <section className="sm-sum-panel sm-sum-viewers" data-panel>
      <h2>{SUMMARY_TEXT.viewers}</h2>
      <div className="big">
        <b>{fmtInt(a.closeViewers)}</b>
        <span className={a.closeViewers >= a.openViewers ? 'up' : 'down'}>
          {signed(a.closeViewers - a.openViewers)}
        </span>
      </div>
      <svg className="spark" viewBox="0 0 300 74" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="sm-sum-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ff8f3f" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ff8f3f" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={mood.line} className="mood" />
        <path d={viewers.area} fill="url(#sm-sum-area)" />
        <path d={viewers.line} className="line" />
      </svg>
      <dl>
        <div>
          <dt>{fill(SUMMARY_TEXT.avg, { avg: '' }).trim()}</dt>
          <dd>{fmtInt(avg.viewers)}</dd>
        </div>
        <div>
          <dt>{fill(SUMMARY_TEXT.peak, { peak: '' }).trim()}</dt>
          <dd>{fmtInt(a.peakViewers)}</dd>
        </div>
        <div>
          <dt>{SUMMARY_TEXT.fans}</dt>
          <dd className={fans >= 0 ? 'up' : 'down'}>{signed(fans)}</dd>
        </div>
      </dl>
      {guest && <p className="note">{guest}</p>}
      <SilenceFans s={s} />
    </section>
  )
}

/** The fans the day's long silences cost, when they cost any (user, 2026-12-15: "You'll start losing followers"). */
function SilenceFans({ s }: { s: GameState }) {
  const lost = Math.round(s.audience.today.silenceFans)
  if (lost <= 0) return null
  const [before, after] = SILENCE_TEXT.fans.split('{fans}')
  return (
    <p className="note" data-line="silence-fans">
      {before}
      <b className="down">{signed(-lost)}</b>
      {after}
    </p>
  )
}

function Happened({ s }: { s: GameState }) {
  const clip = s.audience.today.clip
  return (
    <section className="sm-sum-panel sm-sum-happened" data-panel>
      <h2>{SUMMARY_TEXT.happened}</h2>
      <ul>
        {happened(s).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <figure className="sm-sum-clip">
        <span className="cam">
          <XqcFace mood={!clip ? 'bored' : clip.expr === 'away' ? 'neutral' : clip.expr} label="The clip of the day" />
        </span>
        <figcaption>
          <span>{SUMMARY_TEXT.clip}</span>
          <b>{clip ? `${CLIP_NAMES[clip.kind] ?? 'Moment'}, ${clockLabel(clip.sec)}` : SUMMARY_TEXT.noClip}</b>
        </figcaption>
      </figure>
    </section>
  )
}

/** A receipt line's right side: its note alone when it moves no money (credit), else the note and the sum. */
const amountOf = (l: ReceiptLine): string =>
  l.note && l.amount === 0 ? l.note : `${l.note ? `${l.note} ` : ''}${fmtMoney(Math.round(l.amount))}`

function Receipt({ s }: { s: GameState }) {
  const r = receipt(s)
  return (
    <section className="sm-sum-receipt" data-panel>
      <h2>{fill(DAY_RECEIPT.title, { day: s.clock.day })}</h2>
      <ul>
        {r.lines.map((l) => (
          <li key={l.label}>
            <span>{l.label}</span>
            <span className="amt">{amountOf(l)}</span>
          </li>
        ))}
        <li className="net">
          <span>{DAY_RECEIPT.lines.net}</span>
          <span className="amt">{fmtMoney(Math.round(r.net))}</span>
        </li>
      </ul>
      <p className="foot">{r.footer}</p>
    </section>
  )
}

function Progress({ s }: { s: GameState }) {
  const from = pct(s.audience.today.openProgress)
  const to = pct(s.audience.inputs.progress)
  const g = s.guests
  const buzz = g.meter >= 25 || g.invite !== 'none'
  return (
    <section className="sm-sum-progress" data-panel>
      <div className="build">
        <span className="label">
          {PROJECT} · {buildOf(s.audience.inputs.progress)}
        </span>
        <span className="bar">
          <i className="was" style={{ width: `${from}%` }} />
          <i className="now" style={{ left: `${from}%`, width: `${Math.max(0, to - from)}%` }} />
        </span>
        <b>
          {from}% → {to}%
        </b>
      </div>
      {buzz && (
        <div className="buzz">
          <span className="label">{fill(SUMMARY_TEXT.buzz, { name: g.next })}</span>
          <span className="bar">
            <i style={{ width: `${g.meter}%` }} />
          </span>
          <b>{Math.floor(g.meter)}</b>
        </div>
      )}
    </section>
  )
}

export function SummaryScreen() {
  const s = useGame()
  const next = (): void => act({ type: 'clock/nextDay' })
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return next(), true
  }, GATES.summary)
  return (
    <div className="sm-screen sm-sum">
      <div className="sm-sum-wrap">
        <header className="sm-sum-head">
          <div>
            <h1>Day {s.clock.day}</h1>
            <p className={`sm-sum-ended${s.clock.endedBy === 'dead' ? ' dead' : ''}`}>{headline(s)}</p>
          </div>
          <span className="sm-sum-meta" data-panel>
            <b>{fmtMoney(s.money.balance)}</b>
            <span>{fmtInt(s.audience.fans)} fans</span>
          </span>
        </header>
        <p className="sm-sum-turn">{turnLine(s)}</p>
        <div className="sm-sum-grid">
          <Viewers s={s} />
          <Happened s={s} />
          <Receipt s={s} />
        </div>
        <Progress s={s} />
        <footer className="sm-sum-foot">
          {s.clock.deadStreak > 0 && (
            <p className="sm-sum-streak">{fill(SUMMARY_TEXT.streak, { n: s.clock.deadStreak })}</p>
          )}
          <button className="sm-btn" onClick={next} aria-disabled={!ready}>
            {SUMMARY_TEXT.next}
            <kbd className="sm-key">{'↵'}</kbd>
          </button>
        </footer>
      </div>
    </div>
  )
}
