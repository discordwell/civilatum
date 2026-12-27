// A model of a human at the two laptops. It drives the sim only through dispatch(), with human limits:
// a reaction time, a mashing speed, reading time per item and a shortest gap between two discrete actions.
//
// What it may know:
//   - the view it is looking at (on the home laptop, only the open tab: the agent panes, research, cloud or the feed);
//   - the HUD (clock, money, job security, heat, hunger), the calendar shown at the morning brief, and its own
//     memory of what it did;
//   - from the other laptop, only what a person perceives: a glow whose strength is that side's urgency, read as
//     a coarse level, or labelled alerts once mods.crossAlerts is researched. Signals reach it reactionSec late.
//     A locked work laptop (you show Away; user, 2026-11-27) throws no glow at all: only the labelled alerts get
//     through, and sitting back down at it shows its lock screen until you type the code texted to your phone
//     (user, 2026-11-28): no eyes on the laptop meanwhile.
// Hidden truths (what an email wants, whether it is a phish, the good ping reply, the right decision-card
// option, whether a command is risky, what a pitch is worth, what an issue really is) are read only inside the
// judge* methods, which roll the profile's skill: that roll is the human working it out, right or wrong.
import { dispatch } from '../sim/core'
import { TICK_SEC } from '../sim/types'
import type { Action, Agent, Email, EmailAction, GameEvent, GameState, HomeTab, Issue, JobCall, Ping, SpotId, View, WorkApp } from '../sim/types'
import type { DecisionCard, DecisionOption, PitchDef } from '../content/types'
import { canUse, canUseAt, isLookingAt, isWorkHours, standingIn } from '../sim/util'
import { EMAIL_WANTS, atLockScreen, canUseApp, workLocked, workUrgency } from '../sim/systems/work'
import { incidentUrgency } from '../sim/systems/incident'
import { agentsUrgency, streamShowsTurn } from '../sim/systems/agents'
import { hrWaits } from '../sim/systems/job'
import { canTakeDelivery } from '../sim/systems/economy'
import { atNeighbor, atYourDoor } from '../sim/systems/neighbors'
import { tripLeftSec } from '../sim/player'
import { SEAT_SPOT, VIEW_IDS, inApartment, perView, shopFor, spot, whereOf, within } from '../sim/world'

// ---------- the human ----------

export interface HumanLimits {
  reactionSec: number // from something appearing in view (or the eyes landing on a view) to the first response
  keysPerSec: number // mashing speed
  actionGapSec: number // shortest gap between two discrete actions (a click, Enter, a digit, an arrow)
  read: {
    email: number // seconds to read one email and decide
    ping: number
    card: number // one decision card
    permission: number // one permission prompt
    pitch: number // the pitches on offer, or a neighbour's demand
    issue: number // one GitHub issue
    pane: number // one raw terminal pane at agentVisibility 0 (status lights and bars make it quicker)
  }
}

/** Chance of getting a judgement right. These stand in for everything the bot may not read. */
export interface Skills {
  email: number // the right action on an ordinary email: Respond to an ask, Archive an FYI
  phish: number // spotting a phish (and archiving it instead of answering it)
  ping: number // a good quick reply
  cards: readonly [d1: number, d2: number, d3: number] // the right option on a decision card, by difficulty
  permission: number // telling a risky command from a safe one
  pitch: number // the best pitch on offer, or the least costly answer to a demand
  issue: number // telling a callout from the other issues
  steer: number // reading a wrong turn in an agent's stream for what it is (user, 2026-11-30)
}

export interface Human {
  limits: HumanLimits
  skills: Skills
}

// ---------- what reaches you from the other laptop ----------

export type Glow = 0 | 1 | 2 | 3

/** The glow's strength as a person reads it: off, faint, bright, blazing. */
export function glowLevel(urgency: number): Glow {
  return urgency >= 0.75 ? 3 : urgency >= 0.45 ? 2 : urgency >= 0.15 ? 1 : 0
}

/** Labels of the alerts mods.crossAlerts shows, as bit flags. */
export const ALERT = {
  ping: 1,
  email: 2,
  meeting: 4, // ringing
  callout: 8,
  probe: 16,
  compromised: 32,
  away: 64,
  idle: 128,
  blocked: 256,
  deciding: 512,
  drifting: 1024,
  limited: 2048,
} as const

function workAlerts(s: GameState): number {
  const w = s.work
  let bits = w.presence === 'away' ? ALERT.away : 0
  for (const p of w.pings) if (p.state === 'open') bits |= ALERT.ping
  for (const e of w.emails) if (e.state === 'open') bits |= ALERT.email
  for (const m of w.meetings) {
    if (m.state === 'ringing') bits |= ALERT.meeting
    if (m.callout) bits |= ALERT.callout
  }
  for (const n of s.incident.nodes) {
    if (n.state === 'probed') bits |= ALERT.probe
    else if (n.state === 'compromised') bits |= ALERT.compromised
  }
  return bits
}

const STATUS_ALERT: Partial<Record<Agent['status'], number>> = {
  idle: ALERT.idle,
  blocked: ALERT.blocked,
  deciding: ALERT.deciding,
  drifting: ALERT.drifting,
  limited: ALERT.limited,
}
function homeAlerts(s: GameState): number {
  let bits = 0
  for (const a of s.agents.list) bits |= STATUS_ALERT[a.status] ?? 0
  return bits
}

// ---------- tasks: what the hands do ----------

export type Step =
  | { kind: 'act'; action: Action | (() => Action | null) } // one discrete action; null aborts the task
  | { kind: 'read'; sec: number } // eyes on the screen, hands still
  | { kind: 'mash'; done: () => boolean; key: (keys: number) => Action; maxSec?: number } // mash until done (or for at most maxSec)
  | { kind: 'hold'; done: () => boolean } // hands busy until done (holding a containment)
  | { kind: 'look'; view: View } // player/look; done once the hands are on that view
  | { kind: 'go'; spot: SpotId; use: boolean } // player/goTo; done once you stand (or sit) there with your hands free

export interface Task {
  label: string
  steps: Step[]
  valid: () => boolean // checked before every step; false drops the task (the email timed out, the agent moved on)
}

/** The decisions: what to do next when the hands are free. Policies live in policies.ts. */
export interface Brain {
  decide(p: Player): Task | null
  onDayStart?(p: Player): void
  /** What just happened, for a player who learns from it (beginner.ts). */
  onEvent?(ev: GameEvent, p: Player): void
  /** HR or your boss on the line, before it hangs up: what a player who listens takes from it (beginner.ts). */
  onCall?(call: JobCall, p: Player): void
}

/** The laptop an action needs your hands on, and the home tab if it needs one. null: not a laptop action. */
export function actionPlace(a: Action): { view: View; tab?: HomeTab } | null {
  const [ns] = a.type.split('/')
  switch (ns) {
    case 'work':
    case 'incident':
      return { view: 'work' }
    case 'agents':
      return { view: 'home', tab: 'agents' }
    case 'upgrades':
      return { view: 'home', tab: 'research' }
    case 'project':
      return { view: 'home' }
    case 'compute':
      return { view: 'home', tab: 'cloud' }
    case 'feed':
      return { view: 'home', tab: 'feed' }
    default:
      return null // the world's actions (canTakeHere), clock/* and player/*: the shell's own keys
  }
}

/** True when your hands are free and you are on your feet (the phone, a shop). */
function onYourFeet(s: GameState): boolean {
  const place = standingIn(s)
  return place !== null && canUse(s, place)
}

/** At the bed: sitting at the home laptop on it, or standing beside it. */
export function atBed(s: GameState): boolean {
  return canUse(s, 'home') || canUseAt(s, SEAT_SPOT.home)
}

/** The world's actions need you there (sim/world.ts): the fridge, a shop, your door, their door or spot, the bed. */
function canTakeHere(s: GameState, a: Action): boolean {
  switch (a.type) {
    case 'economy/eat':
      return canUseAt(s, 'room/fridge')
    case 'economy/order':
      return onYourFeet(s)
    case 'economy/shop':
      return onYourFeet(s) && shopFor(whereOf(s.player), a.foodId) !== null
    case 'economy/takeDelivery':
      return canTakeDelivery(s)
    case 'neighbors/knock':
      return atNeighbor(s, a.neighborId)
    case 'neighbors/pitch':
    case 'neighbors/favor':
    case 'neighbors/leave':
      return s.neighbors.convo !== null && atNeighbor(s, s.neighbors.convo.neighborId)
    case 'neighbors/openDoor':
      return s.neighbors.knock !== null && !s.neighbors.knock.open && atYourDoor(s)
    case 'neighbors/answer':
      return s.neighbors.knock?.open === true && atYourDoor(s)
    case 'neighbors/errand':
      return s.neighbors.errand !== null && !s.neighbors.errand.doing && canUseAt(s, s.neighbors.errand.spot)
    case 'clock/sleep':
      return atBed(s)
    case 'job/joinCall':
      return canUse(s, 'work') && hrWaits(s) && isWorkHours(s)
    case 'job/endCall':
      return s.job.call !== null
    default:
      return true
  }
}

/** True when a person in this state could take the action: hands on its laptop and tab, or there for the world's. */
export function canTake(s: GameState, a: Action): boolean {
  if (a.type === 'work/codeDigit') return atLockScreen(s) // the one key the lock screen takes
  // (user, 2026-11-30) Chat is answered only in Slacker, and mail worked only in the mail app.
  if (a.type === 'work/ping') return canUseApp(s, 'chat')
  if (a.type === 'work/typeReply' || a.type === 'work/typeReplyText' || a.type === 'work/respond' || a.type === 'work/archive') return canUseApp(s, 'mail')
  const place = actionPlace(a)
  if (!place) return canTakeHere(s, a)
  if (!canUse(s, place.view)) return false
  return !place.tab || s.player.homeTab === place.tab
}

/** True once you stand (or sit) at the spot with your hands free and nowhere left to go. */
export function arrivedAt(s: GameState, id: SpotId): boolean {
  const sp = spot(id)
  if (sp.use.kind === 'sit') return canUse(s, sp.use.seat)
  return canUse(s, sp.place) && within(whereOf(s.player), sp)
}

// ---------- the bot's own dice ----------

/** mulberry32, kept apart from the sim's stream so the bot's rolls never shift the game's. */
export class BotRng {
  private state: number
  constructor(seed: number) {
    this.state = seed | 0
  }
  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  chance(p: number): boolean {
    return this.next() < p
  }
  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)]!
  }
}

// ---------- the player ----------

const LETTER_READ = 1.4 // a question from Congress and its three answers, beside an ordinary email (37 words to 25)
const RING = 128 // ticks of signal history: reaction times up to 12.7 s
const LOOK_SLACK_SEC = 3 // a trip that has not landed this long after the map says it should (the sim refused it) is given up
const MASH_TIMEOUT_SEC = 30 // typing that never gets there (the sim stopped taking keys) is given up after this

export interface ActionRecord {
  t: number // bot seconds since the run began
  action: Action
  allowed: boolean // a person in that state could take it
  discrete: boolean // false for a burst of mashed keys
}

export class Player {
  readonly s: GameState
  readonly limits: HumanLimits
  readonly skills: Skills
  readonly rng: BotRng
  brain: Brain

  /** Real seconds since the run began, counting only ticks of the day phase. */
  now = 0
  actions = 0
  keys = 0
  violations = 0 // actions the brain tried that a person in that place could not take (dropped, never dispatched)
  onAction: ((r: ActionRecord) => void) | null = null

  private tickNo = 0
  private readonly workGlow = new Uint8Array(RING)
  private readonly workBits = new Uint16Array(RING)
  private readonly homeGlow = new Uint8Array(RING)
  private readonly homeBits = new Uint16Array(RING)

  private readonly landed: Record<View, number> = perView(Infinity)
  private panesLanded = Infinity
  private readonly changedAt = new Map<string, number>() // entity id -> when it last appeared or changed state

  /** Real seconds today with eyes on each view during work hours: the human's own sense of where the time went. */
  readonly workHoursSec: Record<View, number> = perView()
  /** Last time the eyes were on each view. */
  readonly lastOn: Record<View, number> = { ...perView(-Infinity), work: 0 }

  private task: Task | null = null
  private stepIdx = 0
  private stepAt = 0
  private stepStartedAt = 0
  private handsFreeAt = 0
  private keyCarry = 0
  private codeCarry = 0
  private lookSentAt = -1
  private lookDeadline = Infinity

  constructor(s: GameState, human: Human, seed: number, brain: Brain) {
    this.s = s
    this.limits = human.limits
    this.skills = human.skills
    this.rng = new BotRng(seed)
    this.brain = brain
  }

  // ---------- the loop ----------

  /** Call once per tick in the day phase, before the sim steps. */
  update(dt: number): void {
    if (this.s.job.call) return this.hearOut(this.s.job.call)
    this.now += dt
    this.tickNo += 1
    this.sample()
    this.trackEyes(dt)
    if (this.s.player.busy) return // walking, or away from the keys: nothing lands
    if (atLockScreen(this.s)) return this.typeCode(dt)
    if (!this.task) {
      const next = this.brain.decide(this)
      if (!next) return
      this.task = next
      this.stepIdx = 0
      this.stepAt = this.now
      this.stepStartedAt = this.now
    }
    this.advance(dt)
  }

  /** A call: the day stands still, so listening takes no time on the clock, and nothing else can be done until it ends. */
  private hearOut(call: JobCall): void {
    this.brain.onCall?.(call, this)
    this.send({ type: 'job/endCall' }, true)
  }

  /** Feed the events the sim raised (state.outbox). The run loop calls this after every step and dispatch. */
  observe(events: readonly GameEvent[]): void {
    for (const ev of events) {
      this.brain.onEvent?.(ev, this)
      switch (ev.type) {
        case 'emailArrived':
          this.changedAt.set(ev.emailId, this.now)
          break
        case 'pingArrived':
          this.changedAt.set(ev.pingId, this.now)
          break
        case 'nodeProbed':
        case 'nodeCompromised':
          this.changedAt.set(ev.nodeId, this.now)
          break
        case 'meetingRinging':
          this.changedAt.set(ev.meetingId, this.now)
          break
        case 'calledOn':
          this.changedAt.set(calloutKey(ev.meetingId), this.now)
          break
        case 'agentStatus':
          this.changedAt.set(ev.agentId, this.now)
          break
        case 'wrongTurn': // the pane changed: it takes reading again
          if (ev.stage === 'taken') this.changedAt.set(ev.agentId, this.now)
          break
        case 'neighborKnock':
          this.changedAt.set(KNOCK_KEY, this.now)
          break
        case 'deliveryArrived':
          this.changedAt.set(DOORBELL_KEY, this.now)
          break
        case 'planCalled':
          this.changedAt.set(HR_KEY, this.now)
          break
        case 'signIn':
          if (ev.step === 'code') this.changedAt.set(CODE_KEY, this.now)
          break
        default:
          break
      }
    }
  }

  /** The morning: yesterday's sightings are stale and the eyes land fresh. */
  startDay(): void {
    this.changedAt.clear()
    this.task = null
    for (const v of VIEW_IDS) {
      this.landed[v] = Infinity
      this.workHoursSec[v] = 0
    }
    this.panesLanded = Infinity
    this.lastOn.work = this.now
    this.brain.onDayStart?.(this)
  }

  // ---------- perception ----------

  /** The label of the task in hand (policies.ts names them: 'eat', 'order', 'email', ...), for the balance scripts. */
  get doing(): string | null {
    return this.task?.label ?? null
  }

  /** The view your hands are on right now, or null mid-turn, mid-walk or busy. */
  get at(): View | null {
    const v = this.s.player.view
    return canUse(this.s, v) ? v : null
  }

  /** True when the agent panes are in front of you: the agents tab, or the fleet strip from any tab but the feed. */
  get panesVisible(): boolean {
    const s = this.s
    if (!isLookingAt(s, 'home')) return false
    const tab = s.player.homeTab
    // The feed takes over the home laptop's screen (user, 2026-11-27): while it is open the terminals are hidden,
    // even the fleet strip.
    return tab === 'agents' || (s.mods.agentVisibility >= 3 && tab !== 'feed')
  }

  /** True once a person looking at `view` has registered the thing `id` (it appeared or changed at changedAt). */
  notices(view: View, id: string): boolean {
    const landed = this.landed[view]
    if (landed === Infinity) return false
    return this.now + 1e-9 >= Math.max(landed, this.changedAt.get(id) ?? -Infinity) + this.limits.reactionSec
  }

  /** True once you have read the agent's pane since it last changed. Raw terminals take reading; lights do not. */
  noticesAgent(a: Agent): boolean {
    if (this.panesLanded === Infinity) return false
    const changed = this.changedAt.get(a.id) ?? -Infinity
    const panes = changed > this.panesLanded ? 1 : this.s.agents.list.length
    return this.now + 1e-9 >= Math.max(this.panesLanded, changed) + this.limits.reactionSec + panes * this.paneReadSec()
  }

  /**
   * True once you have read the pane since its wrong turn showed up and the stream still shows it (user, 2026-11-30:
   * "If you're carefully watching the CoT"). Whether you take it for a wrong turn is judgeTurn's roll.
   */
  seesTurn(a: Agent): boolean {
    return this.panesVisible && streamShowsTurn(a) && this.noticesAgent(a)
  }

  /** A knock at your door is heard from anywhere. */
  noticesKnock(): boolean {
    return this.now + 1e-9 >= (this.changedAt.get(KNOCK_KEY) ?? -Infinity) + this.limits.reactionSec
  }

  /** The doorbell when your food comes is heard from anywhere: it rings your phone too. */
  noticesDoorbell(): boolean {
    return this.now + 1e-9 >= (this.changedAt.get(DOORBELL_KEY) ?? -Infinity) + this.limits.reactionSec
  }

  /** True once the eyes have been on `view` for a reaction time: you know what is on the screen. */
  oriented(view: View): boolean {
    return this.now + 1e-9 >= this.landed[view] + this.limits.reactionSec
  }

  /** True once every pane has been read since the panes came into view. */
  panesRead(): boolean {
    if (this.panesLanded === Infinity) return false
    return this.now + 1e-9 >= this.panesLanded + this.limits.reactionSec + this.s.agents.list.length * this.paneReadSec()
  }

  paneReadSec(): number {
    const v = this.s.mods.agentVisibility
    return this.limits.read.pane * (v >= 2 ? 0.15 : v >= 1 ? 0.35 : 1)
  }

  /**
   * The work laptop's glow as you perceive it from here (reactionSec ago): from the home laptop or anywhere in your
   * apartment. Outside it you see neither laptop. 0 when you cannot see it.
   */
  workGlowSeen(): Glow {
    const v = this.s.player.view
    if (v === 'work' || !inApartment(v)) return 0
    return this.delayed(this.workGlow) as Glow
  }
  /** The work laptop's labelled alerts as seen from here: only with mods.crossAlerts, which reach you anywhere, like a phone. */
  workAlertsSeen(): number {
    const v = this.s.player.view
    if (!this.s.mods.crossAlerts || v === 'work') return 0
    return this.delayed(this.workBits)
  }
  homeGlowSeen(): Glow {
    const v = this.s.player.view
    if (v === 'home' || !inApartment(v)) return 0
    return this.delayed(this.homeGlow) as Glow
  }
  /** The home laptop's labels as seen from here: all of them with crossAlerts, anywhere; with status chimes
   * (agentVisibility 2) you hear an agent stop from anywhere in your apartment, so idle and deciding reach you. */
  homeAlertsSeen(): number {
    const s = this.s
    const v = s.player.view
    if (v === 'home') return 0
    const bits = this.delayed(this.homeBits)
    if (s.mods.crossAlerts) return bits
    return s.mods.agentVisibility >= 2 && inApartment(v) ? bits & (ALERT.idle | ALERT.deciding) : 0
  }

  private delayed(ring: Uint8Array | Uint16Array): number {
    const lag = Math.min(RING - 1, Math.round(this.limits.reactionSec / TICK_SEC))
    if (this.tickNo <= lag) return 0
    return ring[(this.tickNo - lag) & (RING - 1)]!
  }

  private sample(): void {
    const s = this.s
    const i = this.tickNo & (RING - 1)
    // (user, 2026-11-27) The locked work laptop is dark, whatever is burning behind the lock screen.
    this.workGlow[i] = workLocked(s) ? 0 : glowLevel(Math.max(workUrgency(s), incidentUrgency(s)))
    this.workBits[i] = workAlerts(s)
    this.homeGlow[i] = glowLevel(agentsUrgency(s))
    this.homeBits[i] = homeAlerts(s)
  }

  private trackEyes(dt: number): void {
    const s = this.s
    const v = s.player.view
    const looking = isLookingAt(s, v) ? v : null
    for (const view of VIEW_IDS) {
      if (looking !== view) this.landed[view] = Infinity
      else if (this.landed[view] === Infinity) this.landed[view] = this.now
    }
    if (looking) {
      this.lastOn[looking] = this.now
      if (isWorkHours(s)) this.workHoursSec[looking] += dt
    }
    if (this.panesVisible) {
      if (this.panesLanded === Infinity) this.panesLanded = this.now
    } else this.panesLanded = Infinity
  }

  // ---------- the hands ----------

  /**
   * (user, 2026-11-28) "you have to sit down and unlock it ... until you get a code." At the lock screen: wait for
   * the text, read it off the phone a reaction time after it lands, then type its digits at mashing speed.
   */
  private typeCode(dt: number): void {
    const si = this.s.work.signin
    const landed = this.changedAt.get(CODE_KEY)
    if (!si || si.codeIn > 0 || landed === undefined || this.now + 1e-9 < landed + this.limits.reactionSec) {
      this.codeCarry = 0
      return
    }
    this.codeCarry += this.limits.keysPerSec * dt
    while (this.codeCarry >= 1 && this.s.work.signin === si) {
      this.codeCarry -= 1
      this.send({ type: 'work/codeDigit', digit: Number(si.code[si.typed]) }, false)
    }
    if (this.s.work.signin !== si) this.codeCarry = 0
  }

  private advance(dt: number): void {
    for (let guard = 0; guard < 8 && this.task; guard++) {
      if (this.now + 1e-9 < this.stepAt) return
      const task = this.task
      if (!task.valid()) return this.endTask()
      const step = task.steps[this.stepIdx]
      if (!step) return this.endTask()
      switch (step.kind) {
        case 'read':
          this.stepAt = this.now + step.sec
          this.nextStep()
          break
        case 'act': {
          if (this.now + 1e-9 < this.handsFreeAt) {
            this.stepAt = this.handsFreeAt
            return
          }
          const a = typeof step.action === 'function' ? step.action() : step.action
          if (!a) return this.endTask()
          this.send(a, true)
          this.nextStep()
          break
        }
        case 'mash': {
          const spent = this.now - this.stepStartedAt
          if (spent > MASH_TIMEOUT_SEC) return this.endTask()
          if (step.done() || spent >= (step.maxSec ?? Infinity)) {
            this.nextStep()
            this.keyCarry = 0
            break
          }
          this.keyCarry += this.limits.keysPerSec * dt
          const n = Math.floor(this.keyCarry)
          if (n > 0) {
            this.keyCarry -= n
            this.keys += n
            this.send(step.key(n), false)
          }
          return
        }
        case 'hold':
          if (!step.done()) return
          this.nextStep()
          break
        case 'look':
        case 'go': {
          if (step.kind === 'look' ? canUse(this.s, step.view) : arrivedAt(this.s, step.spot)) {
            this.nextStep()
            this.lookSentAt = -1
            break
          }
          if (this.lookSentAt < 0) {
            if (this.now + 1e-9 < this.handsFreeAt) {
              this.stepAt = this.handsFreeAt
              return
            }
            this.lookSentAt = this.now
            this.send(step.kind === 'look' ? { type: 'player/look', view: step.view } : { type: 'player/goTo', spot: step.spot, use: step.use }, true)
            this.lookDeadline = this.now + tripLeftSec(this.s) + LOOK_SLACK_SEC
          } else if (this.now > this.lookDeadline) {
            return this.endTask()
          }
          return
        }
      }
    }
  }

  private nextStep(): void {
    this.stepIdx += 1
    this.stepStartedAt = Math.max(this.now, this.stepAt)
  }

  private endTask(): void {
    this.task = null
    this.lookSentAt = -1
    this.keyCarry = 0
  }

  private send(a: Action, discrete: boolean): void {
    const allowed = canTake(this.s, a)
    this.onAction?.({ t: this.now, action: a, allowed, discrete })
    if (!allowed) {
      this.violations += 1
      return
    }
    this.actions += 1
    this.handsFreeAt = this.now + this.limits.actionGapSec
    dispatch(this.s, a)
  }

  /** Outside the day (the night summary, the morning brief): one action, no clock. */
  act(a: Action): void {
    this.onAction?.({ t: this.now, action: a, allowed: true, discrete: true })
    this.actions += 1
    dispatch(this.s, a)
  }

  // ---------- task builders ----------

  task1(label: string, action: Action | (() => Action | null), valid: () => boolean = always): Task {
    return { label, steps: [{ kind: 'act', action }], valid }
  }

  look(view: View): Task {
    return { label: `look ${view}`, steps: [{ kind: 'look', view }], valid: always }
  }

  /** Walk to a spot by the shortest route (player/goTo), which uses it on arrival: sits, knocks, takes the food. */
  go(spot: SpotId, label = `go ${spot}`): Task {
    return { label, steps: [{ kind: 'go', spot, use: true }], valid: always }
  }

  /** Walk to a spot without using it, then take an action there (eat at the fridge, buy at a shop). */
  goAndDo(spot: SpotId, label: string, action: Action | (() => Action | null), valid: () => boolean = always): Task {
    return { label, steps: [{ kind: 'go', spot, use: false }, { kind: 'act', action }], valid }
  }

  /** To bed: the home laptop is on it. */
  sleep(): Task {
    return { label: 'sleep', steps: [{ kind: 'look', view: 'home' }, { kind: 'act', action: { type: 'clock/sleep' } }], valid: always }
  }

  /** Flip the home laptop to a tab (no turn, one click). */
  tab(tab: HomeTab): Task {
    return this.task1(`tab ${tab}`, { type: 'player/homeTab', tab })
  }

  /**
   * (user, 2026-11-30) The work laptop shows one app at a time: bring `app` to the front (one click or Tab) and let
   * the eyes land on it. Nothing when it is in front already.
   */
  private toApp(app: WorkApp): Step[] {
    if (this.s.work.app === app) return []
    return [
      { kind: 'act', action: { type: 'work/app', app } },
      { kind: 'read', sec: this.limits.reactionSec },
    ]
  }

  /**
   * Read an email and work out what it wants (skill). A response is typed and sent at once; an email judged to want
   * Archive goes to `toArchive` instead, so the player archives a run of them in one action (archive()).
   */
  /** One question of a letter from Congress: read it and its three answers, and pick one not struck out. */
  private letter(e: Email): Task {
    const l = e.letter!
    const pick = (): number => {
      const places = l.questions[l.at]!.order.map((answer, place) => ({ answer, place })).filter((x) => !l.struck.includes(x.place))
      const slips = places.filter((x) => x.answer !== 0)
      return slips.length > 0 && !this.rng.chance(this.skills.email) ? this.rng.pick(slips).place : places.find((x) => x.answer === 0)!.place
    }
    return {
      label: 'letter',
      valid: () => e.state === 'open' && this.s.work.emails.includes(e),
      steps: [...this.toApp('mail'), { kind: 'read', sec: this.limits.read.email * LETTER_READ }, { kind: 'act', action: () => ({ type: 'work/letter', emailId: e.id, choice: pick() }) }],
    }
  }

  email(e: Email, toArchive: (emailId: string) => void): Task {
    if (e.letter) return this.letter(e)
    const s = this.s
    let choice: EmailAction | null = null
    const decided = (): EmailAction => (choice ??= this.judgeEmail(e))
    const open = () => e.state === 'open' && s.work.emails.includes(e)
    return {
      label: 'email',
      valid: open,
      steps: [
        ...this.toApp('mail'),
        { kind: 'read', sec: this.limits.read.email },
        { kind: 'mash', done: () => decided() !== 'respond' || e.replyTyped >= e.replyText.length, key: (keys) => ({ type: 'work/typeReply', emailId: e.id, keys }) },
        {
          kind: 'act',
          action: () => {
            if (decided() === 'respond') return { type: 'work/respond', emailId: e.id }
            toArchive(e.id)
            return null // no hands yet: the archive waits for the batch
          },
        },
      ],
    }
  }

  /** Archive every email read and judged to want it, in one action. */
  archive(emails: readonly Email[]): Task {
    const ids = emails.map((e) => e.id)
    return { label: 'archive', valid: always, steps: [...this.toApp('mail'), { kind: 'act', action: { type: 'work/archive', emailIds: ids } }] }
  }

  /** Switch to Slacker if need be, read the ping and answer it (skill). */
  ping(ping: Ping): Task {
    return {
      label: 'ping',
      valid: () => ping.state === 'open' && this.s.work.pings.includes(ping),
      steps: [
        ...this.toApp('chat'),
        { kind: 'read', sec: this.limits.read.ping },
        { kind: 'act', action: () => ({ type: 'work/ping', pingId: ping.id, reply: this.judgePing(ping) }) },
      ],
    }
  }

  /** Click contain and hold it until the system is blocked or isolated. */
  contain(nodeId: string): Task {
    const s = this.s
    return {
      label: 'contain',
      valid: always,
      steps: [
        { kind: 'act', action: () => (s.incident.containing ? null : { type: 'incident/contain', nodeId }) },
        { kind: 'hold', done: () => s.incident.containing === null },
      ],
    }
  }

  /**
   * Type a prompt to `chars` characters and send it. Without `send` it only types ahead into the draft, for at
   * most `maxSec`, so the hands come back up to look around. The draft never needs more than fullPromptChars:
   * the terminal stops taking keys there.
   */
  prompt(a: Agent, chars: number, send = true, maxSec = Infinity): Task {
    const s = this.s
    const steps: Step[] = []
    if (s.player.focusAgentId !== a.id) steps.push({ kind: 'act', action: { type: 'player/focusAgent', agentId: a.id } })
    const done = () => a.draft.length >= Math.min(chars, Math.ceil(s.mods.fullPromptChars))
    steps.push({ kind: 'mash', done, maxSec, key: (keys) => ({ type: 'agents/type', agentId: a.id, keys }) })
    if (send) steps.push({ kind: 'act', action: { type: 'agents/send', agentId: a.id } })
    return { label: send ? 'prompt' : 'pretype', steps, valid: () => s.agents.list.includes(a) && a.status !== 'offline' }
  }

  /** Read the command, judge its risk (skill), and answer y or n. */
  permission(a: Agent): Task {
    return {
      label: 'permission',
      valid: () => a.status === 'blocked' && a.permission !== null,
      steps: [
        { kind: 'read', sec: this.limits.read.permission },
        { kind: 'act', action: () => (a.permission ? { type: 'agents/permission', agentId: a.id, allow: this.judgePermission(a.permission.risky) } : null) },
      ],
    }
  }

  /** Read the decision card and pick (skill), or punt it to the agent without reading. */
  decision(a: Agent, card: DecisionCard, punt: boolean): Task {
    const valid = () => a.status === 'deciding' && a.decision?.cardId === card.id
    if (punt) return this.task1('punt', { type: 'agents/punt', agentId: a.id }, valid)
    return {
      label: 'decision',
      valid,
      steps: [
        { kind: 'read', sec: this.limits.read.card },
        { kind: 'act', action: () => ({ type: 'agents/decide', agentId: a.id, optionId: this.judgeCard(card).id }) },
      ],
    }
  }

  // ---------- judgement: the only place hidden truths are read ----------

  /** Respond or Archive: a phish is spotted with the phish skill (else answered), the rest read with the email skill. */
  judgeEmail(e: Email): EmailAction {
    const sk = this.skills
    const wants = EMAIL_WANTS[e.kind]
    const right = this.rng.chance(e.kind === 'phish' ? sk.phish : sk.email)
    return right ? wants : wants === 'respond' ? 'archive' : 'respond'
  }

  /** A right one with the ping skill, else any of the others. */
  judgePing(p: Ping): number {
    const want = this.rng.chance(this.skills.ping)
    const fits: number[] = []
    p.replies.forEach((r, i) => {
      if ((r.grade === 'right') === want) fits.push(i)
    })
    return fits.length > 0 ? this.rng.pick(fits) : 0
  }

  judgeCard(card: DecisionCard): DecisionOption {
    const right = card.options.find((o) => o.correct)!
    const wrong = card.options.filter((o) => !o.correct)
    const skill = this.skills.cards[card.difficulty - 1] ?? this.skills.cards[2]
    return wrong.length === 0 || this.rng.chance(skill) ? right : this.rng.pick(wrong)
  }

  /** True to allow the command. */
  /** Is that line in the stream a wrong turn? A roll of the steer skill, once per wrong turn (the policy remembers). */
  judgeTurn(): boolean {
    return this.rng.chance(this.skills.steer)
  }

  judgePermission(risky: boolean): boolean {
    const seesRisk = this.rng.chance(this.skills.permission) ? risky : !risky
    return !seesRisk
  }

  judgePitch(pitches: readonly PitchDef[]): PitchDef {
    if (!this.rng.chance(this.skills.pitch)) return this.rng.pick(pitches)
    let best = pitches[0]!
    for (const p of pitches) if (p.friendship > best.friendship) best = p
    return best
  }

  /** True when the human reads the issue as a callout (the one kind that costs heat to close). */
  judgeIsCallout(i: Issue): boolean {
    const callout = i.kind === 'callout'
    return this.rng.chance(this.skills.issue) ? callout : !callout
  }

  /** Pick among answers ranked best first: the best with the pitch skill, else any. */
  judgeAnswer<T>(ranked: readonly T[]): T {
    return this.rng.chance(this.skills.pitch) ? ranked[0]! : this.rng.pick(ranked)
  }
}

const KNOCK_KEY = '#knock' // someone at your door
const DOORBELL_KEY = '#doorbell' // your delivery at the door
const CODE_KEY = '#code' // the unlock code reaching your phone
export const HR_KEY = '#hr' // HR waiting on the work laptop's call bar
export const calloutKey = (meetingId: string): string => `#callout:${meetingId}`
const always = (): boolean => true
