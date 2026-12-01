import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { GameEvent, GameState, SystemNode } from '../../types'
import { emit } from '../../util'
import { BREACH_ENDINGS } from '../../../content/endings'
import { ALERT_LINES, INCIDENT_REASONS, SOC_SYSTEMS, STAGE_NAMES } from '../../../content/incident'
import { INCIDENT_TUNING as T, containingLabel, incidentSystem, incidentUrgency, nodeAction } from '.'
import { sleepNow } from '../../testkit'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

function run(s: GameState, seconds: number): void {
  const ticks = Math.round(seconds / TICK_SEC)
  for (let i = 0; i < ticks; i++) step(s, TICK_SEC)
}
function runUntil(s: GameState, done: () => boolean, maxSec: number): void {
  for (let t = 0; t < maxSec && !done(); t += TICK_SEC) step(s, TICK_SEC)
}
function events<K extends GameEvent['type']>(s: GameState, type: K): Extract<GameEvent, { type: K }>[] {
  return s.outbox.filter((e): e is Extract<GameEvent, { type: K }> => e.type === type)
}

/** Sleep through day 1 and open day 2. */
function day2(seed = 1): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  sleepNow(s)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/startDay' })
  return s
}

/** Day 2 with the hackers in, the board wiped and the probe clock parked, so each test sets up its own board. */
function breached(seed = 1): GameState {
  const s = day2(seed)
  runUntil(s, () => s.incident.active, 60)
  for (const n of s.incident.nodes) {
    n.state = 'ok'
    n.timer = 0
  }
  s.incident.nextProbeIn = 999
  s.incident.alerts = []
  drainOutbox(s)
  return s
}

/** Let the hackers probe now; returns the system they picked. */
function probeNow(s: GameState): SystemNode {
  const before = new Set(s.incident.nodes.filter((n) => n.state === 'probed').map((n) => n.id))
  s.incident.nextProbeIn = 0.001
  step(s, TICK_SEC)
  const got = s.incident.nodes.find((n) => n.state === 'probed' && !before.has(n.id))
  if (!got) throw new Error('no probe landed')
  return got
}

function compromise(s: GameState, count: number): SystemNode[] {
  const nodes = s.incident.nodes.slice(0, count)
  for (const n of nodes) n.state = 'compromised'
  return nodes
}

function look(s: GameState, view: 'work' | 'home'): void {
  dispatch(s, { type: 'player/look', view })
  run(s, DESK_TO_BED + 0.1) // finish the walk
}

describe('the start', () => {
  it('shows sixteen quiet systems all through day 1', () => {
    const s = createGame(3)
    expect(s.incident.nodes.map((n) => n.name)).toEqual(SOC_SYSTEMS.map((d) => d.name))
    expect(s.incident.nodes).toHaveLength(16)
    dispatch(s, { type: 'clock/startDay' })
    run(s, 90) // well past 10:00
    expect(s.incident.active).toBe(false)
    expect(s.incident.nodes.every((n) => n.state === 'ok')).toBe(true)
    expect(events(s, 'nodeProbed')).toHaveLength(0)
    expect(s.incident.warning).toBe(0)
  })

  it('lets the hackers in on day 2 around 10:00, with a first probe and a SOC alert', () => {
    const s = day2(5)
    runUntil(s, () => s.incident.active, 60)
    expect(s.incident.active).toBe(true)
    expect(s.clock.minute).toBeGreaterThanOrEqual(T.startMinute - T.startJitterMin - 1)
    expect(s.clock.minute).toBeLessThanOrEqual(T.startMinute + T.startJitterMin + 1)
    expect(s.incident.attacker).not.toBe('')
    expect(events(s, 'incidentStarted')).toHaveLength(1)
    expect(events(s, 'nodeProbed')).toHaveLength(1)
    expect(s.incident.nodes.filter((n) => n.state === 'probed')).toHaveLength(1)
    expect(s.incident.alerts.length).toBeGreaterThan(0)
    expect(s.toasts.some((t) => t.side === 'work' && t.text.includes(s.incident.attacker))).toBe(true)
  })

  // Regression: a phish clicked on day 1 opened the breach in the first hour (7 of 30 average bot games), on
  // the day the brief calls quiet.
  it('leaves day 1 quiet when a phish is clicked: no breach, no probe', () => {
    const s = createGame(2)
    dispatch(s, { type: 'clock/startDay' })
    run(s, 5)
    emit(s, { type: 'phishClicked', emailId: 'e1' })
    step(s, TICK_SEC)
    expect(s.clock.day).toBe(1)
    expect(s.incident.active).toBe(false)
    expect(s.incident.breach).toBe(0)
    expect(events(s, 'incidentStarted')).toHaveLength(0)
  })

  it('starts the breach early when a phish is clicked before the hackers arrive on their first day: breach 8 and a probe at once', () => {
    const s = createGame(2)
    s.clock.day = T.startDay
    incidentSystem.onDayStart!(s)
    dispatch(s, { type: 'clock/startDay' })
    run(s, 5)
    expect(s.incident.active).toBe(false)
    emit(s, { type: 'phishClicked', emailId: 'e1' })
    step(s, TICK_SEC)
    expect(s.incident.active).toBe(true)
    expect(s.incident.breach).toBeCloseTo(8, 5)
    expect(s.incident.nodes.filter((n) => n.state === 'probed')).toHaveLength(1)
    expect(events(s, 'incidentStarted')).toHaveLength(1)
  })

  it('adds 8 to the breach and probes at once when a phish is clicked mid-breach', () => {
    const s = breached()
    s.incident.breach = 30
    emit(s, { type: 'phishClicked', emailId: 'e1' })
    step(s, TICK_SEC)
    expect(s.incident.breach).toBeCloseTo(38, 1)
    expect(s.incident.nodes.filter((n) => n.state === 'probed')).toHaveLength(1)
    expect(events(s, 'incidentStarted')).toHaveLength(0)
  })
})

describe('probing', () => {
  it('probes an ok system every 28-45 s, and the probed one falls 22 s later', () => {
    const s = breached()
    const node = probeNow(s)
    expect(s.incident.nextProbeIn).toBeGreaterThanOrEqual(28)
    expect(s.incident.nextProbeIn).toBeLessThanOrEqual(45)
    expect(node.timer).toBeCloseTo(T.probeWindowSec, 5)

    run(s, T.probeWindowSec - 0.5)
    expect(node.state).toBe('probed')
    run(s, 1)
    expect(node.state).toBe('compromised')
    expect(events(s, 'nodeCompromised').map((e) => e.nodeId)).toContain(node.id)
    expect(s.toasts.some((t) => t.text.includes(node.name) && t.tone === 'bad')).toBe(true)
  })

  it('probes faster at higher stages, with mods.probeRate, and with every compromised system', () => {
    const intervals = (setup: (s: GameState) => void): number[] => {
      const s = breached()
      setup(s)
      const out: number[] = []
      for (let i = 0; i < 20; i++) {
        probeNow(s)
        out.push(s.incident.nextProbeIn)
        for (const n of s.incident.nodes) if (n.state === 'probed') n.state = 'ok'
      }
      return out
    }
    const calm = intervals(() => {})
    expect(Math.min(...calm)).toBeGreaterThanOrEqual(28)
    expect(Math.max(...calm)).toBeLessThanOrEqual(45)

    const stage4 = intervals((s) => {
      s.incident.breach = 85
      step(s, TICK_SEC) // the stage follows the meter on the next tick
      expect(s.incident.stage).toBe(4)
    })
    expect(Math.max(...stage4)).toBeLessThanOrEqual(45 / T.stageProbeSpeed[4]!)

    const filtered = intervals((s) => (s.mods.probeRate = 0.5))
    expect(Math.min(...filtered)).toBeGreaterThanOrEqual(56)

    const spreading = intervals((s) => compromise(s, 8))
    expect(Math.max(...spreading)).toBeLessThanOrEqual(45 / (1 + 8 * T.spreadSpeedPerCompromised))
  })

  it('spreads mostly to the neighbours of a compromised system', () => {
    const s = breached(9)
    const nodes = s.incident.nodes
    nodes[5]!.state = 'compromised' // row 2, column 2 of the SOC grid
    const neighbours = new Set([nodes[1]!.id, nodes[4]!.id, nodes[6]!.id, nodes[9]!.id])
    let lateral = 0
    const probes = 60
    for (let i = 0; i < probes; i++) {
      const hit = probeNow(s)
      if (neighbours.has(hit.id)) lateral++
      hit.state = 'ok'
    }
    // At random, 4 of 15 ok systems would be hit about 27% of the time.
    expect(lateral / probes).toBeGreaterThan(0.5)
  })

  it('does nothing when no system is left to probe', () => {
    const s = breached()
    for (const n of s.incident.nodes) n.state = 'isolated'
    s.incident.nextProbeIn = 0.001
    step(s, TICK_SEC)
    expect(s.incident.nodes.some((n) => n.state === 'probed')).toBe(false)
    expect(s.incident.nextProbeIn).toBeGreaterThan(0)
  })
})

describe('containment', () => {
  it('holds 1.5 s on a probed system to block it, freezing its clock meanwhile', () => {
    const s = breached()
    const node = probeNow(s)
    const handled = s.job.today.handled
    expect(nodeAction(s, node)).toMatchObject({ kind: 'contain', sec: T.containProbedSec })

    dispatch(s, { type: 'incident/contain', nodeId: node.id })
    expect(s.incident.containing).toMatchObject({ nodeId: node.id, total: T.containProbedSec })
    expect(containingLabel(s)).toBeTruthy()
    run(s, 1.4)
    expect(node.state).toBe('probed')
    expect(node.timer).toBeCloseTo(T.probeWindowSec, 5)
    run(s, 0.2)
    expect(node.state).toBe('ok')
    expect(s.incident.containing).toBeNull()
    expect(events(s, 'nodeContained').map((e) => e.nodeId)).toEqual([node.id])
    expect(s.stats.nodesContained).toBe(1)
    expect(s.job.today.handled).toBe(handled + 1)
  })

  it('takes 4 s to isolate a compromised system, which can be restored only after 40 s', () => {
    const s = breached()
    const node = probeNow(s)
    run(s, T.probeWindowSec + 0.5)
    expect(node.state).toBe('compromised')

    dispatch(s, { type: 'incident/contain', nodeId: node.id })
    run(s, 3.9)
    expect(node.state).toBe('compromised')
    run(s, 0.2)
    expect(node.state).toBe('isolated')
    expect(nodeAction(s, node)).toMatchObject({ kind: 'restore', ready: false })

    run(s, 39)
    dispatch(s, { type: 'incident/restore', nodeId: node.id })
    expect(node.state).toBe('isolated')
    run(s, 1.5)
    expect(nodeAction(s, node)).toMatchObject({ kind: 'restore', ready: true })
    dispatch(s, { type: 'incident/restore', nodeId: node.id })
    expect(node.state).toBe('ok')
    expect(nodeAction(s, node)).toBeNull()
  })

  it('drops the containment when you look away from the work laptop', () => {
    const s = breached()
    const node = probeNow(s)
    dispatch(s, { type: 'incident/contain', nodeId: node.id })
    run(s, 0.5)
    dispatch(s, { type: 'player/look', view: 'home' })
    step(s, TICK_SEC)
    expect(s.incident.containing).toBeNull()
    expect(node.state).toBe('probed')
    expect(s.toasts.some((t) => t.text.startsWith('Containment dropped'))).toBe(true)
    const timer = node.timer
    run(s, 1)
    expect(node.timer).toBeLessThan(timer) // its clock runs again
  })

  it('only starts from the work laptop, and one containment at a time', () => {
    const s = breached()
    const a = probeNow(s)
    const b = probeNow(s)
    look(s, 'home')
    dispatch(s, { type: 'incident/contain', nodeId: a.id })
    expect(s.incident.containing).toBeNull()

    look(s, 'work')
    dispatch(s, { type: 'incident/contain', nodeId: a.id })
    dispatch(s, { type: 'incident/contain', nodeId: b.id })
    expect(s.incident.containing?.nodeId).toBe(a.id)

    const ok = s.incident.nodes.find((n) => n.state === 'ok')!
    s.incident.containing = null
    dispatch(s, { type: 'incident/contain', nodeId: ok.id })
    expect(s.incident.containing).toBeNull()
  })

  it('holds for less time with mods.containSpeed', () => {
    const s = breached()
    const node = probeNow(s)
    s.mods.containSpeed = 2
    dispatch(s, { type: 'incident/contain', nodeId: node.id })
    run(s, T.containProbedSec / 2 + 0.1)
    expect(node.state).toBe('ok')
  })
})

describe('the breach meter', () => {
  it('climbs breachPerCompromisedSec per compromised system and sinks breachDecaySec while none are', () => {
    const s = breached()
    const hot = compromise(s, 2)
    run(s, 10)
    const peak = 10 * 2 * T.breachPerCompromisedSec
    expect(s.incident.breach).toBeCloseTo(peak, 3)
    for (const n of hot) n.state = 'ok'
    run(s, 5)
    expect(s.incident.breach).toBeCloseTo(peak - 5 * T.breachDecaySec, 3)
  })

  it('stages every 20 points; stage 2 makes it public once, with heat +10', () => {
    const s = breached()
    const hot = compromise(s, 1)
    const nudge = T.breachPerCompromisedSec / 2 // one second of one compromised system carries it over
    s.incident.breach = T.breachPerStage - nudge
    run(s, 1)
    expect(s.incident.stage).toBe(1)
    expect(s.incident.publicKnown).toBe(false)

    s.incident.breach = 2 * T.breachPerStage - nudge
    run(s, 1)
    expect(s.incident.stage).toBe(2)
    expect(s.incident.publicKnown).toBe(true)
    expect(events(s, 'breachStage').map((e) => e.stage)).toEqual([1, 2])
    expect(events(s, 'breachPublic')).toHaveLength(1)
    expect(events(s, 'heat').filter((e) => e.reason === INCIDENT_REASONS.public).map((e) => e.delta)).toEqual([T.publicHeat])

    hot[0]!.state = 'ok'
    run(s, 5)
    expect(s.incident.stage).toBe(1)
    hot[0]!.state = 'compromised'
    run(s, (5 * T.breachDecaySec) / T.breachPerCompromisedSec + 2) // long enough to climb back what it lost
    expect(s.incident.stage).toBe(2)
    expect(events(s, 'breachPublic')).toHaveLength(1)
    expect(s.incident.alerts.some((a) => a.text.includes(STAGE_NAMES[2]))).toBe(true)
  })

  it('drains job security 0.02/s per compromised system', () => {
    const s = breached()
    compromise(s, 3)
    run(s, 10)
    const drained = events(s, 'security')
      .filter((e) => e.reason === INCIDENT_REASONS.compromised)
      .reduce((sum, e) => sum + e.delta, 0)
    expect(drained).toBeCloseTo(-10 * 3 * T.securityPerCompromisedSec, 1)
  })

  it('drains a little security for systems left offline in work hours', () => {
    const s = breached()
    s.incident.nodes[0]!.state = 'isolated'
    run(s, 10)
    const drained = events(s, 'security')
      .filter((e) => e.reason === INCIDENT_REASONS.offline)
      .reduce((sum, e) => sum + e.delta, 0)
    expect(drained).toBeCloseTo(-10 * T.securityPerIsolatedSec, 2)
  })

  it('ends the run at 100 with a breach ending', () => {
    const s = breached()
    compromise(s, 2)
    s.incident.breach = 99.9
    run(s, 1)
    expect(s.clock.phase).toBe('lost')
    expect(s.ending?.kind).toBe('breach')
    expect(BREACH_ENDINGS.map((e) => e.title)).toContain(s.ending?.title)
    expect(events(s, 'ended')).toEqual([{ type: 'ended', kind: 'breach' }])
  })
})

describe('after work hours', () => {
  function evening(): GameState {
    const s = breached()
    s.clock.minute = WORK_END_MIN + 5
    s.clock.bedtime = 26 * 60
    return s
  }

  it('slows probed systems, the probe clock and the meter to half speed', () => {
    const s = evening()
    const node = probeNow(s)
    const nextProbe = s.incident.nextProbeIn
    run(s, 10)
    expect(s.incident.nextProbeIn).toBeCloseTo(nextProbe - 10 * T.afterHoursSpeed, 3)
    run(s, T.probeWindowSec - 10)
    expect(node.state).toBe('probed')
    run(s, T.probeWindowSec + 1)
    expect(node.state).toBe('compromised')

    for (const n of s.incident.nodes) if (n !== node) n.state = n.state === 'compromised' ? 'ok' : n.state
    s.incident.breach = 0
    s.incident.nextProbeIn = 999
    run(s, 10)
    expect(s.incident.breach).toBeCloseTo(10 * T.breachPerCompromisedSec * T.afterHoursSpeed, 3)
  })

  it('says so on the SOC at 5 PM', () => {
    const s = breached()
    s.clock.minute = WORK_END_MIN - 1
    run(s, 1)
    const lines = ALERT_LINES.afterHours.map((l) => l.replace('{group}', s.incident.attacker))
    expect(s.incident.alerts.some((a) => lines.includes(a.text))).toBe(true)
    expect(s.toasts.some((t) => t.text.includes('does not stop'))).toBe(true)
  })
})

describe('signals', () => {
  it('raises the warning ahead of each probe and drops it after', () => {
    const s = breached()
    s.incident.nextProbeIn = 30
    step(s, TICK_SEC)
    expect(s.incident.warning).toBe(0)
    s.incident.nextProbeIn = T.warningLeadSec / 2
    step(s, TICK_SEC)
    expect(s.incident.warning).toBeGreaterThan(0.45)
    expect(s.incident.warning).toBeLessThan(0.6)
    runUntil(s, () => s.incident.nodes.some((n) => n.state === 'probed'), 10)
    expect(s.incident.warning).toBe(0)
  })

  it('raises the warning ahead of the day-2 start too', () => {
    const s = day2(4)
    runUntil(s, () => s.incident.nextProbeIn < 3, 60)
    expect(s.incident.active).toBe(false)
    expect(s.incident.warning).toBeGreaterThan(0.7)
  })

  it('keeps the last 12 SOC lines, newest first, naming the systems involved', () => {
    const s = breached()
    let last: SystemNode | null = null
    for (let i = 0; i < 20; i++) {
      last = probeNow(s)
      last.state = 'ok'
    }
    expect(s.incident.alerts).toHaveLength(T.alertCap)
    expect(s.incident.alerts[0]!.text).toContain(last!.name)
    for (let i = 1; i < s.incident.alerts.length; i++) expect(s.incident.alerts[i - 1]!.minute).toBeGreaterThanOrEqual(s.incident.alerts[i]!.minute)
  })

  it('logs it on the SOC when you go Away mid-breach', () => {
    const s = breached()
    emit(s, { type: 'presence', presence: 'away' })
    step(s, TICK_SEC)
    expect(s.incident.alerts.some((a) => ALERT_LINES.away.includes(a.text))).toBe(true)
  })

  it('glows for a probe, brighter as it runs out, and holds high while anything is compromised', () => {
    const s = createGame(1)
    expect(incidentUrgency(s)).toBe(0)
    const b = breached()
    expect(incidentUrgency(b)).toBe(0)
    const node = probeNow(b)
    const fresh = incidentUrgency(b)
    expect(fresh).toBeGreaterThanOrEqual(T.urgency.probed)
    run(b, T.probeWindowSec - 1)
    expect(incidentUrgency(b)).toBeGreaterThan(0.9)
    run(b, 2)
    expect(node.state).toBe('compromised')
    expect(incidentUrgency(b)).toBeGreaterThanOrEqual(T.urgency.compromised)
  })

  it('never dims when a probe falls: a compromised system glows at least as hard as the probe did at the end', () => {
    const b = breached()
    const node = probeNow(b)
    let atFall = 0
    runUntil(
      b,
      () => {
        if (node.state === 'probed') atFall = incidentUrgency(b)
        return node.state === 'compromised'
      },
      T.probeWindowSec + 5,
    )
    expect(atFall).toBeGreaterThan(0.95)
    expect(incidentUrgency(b)).toBeGreaterThanOrEqual(atFall)
  })
})

describe('day end', () => {
  it('notes a quiet SOC on day 1', () => {
    const s = createGame(1)
    dispatch(s, { type: 'clock/startDay' })
    sleepNow(s)
    expect(s.summary?.notes.some((n) => n.label.startsWith('SOC: quiet'))).toBe(true)
  })

  it('reports the meter, the stage and what is down', () => {
    const s = breached()
    compromise(s, 2)
    s.incident.nodes[5]!.state = 'isolated'
    s.incident.breach = 30
    s.incident.stage = 1
    sleepNow(s)
    const note = s.summary?.notes.find((n) => n.label.startsWith('Breach'))
    expect(note?.label).toBe(`Breach 30/100, ${STAGE_NAMES[1]}. 2 compromised, 1 offline.`)
    expect(note?.tone).toBe('bad')
  })

  it('keeps the board overnight and keeps going the next day', () => {
    const s = breached()
    compromise(s, 1)
    sleepNow(s)
    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/startDay' })
    expect(s.incident.active).toBe(true)
    expect(s.incident.nodes[0]!.state).toBe('compromised')
    run(s, 1)
    expect(s.incident.breach).toBeGreaterThan(0)
  })
})

describe('replay', () => {
  it('replays the breach identically from the same seed', () => {
    const [a, b] = [day2(42), day2(42)]
    for (const s of [a, b]) run(s, 120)
    expect(a.incident.active).toBe(true)
    expect(JSON.stringify(a.incident)).toBe(JSON.stringify(b.incident))
  })
})

// Regression (playtest): an attentive player keeps the meter at 0, so the breach never went public and none of the
// game's breach commentary ever appeared. Someone always talks.
describe('the story leaks', () => {
  it('reaches the press a couple of days after the hackers arrive, however well it is contained', () => {
    const s = createGame(4)
    s.clock.day = T.startDay + T.leakAfterDays
    incidentSystem.onDayStart!(s)
    s.incident.active = true
    s.incident.attacker = 'Velvet Ransom'
    dispatch(s, { type: 'clock/startDay' })
    drainOutbox(s)
    const heat = s.job.heat
    while (s.clock.minute < T.leakMinute - 1) step(s, TICK_SEC)
    expect(s.incident.publicKnown).toBe(false)
    while (s.clock.minute < T.leakMinute + 1) step(s, TICK_SEC)
    expect(s.incident.publicKnown).toBe(true)
    expect(s.incident.breach).toBeLessThan(T.publicStage * T.breachPerStage)
    expect(s.job.heat).toBeGreaterThanOrEqual(heat + T.publicHeat - 1)
    for (let i = 0; i < 200; i++) step(s, TICK_SEC)
    expect(drainOutbox(s).filter((e) => e.type === 'breachPublic')).toHaveLength(1)
  })

  it('stays quiet the day before, and never leaks a breach that has not started', () => {
    const s = createGame(4)
    s.clock.day = T.startDay + T.leakAfterDays - 1
    incidentSystem.onDayStart!(s)
    s.incident.active = true
    dispatch(s, { type: 'clock/startDay' })
    while (s.clock.phase === 'day' && s.clock.minute < T.leakMinute + 60) step(s, TICK_SEC)
    expect(s.incident.publicKnown).toBe(s.incident.stage >= T.publicStage)

    const quiet = createGame(5)
    quiet.mods.probeRate = 0 // the hackers never arrive
    quiet.clock.day = T.startDay + T.leakAfterDays + 3
    incidentSystem.onDayStart!(quiet)
    dispatch(quiet, { type: 'clock/startDay' })
    quiet.work.deputyLeft = 0 // and your deputy, left alone with the inbox, never clicks a phish to let them in
    while (quiet.clock.phase === 'day' && quiet.clock.minute < T.leakMinute + 60) step(quiet, TICK_SEC)
    expect(quiet.incident.publicKnown).toBe(false)
  })
})
