// What the shell shows, derived from GameState: the HUD's words and fractions, the light one laptop throws on
// the other, the labelled alerts that research buys, the sky outside the bedroom window. Pure, so it is tested.
// (The world you walk in has its own: world/places.ts.)
import { FINAL_TIER, TIERS } from '../../content/tiers'
import { rankFor } from '../../content/endings'
import { agentsUrgency, offRails } from '../../sim/systems/agents'
import { incidentUrgency } from '../../sim/systems/incident'
import { JOB_TUNING } from '../../sim/systems/job'
import { tierDef, tierNeed } from '../../sim/systems/project'
import { workLocked, workSilent, workUrgency } from '../../sim/systems/work'
import { BASE_BEDTIME_MIN, DAY_START_MIN, WORK_END_MIN } from '../../sim/types'
import type { AgentStatus, GameEvent, GameState, Toast } from '../../sim/types'
import { inApartment } from '../../sim/world'
import { fmtTimer } from '../kit/format'

const clamp01 = (x: number): number => (x > 1 ? 1 : x > 0 ? x : 0)

// ---------- the two laptops ----------

export type Side = 'work' | 'home'
export const OTHER: Record<Side, Side> = { work: 'home', home: 'work' }

/**
 * calm: the screen is just on. wants: someone is waiting. bad: an agent went sideways. alarm: ringing now.
 * locked: the work laptop's lock screen, dark whatever is going on behind it (work/presence.ts workLocked).
 */
export type GlowTone = 'calm' | 'wants' | 'bad' | 'alarm' | 'locked'
export interface Glow {
  /** 0..1: how hard that laptop is pulling at you. Always 0 when locked. */
  level: number
  tone: GlowTone
}

const LOCKED: Glow = { level: 0, tone: 'locked' }

/** The light a laptop throws into your peripheral vision. Its strength is that side's urgency, with no detail. */
export function sideGlow(s: GameState, side: Side): Glow {
  if (side === 'work') {
    // (user, 2026-11-27) "[the feed] has the advantage that you don't have to get up and get back in." A locked
    // work laptop throws no light at all, whatever is burning: no level, no colour, no pulse.
    if (workLocked(s)) return LOCKED
    const level = clamp01(Math.max(workUrgency(s), incidentUrgency(s)))
    const ringing = s.work.meetings.some((m) => m.state === 'ringing' || m.callout !== null)
    return { level, tone: ringing || level >= 0.75 ? 'alarm' : level >= 0.3 ? 'wants' : 'calm' }
  }
  const level = clamp01(agentsUrgency(s))
  if (s.agents.list.some((a) => offRails(a) || a.status === 'limited')) return { level, tone: 'bad' }
  return { level, tone: level >= 0.3 ? 'wants' : 'calm' }
}

export type AlertTone = 'alarm' | 'bad' | 'warn'
export interface Alert {
  id: string
  tone: AlertTone
  /** How many, shown in the pip; none for a single loud thing (the pip shows "!"). */
  count?: number
  /** What it is, read after the count: "systems compromised", "agent waiting". */
  label: string
}
const RANK: Record<AlertTone, number> = { alarm: 0, bad: 1, warn: 2 }

/** An alert as one line of text: "2 systems compromised". */
export function alertText(a: Alert): string {
  return a.count === undefined ? a.label : `${a.count} ${a.label}`
}

/** The labelled alerts `mods.crossAlerts` shows for `side` while you look at the other laptop. Loudest first. */
export function sideAlerts(s: GameState, side: Side, max = 3): Alert[] {
  const out: Alert[] = []
  const add = (id: string, tone: AlertTone, count: number | undefined, label: string) => out.push({ id, tone, count, label })
  if (side === 'work') {
    for (const m of s.work.meetings) {
      if (m.callout) add(`call-${m.id}`, 'alarm', undefined, `Called on ${fmtTimer(m.callout.timeLeft)}`)
      else if (m.state === 'ringing') add(`ring-${m.id}`, 'alarm', undefined, `Meeting ringing ${fmtTimer(m.ringLeft)}`)
    }
    const hit = s.incident.nodes.filter((n) => n.state === 'compromised').length
    const attacked = hit + s.incident.nodes.filter((n) => n.state === 'probed').length
    if (attacked > 0) add('attack', hit > 0 ? 'alarm' : 'warn', attacked, `${attacked === 1 ? 'system' : 'systems'} under attack`)
    const pings = s.work.pings.filter((p) => p.state === 'open').sort((a, b) => a.timeLeft - b.timeLeft)
    const first = pings[0]
    if (first) {
      const who = first.fromName.split(' ')[0] || first.fromName
      const label = pings.length === 1 ? `ping from ${who}, ${fmtTimer(first.timeLeft)}` : `pings, next ${fmtTimer(first.timeLeft)}`
      add('pings', first.timeLeft < first.timeTotal * 0.35 ? 'alarm' : 'warn', pings.length, label)
    }
    const mail = s.work.emails.filter((e) => e.state === 'open').sort((a, b) => a.timeLeft - b.timeLeft)
    const soonest = mail[0]
    if (soonest) add('mail', soonest.timeLeft < soonest.timeTotal * 0.25 ? 'bad' : 'warn', mail.length, `${mail.length === 1 ? 'email' : 'emails'}, next due ${fmtTimer(soonest.timeLeft)}`)
    if (s.work.presence === 'away') add('away', 'warn', undefined, 'You show as Away')
  } else {
    const count = (...st: AgentStatus[]) => s.agents.list.filter((a) => st.includes(a.status)).length
    const drifting = s.agents.list.filter(offRails).length
    const limited = count('limited')
    // Stopped, asking permission or holding a decision card: each one waits for you to type.
    const waiting = count('idle', 'blocked', 'deciding')
    if (drifting) add('drifting', 'bad', drifting, 'off the rails')
    if (limited) add('limited', 'bad', limited, 'out of usage')
    if (waiting) add('waiting', 'warn', waiting, waiting === 1 ? 'agent waiting' : 'agents waiting')
  }
  return out.sort((a, b) => RANK[a.tone] - RANK[b.tone]).slice(0, max)
}

/**
 * Which sides' toasts the shell draws over the view. A toast belongs to a side: each laptop's screen draws its
 * own, so at a laptop the shell draws the room's, and the other laptop's only once research buys mods.crossAlerts.
 * On your feet in your apartment you see both laptops: every side's, except a locked work laptop's. Out of it you
 * see neither (world.md): the room's, and the laptops' only with cross-laptop alerts, which reach you like a phone.
 */
export function shellToastSides(s: GameState): Toast['side'][] {
  const view = s.player.view
  if (view === 'work' || view === 'home') return s.mods.crossAlerts ? [OTHER[view], 'room'] : ['room']
  if (!inApartment(view)) return s.mods.crossAlerts ? ['work', 'home', 'room'] : ['room']
  return workSilent(s) ? ['home', 'room'] : ['work', 'home', 'room']
}

// A meeting you already joined: you are on the call, so it reaches you through the lock (user, 2026-11-27).
const ON_THE_CALL: ReadonlySet<GameEvent['type']> = new Set(['calledOn', 'calloutAnswered', 'calloutMissed'])

/**
 * (user, 2026-11-27) Whether a sound or a flash from the work laptop about `ev` reaches you. A locked work laptop
 * makes none (work/presence.ts workSilent) unless cross-laptop alerts are researched, except the click of it
 * locking ('presence') and a meeting you already joined.
 */
export function workEventReaches(s: GameState, ev: GameEvent): boolean {
  return !workSilent(s) || ev.type === 'presence' || ON_THE_CALL.has(ev.type)
}

// ---------- HUD ----------

/** Fractions along today's bar, which runs from 9:00 AM to bedtime. */
export function dayBar(s: GameState): { now: number; workEnd: number; bonusFrom: number } {
  const span = Math.max(1, s.clock.bedtime - DAY_START_MIN)
  const at = (minute: number) => clamp01((minute - DAY_START_MIN) / span)
  return { now: at(s.clock.minute), workEnd: at(WORK_END_MIN), bonusFrom: at(BASE_BEDTIME_MIN) }
}

/** "11:47" and "pm", for a big clock with a small unit. */
export function clockParts(minute: number): { time: string; unit: 'am' | 'pm' } {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return { time: `${h12}:${String(m % 60).padStart(2, '0')}`, unit: h24 < 12 ? 'am' : 'pm' }
}

export function securityWord(security: number): { word: string; tone: 'good' | 'warn' | 'bad' } {
  if (security >= 80) return { word: 'Solid', tone: 'good' }
  if (security >= 60) return { word: 'Fine', tone: 'good' }
  if (security >= 40) return { word: 'Shaky', tone: 'warn' }
  if (security >= 20) return { word: 'Thin ice', tone: 'bad' }
  return { word: 'Doomed', tone: 'bad' }
}

// What the internet calls each heat stage. The job owns the stages (`heatStage`, its thresholds in
// JOB_TUNING.stageAt) and the congressional letter at JOB_TUNING.congressAt; these are only their names.
const HEAT_WORDS = ['Nobody', 'Lurkers', 'Pundits', 'Trending', 'Congress']
export function heatWords(stage: number): { word: string; next: string } {
  const i = Math.max(0, Math.min(JOB_TUNING.stageAt.length, Math.floor(stage)))
  const at = JOB_TUNING.stageAt[i]
  const word = HEAT_WORDS[Math.min(i, HEAT_WORDS.length - 1)]!
  const nextWord = HEAT_WORDS[Math.min(i + 1, HEAT_WORDS.length - 1)]!
  return { word, next: at === undefined ? `A letter at ${JOB_TUNING.congressAt}` : `${nextWord} at ${at}` }
}

/**
 * Every tier bar shows that tiers get longer (art rule 7): one block per step from tier 0 to the final tier, sized
 * by the square root of what that step needs, so the first block is still visible next to the last.
 */
export const TIER_WEIGHTS = TIERS.slice(0, FINAL_TIER).map((t) => Math.sqrt(Math.max(1, t.need)))

export function tierView(s: GameState): { tier: number; era: string; name: string; frac: number; filled: number; final: boolean } {
  const tier = Math.max(0, Math.min(FINAL_TIER, s.project.tier))
  const def = tierDef(tier)
  const final = tier >= FINAL_TIER
  const frac = final ? 1 : clamp01(s.project.progress / Math.max(1, tierNeed(s)))
  return { tier, era: def.era, name: def.name, frac, filled: final ? FINAL_TIER : tier + frac, final }
}

/** Minutes of bedtime that reaching `tier` adds tonight (inspiration). */
export function tierBonusMinutes(tier: number): number {
  const now = TIERS[tier]?.bedtimeBonusMin ?? 0
  const before = TIERS[tier - 1]?.bedtimeBonusMin ?? 0
  return Math.max(0, now - before)
}

/** The last day that still earns the best rank: ship by then. */
export function parDays(): number {
  const best = rankFor(1)
  let d = 1
  while (d < 60 && rankFor(d + 1) === best) d++
  return d
}

// ---------- the bedroom window ----------

// Sky colours through a day that can run past midnight. Minutes since midnight of the day's start.
const SKY: [minute: number, top: string, low: string][] = [
  [9 * 60, '#4f9be0', '#bfe3ff'],
  [15 * 60, '#4a86cf', '#f2d6a6'],
  [17 * 60 + 30, '#3b3f8f', '#ff9a6b'],
  [19 * 60, '#1d2459', '#6b4a8a'],
  [21 * 60, '#121d44', '#33447e'],
  [26 * 60, '#090f2c', '#1d2858'],
  [29 * 60 + 30, '#1a2350', '#c07a6a'],
]

/** Blend two #rrggbb colours: t = 0 is `a`, 1 is `b`. */
export function mixColor(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) + (((pb >> shift) & 255) - ((pa >> shift) & 255)) * t)
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`
}

export interface Sky {
  top: string
  low: string
  /** 0..1: the sun is up and lights the room. */
  daylight: number
  /** 0..1: stars and lit windows across the street. */
  night: number
  /** Where the sun or moon sits inside the window, 0..1 across and down. */
  body: { kind: 'sun' | 'moon'; x: number; y: number }
}

export function skyAt(minute: number): Sky {
  const m = Math.max(SKY[0]![0], Math.min(SKY[SKY.length - 1]![0], minute))
  let i = 0
  while (i < SKY.length - 2 && m > SKY[i + 1]![0]) i++
  const [m0, t0, l0] = SKY[i]!
  const [m1, t1, l1] = SKY[i + 1]!
  const t = clamp01((m - m0) / (m1 - m0))
  const daylight = clamp01((19 * 60 - minute) / 120)
  const night = clamp01((minute - 18 * 60) / 120)
  // The sun crosses the window from 9 AM to 7 PM, then the moon rises and crosses until dawn.
  const sunT = clamp01((minute - 9 * 60) / 600)
  const moonT = clamp01((minute - 19 * 60) / 600)
  const body = minute < 19 * 60
    ? { kind: 'sun' as const, x: 0.2 + 0.6 * sunT, y: 0.62 - Math.sin(Math.PI * (0.25 + 0.6 * sunT)) * 0.5 }
    : { kind: 'moon' as const, x: 0.15 + 0.7 * moonT, y: 0.5 - Math.sin(Math.PI * (0.15 + 0.7 * moonT)) * 0.36 }
  return { top: mixColor(t0, t1, t), low: mixColor(l0, l1, t), daylight, night, body }
}

// ---------- the body ----------

/** Hunger 100 is full. Below 25 you are hangry and type slower (DESIGN, "Money and food"). */
export function hungerWord(hunger: number): { word: string; tone: 'good' | 'warn' | 'bad' } {
  if (hunger >= 70) return { word: 'Full', tone: 'good' }
  if (hunger >= 40) return { word: 'Fine', tone: 'good' }
  if (hunger >= 25) return { word: 'Peckish', tone: 'warn' }
  return { word: 'Hangry', tone: 'bad' }
}
