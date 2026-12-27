// A hand-built mid-game state with every slice populated. UI is built and screenshotted against this
// (open the app with ?fixture=busy), and it doubles as a worked example of the state contract. It is built from
// the real content (systems, attacker, neighbours, upgrades) and stays consistent with the real systems: the
// owned upgrades explain the slots, accounts and long-running agent. The save check learns from it too (ui/screens/save.ts).
import { createGame, dispatch, step } from './core'
import type { Agent, Finding, GameState, GoalKind, ImprovementPlan, NodeState, PlanGoal } from './types'
import { JOB_TUNING, adjustHeat } from './systems/job'
import { callIn } from './systems/job/plan'
import { BOSS_TEXTS } from '../content/boss'
import { HACKER_GROUPS, SOC_SYSTEMS } from '../content/incident'
import { SELF_ACCOUNTS } from '../content/plans'
import { TIERS } from '../content/tiers'
import { makeAgent } from './systems/agents'
import { addAccount } from './systems/compute'
import { recomputeMods } from './systems/upgrades'
import { planDay } from './systems/work/meetings'
import { WORK } from './systems/work/tuning'
import { neighborSpot, spot } from './world'
import { TICK_SEC } from './types'
import type { SpotId } from './types'

// The SOC board: two compromised, two probed (timers set below), one isolated, the rest ok.
const BOARD: Partial<Record<string, NodeState>> = { paymaster: 'compromised', sdrive: 'compromised', bondomatic: 'probed', printer: 'probed', ledgermax: 'isolated' }
const TIMERS: Partial<Record<string, number>> = { bondomatic: 6, printer: 14, ledgermax: 12 }

export function busyState(seed = 7): GameState {
  const s = createGame(seed, 'standard')
  s.clock = { day: 4, minute: 11 * 60 + 42, bedtime: 20 * 60 + 20, phase: 'day', paused: false, elapsedSec: 81 }
  s.player = { view: 'home', x: spot('room/bed').x, walk: 0, goTo: null, busy: null, homeTab: 'agents', focusAgentId: 'agent2' }

  s.job = { security: 58, heat: 37, salaryPerDay: 260, today: { handled: 6, fumbled: 1, missed: 2, secAtWork: 31, secAtHome: 50, visibleCommits: 44, letters: 0, start: { security: 63, heat: 29, breach: 38 } }, lastGrade: 'C+', heatStage: 1, heatKnown: true, boss: { rung: 1, pips: 0, lately: [], calls: [], texts: [] }, record: [], from: { day: 1, security: 80 }, plan: null, call: null }
  // Your boss texted as you slipped under 60 on day 2, and again this morning; the phone keeps both (job/boss.ts).
  s.job.boss.texts = [
    { id: 9001, kind: 'noticed', text: BOSS_TEXTS.noticed.first[1]!, day: 2, minute: 10 * 60 + 52, sec: 56 },
    { id: 9002, kind: 'noticed', text: BOSS_TEXTS.noticed.first[3]!, day: 4, minute: 9 * 60 + 40, sec: 20 },
  ]

  s.work.emails = [
    { id: 'e1', contentId: 'sample-1', fromName: 'Marguerite Okafor-Lindqvist', fromAddress: 'm.okafor@treasury.example', subject: 'Need your sign-off: incident comms draft', body: 'Comms wants to say we are "aware of reports". Legal wants "no comment". Pick one by noon.', kind: 'ask', replyText: 'Go with "aware of reports". Looping in Legal.', replyTyped: 14, urgency: 3, timeLeft: 9, timeTotal: 80, state: 'open', handled: null },
    { id: 'e2', contentId: 'sample-2', fromName: 'IT Service Desk', fromAddress: 'helpdesk@treasury-example.support-login.example', subject: 'ACTION REQUIRED: password expires in 1 hour', body: 'Click here to keep your password. Do not tell the CISO.', kind: 'phish', replyText: 'Thanks for the heads-up. Will deal with it after the noon sync.', replyTyped: 0, urgency: 2, timeLeft: 61, timeTotal: 110, state: 'open', handled: null },
    { id: 'e3', contentId: 'sample-3', fromName: 'Procurement', fromAddress: 'procurement@treasury.example', subject: 'Approve: 4,000 ergonomic mouse pads', body: 'Unit price $61. Vendor is somebody upstairs\'s nephew. No competing bids.', kind: 'ask', replyText: 'Denied. Get three bids and a different nephew.', replyTyped: 0, urgency: 1, timeLeft: 94, timeTotal: 150, state: 'open', handled: null },
    { id: 'e4', contentId: 'sample-4', fromName: 'Cafeteria', fromAddress: 'cafeteria@treasury.example', subject: 'Taco Thursday is now Wednesday', body: 'Due to the cyber incident, Taco Thursday will be held on Wednesday, in person only.', kind: 'fyi', replyText: 'Noted. Wednesday is the new Thursday. Updating my calendar and my worldview.', replyTyped: 0, urgency: 1, timeLeft: 120, timeTotal: 150, state: 'open', handled: null },
  ]
  s.work.pings = [
    { id: 'p1', contentId: 'sample-p1', fromName: 'Brannigan Holt', fromRole: 'Chief of Staff', text: 'you there? upstairs wants a breach update in 5', replies: [{ text: 'On it, drafting now', grade: 'right' }, { text: 'lol', grade: 'wrong' }, { text: 'Which breach?', grade: 'fine' }], timeLeft: 11, timeTotal: 25, state: 'open' },
  ]
  s.work.meetings = [
    { id: 'm1', contentId: 'sample-m1', title: 'Daily Incident Sync (Optional) (Mandatory)', organizer: 'Brannigan Holt', startMin: 9 * 60 + 30, endMin: 10 * 60, state: 'over', ringLeft: 0, callout: null, calloutsLeft: 0, pendingCallouts: [], nextCalloutIn: 0 },
    { id: 'm2', contentId: 'sample-m2', title: 'Zero Trust Roadmap: Year 9 Kickoff', organizer: 'Priya Vantongeren', startMin: 11 * 60 + 30, endMin: 12 * 60 + 30, state: 'joined', ringLeft: 0, callout: { question: 'And the CIO can speak to the timeline?', bluff: 'Great question. Let us take that offline.', timeLeft: 4.2, timeTotal: 7 }, calloutsLeft: 1, pendingCallouts: [{ question: 'Any objections from the CIO?', bluff: 'None from me. Strong alignment.' }], nextCalloutIn: 6 },
    { id: 'm3', contentId: 'sample-m3', title: 'Budget Passback Pre-Brief Prep', organizer: 'Odalys Brightwater', startMin: 14 * 60, endMin: 14 * 60 + 30, state: 'scheduled', ringLeft: 0, callout: null, calloutsLeft: 2, pendingCallouts: [{ question: 'CIO, is the passback number final?', bluff: 'Final-ish. Final in spirit.' }, { question: 'CIO, can IT absorb a 4% cut?', bluff: 'We can absorb anything. We are very absorbent.' }], nextCalloutIn: 0 },
  ]
  s.work.presence = 'away'
  s.work.awaySec = 38
  s.work.deputyLeft = 0

  s.incident = {
    active: true,
    attacker: HACKER_GROUPS[0]!.name,
    stage: 2,
    breach: 46,
    nodes: SOC_SYSTEMS.map((d) => ({ id: d.id, name: d.name, state: BOARD[d.id] ?? 'ok', timer: TIMERS[d.id] ?? 0 })),
    alerts: [
      { id: 'a3', text: 'PAYMASTER (COBOL): 40GB outbound to an IP in a country we are not saying', minute: 11 * 60 + 40 },
      { id: 'a2', text: 'BOND-O-MATIC: 9,000 failed logins for user "admin"', minute: 11 * 60 + 31 },
      { id: 'a1', text: 'LEDGERMAX 2000 isolated. Three people noticed.', minute: 11 * 60 + 12 },
    ],
    containing: null,
    publicKnown: true,
    nextProbeIn: 12,
    warning: 0.7,
  }

  // Owned upgrades first: they explain what follows (a second account of your own, a third laptop slot that with
  // one cloud box runs four agents, long-running mode for claude-3).
  s.upgrades = { owned: ['status-line', 'issue-templates', 'second-email', 'more-ram', 'long-running'], active: [{ id: 'claude-md', agentDone: 1 }, { id: 'private-repo', agentDone: 2 }], doneToday: ['issue-templates'] }
  recomputeMods(s)

  addAccount(s, 'self', SELF_ACCOUNTS[1]!.label, 'max5', SELF_ACCOUNTS[1]!.note)
  addAccount(s, 'marjorie', 'Marjorie (1A)', 'pro')
  s.compute.accounts[0]!.used = 140
  s.compute.accounts[1]!.used = 310
  s.compute.accounts[2]!.used = 22
  s.compute.cloudBoxes = 1
  s.compute.cloudPeakToday = 1

  const mk = (patch: Partial<Agent>): Agent => ({ ...makeAgent(s), ...patch })
  s.agents.list = [
    mk({ id: 'agent1', name: 'claude-1', accountId: 'acct2', status: 'working', momentum: 0.75, momentumStart: 1, runLeft: 14, runTotal: 22, sincePrompt: 8, rate: 0.75, totalOutput: 311, lines: [
      { text: '> make the fog of war respect hills, and do not touch the renderer', tone: 'user' },
      { text: 'Read src/sim/visibility.ts (212 lines)', tone: 'out' },
      { text: 'Edit src/sim/visibility.ts  +38 -11', tone: 'out' },
      { text: 'Bash(pnpm test visibility)  41 passed', tone: 'good' },
      { text: 'Hills now block line of sight. Checking the river edge case...', tone: 'out' },
    ] }),
    mk({ id: 'agent2', name: 'claude-2', accountId: 'acct2', status: 'idle', momentum: 0, runLeft: 0, runTotal: 22, sincePrompt: 41, draft: 'fix the pathfinding so units stop walking in', draftGoal: 'fix the pathfinding so units stop walking into the ocean, and add a test that proves it before you tell me it works', lines: [
      { text: 'Bash(pnpm test)  118 passed, 2 skipped', tone: 'good' },
      { text: 'I have a plan for the remaining work.', tone: 'out' },
      { text: 'Should I proceed?', tone: 'warn' },
    ] }),
    mk({ id: 'agent3', name: 'claude-3', accountId: 'acct3', status: 'drifting', autonomous: true, momentum: -0.45, momentumStart: 0.9, drift: 0.56, runLeft: 0, runTotal: 22, sincePrompt: 97, rate: -0.25, lines: [
      { text: 'While I was in here I noticed the build could be faster.', tone: 'warn' },
      { text: 'Rewriting the renderer in Rust for performance.', tone: 'bad' },
      { text: 'Write src-rs/renderer/mod.rs (1,904 lines)', tone: 'bad' },
      { text: 'Deleting the old tests since they no longer compile.', tone: 'bad' },
    ] }),
    mk({ id: 'agent4', name: 'claude-4', accountId: 'acct1', status: 'limited', resumeTo: 'working', momentum: 0.6, momentumStart: 1, runLeft: 9, runTotal: 22, target: { kind: 'upgrade', id: 'private-repo' }, lines: [
      { text: 'Usage limit reached. Resets 9:00 AM.', tone: 'bad' },
    ] }),
  ]
  s.agents.nextId = 5

  s.project = { tier: 3, progress: Math.round(TIERS[3]!.need * 0.4), slop: 23, totalOutput: 1522, outputToday: 141, wishlists: 85, revenueToday: 0, tierHistory: [{ tier: 1, day: 1, minute: 16 * 60 }, { tier: 2, day: 2, minute: 15 * 60 + 12 }, { tier: 3, day: 3, minute: 19 * 60 + 2 }], screenshotsToday: 0, wishlistsToday: 0, lostToday: 12, lastScreenshotTier: 2, outputBatch: { units: 0, visible: 0, reportIn: 1 }, patreon: { page: 'placeholder', settled: false } }
  s.economy = { money: 312, ledger: [{ label: 'Delivery pad thai', amount: -24 }], hunger: 34, fridge: { ramen: 1 }, delivery: null, brokeDays: 0, caffeineSec: 0 }

  s.neighbors.list[0] = { id: 'marjorie', friendship: 6, status: 'recruited', favorDone: true, usedPitches: ['marjorie-motion', 'marjorie-treasurer', 'marjorie-agenda'], cooldownDays: 0, accountId: 'acct3', asked: 1 }

  s.feed.posts = [
    { id: 'post4', handle: '@gs11_gina', name: 'Gina, GS-11', text: "the 11:30 AM 'Zero Trust Roadmap: Year 9 Kickoff' just started and the agenda has a new item: 'CIO update'. someone is getting called on", category: 'radar', about: 'meeting', tagged: false, day: 4, minute: 11 * 60 + 30, likes: 31 },
    { id: 'post3', handle: '@hotfix_hannah', name: 'Hannah (on call)', text: 'is a Treasury bureau payments portal timing out for anyone else or did I finally get audited out of existence', category: 'radar', about: 'breach', tagged: true, day: 4, minute: 11 * 60 + 39, likes: 212 },
    { id: 'post2', handle: '@commitwatch', name: 'commit watch', text: 'the Treasury CIO has pushed 61 commits to a hex strategy game since 9am. the bureau has been down since 8.', category: 'snark', day: 4, minute: 11 * 60 + 20, likes: 4810 },
    { id: 'post1', handle: '@hexenjoyer', name: 'hex enjoyer', text: 'ok whoever is building Civilatum the fog of war actually slaps', category: 'hype', day: 4, minute: 10 * 60 + 2, likes: 77 },
  ]
  s.feed.issues = [
    { id: 'i1', contentId: 'sample-i1', title: 'The Treasury is being hacked and you are vibe-coding a video game', body: 'Title. Please go do your job.', kind: 'callout', state: 'open', closingComment: 'Closing as off-topic per the Code of Conduct. Please keep discussion focused on Civilatum.', ageSec: 64 },
    { id: 'i2', contentId: 'sample-i2', title: 'Warrior can walk on ocean tiles', body: 'Repro: move a warrior west from the starting hex. He just keeps going.', kind: 'real-bug', state: 'open', closingComment: 'Fixed in 4f2a9c1. Warriors now respect the sea.', ageSec: 20 },
  ]
  s.feed.unread = 3
  s.feed.signaled = ['node:paymaster', 'node:sdrive', 'node:bondomatic', 'node:printer', 'node:ledgermax']

  s.toasts = [
    { id: 9001, text: 'claude-3 is rewriting the renderer in Rust', tone: 'bad', side: 'home', ttl: 4 },
    { id: 9002, text: 'Renaissance reached: The AI Fights Back. Tonight just got 55 minutes longer.', tone: 'hype', side: 'home', ttl: 3 },
  ]
  s.stats = { prompts: 37, decisionsRight: 9, decisionsWrong: 3, emailsDone: 21, nodesContained: 6, offRails: 4 }
  s.pending = []
  s.outbox = []
  return s
}

export const FIXTURES = [
  'busy', 'brief', 'summary', 'won', 'lost', 'hallway', 'room', 'street', 'lobby', 'roof', 'laundry', 'patreon', 'patreonTruth',
  // The improvement plan (job/plan.ts): HR waiting at work, on the brief, and for the third time; her first meeting after
  // a wasted day 1, after a bad week of mail, and for a second plan; the third time
  'letter', 'letterHome', 'called', 'calledBrief', 'calledThird', 'hrAway', 'hrMail', 'hrSecond', 'hrThird',
  // The plan on, at work and on the brief; her second meeting waiting at nine, or later that day; that meeting, passed and
  // failed, with all, some and none of the goals met; probation; your boss ringing at home and in the room
  'planOn', 'planBrief', 'reviewBrief', 'reviewToday', 'reviewAll', 'reviewSome', 'reviewNone', 'failAll', 'failSome', 'failNone',
  'probation', 'probationBrief', 'bossAway', 'bossMeetings',
  // The ending of the third call, with what it earns
  'firedThird',
] as const
export type FixtureName = (typeof FIXTURES)[number]

const FELL_AWAY: Finding[] = [
  { cause: 'away', points: 34, count: 220 },
  { cause: 'mail', points: 15, count: 7, example: 'Ned Calloway' },
  { cause: 'meetings', points: 7, count: 3, example: 'Zero Trust Roadmap: Year 9 Kickoff' },
]
const FELL_MAIL: Finding[] = [
  { cause: 'mail', points: 27, count: 13, example: 'Ned Calloway' },
  { cause: 'systems', points: 12, count: 5, example: 'PAYMASTER' },
  { cause: 'mistakes', points: 9, count: 6, example: 'Grand Duke of Lower Fennwick' },
]
const SMALL_THINGS = 4 // points that went to Other
const goal = (kind: GoalKind, before: number, ok = 0, all = 0): PlanGoal => {
  const early = all < JOB_TUNING.plan.enough[kind]
  const onTrack = !early && ok >= JOB_TUNING.plan.need * all
  return { kind, before, went: { ok, all }, early, onTrack, texted: onTrack ? ['on'] : [] }
}
const plan = (p: Partial<ImprovementPlan>): ImprovementPlan => ({
  nth: 1,
  stage: 'called',
  day: 1,
  since: null,
  until: null,
  findings: FELL_AWAY,
  goals: [goal('away', 0.41), goal('mail', 0.38), goal('meetings', 0.33)],
  ...p,
})
/** Down at the last rung, at the work laptop, with HR's file open. Her record is what `p` says; her first meeting (callIn) reads it. */
/** The desk as an ordinary day has it at this minute, so that whoever plays on after a call plays the game and not a crisis. */
function ordinaryDesk(s: GameState): void {
  s.work.emails = []
  s.work.pings = []
  s.work.nextEmailIn = WORK.email.firstInSec
  s.work.nextPingIn = WORK.ping.firstInSec
  s.work.meetings = planDay(s).filter((m) => m.startMin > s.clock.minute)
  s.incident = { ...s.incident, stage: 0, breach: 6, containing: null, nextProbeIn: 50, warning: 0, nodes: s.incident.nodes.map((n) => ({ ...n, state: 'ok', timer: 0 })) }
  s.toasts = []
}

/**
 * Day 1 of somebody who goes home to the agents at nine and never sits down at work, and the morning after it, on HR's call.
 * All of it is played, so her pie, her percentages and the inbox are that day's own.
 */
function afterAWastedDay(seed: number): GameState {
  const s = createGame(seed, 'standard')
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/goTo', spot: 'room/bed' })
  while (s.clock.phase === 'day') {
    if (s.job.call) dispatch(s, { type: 'job/endCall' }) // the boss rings, and the day stands still until somebody hangs up
    step(s, TICK_SEC)
  }
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'job/joinCall' })
  s.outbox = []
  return s
}

function onAPlan(s: GameState, day: number, minute: number, security: number, p: ImprovementPlan): void {
  s.clock.day = day
  s.clock.minute = minute
  s.clock.elapsedSec = (minute - 9 * 60) / 2
  s.player.view = 'work'
  s.player.x = spot('room/desk').x
  s.work.presence = 'active'
  s.work.awaySec = 0
  ordinaryDesk(s)
  s.job.security = security
  s.job.from = { day: 1, security: 80 }
  s.job.boss.rung = 4
  s.job.boss.pips = p.nth
  s.job.plan = p
  s.job.record = [{
    day: p.day,
    lost: { ...Object.fromEntries(p.findings.map((f) => [f.cause, { points: f.points, count: f.count }])), chat: { points: SMALL_THINGS, count: 2 } },
    went: Object.fromEntries(p.goals.map((g) => [g.kind, { ok: Math.round((g.before ?? 0) * 100), all: 100 }])),
  }]
  if (day > 1) return
  // Day 1 is before the hackers and before anybody noticed.
  s.job.heat = 4
  s.job.heatStage = 0
  s.job.heatKnown = false
  s.incident.active = false
}
function toBrief(s: GameState): void {
  s.clock.phase = 'brief'
  s.clock.minute = 9 * 60
  s.clock.elapsedSec = 0
  s.job.lastGrade = 'F'
}
/** Her second meeting, three days after a first one at nine on day 2, with these goals and this much job security. */
function atReview(s: GameState, security: number, goals: PlanGoal[]): void {
  onAPlan(s, 5, 9 * 60, security, plan({ stage: 'on', since: { day: 2, minute: 9 * 60 }, goals }))
  s.job.call = { who: 'hr', about: 'review' }
}

/** Stand at a spot, hands free. */
function standAt(s: GameState, id: SpotId): void {
  const sp = spot(id)
  s.player.view = sp.place
  s.player.x = sp.x
}

/** Named states for building and screenshotting each screen: `?fixture=<name>`. */
export function fixtureState(name: FixtureName, seed = 7): GameState {
  const s = busyState(seed)
  switch (name) {
    case 'brief':
      s.clock.phase = 'brief'
      s.clock.minute = 9 * 60
      s.player.view = 'work'
      s.player.x = spot('room/desk').x
      break
    case 'summary':
      s.clock.phase = 'summary'
      s.clock.minute = s.clock.bedtime
      s.summary = {
        day: 4,
        grade: 'C+',
        money: [
          { label: 'Salary', amount: 260, tone: 'good' },
          { label: 'Rent and utilities', amount: -85, tone: 'bad' },
          { label: 'Claude subscriptions (3)', amount: -32, tone: 'bad' },
          { label: 'Cloud boxes (1)', amount: -30, tone: 'bad' },
          { label: 'Delivery pad thai', amount: -24, tone: 'bad' },
        ],
        notes: [
          { label: 'Emails handled', amount: 14, tone: 'good' },
          { label: 'Pings missed', amount: 2, tone: 'bad' },
          { label: 'Systems contained', amount: 3, tone: 'good' },
          { label: 'claude-3 rewrote the renderer in Rust', tone: 'bad' },
          { label: `Reached the ${TIERS[3]!.era}`, tone: 'good' },
        ],
        headlines: [
          { outlet: 'The Ledger Ledger', text: 'Treasury tech chief ships fog of war as bureau enters day three offline' },
          { outlet: 'Beltway Byte', text: 'Sources: "He was on mute, but we could hear typing"' },
        ],
        progressGained: 141,
        tier: 3,
      }
      break
    case 'won':
      s.clock.phase = 'won'
      s.clock.day = 11
      s.project.tier = 6
      s.ending = { kind: 'won', title: 'Civilatum 1.0', text: 'It shipped. Overwhelmingly Positive. The bureau is still offline, but that is a problem for the Information Era.', days: 11, rank: 'GS-15, Step 10' }
      break
    case 'lost':
      s.clock.phase = 'lost'
      s.job.security = 0
      s.ending = { kind: 'fired', title: 'Reassigned to Spend More Time With Your Agents', text: 'Your badge stops working at 4:59 PM. The agents do not notice. They are still building.', days: 6, rank: '' }
      break
    case 'hallway':
      standAt(s, neighborSpot('walter')!.id)
      s.neighbors.convo = { neighborId: 'walter', stage: 'pitching', line: "Tea! The kettle runs on a timetable. You'll see.", pitchIds: ['walter-signal', 'walter-railroads', 'walter-digitize'], pitchesLeft: 3 }
      s.neighbors.list[1] = { id: 'walter', friendship: 2, status: 'talking', favorDone: false, usedPitches: ['walter-tea'], cooldownDays: 0, accountId: null, asked: 0 }
      break
    case 'room':
      s.player.view = 'room'
      s.player.x = 50 // between the desk and the bed
      break
    // The rest of the world, for drawing it: the bodega mid-conversation, the lobby by the mailboxes, the roof at
    // the chess table, the laundry room at the vending machine.
    case 'street': {
      standAt(s, neighborSpot('gus')!.id)
      s.clock.minute = 17 * 60 + 40
      s.neighbors.convo = { neighborId: 'gus', stage: 'pitching', line: 'In person. (To the cat.) Pickles, we got a live one.', pitchIds: ['gus-tab', 'gus-pickles', 'gus-future'], pitchesLeft: 3 }
      const gus = s.neighbors.list.findIndex((n) => n.id === 'gus')
      s.neighbors.list[gus] = { id: 'gus', friendship: 2, status: 'talking', favorDone: false, usedPitches: ['gus-walked'], cooldownDays: 0, accountId: null, asked: 0 }
      break
    }
    case 'lobby':
      standAt(s, 'lobby/mail')
      break
    case 'roof':
      standAt(s, 'roof/chess')
      s.clock.minute = 19 * 60 + 15
      break
    case 'laundry':
      standAt(s, 'laundry/vending')
      break
    case 'patreon': // Closed Beta, and Claude has just rewritten your Patreon
    case 'patreonTruth': // or has put up the truth instead
      s.project.tier = 4
      if (name === 'patreonTruth') s.project.patreon.page = 'claude'
      s.upgrades.owned.push('patreon', 'patreon-boost')
      recomputeMods(s)
      s.toasts = []
      break
    case 'letter':
    case 'letterHome': {
      // An ordinary morning on day 8, and heat has just reached 100.
      ordinaryDesk(s)
      s.clock = { ...s.clock, day: 8, minute: 10 * 60 + 40, elapsedSec: 50 }
      s.work.presence = 'active'
      s.work.awaySec = 0
      s.player.view = name === 'letter' ? 'work' : 'home'
      s.player.x = spot(name === 'letter' ? 'room/desk' : 'room/bed').x
      s.job.security = 97
      s.job.heat = 99.9
      s.job.heatStage = 4
      adjustHeat(s, 1, 'Public commits')
      step(s, TICK_SEC) // it lands
      break
    }
    case 'called':
      onAPlan(s, 1, 13 * 60 + 24, 20, plan({}))
      break
    case 'calledBrief':
      onAPlan(s, 2, 9 * 60, 20, plan({}))
      toBrief(s)
      break
    case 'calledThird':
      onAPlan(s, 24, 9 * 60, 20, plan({ nth: 3, day: 23, findings: [], goals: [] }))
      toBrief(s)
      break
    case 'hrAway':
      return afterAWastedDay(seed)
    case 'hrMail':
      onAPlan(s, 9, 11 * 60 + 10, 20, plan({ day: 9, findings: FELL_MAIL, goals: [goal('mail', 0.52), goal('away', 0.88), goal('mistakes', 0.61)] }))
      callIn(s)
      break
    case 'hrSecond':
      onAPlan(s, 16, 15 * 60, 20, plan({ nth: 2, day: 16, findings: FELL_MAIL.slice(0, 2) }))
      s.job.from = { day: 11, security: 62 }
      callIn(s)
      break
    case 'hrThird':
      onAPlan(s, 24, 9 * 60, 20, plan({ nth: 3, day: 23, findings: [], goals: [] }))
      s.job.call = { who: 'hr', about: 'third' }
      break
    case 'planOn':
    case 'planBrief':
    case 'reviewBrief':
    case 'reviewToday': {
      const day = name === 'reviewBrief' || name === 'reviewToday' ? 5 : 3
      const minute = name === 'reviewToday' ? 14 * 60 + 5 : 9 * 60
      onAPlan(s, day, 12 * 60 + 30, 37, plan({ stage: 'on', since: { day: 2, minute }, goals: [goal('away', 0.41, 610, 720), goal('mail', 0.38, 11, 16), goal('meetings', 0.33, 3, 4)] }))
      if (name !== 'planOn') toBrief(s)
      break
    }
    case 'reviewAll':
      atReview(s, 52, [goal('away', 0.41, 1200, 1440), goal('mail', 0.38, 26, 31), goal('meetings', 0.33, 7, 8)])
      break
    case 'reviewSome':
      atReview(s, 43, [goal('away', 0.41, 1160, 1440), goal('mail', 0.38, 18, 31), goal('meetings', 0.33, 6, 8)])
      break
    case 'reviewNone':
      atReview(s, 41, [goal('away', 0.41, 900, 1440), goal('mail', 0.38, 20, 31), goal('meetings', 0.33, 4, 8)])
      break
    case 'failAll':
      atReview(s, 36, [goal('away', 0.41, 1200, 1440), goal('mail', 0.38, 26, 31), goal('meetings', 0.33, 7, 8)])
      break
    case 'failSome':
      atReview(s, 27, [goal('away', 0.41, 700, 1440), goal('mail', 0.38, 15, 31), goal('meetings', 0.33, 6, 8)])
      break
    case 'failNone':
      atReview(s, 11, [goal('away', 0.41, 500, 1440), goal('mail', 0.38, 9, 31), goal('meetings', 0.33, 2, 8)])
      break
    case 'probation':
    case 'probationBrief':
      onAPlan(s, 7, 14 * 60, 29, plan({ stage: 'probation', since: { day: 2, minute: 9 * 60 }, until: 11, goals: [] }))
      if (name === 'probationBrief') toBrief(s)
      break
    case 'bossAway':
      s.clock.day = 1
      s.job.security = 57
      s.job.call = { who: 'boss', finding: { cause: 'away', points: 14, count: 130 } }
      break
    case 'bossMeetings':
      s.player.view = 'room'
      s.player.x = 50
      s.job.security = 44
      s.job.call = { who: 'boss', finding: { cause: 'meetings', points: 9, count: 2 } }
      break
    case 'firedThird':
      onAPlan(s, 24, 9 * 60, 20, plan({ nth: 3, day: 23, findings: [], goals: [] }))
      s.job.call = { who: 'hr', about: 'third' }
      dispatch(s, { type: 'job/endCall' })
      break
    case 'busy':
      break
  }
  s.pending = []
  s.outbox = []
  return s
}
