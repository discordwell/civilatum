// The night after a stream, on the desk's own grid: the clip of the day where the stream was, the day's receipt where chat
// was, one line about it, how far the game and the next guest have come, and Go live.
import type { CSSProperties } from 'react'
import { tierAt } from '../../builds/ladder'
import { AFTER_CLIPS, AFTER_NIGHTS, AFTER_NIGHT_OF } from '../../content/after'
import { BUILD_NIGHTS, CLIP_NAMES, DAY_RECEIPT, FINISHED_TEXT, GUEST_NIGHTS, HAPPENING_NIGHTS, SUMMARY_TEXT, TURN_LINES } from '../../content/screens'
import type { TurnWhen } from '../../content/screens'
import { useChannel } from '../../identity/record'
import { afterwards } from '../../sim/afterwards'
import { dayOne } from '../../sim/dayOne'
import { TOTAL_POINTS, unstamped } from '../../sim/systems/build'
import { clockLabel } from '../../sim/systems/clock'
import { earnedOf, isBroke } from '../../sim/systems/money'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { Icon } from '../icons'
import { BUILDS, PROJECT } from '../panes'
import { dayReceipt } from '../receipt'
import { boughtOn } from '../stuff/worn'
import type { DayReceipt } from '../receipt'
import { YouFace } from '../senses/YouFace'
import { act, useGame } from '../store'
import { nightLine } from '../windows/roblox/result'
import { ClipPicture, clipSec } from './Clip'
import { GATES, useScreenKeys } from './useScreenKeys'
import { WayBack } from './wayBack'
import '../desk/desk.css'
import '../live/live.css'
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

/** His game is out: what the night says of a day on which nothing was made. */
function afterLine(s: GameState, when: TurnWhen): string {
  if (when === 'died' || when === 'diedIdle') return AFTER_NIGHT_OF.died
  if (when === 'guests') return AFTER_NIGHT_OF.guests
  const same = when === 'quiet' || when === 'quietIdle' || when === 'bigSpend' || when === 'brokeDown' || when === 'betterDay'
  return same ? AFTER_NIGHTS[(s.clock.day - s.shop.from!) % AFTER_NIGHTS.length]! : TURN_LINES[when]
}

/** The one funny line: what defined the day, the first case that holds (content/screens.ts TURN_LINES). */
export function turnLine(s: GameState): string {
  const a = s.audience.today
  const tokens = (s.money.today.spent.tokens ?? 0) + s.money.today.creditUsed
  const tierUp = tierAt(s.audience.inputs.progress * 10_000) > tierAt(a.openProgress * 10_000)
  const up = s.audience.yesterday !== null && a.peakViewers > s.audience.yesterday.peakViewers * 1.05
  const happened = s.happening.been.find((b) => b.day === s.clock.day)
  const cases: [TurnWhen, boolean][] = [
    ['firstDay', dayOne(s)],
    // verify-screens-w3i-r3: "Claude kept working through it" on a dead day with no job run; and with every job on hold for hours (a newcomer, 2026-12-29).
    ['died', s.clock.endedBy === 'dead' && s.agents.today.cost > 0 && !(s.agents.terminals.some((t) => t.job) && s.agents.terminals.every((t) => !t.job || t.job.held))],
    ['diedIdle', s.clock.endedBy === 'dead'],
    ['guests', s.guests.today.visitSec > 0],
    ['scammed', s.inbox.today.scammed > 0],
    ['tierUp', tierUp],
    ['silent', Math.round(a.silenceFans) > 0],
    ['happening', happened !== undefined],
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
  const guests = s.guests.today.guests
  const own = when === 'tierUp' ? BUILD_NIGHTS[tierAt(s.audience.inputs.progress * 10_000)] : when === 'guests' && guests.length === 1 ? GUEST_NIGHTS[guests[0]!] : when === 'happening' ? HAPPENING_NIGHTS[happened!.kind] : null
  return fill(own ?? (afterwards(s) ? afterLine(s, when) : TURN_LINES[when]), {
    copies: fmtInt(s.shop.today.copies),
    clock: clockLabel(s.clock.sec),
    amount: fmtMoney(s.inbox.today.scammed),
    build: buildOf(s.audience.inputs.progress),
    fans: fmtInt(a.silenceFans),
    spent: fmtMoney(tokens),
    peak: fmtInt(a.peakViewers),
    guest: guests.join(' and '),
  })
}

/** The day in figures, under the money on the slip: what was talked, faced, answered and missed. A first day is no school report. */
export function facts(s: GameState): [label: string, value: string][] {
  const F = DAY_RECEIPT.facts
  const g = s.guests.today
  const box = s.inbox.today
  const v = s.senses.today
  const { cues, nailed } = s.lights.today
  const silent = Math.round(s.audience.today.silenceFans)
  const first = dayOne(s)
  const of = (n: number, all: number): string => fill(F.of, { n, all })
  const out: [string, string | false][] = [
    [F.talk, !first && `${v.liveSec > 0 ? Math.round((v.talkSec / v.liveSec) * 100) : 0}%`],
    [F.deadAir, !first && `${Math.round(v.deadAirSec)} S`],
    // (user, 2026-12-15: "You'll start losing followers")
    [F.silence, !first && silent > 0 && signed(-silent)],
    [F.face, !first && cues > 0 && of(nailed, cues)],
    [F.mail, box.lapsed > 0 && String(box.lapsed)],
    [F.deals, box.dealsDone + box.dealsMissed > 0 && of(box.dealsDone, box.dealsDone + box.dealsMissed)],
    [F.guest, g.visitSec > 0 && of(g.answered, g.lines)],
    [F.bank, fmtMoney(s.money.balance)],
  ]
  return out.filter((x): x is [string, string] => x[1] !== false)
}

/** The day's till slip. */
export const receipt = (s: GameState): DayReceipt => dayReceipt(s.money.today, s.clock.day, boughtOn(s, s.clock.day), afterwards(s) ? s.shop.today.copies : undefined)

/**
 * The clip of the day: its name and its time, or its time alone for a moment with no name (play-first10: "Moment,
 * 3:40 PM" named nothing).
 */
export function clipLine(clip: { kind: string; sec: number }, day = 2, after = false): string {
  const own = after ? AFTER_CLIPS[clip.kind] : undefined
  const name = own ? own[day % own.length] : CLIP_NAMES[clip.kind]
  // The first day has no clock on the desk until its last hour: "2:44 PM" was news to somebody there (2026-12-29).
  if (name && day === 1) return name
  return name ? `${name}, ${clockLabel(clip.sec)}` : clockLabel(clip.sec)
}

function Slip({ s }: { s: GameState }) {
  const r = receipt(s)
  const { name } = useChannel()
  return (
    <aside className="sm-slip" data-panel>
      <div className="paper">
        <h2>{fill(DAY_RECEIPT.title, { day: s.clock.day })}</h2>
        <p>{name}</p>
        <ul>
          {r.lines.map((l) => (
            <li key={l.label}>
              <span>{l.note ? `${l.label} ${l.note}` : l.label}</span>
              <span>{fmtMoney(l.amount)}</span>
            </li>
          ))}
        </ul>
        <ul className="net">
          <li>
            <span>{DAY_RECEIPT.lines.net}</span>
            <span>{fmtMoney(Math.round(r.net))}</span>
          </li>
        </ul>
        <ul>
          {facts(s).map(([label, value]) => (
            <li key={label}>
              <span>{label}</span>
              <span>{value}</span>
            </li>
          ))}
        </ul>
        <i className="bars" />
        <p>{r.footer}</p>
      </div>
    </aside>
  )
}

/** A bar that shows where the day found it and where it left it. */
function Grow({ name, was, now, guest }: { name: string; was: number; now: number; guest?: boolean }) {
  return (
    <div className="sm-grow">
      <span>{name}</span>
      <i className={guest ? 'guest' : ''} style={{ '--was': `${was}%`, '--now': `${now}%` } as CSSProperties} title={`${was}% → ${now}%`} />
    </div>
  )
}

/** The day he got his cheese: what went with the car games. */
function pivotLine(s: GameState): string | null {
  const { deleted } = s.build.today
  const T = SUMMARY_TEXT
  return deleted === null ? null : deleted === 0 ? T.pivotNone : deleted === 1 ? T.pivotOne : fill(T.pivot, { n: deleted })
}

/** With every point in, what is left to do: the tests, or only Publish. */
function builtLine(s: GameState): string | null {
  if (afterwards(s) || s.build.points < TOTAL_POINTS) return null
  const left = unstamped(s).length
  const T = SUMMARY_TEXT
  return left === 0 ? T.builtAll : left === 1 ? T.builtOne : fill(T.built, { left: `${left} features` })
}

export function SummaryScreen() {
  const s = useGame()
  const a = s.audience.today
  const g = s.guests
  const got = s.shop.stood?.got
  const clip = a.clip
  const next = (): void => act({ type: 'clock/nextDay' })
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return next(), true
  }, GATES.summary)
  const fans = Math.round(a.closeFans - a.openFans)
  const more = [pivotLine(s), nightLine(s), builtLine(s)].filter((x) => x)
  const change = (n: number) => <small className={n >= 0 ? 'up' : ''}>{signed(n)}</small>
  return (
    <div className="sm-screen sm-night" data-ended={s.clock.endedBy ?? undefined}>
      <div className="sm-wall" aria-hidden="true">
        <i className="w-night" />
      </div>
      <header className="sm-bar">
        <h1>Day {s.clock.day}</h1>
        <span className="over">{headline(s)}</span>
        <span className="sm-bar-say" />
        <span className="sm-num-cell" title={SUMMARY_TEXT.viewers}>
          <Icon name="eye" />
          {fmtInt(a.closeViewers)}
          {change(a.closeViewers - a.openViewers)}
        </span>
        <span className="sm-num-cell">
          {fmtInt(a.closeFans)} fans
          {change(fans)}
        </span>
      </header>
      <main className="sm-stream">
        <div className="sm-air">
          <ClipPicture s={s} />
          <p className="sm-cap-line" data-clip>
            <b>{SUMMARY_TEXT.clip}</b>
            {clip ? clipLine(clip, s.clock.day, afterwards(s)) : SUMMARY_TEXT.noClip}
          </p>
          {clip && <i className="sm-playhead" style={{ animationDuration: `${clipSec(s)}s` }} />}
        </div>
        <i className="mark tl" />
        <i className="mark tr" />
        <i className="mark bl" />
        <i className="mark br" />
        {clip && (
          <div className="sm-you">
            <YouFace className="sm-face" cut mood={clip.expr === 'away' ? 'neutral' : clip.expr} label="You, in the clip of the day" />
          </div>
        )}
      </main>
      <section className="sm-night-row">
        <div className="said">
          <blockquote>{turnLine(s)}</blockquote>
          <WayBack s={s} />
          {more.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
        <div className="next">
          {/* All of it: under the name of the build of the day it stood at 6%, and on the desk that build's own bar at 65 (a newcomer, 2026-12-29). */}
          {afterwards(s) ? got?.unit && <Grow name={fill(FINISHED_TEXT.got, { ...got, unit: got.unit })} was={0} now={Math.round((100 * got.have) / got.need)} /> : !dayOne(s) && <Grow name={`${PROJECT}, ${pct(s.audience.inputs.progress)}%`} was={pct(a.openProgress)} now={pct(s.audience.inputs.progress)} />}
          {!dayOne(s) && (g.meter >= 25 || g.invite !== 'none') && <Grow name={fill(SUMMARY_TEXT.buzz, { name: g.next })} was={0} now={Math.floor(g.meter)} guest />}
          <button className="sm-go" onClick={next} aria-disabled={!ready}>
            {SUMMARY_TEXT.next}
            <kbd className="sm-cap">↵</kbd>
          </button>
        </div>
      </section>
      <Slip s={s} />
    </div>
  )
}
