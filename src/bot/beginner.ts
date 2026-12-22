// Somebody on a first run (user, 2026-12-21): "a human who is bad is different from an agent playing that just keeps
// doing the same boneheaded thing over and over and over. The point is to make the human who is bad have to actually
// kind of optimize." PROFILES.beginner (policies.ts) has the hands and habits of day 1. Here are the mistakes it makes
// with them, and the lessons: each is something the game itself shows (a toast, the lock screen, your boss's text, the
// night's numbers, the morning's tip), and what the player does differently from the next morning if it sinks in. Being
// told by a person, on HR's call or your boss's, sinks in more surely and at once.
// `beginner-stuck` has the same hands and habits and learns nothing. The game never reads any of this.
import type { Action, GameEvent, GameState, JobCall, JobCause } from '../sim/types'
import { isWorkHours } from '../sim/util'
import { JOB_TUNING, tipCause, worstOf } from '../sim/systems/job'
import type { Player, Task } from './player'
import { BUILD_ORDERS, PriorityPolicy, type Profile, type WorkItem } from './policies'

// ---------- the mistakes ----------

/** The odds of a slip, day 1's until a lesson or practice lowers them. */
interface Slips {
  wrongOpen: number // share of the things it sets out to do where it opens the wrong app or tab first
  overlook: Record<WorkItem, number> // share of the things on the work laptop it does not take in at first
}

const DAY_ONE_SLIPS: Slips = {
  wrongOpen: 0.12, // one in eight
  overlook: {
    email: 0.1, // the inbox is in front of you
    ping: 0.45, // chat is in an app it has not opened
    meeting: 0.5, // what is that ringing?
    callout: 0.4, // was that my name?
    probe: 0.5, // a square changed colour in a panel nobody has explained
    fallen: 0.4,
    restore: 0.5,
  },
}
// How long it looks past such a thing: a ringing meeting (12 s) or a callout (7 s) is gone by then.
const OVERLOOK_SEC = 15
// It is there to build a game: at work with more in the inbox than it will ever clear, it looks in on the agents once
// in so long all the same, unless something on the screen is about to run out. Once it has learned to put the job first
// it does so only with job security to spare (WORRIED_BELOW).
const PULL_SEC = 40
const PULL_SPARE_SEC = 15
const WRONG_OPEN_SEC = 2.5 // reading the wrong screen before noticing that it is the wrong one
// The afternoon that got away, once: from some time between noon and 2 PM until 5 PM it stays at one laptop. Half of
// all beginners are lost in the agents and half are catching up at work while the agents sit idle.
const LOST_FROM: readonly [number, number] = [12 * 60, 14 * 60]
const LOST_IN_AGENTS = 0.5
const CARDS_UNSEEN = [0.4, 0.4, 0.4] as const // the first decision card: a guess between two or three answers

// ---------- learning ----------

// A day shows a lesson this many times at most: the tenth missed message teaches no more than the third.
const MOST_SHOWINGS = 3
// Somebody explains it, with the clock stopped (user, 2026-12-22: "This is kind of a good chance to explain game mechanics
// that the player might have been missing"): the chance that each lesson of a cause she names sinks in. Your boss gives
// it one line.
export const TOLD: Record<JobCall['who'], number> = { hr: 0.7, boss: 0.5 }
// A day of practice: it reads and reacts 7% quicker (down to 60% of day 1's times), mashes 6% faster (up to half as
// fast again) and opens the wrong thing 15% less.
const PRACTICE = { read: 0.93, floor: 0.6, keys: 1.06, keysCap: 1.5, slips: 0.85 }
// Under this your boss has something to text about and every morning's tip is about the job (job/causes.ts tipCause).
// Under it a player who has learned to put the job first stays at the work laptop through work hours, but for a look at
// the agents: 10 s, once in 40.
const WORRIED_BELOW = JOB_TUNING.boss.rungs[0].at
const WORRIED_LOOK = { sec: 10, everySec: 40 }

/** What the game showed today, and how often. */
interface Shown {
  locked: number // sat down to the lock screen
  pingsMissed: number // "You left Dana on read"
  badReplies: number // "Dana did not love ..."
  wrongMail: number // "It wanted a response."
  phished: number // "The tell: ..."
  meetingsMissed: number // skipped, or silent when called on
  fallen: number // systems compromised
  hungry: number
  usageOut: number
  stopped: number // agents that stopped and waited
  revealed: number // the neighbours have accounts
  texts: number // from the boss
  badGrade: number // the night's D or F
  cost: JobCause | null // the night's "Showing as Away cost you 16"
  lost: number // job security lost over the day: the night's "(-31 today)"
}
const nothing = (): Shown => ({
  locked: 0, pingsMissed: 0, badReplies: 0, wrongMail: 0, phished: 0, meetingsMissed: 0, fallen: 0,
  hungry: 0, usageOut: 0, stopped: 0, revealed: 0, texts: 0, badGrade: 0, cost: null, lost: 0,
})

interface Lesson {
  /** How often the game showed it, yesterday and in this morning's brief. */
  shown: (d: Shown, s: GameState) => number
  /** What changes from this morning on. */
  learn: (p: Profile, slips: Slips) => void
}

/** The brief: job security reads "Precarious". */
const lowThisMorning = (s: GameState): number => Number(s.job.security < 40)

export const LESSONS = {
  // The lock screen: look in on work before it locks (25 s). It aims for 21 and still forgets one time in seven.
  lock: {
    shown: (d) => d.locked,
    learn: (p) => Object.assign(p.attention, { presenceSec: 21, tunnel: { chance: 0.15, sec: 12 } }),
  },
  // The boss's texts, a bad grade, the night's losses, the brief's tip: the job comes first. The work laptop's light
  // brings it back sooner, and when it is worried (WORRIED_BELOW) it stays there.
  jobFirst: {
    shown: (d, s) => d.texts + d.badGrade + Number(d.lost >= 10) + lowThisMorning(s),
    learn: (p) => Object.assign(p.attention, { workGlowNow: 2, workGlowSoon: 2 }),
  },
  // The night's numbers after such an afternoon: "Work laptop 2h 40m, Civilatum 5h 10m", or no progress at all.
  afternoon: { shown: () => MOST_SHOWINGS, learn: () => {} },
  chat: { shown: (d) => d.pingsMissed, learn: (_, o) => void (o.overlook.ping = 0.1) },
  replies: { shown: (d) => d.badReplies, learn: (p) => void (p.skills.ping = 0.8) },
  // "You skipped ...": it knows the ring, and its name.
  meetings: {
    shown: (d) => d.meetingsMissed,
    learn: (_, o) => Object.assign(o.overlook, { meeting: 0.05, callout: 0.1 }),
  },
  // A system fell: the SOC panel is worth watching.
  soc: {
    shown: (d) => d.fallen,
    learn: (_, o) => Object.assign(o.overlook, { probe: 0.1, fallen: 0.05, restore: 0.1 }),
  },
  // When in doubt, respond: it costs only the typing.
  mail: { shown: (d) => d.wrongMail, learn: (p) => void (p.skills.email = 0.85) },
  // The toast spells out the tell.
  phish: { shown: (d) => 2 * d.phished, learn: (p) => void (p.skills.phish = 0.75) },
  // Locked out again: it reads the research cards for something that helps ("You always show as Active at work").
  research: {
    shown: (d) => d.locked - 1,
    learn: (p) => {
      p.spend.order = ['mouse-jiggler', ...BUILD_ORDERS.balanced.filter((id) => id !== 'mouse-jiggler')]
    },
  },
  food: { shown: (d) => d.hungry, learn: (p) => Object.assign(p.life, { eatBelow: 35, stockTo: 4 }) },
  // The agents stand and wait: a second and third one, longer prompts, and a word when one goes wrong.
  agents: {
    shown: (d) => Math.floor(d.stopped / 4),
    learn: (p) => {
      Object.assign(p.prompt, { maxAgents: 3, quality: 0.7, refactorAt: 40 })
      p.skills.steer = 0.4
    },
  },
  usage: { shown: (d) => d.usageOut, learn: (p) => void (p.spend.plans = true) },
  neighbours: {
    shown: (d) => d.revealed * MOST_SHOWINGS,
    learn: (p) => {
      p.spend.recruits = 5
      p.dropIns.help = 0.6
    },
  },
} satisfies Record<string, Lesson>
export type LessonId = keyof typeof LESSONS
const LESSON_IDS = Object.keys(LESSONS) as LessonId[]

/** What there is to learn from being told that a cause is costing you the job: on a call, by the night, by the tip. */
const TEACHES: Record<JobCause, readonly LessonId[]> = {
  away: ['lock', 'jobFirst', 'afternoon'], // "You've shown as Away for three hours. Get back to your desk"
  mail: ['jobFirst'],
  chat: ['chat'],
  meetings: ['meetings'],
  mistakes: ['mail', 'replies', 'phish'],
  systems: ['soc'],
  public: [],
  review: ['jobFirst'],
  agents: [],
}

// ---------- the player ----------

export class BeginnerPolicy extends PriorityPolicy {
  /** What it has learned, and the first day it played by it. */
  readonly learned: { id: LessonId; day: number }[] = []
  private readonly slips: Slips = structuredClone(DAY_ONE_SLIPS)
  private readonly seen = new Map<string, number>() // things on the work laptop, and when it takes each in
  private readonly settled: Profile['skills'] // its skill with phish and cards once it has met one
  private lost: { at: Profile['views']; from: number } | null = null
  private shown = nothing()
  private morningSecurity = 0
  private looksIn = true // worried, it still looks in on the agents
  private satDownHome = 0

  constructor(profile: Profile) {
    super(structuredClone(profile))
    this.settled = { ...this.profile.skills }
    this.profile.skills.phish = 0
    this.profile.skills.cards = CARDS_UNSEEN
  }

  knows(id: LessonId): boolean {
    return this.learned.some((l) => l.id === id)
  }

  /** From this morning on it plays as well as these hands can: every lesson learned, and at work all day until the boss
   * has nothing to text about. */
  tryHardest(day: number): void {
    for (const id of LESSON_IDS) if (!this.knows(id)) this.learn(id, day)
    this.looksIn = false
  }

  override onDayStart(p: Player): void {
    super.onDayStart(p)
    this.seen.clear()
    const day = p.s.clock.day
    const learns = this.profile.beginner?.learns ?? 0
    if (day > 1 && learns > 0) {
      this.practise()
      // The night named what cost the most, and so does the morning's tip; a plan has its changes on the brief.
      const asked = p.s.job.plan?.goals.filter((g) => !g.onTrack).map((g) => g.kind) ?? []
      const named = [this.shown.cost, tipCause(p.s), ...asked].filter((cause) => cause !== null)
      for (const id of LESSON_IDS) {
        const lesson: Lesson = LESSONS[id]
        const told = named.filter((cause) => TEACHES[cause].includes(id)).length
        const times = Math.max(0, Math.min(MOST_SHOWINGS, lesson.shown(this.shown, p.s) + told))
        if (!this.knows(id) && p.rng.chance(1 - (1 - learns) ** times)) this.learn(id, day)
      }
    }
    if (day === 1) {
      const agents = p.rng.chance(LOST_IN_AGENTS)
      const from = LOST_FROM[0] + p.rng.next() * (LOST_FROM[1] - LOST_FROM[0])
      this.lost = { at: { work: !agents, home: agents }, from }
    }
    this.shown = nothing()
    this.morningSecurity = p.s.job.security
  }

  private learn(id: LessonId, day: number): void {
    this.learned.push({ id, day })
    LESSONS[id].learn(this.profile, this.slips)
    if (id === 'afternoon') this.lost = null
  }

  /** What it is told on a call it does from that moment on. */
  onCall(call: JobCall, p: Player): void {
    if ((this.profile.beginner?.learns ?? 0) === 0) return
    const plan = p.s.job.plan
    // HR names what took the points and then the changes she wants.
    const causes = call.who === 'hr' && call.about === 'plan' && plan ? [...plan.findings.map((f) => f.cause), ...plan.goals.map((g) => g.kind)] : call.who === 'boss' ? [call.finding.cause] : []
    for (const id of new Set(causes.flatMap((cause) => TEACHES[cause]))) {
      if (!this.knows(id) && p.rng.chance(TOLD[call.who])) this.learn(id, p.s.clock.day)
    }
  }

  private practise(): void {
    const { limits } = this.profile
    const base = this.dayOne
    const quicker = (now: number, first: number): number => Math.max(first * PRACTICE.floor, now * PRACTICE.read)
    limits.reactionSec = quicker(limits.reactionSec, base.reactionSec)
    limits.actionGapSec = quicker(limits.actionGapSec, base.actionGapSec)
    limits.keysPerSec = Math.min(base.keysPerSec * PRACTICE.keysCap, limits.keysPerSec * PRACTICE.keys)
    for (const k of Object.keys(limits.read) as (keyof typeof limits.read)[]) {
      limits.read[k] = quicker(limits.read[k], base.read[k])
    }
    this.slips.wrongOpen *= PRACTICE.slips
  }
  private readonly dayOne = structuredClone(this.profile.limits)

  onEvent(ev: GameEvent, p: Player): void {
    const d = this.shown
    switch (ev.type) {
      case 'signIn':
        if (ev.step === 'code') d.locked += 1
        break
      case 'pingMissed':
        d.pingsMissed += 1
        break
      case 'emailHandled':
        if (ev.by !== 'you' || ev.result !== 'wrong') break
        if (ev.action === 'archive') d.wrongMail += 1
        else {
          d.phished += 1
          this.profile.skills.phish = Math.max(this.profile.skills.phish, this.settled.phish)
        }
        break
      case 'pingHandled':
        if (!ev.good) d.badReplies += 1
        break
      case 'decisionMade':
        this.profile.skills.cards = this.settled.cards
        break
      case 'meetingSkipped':
      case 'calloutMissed':
        d.meetingsMissed += 1
        break
      case 'nodeProbed':
        this.seen.delete(`probe ${ev.nodeId}`)
        break
      case 'nodeCompromised':
        d.fallen += 1
        this.seen.delete(`fallen ${ev.nodeId}`)
        break
      case 'hungry':
        d.hungry += 1
        break
      case 'usageLimit':
        d.usageOut += 1
        break
      case 'friendsRevealed':
        d.revealed += 1
        break
      case 'agentStatus':
        if (ev.status === 'idle') d.stopped += 1
        break
      case 'bossText':
        d.texts += 1
        break
      case 'dayEnd':
        d.badGrade = Number(/^[DF]/.test(p.s.job.lastGrade))
        d.lost = this.morningSecurity - p.s.job.security
        d.cost = d.lost >= 1 ? (worstOf(p.s, p.s.clock.day, 'review')?.cause ?? null) : null
        break
      default:
        break
    }
  }

  override decide(p: Player): Task | null {
    this.profile.views = this.where(p)
    const task = this.pulledHome(p) ? p.look('home') : super.decide(p)
    if (task && p.rng.chance(this.slips.wrongOpen)) return this.wrongThing(p) ?? task
    return task
  }

  /** The laptops it goes to now: both, but one while it is lost there, and work while it is worried for its job. */
  private where(p: Player): Profile['views'] {
    const s = p.s
    if (p.at !== 'home') this.satDownHome = p.now
    if (!isWorkHours(s)) return { work: true, home: true }
    if (this.lost && s.clock.minute >= this.lost.from) return this.lost.at
    const worried = this.knows('jobFirst') && (s.job.plan !== null || s.job.security < WORRIED_BELOW)
    if (!worried) return { work: true, home: true }
    const due = p.now - p.lastOn.home >= WORRIED_LOOK.everySec
    const look = p.at === 'home' ? p.now - this.satDownHome < WORRIED_LOOK.sec : due
    return { work: true, home: this.looksIn && look }
  }

  /** Up from an inbox that is not empty, to see how the agents are doing. */
  private pulledHome(p: Player): boolean {
    const w = p.s.work
    if (p.at !== 'work' || !this.profile.views.home || p.now - p.lastOn.home < PULL_SEC) return false
    if (this.knows('jobFirst') && p.s.job.security < WORRIED_BELOW) return false
    if (w.meetings.some((m) => m.state === 'ringing' || m.callout) || p.s.incident.containing) return false
    return ![...w.emails, ...w.pings].some((x) => x.state === 'open' && x.timeLeft < PULL_SPARE_SEC)
  }

  /** The other app, or some other tab: open it, read it, and see that it is not what it wanted. */
  private wrongThing(p: Player): Task | null {
    const s = p.s
    let action: Action
    if (p.at === 'work') action = { type: 'work/app', app: s.work.app === 'mail' ? 'chat' : 'mail' }
    else if (p.at === 'home') {
      const others = (['agents', 'research', 'cloud', 'feed'] as const).filter((t) => t !== s.player.homeTab)
      action = { type: 'player/homeTab', tab: p.rng.pick(others) }
    } else return null
    const steps: Task['steps'] = [{ kind: 'act', action }, { kind: 'read', sec: WRONG_OPEN_SEC }]
    return { label: 'wrong open', valid: () => true, steps }
  }

  protected override sees(p: Player, kind: WorkItem, id: string): boolean {
    if (!super.sees(p, kind, id)) return false
    const key = `${kind} ${id}`
    let at = this.seen.get(key)
    if (at === undefined) {
      at = p.now + (p.rng.chance(this.slips.overlook[kind]) ? OVERLOOK_SEC : 0)
      this.seen.set(key, at)
    }
    return p.now >= at
  }
}

/** The mind that plays a profile. */
export function brainFor(profile: Profile): PriorityPolicy {
  return profile.beginner ? new BeginnerPolicy(profile) : new PriorityPolicy(profile)
}
