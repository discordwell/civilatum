// The top bar: day, clock, money, hunger, job security, public heat, the Civilatum tier, the building's cutaway with
// you on it, the laptops to go to, sound and pause. It belongs to neither laptop, so it draws in the game world and
// never shows a laptop's detail. Out of your apartment you see neither laptop (world.md): their dots go dark.
// (user, 2026-12-06) "We want to grow the UI as the player encounters components": public heat has no cell until the
// internet has noticed you (heat stage 1), and until then the Civilatum cell takes its room.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { FINAL_TIER } from '../../content/tiers'
import { HUNGR, isHangry } from '../../sim/systems/economy'
import { JOB_TUNING, PLAN_AT, hrWaits, reviewAt } from '../../sim/systems/job'
import { fmtClock, fmtMoney, weekdayOf } from '../../sim/util'
import { headingTo } from '../../sim/player'
import { inApartment } from '../../sim/world'
import { WORK_END_MIN } from '../../sim/types'
import type { GameState, View } from '../../sim/types'
import { sfx, useMuted } from '../audio'
import { Button, cx, Delta, Meter, NumberPop, SegmentedMeter, WorldScope } from '../kit'
import { useGame } from '../store'
import { Cutaway } from '../world/Cutaway'
import { openPhone } from '../world/phone'
import { BossTextBanner } from './BossText'
import { lookAt, setPaused } from './keys'
import { clockParts, dayBar, heatWords, hungerWord, parDays, securityWord, sideGlow, TIER_WEIGHTS, tierView } from './model'
import type { GlowTone } from './model'
import { toggleMute } from './mute'
import './Hud.css'

const PAR = parDays()

/** Counts changes of at least `min` (smaller ones add up), so a cell can react once per real move. */
function useJolt(value: number, min: number): { n: number; up: boolean } {
  const base = useRef(value)
  const [jolt, setJolt] = useState({ n: 0, up: true })
  useEffect(() => {
    const d = value - base.current
    if (Math.abs(d) < min) return
    base.current = value
    setJolt((j) => ({ n: j.n + 1, up: d > 0 }))
  }, [value, min])
  return jolt
}

const SHAKE: Keyframe[] = [
  { transform: 'none' },
  { transform: 'translateX(-4px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(-2px)' },
  { transform: 'translateX(1px)' },
  { transform: 'none' },
]

/** A HUD cell that flashes when its number moves by `min`, and shakes when it moves the wrong way. */
function JoltCell({ value, min, upIs, hype, className, children }: { value: number; min: number; upIs: 'good' | 'bad'; hype?: boolean; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const jolt = useJolt(value, min)
  const good = jolt.up === (upIs === 'good')
  useEffect(() => {
    if (jolt.n === 0 || good || !ref.current?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current.animate(SHAKE, { duration: 380, easing: 'linear' })
  }, [jolt.n, good])
  return (
    <div ref={ref} className={cx('hud-cell', className)}>
      {children}
      {jolt.n > 0 && <i key={jolt.n} className={cx('hud-jolt', hype ? 'hud-jolt-hype' : good ? 'hud-jolt-good' : 'hud-jolt-bad')} aria-hidden="true" />}
    </div>
  )
}

const LOOKS: { view: View; label: string; key: string }[] = [
  { view: 'work', label: 'Work', key: 'ArrowLeft' },
  { view: 'room', label: 'Room', key: 'ArrowDown' },
  { view: 'home', label: 'Home', key: 'ArrowRight' },
]
const DOT: Record<GlowTone, string | null> = { calm: null, wants: 'wants', bad: 'bad', alarm: 'alarm', locked: null }

export function Hud() {
  const s = useGame()
  const muted = useMuted()
  const bar = dayBar(s)
  const clock = clockParts(s.clock.minute)
  const evening = s.clock.minute >= WORK_END_MIN
  const net = s.economy.ledger.reduce((sum, l) => sum + l.amount, 0)
  const moneyText = fmtMoney(s.economy.money)
  const sec = securityWord(s.job.security)
  const heat = heatWords(s.job.heatStage)
  const tier = tierView(s)
  const glow = { work: sideGlow(s, 'work'), home: sideGlow(s, 'home') }
  // Noticed mid-day, the heat cell arrives with a flourish; noticed on an earlier day, it is simply there.
  const heatArrives = !useRef(s.job.heatKnown).current

  const look = (view: View) => {
    sfx('click')
    lookAt(view)
  }

  return (
    <WorldScope world="game">
      <header className="hud" aria-label="Game status">
        <div className="hud-cell hud-day">
          <span className="hud-label hud-label-stack">
            <span>Day</span>
            <span title={`Ship by day ${PAR} for the best rank`}>par {PAR}</span>
          </span>
          <span className={cx('hud-num', s.clock.day >= 10 && 'hud-num-sm')}>{s.clock.day}</span>
        </div>

        <div className="hud-cell hud-clock">
          <span className="hud-label">
            <span>{evening ? 'Tonight' : 'Today'}</span>
            <span>bed {fmtClock(s.clock.bedtime).toLowerCase()}</span>
          </span>
          <span className="hud-row">
            <span className="hud-num">{clock.time}</span>
            <span className="hud-unit">{clock.unit}</span>
          </span>
          <span
            className="hud-daybar"
            role="img"
            aria-label={`${Math.round(bar.now * 100)} percent of today used. Work ends at 5 PM, bed at ${fmtClock(s.clock.bedtime)}.`}
            style={{ ['--now' as string]: bar.now, ['--work-end' as string]: bar.workEnd, ['--bonus' as string]: bar.bonusFrom }}
          >
            <i className="hud-daybar-fill" />
            <b className="hud-daybar-bonus" />
            <span className="hud-daybar-tick" title="5 PM: work ends" />
          </span>
        </div>

        <div className="hud-cell hud-money">
          <span className="hud-label">
            <span>Money</span>
          </span>
          <span className={cx('hud-num', moneyText.length > 8 ? 'hud-num-xs' : moneyText.length > 6 && 'hud-num-sm')}>
            <NumberPop value={s.economy.money} format={fmtMoney} at="below" />
          </span>
          <span className="hud-sub">{net !== 0 ? <><Delta value={net} format={fmtMoney} /> today</> : 'Payday at bedtime'}</span>
        </div>

        <HungerCell s={s} />

        <JoltCell value={s.job.security} min={1.5} upIs="good" className={cx('hud-meter-cell hud-security', `hud-sec-${sec.tone}`)}>
          <span className="hud-label">
            <span>Job security</span>
            <b className={cx('hud-word', `hud-word-${sec.tone}`)}>{sec.word}</b>
          </span>
          <Meter value={s.job.security / 100} tone={s.job.security >= 40 ? 'good' : s.job.security >= 20 ? 'warn' : 'alarm'} label="Job security" marks={planMarks(s)} />
          <span className="hud-sub">
            <span className="hud-sub-num">
              <NumberPop value={Math.round(s.job.security)} minDelta={1} at="below" />
            </span>
            <SecurityNote s={s} />
          </span>
        </JoltCell>

        {s.job.heatKnown && (
          <JoltCell value={s.job.heat} min={2} upIs="bad" className={cx('hud-meter-cell hud-heat', heatArrives && 'hud-arrive')}>
            <span className="hud-label">
              <span>Public heat</span>
              <b className={cx('hud-word', s.job.heatStage >= 2 && 'hud-word-hot')}>{heat.word}</b>
            </span>
            <Meter value={s.job.heat / 100} tone="bad" label="Public heat" />
            <span className="hud-sub">
              <span className="hud-sub-num">
                <NumberPop value={Math.round(s.job.heat)} minDelta={1} upIs="bad" at="below" />
              </span>
              <span>{heat.next}</span>
            </span>
          </JoltCell>
        )}

        <JoltCell value={tier.tier} min={1} upIs="good" hype className={cx('hud-tier', !s.job.heatKnown && 'hud-tier-wide')}>
          <span className="hud-label">
            <span title="Civilatum">
              Tier {tier.tier} of {FINAL_TIER}
            </span>
            <b>{tier.final ? 'Shipped' : `${Math.floor(tier.frac * 100)}%`}</b>
          </span>
          {/* The era over the milestone's name: side by side the longest pair needs about 260 px, and the cell has 170. */}
          <span className="hud-era">{tier.era.replace(/ Era$/, '')}</span>
          <span className="hud-tier-name">“{tier.name}”</span>
          <SegmentedMeter segments={TIER_WEIGHTS} filled={tier.filled} mode="stages" tone="hype" size="sm" label="Civilatum tier progress" />
        </JoltCell>

        <nav className="hud-cell hud-look" aria-label="Go to">
          <Cutaway s={s} />
          {LOOKS.map((l) => {
            // On the way somewhere, the button of where you are going is the lit one.
            const going = headingTo(s) ?? s.player.view
            const dot = l.view === 'room' || !inApartment(s.player.view) ? null : DOT[glow[l.view as 'work' | 'home'].tone]
            return (
              <Button key={l.view} keyHint={l.key} active={going === l.view} onClick={() => look(l.view)}>
                {l.label}
                {dot && <i className={cx('hud-dot', `hud-dot-${dot}`)} aria-label={dot === 'alarm' ? 'ringing' : 'wants you'} />}
              </Button>
            )
          })}
          <span className="hud-sep" aria-hidden="true" />
          <Button className="hud-icon-btn" onClick={toggleMute} aria-label={muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'} title={muted ? 'Sound off' : 'Sound on'}>
            <SpeakerIcon muted={muted} />
          </Button>
          <Button className="hud-icon-btn hud-pause-btn" keyHint="Escape" onClick={() => setPaused(!s.clock.paused)} aria-label="Pause">
            <PauseIcon />
          </Button>
        </nav>

        {/* A text from your boss, on the grid's lines over the heat and Civilatum cells (BossText.css). */}
        <BossTextBanner />
      </header>
    </WorldScope>
  )
}

const PASS_MARK = [{ at: JOB_TUNING.plan.pass / 100 }]
const PROBATION_MARK = [{ at: PLAN_AT / 100, tone: 'bad' as const }]
/** Where job security has to be with a file open: up to here at HR's second meeting, and above here every night of probation. */
const planMarks = (s: GameState) => (!s.job.plan ? undefined : s.job.plan.stage === 'probation' ? PROBATION_MARK : PASS_MARK)

/**
 * The line under job security: showing as Away, else the last review. With HR's file open, when she looks: the second
 * meeting (where it has to be is the mark on the meter), or the end of probation.
 */
function SecurityNote({ s }: { s: GameState }) {
  const plan = s.job.plan
  if (hrWaits(s)) return <span className="hud-neg">HR is waiting</span> // over Away, which costs nothing until you call in
  if (s.work.presence === 'away') return <span className="hud-neg">You show as Away</span>
  const at = plan && reviewAt(plan)
  if (at) return <b className="hud-plan">{JOB_TUNING.plan.pass} by {weekdayOf(at.day)}</b>
  if (plan?.until) return <b className="hud-plan">Probation to {weekdayOf(plan.until)}</b>
  return <span>Last review {s.job.lastGrade}</span>
}

/**
 * How hungry you are, in every view: at either laptop as much as on your feet. (user, 2026-12-06) While you are hangry
 * it is a click that opens Hungr, the phone's delivery app, standing you up first at a laptop: a click works in both
 * input modes, where in type mode every letter at a laptop types. A delivery on its way says it is coming, never the
 * minute it lands.
 */
function HungerCell({ s }: { s: GameState }) {
  const h = hungerWord(s.economy.hunger)
  const d = s.economy.delivery
  // A delivery on its way: "Coming", never the minute it lands (and a scooter by the label, where there is room for
  // it); there, "At door".
  const word = d ? (d.eta > 0 ? 'Coming' : 'At door') : h.word
  const said = <b className={cx('hud-hunger-word', d ? 'hud-hunger-food' : `hud-word-${h.tone}`)}>{word}</b>
  if (!isHangry(s)) {
    return (
      <div className="hud-cell hud-hunger" aria-label={`Hunger: ${word}`}>
        <span className="hud-label">
          <span>Hunger</span>
          {d && d.eta > 0 && <i className="hud-scooter" aria-hidden="true" />}
        </span>
        {said}
        <Meter value={s.economy.hunger / 100} tone={h.tone === 'good' ? 'good' : 'warn'} size="sm" label="Hunger" marks={[{ at: 0.25, tone: 'bad' }]} />
      </div>
    )
  }
  return (
    <button
      type="button"
      className="hud-cell hud-hunger hud-hunger-go"
      tabIndex={-1}
      aria-label={`Hangry. Order ${HUNGR}`}
      onMouseDown={(e) => e.preventDefault()}
      onClick={openPhone}
    >
      {said}
      <span className="hud-hungr">{HUNGR}</span>
    </button>
  )
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor" />
      {muted ? (
        <path d="M13 7.5l5 5m0-5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M13 7a4 4 0 0 1 0 6M15.2 4.8a7 7 0 0 1 0 10.4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      )}
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
      <rect x="4" y="3.5" width="4" height="13" rx="1" fill="currentColor" />
      <rect x="12" y="3.5" width="4" height="13" rx="1" fill="currentColor" />
    </svg>
  )
}
