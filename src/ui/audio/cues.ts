// What each sim event sounds like. Pure: an event and the state go in, the sounds to play come out.
// Meeting rings and callout ticks are not here: they loop from state (see engine.ts), not from one event.
import { workSilent } from '../../sim/systems/work'
import type { GameEvent, GameState, Meeting } from '../../sim/types'
import { workEventReaches } from '../shell/model'
import { SOUNDS } from './sounds'
import type { Side, SoundId, SoundParams } from './sounds'

export interface Cue {
  id: SoundId
  side: Side
  p?: SoundParams
}

/** What the cue mapper remembers between events, so a stage only sounds when it goes up. */
export interface CueMemory {
  heatStage: number
  breachStage: number
}

export function memoryFrom(s: GameState): CueMemory {
  return { heatStage: s.job.heatStage, breachStage: s.incident.stage }
}

/** A payment this size or bigger gets the full cash-register coin. */
const MONEY_FULL = 300

const cue = (id: SoundId, p?: SoundParams, side: Side = SOUNDS[id].side): Cue => ({ id, side, p })

/**
 * The sounds one sim event makes. Updates `mem`. (user, 2026-11-27) A locked work laptop makes none of its own
 * (shell/model workEventReaches): no mail, no ping, no miss, no SOC, unless cross-laptop alerts are researched.
 */
export function cuesFor(ev: GameEvent, s: GameState, mem: CueMemory): Cue[] {
  const cues = eventCues(ev, s, mem)
  return workEventReaches(s, ev) ? cues : cues.filter((c) => c.side !== 'work')
}

/**
 * The meeting whose ring you hear, if any (engine.ts loops it). (user, 2026-11-27) A locked work laptop rings
 * silently unless cross-laptop alerts are researched: you find out from the feed, or by signing in.
 */
export function ringHeard(s: GameState): Meeting | undefined {
  return workSilent(s) ? undefined : s.work.meetings.find((m) => m.state === 'ringing')
}

function eventCues(ev: GameEvent, s: GameState, mem: CueMemory): Cue[] {
  switch (ev.type) {
    // the work laptop
    case 'emailArrived':
      return [cue('mail', { n: ev.urgency })]
    case 'emailHandled':
      // A response nobody needed (user, 2026-11-30: "costs little but time") is only the send.
      return ev.result === 'unneeded' ? [] : [cue(ev.result === 'right' ? 'right' : 'wrong', undefined, 'work')]
    case 'letterAnswered':
      return [cue(ev.ok ? 'right' : 'wrong', undefined, 'work')]
    case 'emailMissed':
    case 'pingMissed':
    case 'calloutMissed':
      return [cue('miss', undefined, 'work')]
    case 'phishClicked':
      return [cue('phish')]
    case 'pingArrived':
      return [cue('ping')]
    case 'pingHandled':
      return ev.grade === 'fine' ? [] : [cue(ev.grade, undefined, 'work')] // a fine one is only the send
    case 'meetingJoined':
      return [cue('meetingJoin')]
    case 'meetingSkipped':
      return [cue('meetingSkip')]
    case 'calledOn':
      return [cue('calledOn')]
    case 'calloutAnswered':
      // The AI notetaker answering for you is a politer beep.
      return [cue('right', { v: ev.auto ? 0.6 : 1 }, 'work')]
    case 'presence':
      return ev.presence === 'away' ? [cue('away')] : [] // you show Away: the work laptop locks
    // (user, 2026-11-28) The code to unlock it: your phone buzzes (it is not the laptop, so the lock does not hush
    // it), a wrong digit buzzes back, and the last right one unlocks.
    case 'signIn':
      return [ev.step === 'code' ? cue('phone') : ev.step === 'wrong' ? cue('deny') : cue('unlock')]
    case 'workHoursEnd':
      return [cue('workEnd')]
    // (user, 2026-11-29) A text from your boss buzzes your phone, wherever you are and whatever is locked.
    case 'bossText':
      return [cue('bossText')]

    // (user, 2026-12-22) The calls: your boss's rings the phone in your pocket, HR's is Conferral's. A goal on track is a
    // chime, and one that falls off it is the sound of a wrong answer.
    case 'callStarted':
      return [ev.who === 'boss' ? cue('bossText') : cue('meetingJoin', undefined, 'center')]
    case 'callEnded':
      return [cue('close', undefined, 'center')]
    case 'planGoal':
      return [cue(ev.onTrack ? 'decisionRight' : 'decisionWrong', undefined, 'center')]
    case 'planReviewed':
      return ev.passed ? [cue('recruited', undefined, 'center')] : []
    case 'planClosed':
      return [cue('recruited', undefined, 'center')]

    // the breach
    case 'incidentStarted':
      return [cue('incidentStart')]
    case 'nodeProbed':
      return [cue('probe')]
    case 'nodeCompromised':
      return [cue('compromise')]
    case 'nodeContained':
      return [cue('contain')]
    case 'breachStage': {
      const up = ev.stage > mem.breachStage
      mem.breachStage = ev.stage
      return up ? [cue('breachStage', { n: ev.stage })] : []
    }
    case 'breachPublic':
      return [cue('breachPublic')]

    // the agents
    case 'promptSent':
      return [cue('promptSpin', { v: ev.quality })]
    case 'agentStatus':
      return agentStatusCues(ev, s)
    case 'agentOffRails':
      return [cue('offRails', { n: ev.severity })]
    // A wrong turn sounds like drift once the hooks chime (agentVisibility 2): research makes it easier to spot, never
    // necessary (user, 2026-11-30). Your steer rings like a right call.
    case 'wrongTurn':
      if (ev.stage === 'taken') return s.mods.agentVisibility >= 2 ? [cue('drift')] : []
      return ev.stage === 'steered' ? [cue('decisionRight', { v: 0.7 })] : []
    case 'decisionMade': {
      // An autonomous agent punts its own cards without asking you, and without a sound.
      const agent = s.agents.list.find((a) => a.id === ev.agentId)
      if (ev.punted && agent?.autonomous) return []
      return [cue(ev.correct ? 'decisionRight' : 'decisionWrong', { v: ev.punted ? 0.7 : 1 })]
    }
    case 'usageLimit':
      return [cue('usageLimit')]
    case 'upgradeDone':
      return [cue('upgradeDone')]
    case 'screenshotPosted':
      return [cue('screenshot')]
    case 'accountAdded':
      return [cue('accountAdded')]
    case 'accountLost':
      return [cue('accountLost')]

    // the feed
    case 'postAdded':
      return [cue(ev.category === 'radar' ? 'radar' : 'post')]
    case 'issueOpened':
      return [cue('issue')]
    case 'issueClosed':
      return [cue(ev.how === 'coc' ? 'issueCoc' : 'issueFixed')]
    case 'heatStage': {
      const up = ev.stage > mem.heatStage
      mem.heatStage = ev.stage
      return up ? [cue('heatStage', { n: ev.stage })] : []
    }

    // the game, money, the body, the building
    case 'tierUp':
      return [cue('tierUp', { n: ev.tier })]
    case 'money':
      if (Math.abs(ev.delta) < 1) return []
      return [cue(ev.delta > 0 ? 'moneyIn' : 'moneyOut', { v: Math.min(1, Math.abs(ev.delta) / MONEY_FULL) })]
    case 'dayStart':
      return [cue('dayStart')]
    case 'dayEnd':
      return [cue('dayEnd')]
    case 'ended':
      return [cue(ev.kind === 'won' ? 'won' : 'fired')]
    case 'hungry':
      return [cue('hungry')]
    case 'ate':
    case 'fed': // a neighbour's food, eaten there and then
      return [cue('ate')]
    case 'deliveryArrived':
      return [cue('doorbell')]
    case 'neighborKnock':
      return [cue('knock')]
    case 'neighborRecruited':
      return [cue('recruited')]
    case 'neighborRefused':
      return [cue('refused')]

    // Silent: they happen constantly or another event already speaks for them.
    case 'meetingRinging': // the ring loops from state
    case 'output':
    case 'heat':
    case 'security':
    case 'toast':
      return []
    default:
      return [] // an event with no sound of its own (new sim events land here until given one)
  }
}

function agentStatusCues(ev: Extract<GameEvent, { type: 'agentStatus' }>, s: GameState): Cue[] {
  // Every agent has its own note, so a player can tell which one stopped without looking.
  const n = Math.max(0, s.agents.list.findIndex((a) => a.id === ev.agentId))
  const seeing = s.mods.agentVisibility >= 2 // the chimes are what the visibility research buys
  const wasRunning = ev.from === 'working' || ev.from === 'drifting'
  switch (ev.status) {
    case 'blocked':
      return [cue('permission')]
    case 'idle':
      return seeing && wasRunning ? [cue('agentStop', { n })] : []
    case 'deciding':
      return seeing ? [cue('agentDecide', { n })] : []
    case 'drifting':
      return seeing ? [cue('drift')] : []
    default:
      return []
  }
}

const MAX_PER_BATCH = 6

/**
 * Tidy the cues raised in one sim frame: one of each sound (a few chimes for different agents), money
 * summed into a single coin, the fanfare folded into the win, and only the most important few.
 */
export function mergeBatch(cues: Cue[]): Cue[] {
  const ids = new Set(cues.map((c) => c.id))
  const out: Cue[] = []
  const count = new Map<SoundId, number>()
  let money = 0
  let moneyAt = -1
  for (const c of cues) {
    if (c.id === 'moneyIn' || c.id === 'moneyOut') {
      money += (c.id === 'moneyIn' ? 1 : -1) * (c.p?.v ?? 0)
      if (moneyAt < 0) moneyAt = out.length
      continue
    }
    if (ids.has('won') && (c.id === 'tierUp' || c.id === 'dayEnd')) continue
    if (ids.has('fired') && c.id === 'dayEnd') continue
    const k = count.get(c.id) ?? 0
    const sameN = out.some((o) => o.id === c.id && o.p?.n === c.p?.n)
    if (k >= (SOUNDS[c.id].stack ?? 1) || sameN) continue
    count.set(c.id, k + 1)
    out.push(c)
  }
  if (moneyAt >= 0) out.splice(moneyAt, 0, cue(money > 0 ? 'moneyIn' : 'moneyOut', { v: Math.min(1, Math.abs(money)) }))
  if (out.length <= MAX_PER_BATCH) return out
  const ranked = [...out].sort((a, b) => (SOUNDS[b.id].prio ?? 1) - (SOUNDS[a.id].prio ?? 1))
  const keep = new Set(ranked.slice(0, MAX_PER_BATCH))
  return out.filter((c) => keep.has(c))
}
