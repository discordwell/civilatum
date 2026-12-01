// Arcade juice for the home laptop, and the view state that must outlive the screen. The home screen unmounts
// whenever you look away, but a combo, an OFF THE RAILS stamp or the outcome of your last call should still be
// there when you look back, so it lives here, fed by sim events. None of it is a game rule: the chain is UI-only
// and every number it pops is measured from the sim, never recomputed.
import type { DecisionCard } from '../../../content/types'
import { currentCard } from '../../../sim/systems/agents'
import type { Agent, GameEvent, GameState } from '../../../sim/types'
import { onEvents } from '../../store'
import { focusedAgent, permissionTarget } from './model'

/** An agent left idle this long breaks the chain (seconds of sim time, which runs at real speed). */
export const CHAIN_IDLE_SEC = 4
/** A prompt at this quality or better is a full send: it bursts. */
export const FULL_SEND = 1
export const STAMP_MS = 4200
export const BURST_MS = 900
export const POP_MS = 1100
export const BROKE_MS = 1500
export const RESULT_MS = 7000

/** What the last decision did, shown in the pane until the next prompt. */
export interface OutcomePin {
  correct: boolean
  /** Who decided: you, "you decide", or the agent on its own (long-running mode). */
  by: 'you' | 'punt' | 'agent'
}

/** A decision just made, kept so the card can show how it went. */
export interface DecisionResult extends OutcomePin {
  agentId: string
  card: DecisionCard
  /** The option chosen: yours, or the agent's when you let it decide. */
  picked: string | null
  at: number
}

/** Something that happened at a moment (performance.now ms); the id keys its animation so it plays once. */
export interface Flash {
  id: number
  at: number
}
export interface Stamp extends Flash {
  title: string
}
export interface Pop extends Flash {
  text: string
}
/** The burst of a send: a full first prompt, or a steer back off a wrong turn. */
export interface Burst extends Flash {
  word: string
}

export type Pick = { optionId: string } | 'punt'

interface Sent {
  rate: number
  runLeft: number
}
interface Pending {
  rate: number
  runLeft: number
  /** Sim time of the landing; the next tick shows its effect. */
  simAt: number
}

export interface Juice {
  game: GameState | null
  day: number
  seq: number
  chain: number
  /** Bumps every time the chain grows, to replay its pop. */
  chainBump: number
  broke: (Flash & { n: number }) | null
  pins: Map<string, OutcomePin>
  stamps: Map<string, Stamp>
  bursts: Map<string, Burst>
  pops: Map<string, Pop>
  result: DecisionResult | null
  /** Sim time each idle agent went idle (or was last typed into). */
  idleSince: Map<string, number>
  sent: Map<string, Sent>
  pending: Map<string, Pending>
  picks: Map<string, { pick: Pick; card: DecisionCard }>
  /** Decision cards put off for later (cardKey). The sim keeps them waiting; this only keeps them off the screen. */
  deferred: Set<string>
  /** What the answer keys go to (answerKey), and the moment it came up. */
  armFrom: { key: string; at: number } | null
  /** No answer key counts before this moment: a typed letter or a key pressed too soon pushes it out (holdKeys). */
  quietUntil: number
}

export function createJuice(): Juice {
  return {
    game: null,
    day: 0,
    seq: 0,
    chain: 0,
    chainBump: 0,
    broke: null,
    pins: new Map(),
    stamps: new Map(),
    bursts: new Map(),
    pops: new Map(),
    result: null,
    idleSince: new Map(),
    sent: new Map(),
    pending: new Map(),
    picks: new Map(),
    deferred: new Set(),
    armFrom: null,
    quietUntil: 0,
  }
}

/** A new game (or a fixture) replaces the state object: everything here belonged to the old one. */
function adopt(j: Juice, s: GameState): void {
  if (j.game === s) return
  Object.assign(j, createJuice(), { game: s, day: s.clock.day, seq: j.seq })
}

function grow(j: Juice): void {
  j.chain += 1
  j.chainBump += 1
}

export function breakChain(j: Juice, now: number): void {
  if (j.chain >= 2) j.broke = { id: ++j.seq, at: now, n: j.chain }
  j.chain = 0
}

/** Remember how an agent stood just before you hit Enter on it, so the landing can be judged and measured. */
export function noteSend(j: Juice, a: Agent): void {
  j.sent.set(a.id, { rate: a.rate, runLeft: a.runLeft })
}

/** You are typing into this agent: it is not being neglected. */
export function noteTyping(j: Juice, s: GameState, agentId: string): void {
  if (j.idleSince.has(agentId)) j.idleSince.set(agentId, s.clock.elapsedSec)
}

export function notePick(j: Juice, agentId: string, pick: Pick, card: DecisionCard): void {
  j.picks.set(agentId, { pick, card })
}

export function juiceEvent(j: Juice, ev: GameEvent, s: GameState, now: number): void {
  adopt(j, s)
  switch (ev.type) {
    case 'promptSent': {
      const before = j.sent.get(ev.agentId)
      j.sent.delete(ev.agentId)
      j.pins.delete(ev.agentId)
      j.idleSince.delete(ev.agentId)
      j.pending.set(ev.agentId, { rate: before?.rate ?? 0, runLeft: before?.runLeft ?? 0, simAt: s.clock.elapsedSec })
      // (user, 2026-11-30) "if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck": a steer
      // off a wrong turn is the play, whatever its length, and slamming a working agent breaks the chain.
      if (ev.kind === 'steer') {
        j.bursts.set(ev.agentId, { id: ++j.seq, at: now, word: 'STEERED' })
        grow(j)
      } else if (ev.kind === 'slam') {
        j.pending.delete(ev.agentId) // nothing to measure: it gained nothing, and says why
        j.pops.set(ev.agentId, { id: ++j.seq, at: now, text: '⟲ re-reading' })
        breakChain(j, now)
      } else if (ev.kind === 'start' && ev.quality >= FULL_SEND) j.bursts.set(ev.agentId, { id: ++j.seq, at: now, word: 'FULL SEND' })
      return
    }
    case 'wrongTurn':
      if (ev.stage === 'landed') breakChain(j, now) // you missed it
      return
    case 'decisionMade': {
      const picked = j.picks.get(ev.agentId)
      j.picks.delete(ev.agentId)
      for (const key of j.deferred) if (key.startsWith(`${ev.agentId}:`)) j.deferred.delete(key)
      const by: OutcomePin['by'] = picked ? (picked.pick === 'punt' ? 'punt' : 'you') : ev.punted ? 'agent' : 'you'
      j.pins.set(ev.agentId, { correct: ev.correct, by })
      // A long-running agent decides on its own without stopping; that only pins the outcome in its pane.
      if (picked) {
        // "You decide": the agent's pick is the option whose outcome it now reports.
        const outcome = s.agents.list.find((a) => a.id === ev.agentId)?.lastOutcome
        const option = picked.pick === 'punt' ? picked.card.options.find((o) => o.outcome === outcome)?.id : picked.pick.optionId
        j.result = { agentId: ev.agentId, card: picked.card, correct: ev.correct, by, picked: option ?? null, at: now }
      }
      if (by === 'agent') return
      if (ev.correct) {
        j.pending.set(ev.agentId, { rate: 0, runLeft: 0, simAt: s.clock.elapsedSec })
        if (by === 'you') grow(j)
      } else breakChain(j, now)
      return
    }
    case 'agentOffRails':
      j.stamps.set(ev.agentId, { id: ++j.seq, at: now, title: ev.title })
      breakChain(j, now)
      return
    case 'agentStatus':
      if (ev.status === 'idle') j.idleSince.set(ev.agentId, s.clock.elapsedSec)
      else j.idleSince.delete(ev.agentId)
      if (ev.status === 'deciding') j.pins.delete(ev.agentId)
      return
    default:
      return
  }
}

/**
 * Once a frame while the home laptop is on screen: measure what landed prompts did, and break the chain when an
 * agent has been left idle. Agents that were idle before anything here saw them start their clock now.
 */
export function juiceFrame(j: Juice, s: GameState, now: number): void {
  adopt(j, s)
  noteShown(j, s, now)
  if (s.clock.day !== j.day) {
    j.day = s.clock.day
    j.chain = 0
    j.broke = null
    j.idleSince.clear() // the sim clock restarts each morning
    j.pending.clear()
  }
  const t = s.clock.elapsedSec
  for (const a of s.agents.list) {
    if (a.status !== 'idle') {
      j.idleSince.delete(a.id)
      continue
    }
    const since = j.idleSince.get(a.id)
    if (since === undefined) j.idleSince.set(a.id, t)
    else if (t - since > CHAIN_IDLE_SEC && j.chain > 0) breakChain(j, now)
  }
  for (const [id, p] of j.pending) {
    const a = s.agents.list.find((x) => x.id === id)
    // A message mid-run lands once the agent has re-read its context.
    if (t <= p.simAt || (a && a.status === 'working' && a.rereadLeft > 0)) continue
    j.pending.delete(id)
    const text = a?.status === 'working' && landingText(s, a, p)
    if (text) j.pops.set(id, { id: ++j.seq, at: now, text })
  }
}

/**
 * "+18% output": a fresh agent's output gained, or the run time bought when the output barely moved. It says output
 * because it pops off the efficiency number once Token Meter shows one, and the two are different measures.
 */
function landingText(s: GameState, a: Agent, p: Pending): string | null {
  const pct = Math.round(((a.rate - p.rate) / Math.max(1e-9, s.mods.agentBaseRate)) * 100)
  if (pct >= 1) return `+${pct}% output`
  const sec = Math.round(a.runLeft - p.runLeft)
  return sec >= 1 ? `+${sec}s` : null
}

/** How loud the chain is: 0 hidden, then 1 to 4 as it grows. */
export function chainLevel(n: number): 0 | 1 | 2 | 3 | 4 {
  if (n < 2) return 0
  if (n < 4) return 1
  if (n < 6) return 2
  if (n < 10) return 3
  return 4
}

export const CHAIN_WORDS = ['', '', 'cooking', '10x engineer', 'ship it'] as const

/** What one pane shows of the juice right now. */
export interface PaneJuice {
  pin?: OutcomePin
  stamp?: Stamp
  burst?: Burst
  pop?: Pop
}

const fresh = <T extends { at: number }>(f: T | undefined, now: number, ms: number): T | undefined => (f && now - f.at < ms ? f : undefined)

export function paneJuice(j: Juice, agentId: string, now: number): PaneJuice {
  return {
    pin: j.pins.get(agentId),
    stamp: fresh(j.stamps.get(agentId), now, STAMP_MS),
    burst: fresh(j.bursts.get(agentId), now, BURST_MS),
    pop: fresh(j.pops.get(agentId), now, POP_MS),
  }
}

export function liveResult(j: Juice, now: number): DecisionResult | null {
  return fresh(j.result ?? undefined, now, RESULT_MS) ?? null
}

export function liveBroke(j: Juice, now: number): (Flash & { n: number }) | null {
  return fresh(j.broke ?? undefined, now, BROKE_MS) ?? null
}

// ---------- the decision card on screen, and the keys that answer ----------

/**
 * What answers to keys (a card's digits, a permission prompt's Y and N, or 1 and 2 typing the words) ignores them
 * this long after it comes up, and this long after any letter typed, so a key meant for something else (the prompt
 * you are writing) never answers it unread. Clicks always count.
 */
export const ARM_MS = 600
/**
 * An answer key pressed too soon holds the keys off this much longer. Mashing (a digit stepping research, a key
 * every quarter second or faster) never gets through, and a person who presses again because nothing happened does:
 * a full ARM_MS here locked out anyone pressing twice a second for as long as they kept trying.
 */
export const REPRESS_MS = 300

/** One waiting decision: the agent and its card. Null when the agent waits on none. */
export function cardKey(a: Agent): string | null {
  return a.decision ? `${a.id}:${a.decision.cardId}` : null
}

/**
 * The decision card covering the home screen: the focused agent's, unless you put it off for later or the feed is
 * open. The one source of truth for "a card is up and owns the digits"; every other panel gets them otherwise.
 */
export function cardUp(j: Juice, s: GameState): { agent: Agent; card: DecisionCard } | null {
  if (s.player.homeTab === 'feed') return null
  const a = focusedAgent(s)
  const key = a && cardKey(a)
  const card = a && currentCard(a)
  if (!a || a.status !== 'deciding' || !key || !card || j.deferred.has(key)) return null
  return { agent: a, card }
}

/** What the answer keys go to right now: the card on screen, else the permission prompt Y and N answer. */
function answerKey(j: Juice, s: GameState): string | null {
  if (s.player.homeTab === 'feed') return null
  const up = cardUp(j, s)
  if (up) return `card:${cardKey(up.agent)}`
  const ask = permissionTarget(s).agent
  return ask?.permission ? `ask:${ask.id}:${ask.permission.command}` : null
}

/** Once a frame: a card or a permission prompt that just came up starts its arming clock. */
export function noteShown(j: Juice, s: GameState, now: number): void {
  const key = answerKey(j, s)
  if (!key) j.armFrom = null
  else if (j.armFrom?.key !== key) j.armFrom = { key, at: now }
}

/** True once the card on screen, or the permission prompt Y and N answer, takes its keys: its key caps light up. */
export function armed(j: Juice, s: GameState, now: number): boolean {
  const key = answerKey(j, s)
  return !!key && j.armFrom?.key === key && now - j.armFrom.at >= ARM_MS && now >= j.quietUntil
}

/** A letter typed (`typed`) or an answer key pressed too soon, while something answers to keys: hold them off. */
export function holdKeys(j: Juice, s: GameState, now: number, typed: boolean): void {
  if (answerKey(j, s)) j.quietUntil = Math.max(j.quietUntil, now + (typed ? ARM_MS : REPRESS_MS))
}

/** Put the agent's card off: it waits in its pane until you open it again. */
export function deferCard(j: Juice, a: Agent): void {
  const key = cardKey(a)
  if (key) j.deferred.add(key)
}

/** Bring the agent's card back over the screen, arming from the moment it shows. */
export function reopenCard(j: Juice, a: Agent): void {
  const key = cardKey(a)
  if (key) j.deferred.delete(key)
  j.armFrom = null
}

// ---------- the one juice of the running game ----------

const juice = createJuice()
let subscribed = false

/** The juice of the running game. The first call starts listening to sim events, and it never stops. */
export function homeJuice(): Juice {
  if (!subscribed) {
    subscribed = true
    onEvents((ev, s) => juiceEvent(juice, ev, s, performance.now()))
  }
  return juice
}
