// The breach (work laptop, SOC panel). Owner: incident. See docs/DESIGN.md, "The breach".
// The systems' state machine lives in nodes.ts, the SOC's words in alerts.ts, every number in tuning.ts.
import { DAY_START_MIN, SIM_MIN_PER_SEC } from '../../types'
import type { GameState, System } from '../../types'
import { BREACH_ENDINGS } from '../../../content/endings'
import { HACKER_GROUPS, INCIDENT_REASONS, INCIDENT_SUMMARY, SOC_SYSTEMS } from '../../../content/incident'
import { chancePerSec, pick, randRange } from '../../rng'
import { clamp, emit, endGame, isWorkHours } from '../../util'
import { adjustHeat, adjustSecurity } from '../job'
import { addAlert, fill, incidentToast, stageName } from './alerts'
import { countNodes, probe, probeInterval, restore, startContain, tickContain, tickNodes } from './nodes'
import { INCIDENT_TUNING as T } from './tuning'

export { INCIDENT_TUNING } from './tuning'
export { stageName } from './alerts'
export { containingLabel, nodeAction } from './nodes'
export type { NodeAction } from './nodes'

/** 0..1: how badly the breach wants you. A probed system running out of time, anything compromised, a high meter. */
export function incidentUrgency(s: GameState): number {
  const inc = s.incident
  if (!inc.active) return 0
  const w = T.urgency
  let u = (inc.breach / 100) * w.breach
  for (const n of inc.nodes) {
    if (n.state === 'probed') u = Math.max(u, w.probed + (1 - w.probed) * (1 - n.timer / T.probeWindowSec))
    else if (n.state === 'compromised') u = Math.max(u, w.compromised)
    else if (n.state === 'isolated' && n.timer <= 0) u = Math.max(u, w.restoreReady)
  }
  return clamp(u, 0, 1)
}

/** How fast the hackers move right now: full speed in work hours, half after. */
function hackerSpeed(s: GameState): number {
  return isWorkHours(s) ? 1 : T.afterHoursSpeed
}

function startBreach(s: GameState): void {
  const inc = s.incident
  if (inc.active) return
  inc.active = true
  inc.attacker = pick(s, HACKER_GROUPS).name
  inc.nextProbeIn = probeInterval(s)
  emit(s, { type: 'incidentStarted' })
  addAlert(s, 'started')
  incidentToast(s, 'started', 'bad')
}

/** The press has the story: heat, one alert, and from now on the internet talks about the breach. Once. */
function goPublic(s: GameState): void {
  const inc = s.incident
  if (inc.publicKnown) return
  inc.publicKnown = true
  adjustHeat(s, T.publicHeat, INCIDENT_REASONS.public)
  emit(s, { type: 'breachPublic' })
  addAlert(s, 'public')
  incidentToast(s, 'public', 'bad')
}

/** Someone always talks: a contained breach still reaches the press a couple of days in. */
function leaked(s: GameState): boolean {
  return s.clock.day > T.startDay + T.leakAfterDays || (s.clock.day === T.startDay + T.leakAfterDays && s.clock.minute >= T.leakMinute)
}

/** Move the meter. Stage, going public and the catastrophe all follow from it. */
function setBreach(s: GameState, value: number): void {
  const inc = s.incident
  inc.breach = clamp(value, 0, 100)
  const stage = Math.min(T.maxStage, Math.floor(inc.breach / T.breachPerStage))
  if (stage !== inc.stage) {
    const up = stage > inc.stage
    inc.stage = stage
    emit(s, { type: 'breachStage', stage })
    addAlert(s, up ? 'stageUp' : 'stageDown')
    if (up) incidentToast(s, 'stageUp', 'bad')
  }
  if (inc.stage >= T.publicStage) goPublic(s)
  if (inc.breach >= 100) {
    addAlert(s, 'catastrophe')
    const ending = pick(s, BREACH_ENDINGS)
    endGame(s, 'breach', ending.title, ending.text)
  }
}

/** A phish was clicked at work: the hackers get in (early, if they were due later today) and probe at once. */
function onPhish(s: GameState): void {
  // Before the hackers' first day a clicked phish costs you at the job and nothing else: the morning brief
  // promises a quiet day 1, and a breach that opens in the tutorial hour is one the player never saw coming.
  if (s.clock.day < T.startDay) return
  startBreach(s)
  addAlert(s, 'phish')
  setBreach(s, s.incident.breach + T.phishBreach)
  if (s.clock.phase === 'day') probe(s) // unless those 8 points ended the run
}

/** Whole seconds of play that ended during this tick, so per-second costs land once a second. */
function secondsCrossed(s: GameState, dt: number): number {
  const now = s.clock.elapsedSec + 1e-9
  return Math.floor(now) - Math.floor(now - dt)
}

function drainSecurity(s: GameState, dt: number): void {
  const pulses = secondsCrossed(s, dt)
  if (pulses <= 0) return
  const hot = countNodes(s, 'compromised')
  if (hot > 0) adjustSecurity(s, -T.securityPerCompromisedSec * hot * pulses, INCIDENT_REASONS.compromised, 'systems')
  const offline = countNodes(s, 'isolated')
  if (offline > 0 && isWorkHours(s)) adjustSecurity(s, -T.securityPerIsolatedSec * offline * pulses, INCIDENT_REASONS.offline, 'systems')
}

/** 0..1, rising over the last few real seconds before the next probe (or the start): the SOC's pre-glow. */
function setWarning(s: GameState, speed: number): void {
  const inc = s.incident
  inc.warning = clamp(1 - inc.nextProbeIn / speed / T.warningLeadSec, 0, 1)
}

/** Before the hackers are in, nextProbeIn counts down to their arrival, which is also their first probe. */
function tickQuiet(s: GameState, dt: number): void {
  if (s.clock.day < T.startDay || s.mods.probeRate <= 0) return // probeRate 0: the hackers never move
  const speed = hackerSpeed(s)
  s.incident.nextProbeIn -= dt * speed
  if (s.incident.nextProbeIn <= 0) {
    startBreach(s)
    probe(s)
  }
  setWarning(s, speed)
}

function tickActive(s: GameState, dt: number): void {
  const inc = s.incident
  const speed = hackerSpeed(s)

  tickContain(s, dt)
  tickNodes(s, dt, speed)

  if (s.mods.probeRate > 0) {
    inc.nextProbeIn -= dt * speed
    if (inc.nextProbeIn <= 0) {
      probe(s)
      inc.nextProbeIn = probeInterval(s)
    }
  }
  setWarning(s, speed)

  const hot = countNodes(s, 'compromised')
  setBreach(s, inc.breach + (hot > 0 ? T.breachPerCompromisedSec * hot * speed * dt : -T.breachDecaySec * dt))
  if (s.clock.phase !== 'day') return
  if (leaked(s)) goPublic(s)

  drainSecurity(s, dt)
  if (chancePerSec(s, T.ambientAlertPerSec, dt)) addAlert(s, 'ambient')
}

export const incidentSystem: System = {
  id: 'incident',
  init(s) {
    s.incident = {
      active: false,
      attacker: '',
      stage: 0,
      breach: 0,
      nodes: SOC_SYSTEMS.map((d) => ({ id: d.id, name: d.name, state: 'ok', timer: 0 })),
      alerts: [],
      containing: null,
      publicKnown: false,
      nextProbeIn: T.quietProbeIn,
      warning: 0,
    }
  },

  onDayStart(s) {
    const inc = s.incident
    inc.containing = null
    if (inc.active) return
    inc.warning = 0
    if (s.clock.day < T.startDay) {
      inc.nextProbeIn = T.quietProbeIn
      return
    }
    // The hackers arrive around 10:00. The clock sits at 9:00 here.
    const startMin = T.startMinute + randRange(s, -T.startJitterMin, T.startJitterMin)
    inc.nextProbeIn = (startMin - DAY_START_MIN) / SIM_MIN_PER_SEC
  },

  tick(s, dt) {
    if (s.clock.phase !== 'day') return // another system may have ended the run this tick
    if (s.incident.active) tickActive(s, dt)
    else tickQuiet(s, dt)
  },

  handle(s, a) {
    switch (a.type) {
      case 'incident/contain':
        startContain(s, a.nodeId)
        return true
      case 'incident/restore':
        restore(s, a.nodeId)
        return true
      default:
        return false
    }
  },

  onEvent(s, ev) {
    if (s.clock.phase !== 'day') return
    if (ev.type === 'phishClicked') return onPhish(s)
    if (!s.incident.active) return
    if (ev.type === 'presence' && ev.presence === 'away') addAlert(s, 'away')
    if (ev.type === 'workHoursEnd') {
      addAlert(s, 'afterHours')
      incidentToast(s, 'afterHours', 'info')
    }
  },

  onDayEnd(s, summary) {
    const inc = s.incident
    if (!inc.active) {
      summary.notes.push({ label: INCIDENT_SUMMARY.quiet, tone: 'neutral' })
      return
    }
    const compromised = countNodes(s, 'compromised')
    const isolated = countNodes(s, 'isolated')
    const label = fill(INCIDENT_SUMMARY.active, { breach: Math.round(inc.breach), stage: stageName(inc.stage), compromised, isolated }) + (inc.publicKnown ? INCIDENT_SUMMARY.public : '') + (inc.breach >= T.summaryDangerAt ? INCIDENT_SUMMARY.danger : '')
    const tone = compromised > 0 || inc.stage >= T.publicStage ? 'bad' : inc.breach < T.breachPerStage ? 'good' : 'neutral'
    summary.notes.push({ label, tone })
  },
}
