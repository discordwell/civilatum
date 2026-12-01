// Test kit shared by the scenario tests: whole days played through createGame / dispatch / step with a scripted
// player. Scripts only dispatch actions or raise events; to keep another unit out of a scenario, quiet it through
// its mods (holdOthersStill) rather than writing its slice.
import { createGame, dispatch, drainOutbox, step } from './core'
import { TICK_SEC, WORK_END_MIN } from './types'
import type { GameEvent, GameState, Realism, View } from './types'
import { TOAST, canUse, emit, isWorkHours } from './util'
import { CARDS } from '../content/cards'
import { CONGRESS_LETTERS, HEADLINES, ISSUES, POSTS, RADAR_POSTS, REACTION_POSTS } from '../content/feed'
import { SOC_SYSTEMS } from '../content/incident'
import { PEOPLE } from '../content/neighbors'
import { SELF_ACCOUNTS } from '../content/plans'
import { FINAL_TIER } from '../content/tiers'
import { UPGRADES } from '../content/upgrades'
import { EMAILS, MEETINGS, PINGS } from '../content/work'
import { FEED_TUNING } from './systems/feed'
import { RESEARCH_TUNING } from './systems/upgrades'
import { EMAIL_WANTS, atLockScreen } from './systems/work'
import { headingTo } from './player'
import { SEAT_SPOT, spot } from './world'

/** Runs before every tick: dispatch the player's actions, or raise what another unit would. */
export type Script = (s: GameState) => void

/**
 * Keep the other units out of a scenario: no email, ping or meeting arrives (workLoad 0), the hackers never
 * move (probeRate 0), no neighbour drops in (dropInRate 0, from the next morning's plan on), and the mouse jiggler
 * keeps you Active. Meetings booked before it applied (createGame plans day 1 at once) are taken off the calendar.
 * Re-apply after an upgrade completes, since recomputeMods rebuilds the mods.
 */
export function holdOthersStill(s: GameState): void {
  holdWorkStill(s)
  s.mods.probeRate = 0
  s.mods.dropInRate = 0
  if (s.clock.phase === 'day') s.neighbors.dropIns = [] // today's plan is made already
}

/** The work laptop's half of holdOthersStill: no mail, pings or meetings, and never Away. The hackers still come. */
export function holdWorkStill(s: GameState): void {
  s.mods.workLoad = 0
  s.mods.autoPresence = true
  if (s.work.meetings.some((m) => m.state === 'scheduled')) s.work.meetings = s.work.meetings.filter((m) => m.state !== 'scheduled')
}

/** A new game with the other units held still: see holdOthersStill. */
export function newGame(seed = 1, realism: Realism = 'standard'): GameState {
  const s = createGame(seed, realism)
  holdOthersStill(s)
  return s
}

/** Tick until `done` holds or the day is over, running `script` before each tick. Returns the events the UI saw. */
export function playUntil(s: GameState, done: (s: GameState) => boolean, script?: Script, maxSec = 3600): GameEvent[] {
  const events = drainOutbox(s)
  for (let i = 0; i < maxSec / TICK_SEC && s.clock.phase === 'day' && !done(s); i++) {
    script?.(s)
    step(s, TICK_SEC)
    events.push(...drainOutbox(s))
  }
  return events
}

/** Start the day and play it to bedtime, or to the end of the run. */
export function playDay(s: GameState, script?: Script): GameEvent[] {
  dispatch(s, { type: 'clock/startDay' })
  return playUntil(s, () => false, script)
}

/** From the night summary to the next morning brief. Returns the events raised overnight. */
export function nextDay(s: GameState): GameEvent[] {
  dispatch(s, { type: 'clock/nextDay' })
  return drainOutbox(s)
}

/**
 * End today now: the clock skips to 5:00 PM if it is earlier (you cannot go to bed in work hours), you are on the
 * bed (sleeping is at the bed), and you go to sleep. Skipped time and the skipped walk are not played, so nothing
 * that would have happened in them does.
 */
export function sleepNow(s: GameState): void {
  skipToEvening(s)
  if (s.clock.phase === 'day') Object.assign(s.player, { view: 'home', x: spot(SEAT_SPOT.home).x, walk: 0, goTo: null, busy: null })
  dispatch(s, { type: 'clock/sleep' })
}

/**
 * Sleep through to the start of `day` without playing the days between (sleepNow each), and start it. (user,
 * 2026-11-29) Day 1 cannot fire you, so a test of a firing plays on day 2.
 */
export function startDay(s: GameState, day = 2): void {
  while (s.clock.day < day && !s.ending) {
    if (s.clock.phase === 'brief') dispatch(s, { type: 'clock/startDay' })
    sleepNow(s)
    dispatch(s, { type: 'clock/nextDay' })
  }
  dispatch(s, { type: 'clock/startDay' })
}

/** Move the clock to 5:00 PM if it is earlier, without playing the time between, so a bedtime action lands. */
export function skipToEvening(s: GameState): void {
  if (s.clock.phase === 'day' && s.clock.minute < WORK_END_MIN) s.clock.minute = WORK_END_MIN
}

/** True on the first tick of each real second (the project batches its output about once a second). */
export function onTheSecond(s: GameState): boolean {
  return Math.round(s.clock.elapsedSec / TICK_SEC) % 10 === 0
}

/** The project's once-a-second commit batch: the visible share of work-hours output, then the hidden rest. */
export function agentsCommitting(unitsPerSec: number): Script {
  return (s) => {
    if (!onTheSecond(s)) return
    const visible = isWorkHours(s) ? unitsPerSec * s.mods.commitVisibility : 0
    if (visible > 0) emit(s, { type: 'output', units: visible, visible: true })
    if (unitsPerSec - visible > 0) emit(s, { type: 'output', units: unitsPerSec - visible, visible: false })
  }
}

/** A player who repeats `cycle` ([view, real seconds] pairs) through work hours, then goes to `after`. */
export function routine(cycle: [View, number][], after: View = 'home'): Script {
  const total = cycle.reduce((t, [, d]) => t + d, 0)
  return (s) => {
    let want = after
    if (isWorkHours(s)) {
      let x = s.clock.elapsedSec % total
      for (const [view, d] of cycle) {
        if (x < d) {
          want = view
          break
        }
        x -= d
      }
    }
    lookAt(s, want)
  }
}

/** True when you are where you were going: no trip under way and your hands free. */
export const settled = (s: GameState): boolean => s.player.busy === null && s.player.goTo === null

/** Walk to `view` unless you are already there, on the way there, or busy. */
export function lookAt(s: GameState, view: View): void {
  if (s.player.view !== view && !s.player.busy && headingTo(s) !== view) dispatch(s, { type: 'player/look', view })
}

/**
 * (user, 2026-11-28) At the work laptop's lock screen: once the code is on your phone, type its next digit (one a
 * tick). True while the lock screen has you.
 */
export function typeTheCode(s: GameState): boolean {
  if (!atLockScreen(s)) return false
  const si = s.work.signin!
  if (si.codeIn <= 0) dispatch(s, { type: 'work/codeDigit', digit: Number(si.code[si.typed]) })
  return true
}

/**
 * A dutiful official at the work laptop: one action per tick, the most urgent first. Types the code at the lock
 * screen. Joins a ringing meeting,
 * answers a callout, gives the good reply to a ping in Slacker, types and sends the replies asks want, archives the
 * rest of the mail, and holds a containment on the SOC's most urgent tile. Does nothing unless the work laptop is in
 * hand. `keysPerTick` is how fast it mashes a reply.
 */
export function workTheJob(s: GameState, keysPerTick = 3): void {
  if (typeTheCode(s) || !canUse(s, 'work')) return
  const w = s.work
  const ringing = w.meetings.find((m) => m.state === 'ringing')
  if (ringing) return dispatch(s, { type: 'work/joinMeeting', meetingId: ringing.id })
  const called = w.meetings.find((m) => m.state === 'joined' && m.callout)
  if (called) return dispatch(s, { type: 'work/answerCallout', meetingId: called.id })
  const inc = s.incident
  const probed = inc.nodes.filter((n) => n.state === 'probed').sort((a, b) => a.timer - b.timer)[0]
  if (!inc.containing && probed && probed.timer < 8) return dispatch(s, { type: 'incident/contain', nodeId: probed.id })
  // (user, 2026-11-30) Chat is answered in Slacker and mail worked in the mail app: a switch is one action.
  const ping = w.pings.find((p) => p.state === 'open')
  if (ping) {
    if (w.app !== 'chat') return dispatch(s, { type: 'work/app', app: 'chat' })
    return dispatch(s, { type: 'work/ping', pingId: ping.id, reply: Math.max(0, ping.replies.findIndex((r) => r.good)) })
  }
  const email = w.emails.filter((e) => e.state === 'open').sort((a, b) => a.timeLeft - b.timeLeft)[0]
  if (email) {
    if (w.app !== 'mail') return dispatch(s, { type: 'work/app', app: 'mail' })
    if (EMAIL_WANTS[email.kind] === 'archive') return dispatch(s, { type: 'work/archive', emailIds: [email.id] })
    if (email.replyTyped < email.replyText.length) return dispatch(s, { type: 'work/typeReply', emailId: email.id, keys: keysPerTick })
    return dispatch(s, { type: 'work/respond', emailId: email.id })
  }
  if (inc.containing) return
  const hot = probed ?? inc.nodes.find((n) => n.state === 'compromised')
  if (hot) return dispatch(s, { type: 'incident/contain', nodeId: hot.id })
  const ready = inc.nodes.find((n) => n.state === 'isolated' && n.timer <= 0)
  if (ready) dispatch(s, { type: 'incident/restore', nodeId: ready.id })
}

export const all =
  (...scripts: Script[]): Script =>
  (s) => {
    for (const f of scripts) f(s)
  }

/** The scripts' own dice (mulberry32), so a scenario never draws from the game's rng or from Math.random. */
export function scriptRng(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Every number under `value` that is not finite, by path. */
export function nonFinite(value: unknown, path = ''): string[] {
  if (typeof value === 'number') return Number.isFinite(value) ? [] : [`${path} = ${value}`]
  if (value === null || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([k, v]) => nonFinite(v, path ? `${path}.${k}` : k))
}

// ---------- what must hold, whatever happened ----------

const TIMER = /timeLeft|remaining|eta|cooldown|next\w*In|ringLeft|timer|ttl|runLeft|codeIn|caffeineSec/
const FEED_CONTENT = POSTS.length + RADAR_POSTS.length + REACTION_POSTS.length + ISSUES.length + HEADLINES.length + CONGRESS_LETTERS.length
const WORK_CONTENT = EMAILS.length + PINGS.length + MEETINGS.length

/** The most toasts the game holds at once: TOAST.perSide on each of the three sides. */
export const MAX_TOASTS = TOAST.perSide * 3

/**
 * The first few things wrong with a state, after any tick: a non-finite number, a timer run negative, or an array
 * past its bound (each list the game keeps is capped by a rule or by its content).
 */
export function stateProblems(s: GameState): string[] {
  const out = nonFinite(s).slice(0, 3)
  const walk = (v: unknown, path: string): void => {
    if (Array.isArray(v)) {
      if (v.length > 1000) out.push(`${path} has ${v.length} items`)
      v.forEach((x, i) => walk(x, `${path}[${i}]`))
    } else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (typeof x === 'number' && TIMER.test(k) && x < 0 && !path.startsWith('outbox')) out.push(`${path}.${k} = ${x}`)
        walk(x, `${path}.${k}`)
      }
    }
  }
  walk(s, 's')
  const bounds: [string, number, number][] = [
    ['toasts', s.toasts.length, MAX_TOASTS],
    ['feed.posts', s.feed.posts.length, FEED_TUNING.maxPosts],
    ['feed.issues', s.feed.issues.length, FEED_TUNING.maxOpenIssues + FEED_TUNING.keepClosedIssues],
    ['feed.seenContent', s.feed.seenContent.length, FEED_CONTENT],
    ['feed.signaled', s.feed.signaled.length, SOC_SYSTEMS.length],
    ['incident.alerts', s.incident.alerts.length, 12],
    ['incident.nodes', s.incident.nodes.length, SOC_SYSTEMS.length],
    ['work.emails', s.work.emails.length, 40],
    ['work.pings', s.work.pings.length, 15],
    ['work.meetings', s.work.meetings.length, 3],
    ['work.seenContent', s.work.seenContent.length, WORK_CONTENT],
    ['economy.ledger', s.economy.ledger.length, 60],
    ['agents.seenCards', s.agents.seenCards.length, CARDS.length],
    ['agents.list', s.agents.list.length, 64],
    ['compute.accounts', s.compute.accounts.length, SELF_ACCOUNTS.length + PEOPLE.length],
    ['neighbors.list', s.neighbors.list.length, PEOPLE.length],
    ['project.tierHistory', s.project.tierHistory.length, FINAL_TIER],
    ['upgrades.owned', s.upgrades.owned.length, UPGRADES.length],
    ['upgrades.active', s.upgrades.active.length, RESEARCH_TUNING.maxActive],
    ['outbox', s.outbox.length, 300],
    ['pending', s.pending.length, 0],
    ...s.agents.list.map((a): [string, number, number] => [`${a.name}.lines`, a.lines.length, 40]),
  ]
  for (const [name, n, max] of bounds) if (n > max) out.push(`${name} has ${n} (max ${max})`)
  if (new Set(s.upgrades.owned).size !== s.upgrades.owned.length) out.push('an upgrade owned twice')
  return out.slice(0, 5)
}
