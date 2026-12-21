// The night after a stream (stream.md section 19): how it ended and one funny line about the day, then three panels:
// the viewers and fans it won or lost, what happened, and the day's receipt. Under them the build's progress and,
// once it means something, the meter that brings the next guest. Outside the panels it keeps to look.md's 45 words.
import { tierAt } from '../../builds/ladder'
import { useMemo } from 'react'
import {
  CLIP_NAMES,
  DAY_RECEIPT,
  LEVER_TEXT,
  PACE_TEXT,
  SILENCE_TEXT,
  SUMMARY_MAIL_TEXT as LAPSED,
  SUMMARY_TEXT,
  TURN_LINES,
} from '../../content/screens'
import type { TurnWhen } from '../../content/screens'
import { AUDIENCE, dayAverages } from '../../sim/systems/audience'
import { dispatch } from '../../sim/core'
import { clockLabel } from '../../sim/systems/clock'
import { earnedOf, isBroke } from '../../sim/systems/money'
import { waiting } from '../../sim/systems/inbox'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { BUILDS, PROJECT } from '../panes'
import { advice, costlyLine, leverLine, nightWantingLine, setupOf } from '../bench/levers'
import { builtLine, forecast, paceSentence, paceWordText } from '../bench/pace'
import type { PaceWord } from '../bench/pace'
import { WayBackLine } from '../bench/Panels'
import { nightBack } from '../bench/wayBack'
import { nightLine } from '../windows/roblox/result'
import { amountOf, dayReceipt } from '../receipt'
import type { DayReceipt } from '../receipt'
import { act, useGame } from '../store'
import { useChannel } from '../../identity/record'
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

/**
 * The money ran out today: the till closes broke, or under a minute of the day's income (verify-screens-w3i-r1: a day
 * on Deadwatch with jobs on hold for money took each dollar as it came and closed at $20-60, over the broke line, and
 * read "A normal day").
 */
function moneyGone(s: GameState): boolean {
  const perSec = earnedOf(s.money.today) / Math.max(1, s.audience.today.liveSec)
  return isBroke(s) || s.money.balance < perSec * 60
}

/** The one funny line: what defined the day, the first case that holds (content/screens.ts TURN_LINES). */
export function turnLine(s: GameState): string {
  const a = s.audience.today
  const tokens = (s.money.today.spent.tokens ?? 0) + s.money.today.creditUsed
  const tierUp = tierAt(s.audience.inputs.progress * 10_000) > tierAt(a.openProgress * 10_000)
  const up = s.audience.yesterday !== null && a.peakViewers > s.audience.yesterday.peakViewers * 1.05
  const cases: [TurnWhen, boolean][] = [
    // verify-screens-w3i-r3: "The agents kept working through it" on a dead day no agent ran.
    ['died', s.clock.endedBy === 'dead' && s.agents.today.cost > 0],
    ['diedIdle', s.clock.endedBy === 'dead'],
    ['guests', s.guests.today.visitSec > 0],
    ['scammed', s.inbox.today.scammed > 0],
    ['tierUp', tierUp],
    ['silent', Math.round(a.silenceFans) > 0],
    ['bigSpend', tokens >= 10_000],
    // Best yet only on a channel at its biggest (inbox peakFans, the most fans at any close, today's included): play3
    // read "Best day yet" on a climb back from the floor.
    ['bestDay', up && a.closeFans >= s.inbox.peakFans - 0.5],
    ['betterDay', up],
    ['ended', s.clock.endedBy === 'quit'],
    ['brokeDown', moneyGone(s) && a.closeFans < a.openFans],
    ['quiet', s.agents.today.cost > 0],
    ['quietIdle', true],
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
  const cut = nightLine(s) // a playtest the stream ended under: what it kept
  if (cut) out.push(cut)
  if (g.visitSec > 0) out.push(fill(e.guests, { guest: g.guests.join(' and '), answered: g.answered, lines: g.lines }))
  if (box.lapsed > 0) out.push(fill(box.lapsed === 1 ? LAPSED.lapsedOne : LAPSED.lapsed, { n: box.lapsed }))
  if (box.dealsDone + box.dealsMissed > 0) out.push(fill(e.deals, { done: box.dealsDone, missed: box.dealsMissed }))
  if (box.scammed > 0) out.push(fill(e.scams, { amount: fmtMoney(box.scammed) }))
  const v = s.senses.today
  const talk = v.liveSec > 0 ? Math.round((v.talkSec / v.liveSec) * 100) : 0
  out.push(fill(e.talk, { talk, deadAir: Math.round(v.deadAirSec) }))
  if (a.moments > 0) {
    const c = s.senses.config
    const how = c.camera ? e.reactCamera : c.mic !== 'off' ? e.reactMic : e.reactKeys
    out.push(fill(e.reacted, { reacted: a.reacted, moments: a.moments, how, sec: AUDIENCE.reactSec }))
  }
  out.push(fill(box.arrived === 1 ? e.mailOne : e.mail, { n: box.arrived, open: waiting(s).length }))
  return out.slice(0, 6)
}

/** The day's till slip (ui/receipt.ts), which the next bench's Yesterday shows too. */
export const receipt = (s: GameState): DayReceipt => dayReceipt(s.money.today, s.clock.day)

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

/**
 * The clip of the day: its name and its time, or its time alone for a moment with no name (play-first10: "Moment,
 * 3:40 PM" named nothing).
 */
export function clipLine(clip: { kind: string; sec: number }): string {
  const name = CLIP_NAMES[clip.kind]
  return name ? `${name}, ${clockLabel(clip.sec)}` : clockLabel(clip.sec)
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
          <b>{clip ? clipLine(clip) : SUMMARY_TEXT.noClip}</b>
        </figcaption>
      </figure>
    </section>
  )
}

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
      <Pace s={s} />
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

/**
 * The night of a dead stream (the fans that left, that nothing else was lost) or of a day that closed under the critical
 * audience (the fans that came back), with how far the climb has come and the way back. No count of dead streams.
 */
function NightBack({ s }: { s: GameState }) {
  const w = nightBack(s)
  return w && <WayBackLine w={w} className="sm-sum-back" />
}

/** The state the next bench opens on: this one a night later, on a copy. */
export function nextBench(s: GameState): GameState {
  const n = structuredClone(s)
  dispatch(n, { type: 'clock/nextDay' })
  return n
}

/**
 * Day 1's night: the forecast and, in the same breath, the lever the next bench will name, as the next bench reads
 * them (play-first10: every first summary gave a red verdict, naming no lever, to a player who had done what the screen
 * offered). When no lever is affordable, the one that needs least and what it lacks: that is most new players' first
 * advice (land-day1-w3h), and it must not be empty. Late is no verdict: no day ends the run (user, 2026-12-19).
 */
export function firstNight(
  s: GameState,
): { pace: string; how: string; line: string; word: PaceWord | null } | null {
  const next = nextBench(s)
  const f = forecast(next)
  if (!f) return null
  const pace = f.built ? builtLine(next) : f.day === null ? PACE_TEXT.none : fill(PACE_TEXT.first, { day: f.day })
  const tip = advice(next, setupOf(next))
  const how = tip?.lever
    ? `${LEVER_TEXT.nightSooner} ${leverLine(tip.lever)}`
    : tip?.wanting
      ? `${LEVER_TEXT.nightWanting} ${leverLine(tip.wanting.lever)} ${nightWantingLine(tip.wanting)}`
      : tip?.costly
        ? costlyLine(tip.costly)
        : tip?.maxed
        ? LEVER_TEXT.maxed
        : ''
  return { pace, how, line: how ? `${pace} ${how}` : pace, word: f.word }
}

/**
 * The forecast with its word, then the lever under it on a line of its own (verify-screens-w3i-r1: as one paragraph
 * beside the pill, the night's forecast read as a bill).
 */
function FirstPace({ s }: { s: GameState }) {
  const day = s.clock.day
  const said = useMemo(() => firstNight(s), [s, day])
  if (!said) return null
  return (
    <div className={`pace first ${said.word ?? 'none'}`} data-pace="first">
      {/* No word: the first night's day is the desk of a player who has not yet had a bench that weighs a lever. */}
      <p>
        <span>{said.pace}</span>
      </p>
      {said.how && <small>{said.how}</small>}
    </div>
  )
}

/** Where the run is heading at today's pace (play-w3f), the same forecast as the next bench's. */
function Pace({ s }: { s: GameState }) {
  if (!s.build.yesterday) return <FirstPace s={s} />
  const f = forecast(s)
  if (!f) return null
  return (
    <p className={`pace ${f.word ?? 'none'}`} data-pace={f.word ?? 'none'}>
      <span>{paceSentence(s, f)}</span>
      {paceWordText(f.word) && <em>{paceWordText(f.word)}</em>}
    </p>
  )
}

export function SummaryScreen() {
  const s = useGame()
  const channel = useChannel()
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
            <span className="sm-sum-channel" title={channel.name}>
              {channel.name}
            </span>
            <b>{fmtMoney(s.money.balance)}</b>
            <span>{fmtInt(s.audience.fans)} fans</span>
          </span>
        </header>
        <p className="sm-sum-turn">{turnLine(s)}</p>
        <NightBack s={s} />
        <div className="sm-sum-grid">
          <Viewers s={s} />
          <Happened s={s} />
          <Receipt s={s} />
        </div>
        <Progress s={s} />
        <footer className="sm-sum-foot">
          <button className="sm-btn" onClick={next} aria-disabled={!ready}>
            {SUMMARY_TEXT.next}
            <kbd className="sm-key">{'↵'}</kbd>
          </button>
        </footer>
      </div>
    </div>
  )
}
