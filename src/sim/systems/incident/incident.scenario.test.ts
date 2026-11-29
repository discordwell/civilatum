// Scenario tests: scripted players live through whole in-game days through createGame / dispatch / step, and
// we check what the design promises a player will see. See docs/DESIGN.md, "The breach".
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { isMoving } from '../../player'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { GameEvent, GameState, Mods, Realism, SystemNode, View } from '../../types'
import { canUse, emit, isLookingAt } from '../../util'
import { INCIDENT_REASONS } from '../../../content/incident'
import { INCIDENT_TUNING as T, incidentUrgency, nodeAction } from '.'
import { MAX_TOASTS, holdWorkStill, settled, sleepNow, typeTheCode } from '../../testkit'

// ---------- harness ----------

/** A scripted player: called before every tick of play, it may dispatch actions. */
type Player = (s: GameState) => void

interface Heard {
  ev: GameEvent
  day: number
  minute: number
  sec: number // real seconds since the run started, at the end of the tick that raised it
}

/** A run, with everything the UI heard (drained every tick, as the UI does) and every invariant broken. */
interface Run {
  s: GameState
  heard: Heard[]
  broken: string[]
  sec: number
  patch: Partial<Mods>
}

/** A run of the breach on its own: the work laptop held still (holdWorkStill), so only the SOC decides it. */
function newRun(seed: number, realism: Realism = 'standard', patch: Partial<Mods> = {}): Run {
  const s = createGame(seed, realism)
  holdWorkStill(s)
  return { s, heard: [], broken: [], sec: 0, patch: { workLoad: 0, autoPresence: true, ...patch } }
}

/** Every rule of the incident slice that must hold after any tick of any run. */
function invariants(s: GameState): string[] {
  const out: string[] = []
  const inc = s.incident
  const bad = (msg: string): void => {
    out.push(`day ${s.clock.day} ${s.clock.minute.toFixed(1)}: ${msg}`)
  }
  if (!Number.isFinite(inc.breach) || inc.breach < 0 || inc.breach > 100) bad(`breach ${inc.breach}`)
  if (inc.stage !== Math.min(T.maxStage, Math.floor(inc.breach / T.breachPerStage))) bad(`stage ${inc.stage} at breach ${inc.breach}`)
  if (!Number.isFinite(inc.warning) || inc.warning < 0 || inc.warning > 1) bad(`warning ${inc.warning}`)
  if (s.clock.phase === 'day' && !(Number.isFinite(inc.nextProbeIn) && inc.nextProbeIn > 0)) bad(`nextProbeIn ${inc.nextProbeIn}`)
  // The work laptop's peripheral glow: dark before the hackers arrive, bright while anything is hot.
  const u = incidentUrgency(s)
  if (!Number.isFinite(u) || u < 0 || u > 1) bad(`urgency ${u}`)
  if (!inc.active && u !== 0) bad(`urgency ${u} before the hackers arrived`)
  if (inc.nodes.some((n) => n.state === 'probed') && u < T.urgency.probed) bad(`urgency ${u} with a system probed`)
  if (inc.nodes.some((n) => n.state === 'compromised') && u < T.urgency.compromised) bad(`urgency ${u} with a system compromised`)

  if (inc.nodes.length !== 16) bad(`${inc.nodes.length} systems`)
  if (new Set(inc.nodes.map((n) => n.id)).size !== inc.nodes.length) bad('duplicate system ids')
  for (const n of inc.nodes) {
    if (!Number.isFinite(n.timer) || n.timer < 0) bad(`${n.id} timer ${n.timer}`)
    if (n.state === 'probed' && !(n.timer > 0 && n.timer <= T.probeWindowSec)) bad(`probed ${n.id} timer ${n.timer}`)
    if (n.state === 'isolated' && n.timer > T.restoreDelaySec) bad(`isolated ${n.id} timer ${n.timer}`)
    if ((n.state === 'ok' || n.state === 'compromised') && n.timer !== 0) bad(`${n.state} ${n.id} timer ${n.timer}`)
  }

  const c = inc.containing
  if (c && s.clock.phase === 'day') {
    const node = inc.nodes.find((n) => n.id === c.nodeId)
    if (!node || (node.state !== 'probed' && node.state !== 'compromised')) bad(`containing ${c.nodeId} in state ${node?.state}`)
    if (!(Number.isFinite(c.total) && c.remaining > 0 && c.remaining <= c.total)) bad(`containing ${c.remaining}/${c.total}`)
    if (!isLookingAt(s, 'work')) bad('holding a containment while not on the work laptop')
  }

  if (!inc.active) {
    if (inc.nodes.some((n) => n.state !== 'ok')) bad('a system moved before the hackers arrived')
    if (inc.breach !== 0 || inc.publicKnown || inc.containing || inc.alerts.length > 0) bad('the SOC moved before the hackers arrived')
  }

  if (inc.alerts.length > T.alertCap) bad(`${inc.alerts.length} alerts`)
  for (const a of inc.alerts) if (a.text.includes('{') || !Number.isFinite(a.minute)) bad(`alert "${a.text}" at ${a.minute}`)
  if (s.toasts.length > MAX_TOASTS) bad(`${s.toasts.length} toasts`)
  for (const t of s.toasts) if (t.text.includes('{')) bad(`toast "${t.text}"`)
  if (s.pending.length > 0) bad(`${s.pending.length} events left undelivered`)
  if (!Number.isFinite(s.job.security) || !Number.isFinite(s.job.heat)) bad(`security ${s.job.security} heat ${s.job.heat}`)
  return out
}

/** One tick of play: the player acts, the sim steps, the UI drains what it heard. */
function tick(r: Run, player?: Player): void {
  Object.assign(r.s.mods, r.patch) // re-applied each tick, in case the upgrades system rebuilds mods
  player?.(r.s)
  step(r.s, TICK_SEC)
  r.sec += TICK_SEC
  for (const ev of drainOutbox(r.s)) r.heard.push({ ev, day: r.s.clock.day, minute: r.s.clock.minute, sec: r.sec })
  if (r.broken.length < 10) r.broken.push(...invariants(r.s))
}

/** Play until bedtime (or the end of the run), then stop at the summary. */
function playDay(r: Run, player?: Player): void {
  const s = r.s
  if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
  if (s.clock.phase === 'brief') dispatch(s, { type: 'clock/startDay' })
  for (let i = 0; i < 20000 && s.clock.phase === 'day'; i++) tick(r, player)
  for (const ev of drainOutbox(s)) r.heard.push({ ev, day: s.clock.day, minute: s.clock.minute, sec: r.sec })
}

function playUntil(r: Run, done: () => boolean, maxSec: number, player?: Player): void {
  for (let t = 0; t < maxSec && !done() && r.s.clock.phase === 'day'; t += TICK_SEC) tick(r, player)
}

function heard<K extends GameEvent['type']>(r: Run, type: K, day?: number): (Heard & { ev: Extract<GameEvent, { type: K }> })[] {
  return r.heard.filter((h): h is Heard & { ev: Extract<GameEvent, { type: K }> } => h.ev.type === type && (day === undefined || h.day === day))
}

function sleepThroughDay1(r: Run): void {
  dispatch(r.s, { type: 'clock/startDay' })
  sleepNow(r.s)
  dispatch(r.s, { type: 'clock/nextDay' })
}

// ---------- scripted players ----------

function lookAt(s: GameState, view: View): void {
  if (s.player.view !== view && !s.player.busy && !isMoving(s)) dispatch(s, { type: 'player/look', view }) // a trip under way is seen through
}

/** Walk to the work laptop and get your hands on it: across the room, then the code if it had locked. */
function reachWork(r: Run, maxSec = 6): void {
  lookAt(r.s, 'work')
  playUntil(r, () => canUse(r.s, 'work'), maxSec, typeTheCode)
}

/** What a player at the SOC does: restore what is ready, then hold a containment on the most urgent tile. */
function workTheSoc(s: GameState): void {
  if (!canUse(s, 'work')) return
  for (const n of s.incident.nodes) {
    const act = nodeAction(s, n)
    if (act?.kind === 'restore' && act.ready) dispatch(s, { type: 'incident/restore', nodeId: n.id })
  }
  if (s.incident.containing) return
  const probed = s.incident.nodes.filter((n) => n.state === 'probed').sort((a, b) => a.timer - b.timer)
  const target = probed[0] ?? s.incident.nodes.find((n) => n.state === 'compromised')
  if (target) dispatch(s, { type: 'incident/contain', nodeId: target.id })
}

/** Never leaves the work laptop. */
const attentive: Player = (s) => {
  lookAt(s, 'work')
  if (!typeTheCode(s)) workTheSoc(s)
}

/** Spends the whole day on the home laptop. */
const absent: Player = (s) => lookAt(s, 'home')

/**
 * Lives on the home laptop and glances at the SOC every `awaySec`, staying while anything is probed or a
 * containment is held.
 */
function juggler(awaySec: number, glanceSec = 1): Player {
  return (s) => {
    const inWindow = s.clock.elapsedSec % (awaySec + glanceSec) < glanceSec
    const stuck = s.player.view === 'work' && (s.incident.containing !== null || s.incident.nodes.some((n) => n.state === 'probed'))
    lookAt(s, inWindow || stuck ? 'work' : 'home')
    if (!typeTheCode(s)) workTheSoc(s)
  }
}

/** Day 2 under `player` until `done`; returns the run. */
function onDay2(seed: number, done: (s: GameState) => boolean, player: Player = absent, maxSec = 300): Run {
  const r = newRun(seed)
  sleepThroughDay1(r)
  dispatch(r.s, { type: 'clock/startDay' })
  playUntil(r, () => done(r.s), maxSec, player)
  return r
}

const probedNode = (s: GameState): SystemNode | undefined => s.incident.nodes.find((n) => n.state === 'probed')
const count = (s: GameState, state: SystemNode['state']): number => s.incident.nodes.filter((n) => n.state === state).length

// ---------- whole days ----------

describe('a whole day 1', () => {
  it.each<Realism>(['vibes', 'standard', 'staff'])('is quiet from 9:00 to bedtime in %s mode, and the SOC never glows', (realism) => {
    const r = newRun(11, realism)
    let lowest = Infinity
    playDay(r, (s) => {
      lowest = Math.min(lowest, s.incident.nextProbeIn)
      ;(s.clock.elapsedSec % 60 < 30 ? attentive : absent)(s)
    })
    expect(r.broken).toEqual([])
    expect(r.s.clock.phase).toBe('summary')
    expect(r.s.incident.active).toBe(false)
    expect(r.heard.filter((h) => h.ev.type.startsWith('node') || h.ev.type.startsWith('breach') || h.ev.type === 'incidentStarted')).toEqual([])
    expect(r.s.incident.warning).toBe(0)
    expect(lowest).toBeGreaterThan(T.warningLeadSec) // the probe clock never comes near enough to glow
    expect(r.s.summary?.notes.some((n) => n.label.startsWith('SOC: quiet'))).toBe(true)
  })
})

describe('a whole day 2', () => {
  it('a player who never leaves the SOC loses nothing: every probe is blocked and the meter stays at 0', () => {
    const r = newRun(21)
    sleepThroughDay1(r)
    playDay(r, attentive)
    const s = r.s
    expect(r.broken).toEqual([])
    expect(s.clock.phase).toBe('summary')

    const start = heard(r, 'incidentStarted', 2)
    expect(start).toHaveLength(1)
    expect(start[0]!.minute).toBeGreaterThanOrEqual(T.startMinute - T.startJitterMin)
    expect(start[0]!.minute).toBeLessThanOrEqual(T.startMinute + T.startJitterMin + 1)

    const probes = heard(r, 'nodeProbed', 2)
    expect(probes.length).toBeGreaterThanOrEqual(5)
    expect(heard(r, 'nodeCompromised')).toEqual([])
    expect(heard(r, 'nodeContained', 2).length).toBe(probes.length - count(s, 'probed'))
    expect(s.stats.nodesContained).toBe(heard(r, 'nodeContained').length)
    expect(s.job.today.handled).toBe(heard(r, 'nodeContained').length)
    expect(s.incident.breach).toBe(0)
    expect(s.incident.publicKnown).toBe(false)
    expect(heard(r, 'security').filter((h) => h.ev.reason === INCIDENT_REASONS.compromised)).toEqual([])
    expect(s.summary?.notes.find((n) => n.label.startsWith('Breach'))?.tone).toBe('good')
  })

  it('probes every 28-45 s in work hours and every 56-90 s after them, and keeps going all evening', () => {
    const r = newRun(22)
    sleepThroughDay1(r)
    r.s.clock.bedtime = 27 * 60 // stay up to 3 AM to watch the night shift
    playDay(r, attentive)
    expect(r.broken).toEqual([])
    expect(r.s.clock.minute).toBeGreaterThanOrEqual(27 * 60)

    const probes = heard(r, 'nodeProbed', 2)
    const gaps = probes.slice(1).map((p, i) => ({ gap: p.sec - probes[i]!.sec, from: probes[i]!.minute, to: p.minute }))
    const day = gaps.filter((g) => g.to < WORK_END_MIN)
    const night = gaps.filter((g) => g.from >= WORK_END_MIN)
    expect(day.length).toBeGreaterThanOrEqual(4)
    expect(night.length).toBeGreaterThanOrEqual(2)
    for (const g of day) {
      expect(g.gap).toBeGreaterThanOrEqual(28 - 1e-6)
      expect(g.gap).toBeLessThanOrEqual(45 + TICK_SEC + 1e-6)
    }
    for (const g of night) {
      expect(g.gap).toBeGreaterThanOrEqual(28 / T.afterHoursSpeed - 1e-6)
      expect(g.gap).toBeLessThanOrEqual(45 / T.afterHoursSpeed + TICK_SEC + 1e-6)
    }
  })

  it('glows before every probe: the SOC warning is up just before each one lands', () => {
    const r = newRun(23)
    const s = r.s
    sleepThroughDay1(r)
    dispatch(s, { type: 'clock/startDay' })
    const misses: string[] = []
    let lowest = Infinity
    while (s.clock.phase === 'day') {
      const warning = s.incident.warning
      lowest = Math.min(lowest, s.incident.nextProbeIn)
      const seen = r.heard.length
      tick(r, attentive)
      if (!r.heard.slice(seen).some((h) => h.ev.type === 'nodeProbed')) continue
      // A probe landed in this tick: the SOC must have been glowing just before it.
      const at = s.clock.minute.toFixed(0)
      if (warning < 0.9) misses.push(`warning ${warning.toFixed(2)} just before the probe at ${at}`)
      if (lowest > T.warningLeadSec) misses.push(`the probe clock never came within the glow before the probe at ${at}`)
      lowest = Infinity
    }
    expect(r.broken).toEqual([])
    expect(heard(r, 'nodeProbed', 2).length).toBeGreaterThanOrEqual(5)
    expect(misses).toEqual([])
  })

  it('a player who glances at the SOC more often than the 22 s probe window never loses a system', () => {
    const r = newRun(24)
    sleepThroughDay1(r)
    const glance = juggler(18)
    let ticks = 0
    let atHome = 0
    const player: Player = (s) => {
      ticks++
      if (s.player.view !== 'work') atHome++ // at home, or walking there and back
      glance(s)
    }
    for (let d = 0; d < 3; d++) playDay(r, player)
    expect(r.broken).toEqual([])
    expect(r.s.clock.day).toBe(4)
    expect(heard(r, 'nodeProbed').length).toBeGreaterThanOrEqual(15)
    expect(heard(r, 'nodeCompromised')).toEqual([])
    expect(r.s.incident.breach).toBe(0)
    expect(atHome / ticks).toBeGreaterThan(0.8) // while living on the home laptop
  })

  it('a player who glances less often than the window loses systems, but isolates them on the next glance', () => {
    const r = newRun(27)
    sleepThroughDay1(r)
    playDay(r, juggler(40, 2))
    expect(r.broken).toEqual([])
    expect(heard(r, 'nodeCompromised', 2).length).toBeGreaterThan(0)
    expect(r.s.stats.nodesContained).toBeGreaterThan(0)
    const isolations = heard(r, 'nodeContained', 2).filter((h) => r.heard.some((c) => c.ev.type === 'nodeCompromised' && c.ev.nodeId === h.ev.nodeId && c.sec < h.sec))
    expect(isolations.length).toBeGreaterThan(0)
  })

  it('a player who never looks at the work laptop loses the run to the breach by the next day', () => {
    const r = newRun(26)
    sleepThroughDay1(r)
    playDay(r, absent)
    const s = r.s
    expect(s.clock.phase).toBe('summary') // a whole day of neglect leaves the bureau near the edge...
    expect(s.incident.breach).toBeGreaterThan(40)
    playDay(r, absent) // ...and the next one pushes it over
    expect(r.broken).toEqual([])
    expect(s.clock.day).toBe(3)
    expect(s.clock.phase).toBe('lost')
    expect(s.ending?.kind).toBe('breach')
    expect(s.incident.breach).toBe(100)
    expect(s.clock.minute).toBeLessThan(s.clock.bedtime)

    // The stages climb in order, the press gets it once at stage 2 with heat +10, and the run ends once.
    expect(heard(r, 'breachStage').map((h) => h.ev.stage)).toEqual([1, 2, 3, 4])
    const pub = heard(r, 'breachPublic')
    expect(pub).toHaveLength(1)
    expect(pub[0]!.sec).toBe(heard(r, 'breachStage').find((h) => h.ev.stage === 2)!.sec)
    expect(heard(r, 'heat').filter((h) => h.ev.reason === INCIDENT_REASONS.public).map((h) => h.ev.delta)).toEqual([T.publicHeat])
    expect(heard(r, 'ended').map((h) => h.ev.kind)).toEqual(['breach'])
    expect(s.incident.alerts[0]!.text).toMatch(/Breach 100|Full compromise/)

    // Each compromised system cost security every second it stood.
    const drained = heard(r, 'security').filter((h) => h.ev.reason === INCIDENT_REASONS.compromised)
    expect(drained.length).toBeGreaterThan(60)
    expect(drained.every((h) => h.ev.delta < 0)).toBe(true)

    // After the end, nothing moves and nothing can be done.
    const frozen = JSON.stringify(s.incident)
    for (let i = 0; i < 50; i++) step(s, TICK_SEC)
    dispatch(s, { type: 'player/look', view: 'work' })
    dispatch(s, { type: 'incident/contain', nodeId: s.incident.nodes.find((n) => n.state === 'compromised')!.id })
    expect(JSON.stringify(s.incident)).toBe(frozen)
  })
})

// ---------- gates ----------

describe('actions from the wrong place', () => {
  /** Day 2 with a probed, a compromised and a restore-ready isolated system on the board. */
  function busyBoard(): Run {
    const r = onDay2(31, (s) => count(s, 'compromised') >= 1)
    const s = r.s
    const victim = s.incident.nodes.find((n) => n.state === 'compromised')!
    reachWork(r)
    dispatch(s, { type: 'incident/contain', nodeId: victim.id })
    playUntil(r, () => victim.state === 'isolated', 5)
    expect(victim.state).toBe('isolated')
    lookAt(s, 'home')
    playUntil(r, () => victim.timer <= 0 && count(s, 'compromised') >= 1 && (probedNode(s)?.timer ?? 0) > 5, 120)
    expect(victim.timer).toBe(0)
    expect(count(s, 'compromised')).toBeGreaterThanOrEqual(1)
    expect(probedNode(s)).toBeDefined()
    return r
  }

  /** Click every tile's contain and restore: nothing may change. */
  function tryEverything(s: GameState): void {
    const before = JSON.stringify(s.incident.nodes)
    for (const n of s.incident.nodes) {
      dispatch(s, { type: 'incident/contain', nodeId: n.id })
      dispatch(s, { type: 'incident/restore', nodeId: n.id })
    }
    expect(s.incident.containing).toBeNull()
    expect(JSON.stringify(s.incident.nodes)).toBe(before)
  }

  it('does nothing from the home laptop, the room, the hallway, mid-walk, the lock screen or paused', () => {
    const r = busyBoard()
    const s = r.s
    expect(s.player.view).toBe('home')
    tryEverything(s)

    dispatch(s, { type: 'player/look', view: 'room' })
    playUntil(r, () => settled(s), 1)
    tryEverything(s)

    dispatch(s, { type: 'player/look', view: 'hallway' })
    expect(isMoving(s)).toBe(true)
    tryEverything(s)
    playUntil(r, () => settled(s), 3)
    expect(s.player.view).toBe('hallway')
    tryEverything(s)

    dispatch(s, { type: 'player/look', view: 'room' })
    playUntil(r, () => settled(s), 3)
    dispatch(s, { type: 'player/look', view: 'work' })
    expect(isMoving(s)).toBe(true)
    tryEverything(s) // still walking over

    playUntil(r, () => settled(s), 2)
    reachWork(r)
    dispatch(s, { type: 'clock/pause', paused: true })
    tryEverything(s)
    dispatch(s, { type: 'clock/pause', paused: false })

    // The same clicks land from the work laptop.
    const ready = s.incident.nodes.find((n) => n.state === 'isolated' && n.timer <= 0)!
    dispatch(s, { type: 'incident/restore', nodeId: ready.id })
    expect(ready.state).toBe('ok')
    const target = probedNode(s) ?? s.incident.nodes.find((n) => n.state === 'compromised')!
    dispatch(s, { type: 'incident/contain', nodeId: target.id })
    expect(s.incident.containing?.nodeId).toBe(target.id)
    expect(r.broken).toEqual([])
  })

  it('does nothing at the morning brief or the night summary', () => {
    const r = busyBoard()
    const s = r.s
    sleepNow(s)
    expect(s.clock.phase).toBe('summary')
    s.player.view = 'work'
    tryEverything(s)
    dispatch(s, { type: 'clock/nextDay' })
    expect(s.clock.phase).toBe('brief')
    expect(s.player.view).toBe('work')
    tryEverything(s)
  })

  it('ignores a second containment while one is held, and an unknown system or a healthy one', () => {
    const r = busyBoard()
    const s = r.s
    reachWork(r)
    const probed = probedNode(s)!
    const hot = s.incident.nodes.find((n) => n.state === 'compromised')!
    dispatch(s, { type: 'incident/contain', nodeId: probed.id })
    tick(r)
    tick(r)
    const held = { ...s.incident.containing! }
    dispatch(s, { type: 'incident/contain', nodeId: hot.id })
    dispatch(s, { type: 'incident/contain', nodeId: probed.id })
    expect(s.incident.containing).toEqual(held) // neither replaced nor restarted
    playUntil(r, () => s.incident.containing === null, 3)
    expect(probed.state).toBe('ok')

    dispatch(s, { type: 'incident/contain', nodeId: 'no-such-system' })
    dispatch(s, { type: 'incident/restore', nodeId: 'no-such-system' })
    dispatch(s, { type: 'incident/contain', nodeId: probed.id }) // ok now: nothing to contain
    dispatch(s, { type: 'incident/restore', nodeId: probed.id })
    expect(s.incident.containing).toBeNull()
    expect(probed.state).toBe('ok')
    expect(r.broken).toEqual([])
  })

  it('pausing mid-containment holds it; leaning back to the room or getting pulled away drops it', () => {
    const r = busyBoard()
    const s = r.s
    reachWork(r)
    const hot = s.incident.nodes.find((n) => n.state === 'compromised')!
    dispatch(s, { type: 'incident/contain', nodeId: hot.id })
    for (let i = 0; i < 10; i++) tick(r)
    const left = s.incident.containing!.remaining
    dispatch(s, { type: 'clock/pause', paused: true })
    for (let i = 0; i < 50; i++) tick(r)
    expect(s.incident.containing?.remaining).toBe(left)
    dispatch(s, { type: 'clock/pause', paused: false })
    tick(r)
    expect(s.incident.containing!.remaining).toBeCloseTo(left - TICK_SEC, 6)

    dispatch(s, { type: 'player/look', view: 'room' })
    tick(r)
    expect(s.incident.containing).toBeNull()
    expect(hot.state).toBe('compromised')

    // Something drags you off the keyboard while you sit at the work laptop.
    playUntil(r, () => !s.player.busy, 1)
    reachWork(r)
    dispatch(s, { type: 'incident/contain', nodeId: hot.id })
    expect(s.incident.containing).not.toBeNull()
    s.player.busy = { kind: 'favor', label: 'A neighbour needs a hand', remaining: 3, total: 3, then: 'work', thenX: 12 }
    tick(r)
    expect(s.incident.containing).toBeNull()
    dispatch(s, { type: 'incident/contain', nodeId: hot.id })
    expect(s.incident.containing).toBeNull()
    expect(hot.state).toBe('compromised')
    expect(r.broken).toEqual([])
  })
})

describe('containment under pressure', () => {
  it('a block started with a fraction of a second left still saves the system', () => {
    // Sat at the work laptop, watching a probe run down to its last moments.
    const sitter: Player = (s) => {
      lookAt(s, 'work')
      typeTheCode(s)
    }
    const r = onDay2(35, (s) => {
      const p = probedNode(s)
      return p !== undefined && p.timer <= 0.3 && canUse(s, 'work')
    }, sitter)
    const s = r.s
    const node = probedNode(s)!
    expect(node.state).toBe('probed')
    expect(node.timer).toBeLessThan(0.35)
    dispatch(s, { type: 'incident/contain', nodeId: node.id })
    playUntil(r, () => s.incident.containing === null, 3)
    expect(node.state).toBe('ok')
    expect(heard(r, 'nodeCompromised').some((h) => h.ev.nodeId === node.id)).toBe(false)
    expect(r.broken).toEqual([])
  })

  it('isolating every fallen system and never restoring them costs security all day', () => {
    const r = onDay2(36, (s) => count(s, 'compromised') >= 3)
    const s = r.s
    lookAt(s, 'work')
    const isolateOnly: Player = (st) => {
      if (typeTheCode(st) || !canUse(st, 'work') || st.incident.containing) return
      const hot = st.incident.nodes.find((n) => n.state === 'compromised')
      if (hot) dispatch(st, { type: 'incident/contain', nodeId: hot.id })
    }
    playUntil(r, () => count(s, 'compromised') === 0, 30, isolateOnly)
    expect(count(s, 'isolated')).toBeGreaterThanOrEqual(3)
    const offline = count(s, 'isolated')
    const seen = r.heard.length
    playUntil(r, () => false, 20, absent)
    const drained = r.heard.slice(seen).filter((h) => h.ev.type === 'security' && h.ev.reason === INCIDENT_REASONS.offline)
    const total = drained.reduce((sum, h) => sum + (h.ev.type === 'security' ? h.ev.delta : 0), 0)
    expect(total).toBeLessThan(0)
    expect(total).toBeGreaterThanOrEqual(-20 * offline * T.securityPerIsolatedSec - 1e-9)
    expect(r.broken).toEqual([])
  })
})

// ---------- day rollover ----------

describe('across the night', () => {
  it('lets the hackers in the next morning when day 2 ends before 10:00', () => {
    const r = newRun(41)
    sleepThroughDay1(r)
    dispatch(r.s, { type: 'clock/startDay' })
    playUntil(r, () => r.s.clock.minute >= 9 * 60 + 30, 60, attentive)
    sleepNow(r.s)
    expect(r.s.incident.active).toBe(false)
    expect(r.s.summary?.notes.some((n) => n.label.startsWith('SOC: quiet'))).toBe(true)

    dispatch(r.s, { type: 'clock/nextDay' })
    dispatch(r.s, { type: 'clock/startDay' })
    playUntil(r, () => r.s.incident.active, 60, attentive)
    const start = heard(r, 'incidentStarted')
    expect(start).toHaveLength(1)
    expect(start[0]!.day).toBe(3)
    expect(Math.abs(start[0]!.minute - T.startMinute)).toBeLessThanOrEqual(T.startJitterMin + 1)
    expect(r.broken).toEqual([])
  })

  it('keeps the board exactly as it was overnight, drops a held containment, and picks up where it left off', () => {
    const r = onDay2(42, (s) => count(s, 'compromised') >= 2 && (probedNode(s)?.timer ?? 0) > 5)
    const s = r.s
    reachWork(r)
    const probed = probedNode(s)!
    dispatch(s, { type: 'incident/contain', nodeId: probed.id })
    for (let i = 0; i < 5; i++) tick(r)
    expect(s.incident.containing).not.toBeNull()
    sleepNow(s)
    const atBedtime = JSON.parse(JSON.stringify(s.incident)) as GameState['incident']

    dispatch(s, { type: 'clock/nextDay' })
    expect(s.clock.day).toBe(3)
    expect(s.incident.containing).toBeNull()
    expect(s.incident.nodes).toEqual(atBedtime.nodes)
    expect(s.incident.breach).toBe(atBedtime.breach)
    expect(s.incident.nextProbeIn).toBe(atBedtime.nextProbeIn)
    expect(s.incident.active).toBe(true)

    dispatch(s, { type: 'clock/startDay' })
    tick(r)
    const node = s.incident.nodes.find((n) => n.id === probed.id)!
    expect(node.state).toBe('probed')
    expect(node.timer).toBeCloseTo(atBedtime.nodes.find((n) => n.id === probed.id)!.timer - TICK_SEC, 6)
    expect(s.incident.breach).toBeGreaterThan(atBedtime.breach)

    // Security drains once a second again, though the day's clock restarted at zero.
    const before = heard(r, 'security').length
    playUntil(r, () => false, 10)
    const drained = heard(r, 'security').slice(before).filter((h) => h.ev.reason === INCIDENT_REASONS.compromised)
    expect(drained.length).toBeGreaterThanOrEqual(10)
    expect(drained.length).toBeLessThanOrEqual(11)
    expect(r.broken).toEqual([])
  })

  it('a day-1 phish leaves day 1 quiet, and day 2 starts the hackers once, at their usual hour', () => {
    const r = newRun(43)
    dispatch(r.s, { type: 'clock/startDay' })
    playUntil(r, () => r.s.clock.minute >= 9 * 60 + 40, 60, attentive)
    emit(r.s, { type: 'phishClicked', emailId: 'e-phish' })
    tick(r, attentive)
    expect(r.s.incident.active).toBe(false)
    expect(r.s.incident.breach).toBe(0)
    playDay(r, attentive)
    expect(heard(r, 'incidentStarted')).toHaveLength(0)
    playDay(r, attentive)
    expect(r.s.clock.day).toBe(2)
    expect(heard(r, 'incidentStarted')).toHaveLength(1)
    expect(heard(r, 'nodeCompromised')).toEqual([])
    expect(r.broken).toEqual([])
  })

  it('a phish storm ends the run once, at 100, and probes nothing after the end', () => {
    const r = onDay2(44, (s) => s.incident.active, attentive)
    const s = r.s
    for (const n of s.incident.nodes) expect(n.state === 'ok' || n.state === 'probed').toBe(true)
    const startBreach = s.incident.breach
    const phishes = Math.ceil((100 - startBreach) / T.phishBreach) + 5
    for (let i = 0; i < phishes; i++) emit(s, { type: 'phishClicked', emailId: `e${i}` })
    tick(r)
    expect(s.clock.phase).toBe('lost')
    expect(s.ending?.kind).toBe('breach')
    expect(heard(r, 'ended')).toHaveLength(1)
    expect(heard(r, 'breachPublic')).toHaveLength(1)
    expect(heard(r, 'breachStage').map((h) => h.ev.stage)).toEqual([1, 2, 3, 4])
    // one probe for each phish that landed before the end (only ok systems can be probed)
    const landed = Math.ceil((100 - startBreach) / T.phishBreach) - 1
    expect(heard(r, 'nodeProbed').length).toBeLessThanOrEqual(1 + landed)
    expect(r.broken).toEqual([])
  })
})

// ---------- mods at the edges, long runs ----------

describe('mods at extreme values', () => {
  // probeRate 0 or below freezes the hackers (they never arrive); the rest bring them in on day 2.
  const cases: [string, Partial<Mods>][] = [
    ['probeRate 0', { probeRate: 0 }],
    ['probeRate 0.05', { probeRate: 0.05 }],
    ['probeRate 25', { probeRate: 25 }],
    ['containSpeed 0', { containSpeed: 0 }],
    ['containSpeed 0.01', { containSpeed: 0.01 }],
    ['containSpeed 100', { containSpeed: 100 }],
    ['probeRate 25, containSpeed 100', { probeRate: 25, containSpeed: 100 }],
    ['probeRate -1, containSpeed -1', { probeRate: -1, containSpeed: -1 }],
  ]
  it.each(cases)('%s: three days play out with every invariant intact', (_name, patch) => {
    const r = newRun(51, 'standard', patch)
    sleepThroughDay1(r)
    for (let d = 0; d < 3 && r.s.clock.phase !== 'lost'; d++) playDay(r, juggler(10))
    expect(r.broken).toEqual([])
    expect(r.s.incident.active).toBe((patch.probeRate ?? 1) > 0)
  })

  it('a containment takes exactly the hold time the tile shows, at any containSpeed', () => {
    for (const containSpeed of [0.25, 0.5, 1, 2, 3.7, 100]) {
      const r = onDay2(52, (s) => probedNode(s) !== undefined && canUse(s, 'work'), attentive)
      r.patch = { containSpeed }
      Object.assign(r.s.mods, r.patch)
      const node = probedNode(r.s)!
      const shown = nodeAction(r.s, node)
      expect(shown?.kind).toBe('contain')
      const sec = shown?.kind === 'contain' ? shown.sec : NaN
      dispatch(r.s, { type: 'incident/contain', nodeId: node.id })
      let held = 0
      playUntil(r, () => node.state !== 'probed', 200, () => {
        held += TICK_SEC
      })
      expect(node.state).toBe('ok')
      expect(held).toBeGreaterThanOrEqual(sec - 1e-6)
      expect(held).toBeLessThanOrEqual(Math.max(TICK_SEC, sec + TICK_SEC) + 1e-6)
    }
  })

  it('probeRate 0 keeps the hackers out entirely, a tiny one lets them in on schedule, and a fast one overruns a careful player', () => {
    // probeRate 0 is how other units' scenarios hold the breach still (testkit holdOthersStill).
    const frozen = newRun(53, 'standard', { probeRate: 0 })
    sleepThroughDay1(frozen)
    playDay(frozen, attentive)
    expect(heard(frozen, 'incidentStarted')).toHaveLength(0)
    expect(frozen.s.incident.nextProbeIn).toBeGreaterThan(0)

    const slow = newRun(53, 'standard', { probeRate: 0.01 })
    sleepThroughDay1(slow)
    playDay(slow, attentive)
    expect(heard(slow, 'incidentStarted')).toHaveLength(1)
    expect(heard(slow, 'nodeProbed').length).toBeLessThanOrEqual(2)

    // Probes faster than one 1.5 s hold each: the queue outgrows the 22 s window.
    const fast = newRun(53, 'standard', { probeRate: 60 })
    sleepThroughDay1(fast)
    playDay(fast, attentive)
    expect(fast.broken).toEqual([])
    expect(heard(fast, 'nodeProbed').length).toBeGreaterThan(60)
    expect(heard(fast, 'nodeCompromised').length).toBeGreaterThan(0)
  })
})

describe('long runs', () => {
  it.each<Realism>(['vibes', 'standard', 'staff'])('ten days of a distracted player in %s mode never break an invariant', (realism) => {
    const r = newRun(61, realism)
    const player = juggler(24, 1)
    for (let d = 0; d < 10 && r.s.clock.phase !== 'lost'; d++) playDay(r, player)
    expect(r.broken).toEqual([])
    expect(r.s.incident.alerts.length).toBeLessThanOrEqual(T.alertCap)
    expect(r.s.clock.day).toBeGreaterThanOrEqual(3)
  })

  it('replays a scripted multi-day run identically from the same seed', () => {
    const runs = [newRun(62), newRun(62)]
    for (const r of runs) for (let d = 0; d < 4 && r.s.clock.phase !== 'lost'; d++) playDay(r, juggler(30, 2))
    expect(JSON.stringify(runs[0]!.s.incident)).toBe(JSON.stringify(runs[1]!.s.incident))
    expect(runs[0]!.heard.length).toBe(runs[1]!.heard.length)
  })
})
