// Chat pings. Each has three to five quick replies, one clock, and a context that decides when it can be sent.
//   open --right reply--> done (WORK.ping.right by the share of the clock left)
//   open --fine reply--> done  (WORK.ping.fine: it is answered, and nobody is any happier)
//   open --wrong reply--> wrong (WORK.ping.wrong; a reply that leaks your agent habit also adds heat)
//   open --time runs out--> missed (WORK.ping.missed, compounding while Away), or done when the auto-reply catches it
// (user, 2026-11-30) Answered only in Slacker, the work laptop's chat app (work.app 'chat').
import type { GameState, Ping, PingReply } from '../../types'
import type { PingDef } from '../../../content/types'
import { PINGS } from '../../../content/work'
import { chance, shuffled } from '../../rng'
import { emit, newId, toast } from '../../util'
import { adjustHeat } from '../job'
import { WORK } from './tuning'
import { REASON, fillText, nextGap, pileSpeed, person, pickContent, settleAuto, settleMissed, settleRight, settleWrong, shareLeft, weightedPick, workArrives } from './shared'

const P = WORK.ping
type Context = PingDef['context']

/** When each kind of ping fits the moment, and how likely it is then (0 = it does not fit). */
const CONTEXT_ODDS: Record<Context, (s: GameState) => number> = {
  any: () => P.contextOdds.any,
  incident: (s) => (s.incident.active ? P.contextOdds.incident : 0),
  heat: (s) => (s.job.heatStage >= 1 ? P.contextOdds.heat * s.job.heatStage : 0),
  away: (s) => (s.work.presence === 'away' ? P.contextOdds.away : 0),
  meeting: (s) => (s.work.meetings.some((m) => m.state === 'joined') ? P.contextOdds.meeting : 0),
}
const CONTEXTS = Object.keys(CONTEXT_ODDS) as Context[]
const URGENCIES = [1, 2, 3] as const
type Urgency = (typeof URGENCIES)[number]

function hasFresh(s: GameState, context: Context, urgency: Urgency): boolean {
  return PINGS.some((p) => p.context === context && p.urgency === urgency && !s.work.seenContent.includes(p.id))
}

/** Odds of each context now, narrowed to the contexts that still hold a fresh ping of `urgency` when any do. */
function contextOdds(s: GameState, urgency: Urgency): (readonly [Context, number])[] {
  const live = CONTEXTS.map((c) => [c, CONTEXT_ODDS[c](s)] as const)
  const keep = live.map(([c, w]) => [c, hasFresh(s, c, urgency) ? w : 0] as const)
  return keep.some(([, w]) => w > 0) ? keep : live
}

/** Its answers, each with its grade, in the writers' order. */
export const repliesOf = (def: PingDef): PingReply[] => [
  ...def.right.map((text) => ({ text, grade: 'right' as const })),
  ...(def.fine ?? []).map((text) => ({ text, grade: 'fine' as const })),
  ...(def.wrong ?? []).map((text) => ({ text, grade: 'wrong' as const })),
  ...(def.leaks ?? []).map((text) => ({ text, grade: 'wrong' as const, leak: true as const })),
]

// The next ping's urgency is drawn when the last one lands (nextPingUrgency), so delivery keeps it.
function deliver(s: GameState): void {
  const context = weightedPick(s, contextOdds(s, s.work.nextPingUrgency))
  const def = pickContent(s, PINGS.filter((p) => p.context === context), (p) => p.urgency === s.work.nextPingUrgency)
  if (!def) return
  const from = person(def.from)
  const time = P.secByUrgency[def.urgency] * s.mods.pingTimeMult
  const ping: Ping = {
    id: newId(s, 'ping'),
    contentId: def.id,
    fromName: from.name,
    fromRole: from.role,
    text: fillText(s, def.text),
    replies: shuffled(s, repliesOf(def)).map((r) => ({ ...r, text: fillText(s, r.text) })),
    timeLeft: time,
    timeTotal: time,
    state: 'open',
  }
  s.work.pings.unshift(ping)
  emit(s, { type: 'pingArrived', pingId: ping.id })
}

export function scheduleNextPing(s: GameState, inSec: number): void {
  s.work.nextPingIn = inSec
  // Promise only an urgency that a fresh ping fitting the moment can deliver; once none is fresh, any.
  const live = CONTEXTS.filter((c) => CONTEXT_ODDS[c](s) > 0)
  const odds = URGENCIES.map((u) => [u, P.urgencyOdds[u]] as const)
  const deliverable = odds.map(([u, w]) => [u, live.some((c) => hasFresh(s, c, u)) ? w : 0] as const)
  s.work.nextPingUrgency = weightedPick(s, deliverable.some(([, w]) => w > 0) ? deliverable : odds)
}

function expire(s: GameState, p: Ping): void {
  p.timeLeft = P.lingerSec
  if (chance(s, s.mods.autoReplyChance)) {
    p.state = 'done'
    settleAuto(s, WORK.gradeWeight.ping)
    emit(s, { type: 'pingHandled', pingId: p.id, grade: 'right', auto: true })
    toast(s, `Auto-reply answered ${p.fromName}`, 'good', 'work')
    return
  }
  p.state = 'missed'
  settleMissed(s, P.missed, REASON.pingMissed, 'chat', WORK.gradeWeight.ping)
  emit(s, { type: 'pingMissed', pingId: p.id })
  toast(s, `You left ${p.fromName} on read`, 'bad', 'work')
}

export function tickPings(s: GameState, dt: number): void {
  const w = s.work
  for (const p of w.pings) {
    p.timeLeft -= dt
    if (p.state === 'open' && p.timeLeft <= 0) expire(s, p)
  }
  w.pings = w.pings.filter((p) => p.state === 'open' || p.timeLeft > 0)
  w.nextPingIn -= dt * (w.presence === 'away' ? P.awaySpeedup : pileSpeed(s))
  if (w.nextPingIn <= 0) {
    if (workArrives(s)) deliver(s)
    scheduleNextPing(s, nextGap(s, P.gapSec))
  }
}

export function replyToPing(s: GameState, pingId: string, reply: number): void {
  const p = s.work.pings.find((x) => x.id === pingId && x.state === 'open')
  const choice = p?.replies[reply]
  if (!p || !choice) return
  const share = shareLeft(p.timeLeft, p.timeTotal)
  const { grade } = choice
  p.state = grade === 'wrong' ? 'wrong' : 'done'
  p.timeLeft = P.lingerSec
  if (grade !== 'wrong') settleRight(s, P[grade], share, REASON.pingGood, 'chat', WORK.gradeWeight.ping)
  else {
    settleWrong(s, P.wrong, REASON.pingBad, 'mistakes', WORK.gradeWeight.ping)
    if (choice.leak) adjustHeat(s, P.leakHeat, REASON.pingLeak)
    toast(s, `${p.fromName} did not love "${choice.text}"`, 'bad', 'work')
  }
  emit(s, { type: 'pingHandled', pingId: p.id, grade, auto: false })
}

/** The content id of the Chief of Staff, the front office in person. */
export const BOSS_PERSON_ID = 'cos'

/** True for a ping from the front office chasing you: the Chief of Staff, or a ping about your heat or absence. */
export function isBossPing(p: Ping): boolean {
  const def = PINGS.find((d) => d.id === p.contentId)
  return !!def && (def.from === BOSS_PERSON_ID || def.context === 'heat' || def.context === 'away')
}
