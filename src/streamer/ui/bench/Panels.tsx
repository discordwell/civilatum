// The bench's panels around the harness: today's goal note, yesterday, the gauges of the strap in front of you and its
// receipts, the binder of cards, and the rail with the layout to go live with, the terminals and other units' sections.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { TIERS } from '../../builds'
import { fillChannel } from '../../identity/channel'
import { channel } from '../../identity/record'
import { BOOST_TEXT, DAY_RECEIPT, LAYOUT_TEXT, LEVER_TEXT, PACE_TEXT, RUN_GOAL_TEXT } from '../../content/screens'
import { AGENTS, STRAPS, UNLOCKS, compile, gauges, lockLabel, newProject, peakAgents, RAW } from '../../sim/systems/agents'
import type { CardKind, Harness } from '../../sim/systems/agents/types'
import type { Gauges as GaugeReadout } from '../../sim/systems/agents/measure'
import { TOTAL_POINTS } from '../../sim/systems/build'
import type { PaneId, PresetSlot } from '../../sim/systems/desk/types'
import { tokenPrice, workerCap } from '../../sim/systems/upgrades'
import type { Action, GameState } from '../../sim/types'
import { presetActions } from '../desk/fill'
import { fmtInt, fmtMoney } from '../format'
import { Thumb } from '../live/TopBar'
import { amountOf, dayReceipt } from '../receipt'
import { act, getState, refusedSave } from '../store'
import type { Refused } from '../store'
import { Card } from './Card'
import {
  advice,
  capLine,
  costlyLine,
  idleGachaLines,
  leverLine,
  needsLine,
  setupOf,
  shortLine,
  termsLine,
  todayLine,
  wantingLine,
} from './levers'
import type { Lever, Setup } from './levers'
import { forecast, paceDayLine, paceWordText, scaleLine } from './pace'
import { benchNotes } from './notes'
import { benchBack } from './wayBack'
import type { WayBack } from './wayBack'
import type { BenchSection } from './sections'
import {
  BENCH_SWITCH_KEYS,
  CARD_ORDER,
  cardStatus,
  gaugeText,
  goals,
  jobTime,
  layoutNow,
  showTerminals,
  terminalsLeftOut,
  terminalsTo,
} from './view'

const pct = (points: number): string => `${Math.floor((100 * points) / TOTAL_POINTS)}%`
const fillIn = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))
const stars = (n: number): string => '★'.repeat(n) + '☆'.repeat(5 - n)

/**
 * Yesterday in one line, under the names the night receipt uses for the same figures: its TOKENS line and, when
 * credit paid for some, its PAID BY CREDIT. Regression (w3e-open economy and shell, tidysim-w3f): the note said
 * "618 POINTS · $423 · 0 BUGS FILED", tokens and credit together under no name, a figure the receipt has nowhere.
 */
export function noteLine(s: GameState): string | null {
  const b = s.build.yesterday
  const m = s.money.yesterday
  if (!b || !m) return null
  const L = DAY_RECEIPT.lines
  const slip = dayReceipt(m, s.clock.day - 1).lines
  const tokens = -(slip.find((l) => l.label === L.tokens)?.amount ?? 0)
  const credit = slip.find((l) => l.label === L.credit)?.amount
  const bugs = `${b.filed} ${b.filed === 1 ? 'BUG' : 'BUGS'} FILED`
  const paid = [`${L.tokens} ${fmtMoney(tokens)}`, ...(credit ? [`${L.credit} ${fmtMoney(credit)}`] : [])]
  return [`${fmtInt(b.points)} POINTS`, ...paid, bugs].join(' · ')
}

/** His real note, in Paint (research/timeline): today's open features, and yesterday in one line. */
export function GoalNote({ s }: { s: GameState }) {
  const list = goals(s)
  const shown = list.slice(0, 5)
  const line = noteLine(s)
  return (
    <section className="bn-note-paper" aria-label="Daily goal">
      <h2>DAILY AI SLOP GOAL:</h2>
      <ul>
        {shown.map((g) => (
          <li key={g.id} className={g.built ? 'built' : ''}>
            <span>{g.name}</span>
            <small>{g.built ? 'PLAY IT' : g.stars > 0 ? stars(g.stars) : 'NEW'}</small>
          </li>
        ))}
        {list.length === 0 && <li>PUBLISH IT</li>}
      </ul>
      {list.length > shown.length && <p className="more">{`AND ${list.length - shown.length} MORE`}</p>}
      {line && <p>{line}</p>}
    </section>
  )
}

/**
 * Where the run is heading at yesterday's pace, and the score's lines it reads against (play-w3f: a careful new player
 * made 2% of the game a day for three days and nothing said the pace was behind). It informs: Late has no end (user,
 * 2026-12-19: "let's not have a time limit or fail state"), so no colour of it is an alarm and a day past On time has no
 * word, and it names the way to publish sooner, or what that way still needs. Nothing on day 1, which has no yesterday.
 */
export function PacePanel({ s, from = setupOf(s) }: { s: GameState; from?: Setup }) {
  const f = forecast(s)
  if (!f) return null
  const b = s.build.yesterday
  const was = b ? Math.max(0, s.build.points - b.points) : s.build.points
  const tip = advice(s, from)
  const lever = tip?.lever ?? tip?.wanting?.lever ?? null
  const head = tip?.lever ? LEVER_TEXT.sooner : LEVER_TEXT.wanting
  const back = benchBack(s)
  const notes = benchNotes(s)
  return (
    <section className={`bn-panel bn-pace ${f.word ?? 'none'}`} aria-label="The pace" data-pace={f.word ?? 'none'}>
      <h2>
        {PACE_TEXT.title}
        {paceWordText(f.word) && <span className="bn-pace-word">{paceWordText(f.word)}</span>}
      </h2>
      <p className="bn-pace-day">{paceDayLine(s, f)}</p>
      {back && <WayBackLine w={back} className="bn-pace-back" />}
      {notes.map((n) => (
        <p key={n.id} className="bn-pace-note" data-note={n.id}>
          {n.text}
          {n.key && (
            <>
              {' '}
              <kbd className="sm-key">{n.key}</kbd> {n.then}
            </>
          )}
        </p>
      ))}
      <p className="bn-pace-scale">
        {!f.built && `${scaleLine()} `}
        <span>{fillIn(PACE_TEXT.yesterday, { from: pct(was), to: pct(s.build.points) })}</span>
      </p>
      {tip?.today && (
        <p className={`bn-pace-today ${tip.today.word ?? 'none'}`} data-today={tip.today.word ?? 'none'}>
          {todayLine(tip.today)}
        </p>
      )}
      {tip?.short && (
        <p className="bn-pace-short" data-desk-short>
          {shortLine(tip.short)}
        </p>
      )}
      {lever && (
        <div className={`bn-pace-lever${tip?.wanting ? ' wanting' : ''}`} data-lever={lever.id}>
          <small>{head}</small>
          <LeverButton lever={lever} wanting={!!tip?.wanting} />
          {tip?.wanting && (
            <p className="bn-pace-short" data-short>
              {wantingLine(tip.wanting)}
            </p>
          )}
        </div>
      )}
      {(tip?.maxed || tip?.costly || tip?.needs) && (
        <p
          className="bn-pace-short"
          data-maxed={tip.maxed || undefined}
          data-costly={tip.costly ? true : undefined}
          data-needs={tip.needs ? '' : undefined}
        >
          {[tip.maxed ? LEVER_TEXT.maxed : '', tip.costly ? costlyLine(tip.costly) : '', tip.needs ? needsLine(tip.needs) : '']
            .filter(Boolean)
            .join(' ')}
        </p>
      )}
    </section>
  )
}

/** The way back, its key in a cap: after a dead stream on the night, and on the bench of a channel that needs it. */
export function WayBackLine({ w, className }: { w: WayBack; className: string }) {
  return (
    <p className={className} data-way-back>
      {w.lead && `${w.lead} `}
      {w.climb && (
        <span data-climb title={w.climbWhy}>
          {w.climb}{' '}
        </span>
      )}
      <b>{w.way}</b> <kbd className="sm-key">{w.key}</kbd> {w.then}
    </p>
  )
}

/**
 * Bench actions that may open terminals: done, then each terminal they opened is brought into view (showTerminals), so
 * the one a lever or the + just opened does not go live minimized.
 */
export function openOnBench(actions: readonly Action[]): void {
  const known = new Set(getState().agents.terminals.map((t) => t.id))
  actions.forEach(act)
  const s = getState()
  const opened = s.agents.terminals.filter((t) => !known.has(t.id)).map((t): PaneId => `term:${t.id}`)
  showTerminals(s, opened).forEach(act)
}

/** A layout picked on the bench (its thumbnail, or keys 1 to 4), with any terminal it leaves out brought into view. */
export function pickOnBench(slot: PresetSlot): void {
  const layout = getState().desk.presets[slot]
  if (!layout) return
  presetActions(getState().desk, slot).forEach(act)
  const s = getState()
  showTerminals(s, terminalsLeftOut(s, layout)).forEach(act)
}

/**
 * The lever to pull: a button that pulls what it can, and takes you to the shop row of a part that is bought. One the
 * money cannot carry yet (`wanting`) pulls nothing: with a part to buy, its button only opens that part's shop row; with
 * none, it is a line and not a button (verify-lever-w3q-r1: "Open a third terminal" to save for, "$12,663 short", opened
 * the terminal at a click).
 */
function LeverButton({ lever, wanting }: { lever: Lever; wanting: boolean }) {
  const word = lever.word ?? 'none'
  if (wanting && !lever.shop) return <p className={`bn-lever-go wait ${word}`}>{leverLine(lever)}</p>
  const pull = (): void => {
    openOnBench(lever.act) // nothing while a part is left to buy
    if (lever.shop) railJump('shop', lever.shop)
  }
  return (
    <button className={`bn-lever-go ${word}`} onClick={pull}>
      {leverLine(lever)}
    </button>
  )
}

/**
 * Day 1's bench, where the pace stands from day 2: what VIBESLOP is, the goal and the score, once, before the first
 * stream (play-first10: no new player could say how the run is scored). No day ends the run (user, 2026-12-19: "let's
 * not have a time limit or fail state"), so it names no deadline.
 */
export function RunGoal({ s }: { s: GameState }) {
  if (s.build.yesterday) return null
  return (
    <section className="bn-panel bn-goal" aria-label={RUN_GOAL_TEXT.title} data-goal>
      <h2>{RUN_GOAL_TEXT.title}</h2>
      <p>{fillChannel(RUN_GOAL_TEXT.what, channel())}</p>
      <p>{scaleLine()}</p>
    </section>
  )
}

/** Why the new run's first bench is not the run the player left: said once, where yesterday would be. */
const refusedLine = (r: Refused): string => {
  if (r.reason === 'corrupt') return 'Your saved run could not be read. A new run starts here.'
  const run = r.day === null ? 'run' : `day ${r.day} run`
  return `Your ${run} was saved by another version of Streamer Mode, which this one cannot read. A new run starts here.`
}

export function Yesterday({ s }: { s: GameState }) {
  const a = s.audience.yesterday
  const m = s.money.yesterday
  const b = s.build.yesterday
  if (!a || !m || !b) {
    const gone = refusedSave(s)
    if (!gone) return null // day 1: the goal stands here instead (RunGoal)
    return (
      <section className="bn-panel bn-yday">
        <h2>Yesterday</h2>
        <p className="bn-refused" role="status">
          {refusedLine(gone)}
        </p>
      </section>
    )
  }
  // Yesterday's money is yesterday's receipt, line for line: the night summary printed the same slip. The peak sits in
  // the heading and the playtests in one line under the slip, so the panel fits under the pace and its advice
  // (verify-teach-w3g-r2: as two rows of their own they pushed the slip's TOKENS and NET below the column's fold).
  const r = dayReceipt(m, s.clock.day - 1)
  return (
    <section className="bn-panel bn-yday">
      <h2>
        Yesterday
        <span className="bn-yday-peak">
          Peak <b>{fmtInt(a.peakViewers)}</b> viewers
        </span>
      </h2>
      <ul className="bn-slip" aria-label="Yesterday's receipt">
        {r.lines.map((l) => (
          <li key={l.label} className={l.amount < 0 ? 'down' : ''}>
            <span>{l.label}</span>
            <span>{amountOf(l)}</span>
          </li>
        ))}
        <li className={`net${r.net < 0 ? ' down' : ' up'}`}>
          <span>{DAY_RECEIPT.lines.net}</span>
          <span>{fmtMoney(Math.round(r.net))}</span>
        </li>
      </ul>
      <p className="bn-yday-tests">
        {'Playtests: '}
        <b>{b.filed}</b> {b.filed === 1 ? 'bug filed' : 'bugs filed'}, <b>{b.stamped}</b>{' '}
        {b.stamped === 1 ? 'feature stamped' : 'features stamped'}
      </p>
      {b.tierTo > b.tierFrom && <p className="bn-dim">{`New build: ${TIERS[b.tierTo]!.title}.`}</p>}
    </section>
  )
}

interface Meter {
  label: string
  value: string
  of: number // the harness's figure against raw's: 1 is raw
  better: 'more' | 'less'
  tag?: { text: string; kind: 'on' | 'over' }
}

/**
 * The new project's boost at the Cost gauge: on while a new project's points count AGENTS.greenfield times, over on the
 * first bench after the stream that crossed the first build (yesterday began under it, its points now count once).
 */
export function boostTag(s: GameState): Meter['tag'] {
  const fresh = newProject(s)
  if (fresh) return { text: BOOST_TEXT.on.replace('{boost}', String(fresh.boost)), kind: 'on' }
  if (s.clock.phase === 'bench' && s.build.yesterday?.tierFrom === 0)
    return { text: BOOST_TEXT.over.replace('{boost}', String(AGENTS.greenfield)), kind: 'over' }
  return undefined
}

/** A gauge's bar: raw sits at 40%, so a harness twice as much as raw fills 80%. */
const fill = (of: number): number => Math.max(0.03, Math.min(1, 0.4 * of))

export interface Measured {
  g: GaugeReadout
  raw: GaugeReadout
}

/**
 * 400 seeded jobs of the strap and of a raw prompt, in today's mode (a few milliseconds), kept per arrangement. Under
 * the first playable build they count a new project's points as its jobs will. Regression (verify-tidysim-w3f-r1):
 * day 1's bench read 0.6 pts/s and $20.25 a point while its first job made 204 points in 90 s.
 */
export function useGauges(s: GameState, h: Harness): Measured {
  const a = s.agents
  const price = tokenPrice(s)
  const cap = workerCap(s)
  const boost = newProject(s)?.boost ?? 1
  const key = `${h.head}|${h.slots.join()}|${a.fast}|${price}|${cap}|${a.strap}|${a.cards.length}|${boost}`
  return useMemo(() => {
    const opts = { fast: a.fast, price, cap, boost }
    const conductor = h.head && a.cards.includes('conductor') && STRAPS[a.strap].head
    return { g: gauges(h, { ...opts, conductor }), raw: gauges(RAW, opts) }
  }, [key]) // the key names everything the gauges read
}

/** The four gauges (harness.md 8): what this arrangement does per job and per 1,000 points, against a raw prompt. */
export function Gauges({ s, h, m }: { s: GameState; h: Harness; m: Measured }) {
  const cap = workerCap(s)
  const { g, raw } = m
  const runs = compile(h).some((st) => st.kind === 'build')
  if (!runs)
    return (
      <div className="bn-gauges none">
        <p>No Builder on this strap: it cannot run.</p>
      </div>
    )
  const shown = gaugeText(g)
  const meters: Meter[] = [
    { label: 'Speed', value: shown.speed, of: g.perSec / raw.perSec, better: 'more' },
    {
      label: 'Cost',
      value: shown.cost,
      of: g.costPerPoint / raw.costPerPoint,
      better: 'less',
      tag: boostTag(s),
    },
    { label: 'Bugs', value: shown.bugs, of: g.bugsPer1000 / raw.bugsPer1000, better: 'less' },
    {
      label: 'Hands',
      value: shown.hands,
      of: g.handsPer1000 / Math.max(raw.handsPer1000, 1e-9),
      better: 'less',
    },
  ]
  const need = peakAgents(h)
  const fresh = newProject(s)
  return (
    <div className="bn-gauges">
      {meters.map((m) => (
        <div key={m.label} className={`bn-gauge ${(m.better === 'more' ? m.of >= 1 : m.of <= 1) ? 'good' : 'worse'}`}>
          <span className="bn-gauge-label">{m.label}</span>
          <b>{m.value}</b>
          <span className="bn-meter">
            <i style={{ width: `${100 * fill(m.of)}%` }} />
            <em style={{ left: '40%' }} title="Raw prompt" />
          </span>
          <small>
            {m.of >= 0.995 && m.of <= 1.005 ? 'same as raw' : `${m.of.toFixed(1)}× raw`}
            {m.tag && (
              <em className={`bn-boost ${m.tag.kind}`} data-boost={m.tag.kind}>
                {m.tag.text}
              </em>
            )}
          </small>
        </div>
      ))}
      <p className={`bn-job${need > cap ? ' warn' : ''}`}>
        <span>{`A job ${jobTime(h, g, s.agents.fast).work} s · ${need} of ${cap} agents`}</span>
        {fresh && (
          <span className="bn-new">
            {`New project: every point counts ${fresh.boost}× until ${TIERS[1]!.title}, ` +
              `${many(Math.ceil(fresh.left), 'point')} to go.`}
          </span>
        )}
        {meters[1]!.tag?.kind === 'over' && (
          <span className="bn-new over">
            {BOOST_TEXT.ended.replace('{boost}', String(AGENTS.greenfield)).replace('{build}', TIERS[1]!.title)}
          </span>
        )}
      </p>
    </div>
  )
}

const many = (n: number, one: string, more = `${one}s`): string => `${fmtInt(n)} ${Math.round(n) === 1 ? one : more}`

/**
 * Yesterday's work on this strap (harness.md 8: receipts under each strap): the jobs it finished, each whole, and the
 * ones still running when the stream ended, which wait overnight. The goal note and the slip count the whole day, so
 * the two parts here add up to them when every job ran on this strap (verify-shell-w3e-r2: "3 jobs · 219 points"
 * beside 267 POINTS read as a mistake, and "1 bugs"). Each figure says what it counts: what the jobs were billed,
 * credit included, and the bugs they made, found or not, which the note's BUGS FILED (found in a playtest) is not
 * (w3e-open shell, tidysim-w3f: "2 new bugs" beside "0 BUGS FILED" read as a contradiction).
 */
export function Receipts({ s, index }: { s: GameState; index: number }) {
  const r = s.agents.yesterday?.byHarness[index + 1]
  const running = s.agents.terminals.flatMap((t) => (t.job?.chip === index + 1 ? [t.job] : []))
  const done = r?.jobs ?? 0
  if (!r || (done === 0 && running.length === 0))
    return <p className="bn-receipts bn-dim">No receipts from this strap yesterday.</p>
  const parts: string[] = []
  if (done > 0)
    parts.push(`${many(done, 'job')} done · ${many(r.points, 'point')} · ${fmtMoney(r.cost)} billed · ${many(r.bugs, 'bug')} made.`)
  if (running.length > 0) {
    const points = running.reduce((a, j) => a + j.points, 0)
    const cost = running.reduce((a, j) => a + j.cost, 0)
    parts.push(`${fmtInt(running.length)} still running: ${many(points, 'point')} · ${fmtMoney(cost)} so far.`)
  }
  return (
    <p className="bn-receipts">
      <span>Yesterday on this strap</span>
      {parts.join(' ')}
    </p>
  )
}

/** Every card: owned ones face up to drag or click into a sleeve, the shop's with a price, later ones by their build. */
export function Binder({ s, onGrab }: { s: GameState; onGrab(e: ReactPointerEvent, card: CardKind): void }) {
  const strap = STRAPS[s.agents.strap]
  return (
    <section className="bn-binder" data-binder aria-label="Your cards">
      <header>
        <h2>Your cards</h2>
        {/* The strap's keys, on the binder's own line: at the mat's foot they sat under "Your cards" on a strap with two
            tag lines (verify-bench-w3o-r1 and r2: 9 px at 1280, 11 px at 1600). */}
        <p className="bn-keys">
          <kbd className="sm-key">←→</kbd> sleeve <kbd className="sm-key">↑↓</kbd> card <kbd className="sm-key">⌫</kbd>
          empty <kbd className="sm-key">Tab</kbd> strap <kbd className="sm-key">D</kbd> dry run
        </p>
      </header>
      <div className="bn-binder-row">
        {CARD_ORDER.map((c) => {
          const st = cardStatus(s, c)
          const u = UNLOCKS.find((x) => x.id === c)
          if (st === 'owned')
            return (
              <div key={c} className="bn-pocket" onPointerDown={(e) => onGrab(e, c)}>
                <Card card={c} size="small" />
              </div>
            )
          return (
            <div key={c} className={`bn-pocket ${st}`}>
              <Card card={c} size="small" className={st} />
              {st === 'open' ? (
                // The price tag takes you to its row in the shop, which may sit below the rail's fold.
                <button className="bn-price" onClick={() => railJump('shop', `[data-unlock="${u!.id}"]`)}>
                  {`${fmtMoney(u!.price)} in the shop`}
                </button>
              ) : (
                <span className="bn-price">{lockLabel(s, u!.id)}</span>
              )}
            </div>
          )
        })}
        <span className="bn-gap" />
        <div className="bn-gear">
          <span className="bn-swatch" />
          <b>{strap.name}</b>
          <small>{`${strap.slots} sleeves${strap.head ? ', head ring' : ''}`}</small>
        </div>
        <div className="bn-gear cap">
          <span className="bn-cap">{workerCap(s)}</span>
          <b>Worker cap</b>
          <small>{capLine(s)}</small>
        </div>
      </div>
    </section>
  )
}

/**
 * Scroll the rail to a section, and to one row in it (a CSS selector inside the section) which lights up a moment. The
 * rail scrolls, and what is under its fold is easy to miss (play-w3d: a new player never found the shop below the gear
 * check). The section's top comes to the top; a row that would still be below the fold comes up whole.
 */
export function railJump(section: string, row?: string): void {
  const box = document.querySelector<HTMLElement>('.bn-rail-scroll')
  const el = box?.querySelector<HTMLElement>(`[data-section="${section}"]`)
  if (!box || !el) return
  const hit = row ? el.querySelector<HTMLElement>(row) : null
  // Where an edge sits in the box's scrolled content, in its own pixels: the Stage scales the page to the window.
  const frame = box.getBoundingClientRect()
  const k = frame.height / box.offsetHeight || 1
  const within = (r: DOMRect, edge: 'top' | 'bottom'): number => (r[edge] - frame.top) / k + box.scrollTop
  let top = within(el.getBoundingClientRect(), 'top') - 8
  if (hit) top = Math.max(top, within(hit.getBoundingClientRect(), 'bottom') + 8 - box.clientHeight)
  box.scrollTo({ top, behavior: 'smooth' })
  if (!hit) return
  hit.classList.remove('bn-flash')
  void hit.offsetWidth // restart the animation
  hit.classList.add('bn-flash')
}

/**
 * The rail's own top section, the layout to go live with and the terminals, as the jump bar names it: by the panel with
 * the + a player comes back for, not "Go live", the red button's name a few centimetres above it (verify-teach-w3g-r1).
 */
const RAIL_TOP: Pick<BenchSection, 'name' | 'title' | 'badge'> = { name: 'live', title: 'Terminals' }

/**
 * The rail: the layout to go live with, how many terminals, and the sections other units add. Its foot is a bar that
 * names every section, always in view, so what sits below the fold can be found and reached with one click, and so can
 * the rail's own top once a jump has scrolled it away (play-w3f). The bar sits under the scrolling part, not over it,
 * so no row is ever under the bar (verify-shell-w3e-r2: after a jump to the shop the last Buy button lay under it, and
 * a click there hit the bar).
 */
export function Rail({ s, sections }: { s: GameState; sections: readonly BenchSection[] }) {
  const terms = s.agents.terminals
  const idleTerm = [...terms].reverse().find((t) => !t.job && !t.auto)
  const idle = idleGachaLines(s)
  const now = layoutNow(s)
  // While more of the rail lies below its fold, its last line fades out there rather than being cut across
  // (play-first10: the gear check's keys line and the shop's first title read as cut off).
  const scroller = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const fold = (): void => {
    const b = scroller.current
    if (b) setMore(b.scrollTop + b.clientHeight < b.scrollHeight - 2)
  }
  useEffect(fold)
  return (
    <aside className="bn-rail">
      <div className={`bn-rail-scroll${more ? ' more' : ''}`} ref={scroller} onScroll={fold}>
        {/* The layout and the terminals, together at the rail's top: the jump bar's first tab brings them back
            (play-w3f: after the Gear check or Shop tab they were out of view with no tab back). */}
        <div className="bn-rail-live" data-section={RAIL_TOP.name}>
          <section className="bn-panel">
            <h2>Go live with</h2>
            <div className="bn-layouts">
              {s.desk.presets.map((layout, i) => (
                <button
                  key={i}
                  className={`bn-layout${now === i ? ' on' : ''}`}
                  onClick={() => pickOnBench(i as PresetSlot)}
                  disabled={!layout}
                >
                  {layout ? <Thumb layout={layout} /> : <span className="mini empty" />}
                  <kbd className="sm-key">{i + 1}</kbd>
                </button>
              ))}
            </div>
            {now === null && <p className="bn-layout-none">{LAYOUT_TEXT.none}</p>}
            {idle && (
              <p className="bn-idle-gacha" role="status">
                {idle[0]} <b>{idle[1]}</b>
              </p>
            )}
          </section>
          <section className="bn-panel bn-terms">
            <h2>Terminals</h2>
            <div className="bn-term-row" role="group" aria-label="How many terminals">
              {/* A number sets the count (play-w3d: they looked like buttons and did nothing). */}
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  className={`bn-term${n <= terms.length ? ' on' : ''}`}
                  aria-pressed={n === terms.length}
                  onClick={() => openOnBench(terminalsTo(s, n))}
                >
                  {n}
                </button>
              ))}
              {/* The keys' caps at their corners, as the layouts wear theirs (play-first10: no key said it). */}
              <button
                className="bn-term-step less"
                onClick={() => openOnBench(terminalsTo(s, terms.length - 1))}
                disabled={!idleTerm || terms.length <= 1}
                aria-label="One terminal fewer"
              >
                −<kbd className="sm-key">{BENCH_SWITCH_KEYS.fewer}</kbd>
              </button>
              <button
                className="bn-term-step"
                onClick={() => openOnBench(terminalsTo(s, terms.length + 1))}
                disabled={terms.length >= 4}
                aria-label="Another terminal"
              >
                +<kbd className="sm-key">{BENCH_SWITCH_KEYS.more}</kbd>
              </button>
            </div>
            <p className="bn-lever-line">{termsLine(s)}</p>
          </section>
        </div>
        {sections.map(({ name, title, Section }) => (
          <section key={name} className="bn-panel bn-section" data-section={name}>
            <h2>{title}</h2>
            <Section />
          </section>
        ))}
      </div>
      {sections.length > 0 && (
        <nav className="bn-rail-jump" aria-label="Jump to">
          {[RAIL_TOP, ...sections].map(({ name, title, badge }) => {
            const b = badge?.(s) ?? null
            return (
              <button key={name} onClick={() => railJump(name)} data-jump={name}>
                {title}
                {b && <b>{b}</b>}
              </button>
            )
          })}
        </nav>
      )}
    </aside>
  )
}
