// Neighbours: the nine doors of the hallway and the three regulars (the roof, the lobby, the bodega; content
// REGULARS). Each one is a single number, friendship, kept for the whole run. See docs/DESIGN.md, "Neighbours".
//
// (user, 2026-11-28) "it's not stated that he has to care about his neighbors at the beginning but eventually he does
// in order to get more Claude accounts because you're limited and the only way is to get other people. He has to
// befriend his neighbors and they'll knock on his door and do stuff. It's basically just kind of a nuisance at the
// beginning unless you're thinking of it in advance. Later on you're like, 'Oh no, I needed to make friends with all
// these people.'"
//
// - Drop-ins: about three times a day somebody knocks on your door with an ask (content/asks.ts). Go to your door and open
//   it (Up), and answer: Sure is an errand somewhere in the building, which raises friendship once done; Not now
//   changes nothing; a knock nobody answers lowers it and leaves a note under your door; so does a Sure not done by
//   bedtime (the steps are in NEIGHBOR_TUNING).
// - Asking for an account, at their door or spot, starts from friendship. At the old favour mark (3 + difficulty) they
//   agree at once; at -2 or lower the door stays shut; in between, one knock is one visit:
//       greeting -> pitching -> favor -> agreed
//                         \-> refused (friendship falls to -3, or out of pitches)
//   The pitches move friendship for good. Walking off mid-visit (neighbors/leave, or walking out of reach) ends it, and
//   any visit that does not end in a yes shuts that door until the next morning, so a visit cannot be re-rolled for a
//   better set of pitches. Walking off on a favour they asked for leaves it owed.
// - Recruited neighbours come back with demands, knocking at your door the same way.
// - Nothing shows the number until the reveal: the first time every account you can open yourself is spent.
// - (user, 2026-12-06) The building feeds people who go out: some errands end in food with the thanks, and a regular who
//   likes you shares food once a day when you walk up to or past their spot. Neither starts a visit or moves the number.
import type { Conversation, DaySummary, DoorNote, Errand, GameState, Knock, KnockWhy, NeighborState, PlanId, SpotId, System, Toast } from '../../types'
import { DAY_START_MIN, SIM_MIN_PER_SEC } from '../../types'
import type { AskDef, DemandDef, ErrandAt, NeighborDef, PitchDef } from '../../../content/types'
import { PEOPLE, REGULARS } from '../../../content/neighbors'
import { ASKS, ERRAND_BUSY, asksOf } from '../../../content/asks'
import { SELF_ACCOUNTS } from '../../../content/plans'
import { pick, rand, randInt, randRange, shuffled } from '../../rng'
import { busyHere, canUse, canUseAt, emit, fmtMoney, toast } from '../../util'
import { ROOM_DOOR, YOUR_DOOR, neighborSpot, spot, whereOf, within } from '../../world'
import { addAccount, planDef, removeAccount } from '../compute'
import { eatGift, spend } from '../economy'

/** Every number the balance pass may tune. Durations are real seconds. */
export const NEIGHBOR_TUNING = {
  // the one number
  friendshipMin: -3,
  friendshipMax: 6,
  agreeBase: 3, // at friendship >= agreeBase + difficulty they open an account at once; a visit that reaches it earns the favour ask
  shutAt: -2, // at or below this their door stays shut (no visit starts)
  refuseAt: -3, // a visit that falls to this ends in a no (as rapport -3 did when every visit started at 0)
  errandDone: 4, // an errand done
  errandBroken: -2, // a Sure not done by bedtime
  askIgnored: -2, // a drop-in's knock nobody answered (world.md says -1; -2 so that the knocks a player ignores are shut doors by the time accounts run short)
  // a visit at their door
  offerSize: 3, // pitches on offer at once
  pitchesPerVisit: 4, // most pitches one visit allows
  shutDays: 1, // mornings a door stays shut after a visit that did not end in a yes
  lostDays: 3, // mornings before a neighbour who pulled their account will talk to you again
  plan: 'pro' as PlanId, // the account a recruited neighbour opens for you (you pay for it)
  // knocks at your door
  knockSec: 30, // a knock rings this long; ignored, a demand loses the account and an ask costs friendship
  dropInsPerDay: 3, // drop-ins a day (times mods.dropInRate), one in each equal stretch of the day (world.md says about two; at two, a player who ignores every knock still has doors nobody has knocked from when its accounts run out, and loses nothing by it)
  dropInQuietSec: 60, // never in the first minute of a day...
  dropInLastSec: 45, // ...nor this close to bedtime
  recruitedTurnsAhead: 1, // who drops in takes turns; someone with an account open for you counts as this many turns ahead
  notesKept: 6, // notes under your door; the oldest goes
  // demands, from those who opened an account for you
  firstDemandSec: 120, // seconds with someone recruited before the first demand
  demandEverySec: 250, // then each recruit demands about once in this long per point of friendship (at least one): a close friend asks rarely
  demandJitter: 0.25, // each gap between demands is up to this share shorter or longer
  demandMoney: 40, // a 'money' answer; the dollar figures in content/neighbors.ts match it
  demandTimeSec: 18, // a 'time' answer keeps you busy this long
  demandFriendshipCost: 2, // a 'friendship' answer costs this much friendship...
  pullAtFriendship: 0, // ...and at or below this the neighbour pulls the account
  // (user, 2026-12-06) The regulars share: once a day each, at this friendship or more, walking up to or past their spot
  // gets you their food (content RegularDef.shares), when it fits under 100.
  sharesAt: 2,
}
const T = NEIGHBOR_TUNING

/**
 * (user, 2026-11-28) "Later on you're like, 'Oh no, I needed to make friends with all these people.'" What the game
 * says once, at the reveal: the first time every account you can open yourself is spent.
 */
export const REVEAL_LINE = 'Every account in your name is spent, but each of your neighbours has one.'

type Stage = Conversation['stage']
type DemandEffect = DemandDef['options'][number]['effect']
type PlacedAt = Exclude<ErrandAt, 'yours' | 'theirs'>

/** Stages of a visit still in progress. The others are over and only wait for you to step away. */
const LIVE_STAGES: readonly Stage[] = ['greeting', 'pitching', 'favor']
/** Which neighbours open the door at all (once their cooldown is over, and if they are not shut against you). */
const OPENS_DOOR: Record<NeighborState['status'], boolean> = { stranger: true, refused: true, lost: true, talking: false, recruited: false }
/** Where news at your door shows: the laptop you sit at, else the room's side, which you see anywhere you stand. */
const sideHere = (s: GameState): Toast['side'] => (s.player.view === 'work' || s.player.view === 'home' ? s.player.view : 'room')
/** The building's errand spots (world.md): the mailboxes, the roof's planters, the washers, the vending machine, the bodega. */
const ERRAND_SPOTS: Record<PlacedAt, SpotId> = {
  mail: 'lobby/mail',
  roof: 'roof/planters',
  laundry: 'laundry/washers',
  vending: 'laundry/vending',
  bodega: 'street/bodega',
}
for (const id of Object.values(ERRAND_SPOTS)) spot(id) // throws at load for a spot the map does not have

// ---------- reads, for other systems, the bot and the UI ----------

export function neighborDef(id: string): NeighborDef {
  const def = PEOPLE.find((n) => n.id === id)
  if (!def) throw new Error(`no neighbour ${id}`)
  return def
}

export function askDef(id: string): AskDef {
  const ask = ASKS.find((a) => a.id === id)
  if (!ask) throw new Error(`no ask ${id}`)
  return ask
}

/** Where someone lives, for "Walter from 2C" and "Gus from the bodega": a hallway door's unit, or a regular's place. */
export function fromWhere(def: NeighborDef): string {
  return neighborSpot(def.id)?.place === 'hallway' ? def.unit : `the ${def.unit.toLowerCase()}`
}

/** How many neighbors have opened an account for you. */
export function recruitedCount(s: GameState): number {
  return s.neighbors.list.filter((n) => n.status === 'recruited').length
}

/** Friendship at which they open an account: at once when you knock, or, reached in a visit, the favour ask. */
export function friendshipToAsk(def: NeighborDef): number {
  return T.agreeBase + def.difficulty
}

export function friendshipOf(s: GameState, neighborId: string): number {
  return stateOf(s, neighborId).friendship
}

/** True when you stand at this neighbour's door or spot with your hands free. */
export function atNeighbor(s: GameState, neighborId: string): boolean {
  const sp = neighborSpot(neighborId)
  return !!sp && canUseAt(s, sp.id)
}

/** True when their friendship is so low that their door stays shut, whatever the day. */
export function shutAgainstYou(s: GameState, neighborId: string): boolean {
  const n = s.neighbors.list.find((x) => x.id === neighborId)
  return !!n && n.friendship <= T.shutAt
}

/**
 * True while a visit at someone's door or spot is under way (greeting, pitching, their favour). Nobody knocks on your
 * door then, and a knock already ringing waits for you: its clock stands still until the visit is over.
 */
export function visiting(s: GameState): boolean {
  const c = s.neighbors.convo
  return c !== null && LIVE_STAGES.includes(c.stage)
}

/** True when this door would open to a knock (ignoring where you are standing). */
export function canKnock(s: GameState, neighborId: string): boolean {
  const n = s.neighbors.list.find((x) => x.id === neighborId)
  if (!n || !OPENS_DOOR[n.status] || n.cooldownDays > 0 || n.friendship <= T.shutAt) return false
  return !visiting(s)
}

/** The pitches you can make right now, in the order they are on offer. */
export function offeredPitches(s: GameState): PitchDef[] {
  const c = s.neighbors.convo
  if (!c) return []
  const def = neighborDef(c.neighborId)
  return c.pitchIds.map((id) => def.pitches.find((p) => p.id === id)!)
}

/** Who is at your door and what they want: a drop-in's ask, or a recruit's demand. */
export type Caller = { neighbor: NeighborDef; knock: Knock } & ({ kind: 'ask'; ask: AskDef } | { kind: 'demand'; demand: DemandDef })

export function caller(s: GameState): Caller | null {
  const k = s.neighbors.knock
  if (!k) return null
  const neighbor = neighborDef(k.neighborId)
  if (k.why.kind === 'ask') return { neighbor, knock: k, kind: 'ask', ask: askDef(k.why.askId) }
  return { neighbor, knock: k, kind: 'demand', demand: neighbor.laterDemands[k.why.demandIdx]! }
}

/** The side of your door you would answer it from: inside from the apartment, else the hallway's. */
export function yourDoorFrom(s: GameState): SpotId {
  return whereOf(s.player).place === 'room' ? ROOM_DOOR : YOUR_DOOR
}

/** True when you stand within reach of your door, from either side, hands busy or not. */
function nearYourDoor(s: GameState): boolean {
  const w = whereOf(s.player)
  return within(w, spot(ROOM_DOOR)) || within(w, spot(YOUR_DOOR))
}

/** True when you stand at your door with your hands free: where a knock is opened and answered. */
export function atYourDoor(s: GameState): boolean {
  return canUseAt(s, ROOM_DOOR) || canUseAt(s, YOUR_DOOR)
}

/** The errand you owe, with its ask. */
export function openErrand(s: GameState): { errand: Errand; ask: AskDef } | null {
  const e = s.neighbors.errand
  return e ? { errand: e, ask: askDef(e.askId) } : null
}

/** True when the errand you owe is done at this spot and you have not started it: Up there does it. */
export function errandHere(s: GameState, id: SpotId): boolean {
  const e = s.neighbors.errand
  return !!e && !e.doing && e.spot === id
}

// ---------- the one number ----------

function stateOf(s: GameState, id: string): NeighborState {
  return s.neighbors.list.find((n) => n.id === id)!
}

const firstName = (def: NeighborDef): string => def.name.split(' ')[0]!

/** Move a neighbour's friendship, kept inside its range. */
function befriend(s: GameState, n: NeighborState, delta: number): void {
  const next = Math.max(T.friendshipMin, Math.min(T.friendshipMax, n.friendship + delta))
  if (next === n.friendship) return
  emit(s, { type: 'friendship', neighborId: n.id, delta: next - n.friendship })
  n.friendship = next
}

/** They say something, out loud, at your door or theirs. */
function say(s: GameState, def: NeighborDef, line: string, tone: Toast['tone'] = 'info'): void {
  toast(s, `${firstName(def)}: ${line}`, tone, sideHere(s))
}

// ---------- a visit at their door ----------

function knock(s: GameState, neighborId: string): void {
  const def = neighborDef(neighborId)
  const n = stateOf(s, neighborId)
  if (!canKnock(s, neighborId)) {
    // A cooldown is silent (the door's tag says when); a door shut against you is a face at the peephole, or a back.
    if (n.friendship <= T.shutAt && OPENS_DOOR[n.status]) toast(s, neighborSpot(neighborId)?.place === 'hallway' ? `${firstName(def)} won't open the door.` : `${firstName(def)} won't look up.`, 'info', 'room')
    return
  }
  n.status = 'talking'
  n.usedPitches = []
  n.favorDone = false
  const c: Conversation = {
    neighborId,
    stage: 'greeting',
    line: pick(s, def.doorKnock),
    pitchIds: shuffled(s, def.pitches).slice(0, T.offerSize).map((p) => p.id),
    pitchesLeft: T.pitchesPerVisit,
  }
  s.neighbors.convo = c
  // You have done them enough: no pitches and no favour.
  if (n.friendship >= friendshipToAsk(def)) agree(s, c)
}

/** Where a visit goes after a pitch lands. The ask wins a tie with running out of pitches. */
function afterPitch(def: NeighborDef, friendship: number, pitchesLeft: number): 'pitching' | 'favor' | 'refused' {
  if (friendship >= friendshipToAsk(def)) return 'favor'
  if (friendship <= T.refuseAt || pitchesLeft <= 0) return 'refused'
  return 'pitching'
}

function makePitch(s: GameState, pitchId: string): void {
  const c = s.neighbors.convo
  if (!c || (c.stage !== 'greeting' && c.stage !== 'pitching') || !c.pitchIds.includes(pitchId)) return
  const def = neighborDef(c.neighborId)
  const n = stateOf(s, c.neighborId)
  const p = def.pitches.find((x) => x.id === pitchId)!
  befriend(s, n, p.friendship)
  n.usedPitches.push(p.id)
  c.pitchesLeft -= 1
  c.line = p.response
  c.pitchIds = c.pitchIds.filter((id) => id !== p.id)

  const next = afterPitch(def, n.friendship, c.pitchesLeft)
  if (next === 'favor') {
    c.stage = 'favor' // c.line keeps their reply; the UI shows def.favor.ask as the task
    c.pitchIds = []
  } else if (next === 'refused') {
    refuse(s, c, n, def)
  } else {
    c.stage = 'pitching'
    const fresh = def.pitches.filter((x) => !c.pitchIds.includes(x.id) && !n.usedPitches.includes(x.id))
    if (fresh.length > 0) c.pitchIds.push(pick(s, fresh).id)
  }
}

function refuse(s: GameState, c: Conversation, n: NeighborState, def: NeighborDef): void {
  c.stage = 'refused'
  c.line = `${c.line}\n${def.refuseLine}` // their reply to the last pitch, then the no
  c.pitchIds = []
  n.status = 'refused'
  n.cooldownDays = T.shutDays
  emit(s, { type: 'neighborRefused', neighborId: n.id })
  toast(s, `${firstName(def)} said no.`, 'bad')
}

function startFavor(s: GameState): void {
  const c = s.neighbors.convo
  if (!c || c.stage !== 'favor') return
  const n = stateOf(s, c.neighborId)
  if (n.favorDone) return
  const { favor } = neighborDef(c.neighborId)
  // Once you are busy with it there is no backing out, so it counts as done from here.
  n.favorDone = true
  s.player.busy = busyHere(s, 'favor', favor.ask, favor.seconds)
}

function agree(s: GameState, c: Conversation): void {
  const def = neighborDef(c.neighborId)
  const n = stateOf(s, c.neighborId)
  const acct = addAccount(s, def.id, `${firstName(def)} (${def.unit})`, T.plan)
  n.status = 'recruited'
  n.accountId = acct.id
  c.stage = 'agreed'
  c.pitchIds = []
  c.line = def.agreeLine // the UI can show def.favor.doneLine above it
  emit(s, { type: 'neighborRecruited', neighborId: def.id })
  toast(s, `${firstName(def)} opened a ${planDef(T.plan).name} account for you.`, 'good')
}

/**
 * Close the conversation. A visit still in progress counts as walking off on them: the door shuts for the day, and a
 * favour they asked for stays owed (friendship drops back under the ask, so the next visit asks it again).
 */
function endVisit(s: GameState, why: 'left' | 'bedtime'): void {
  const c = s.neighbors.convo
  if (!c) return
  s.neighbors.convo = null
  if (!LIVE_STAGES.includes(c.stage)) return
  const def = neighborDef(c.neighborId)
  const n = stateOf(s, c.neighborId)
  n.status = 'stranger'
  n.cooldownDays = T.shutDays
  if (c.stage === 'favor') befriend(s, n, Math.min(0, friendshipToAsk(def) - 1 - n.friendship))
  if (why === 'left') toast(s, `You walked off on ${firstName(def)}. That door stays shut today.`, 'info')
}

function tickVisit(s: GameState): void {
  const c = s.neighbors.convo
  if (!c) return
  const p = s.player
  const sp = neighborSpot(c.neighborId)
  if (!sp || p.view !== sp.place || !within(whereOf(p), sp)) return endVisit(s, 'left')
  if (c.stage === 'favor' && stateOf(s, c.neighborId).favorDone && p.busy === null) agree(s, c)
}

// ---------- knocks at your door ----------

function startKnock(s: GameState, neighborId: string, why: KnockWhy): void {
  const def = neighborDef(neighborId)
  s.neighbors.knock = { neighborId, why, timeLeft: T.knockSec, timeTotal: T.knockSec, open: false }
  emit(s, { type: 'neighborKnock', neighborId, why: why.kind })
  // A drop-in explains nothing: it is someone at the door. A demand says what ignoring it costs.
  if (why.kind === 'ask') toast(s, `Knock knock: ${firstName(def)} from ${fromWhere(def)}.`, 'info', sideHere(s))
  else toast(s, `${firstName(def)} from ${fromWhere(def)} is knocking. ${T.knockSec} s to answer.`, 'bad', sideHere(s))
}

/** Up at your door with someone knocking: open it, and they stand in the doorway and ask. */
function openDoor(s: GameState): void {
  const k = s.neighbors.knock
  if (!k || k.open || !atYourDoor(s)) return
  k.open = true
  emit(s, { type: 'doorOpened', neighborId: k.neighborId })
}

/** Nobody came to the door in time. */
function unanswered(s: GameState, k: Knock): void {
  const nb = s.neighbors
  nb.knock = null
  const def = neighborDef(k.neighborId)
  const n = stateOf(s, k.neighborId)
  if (k.why.kind === 'demand') return pullAccount(s, n, `${firstName(def)} gave up knocking and pulled the account.`)
  befriend(s, n, T.askIgnored)
  const note: DoorNote = { neighborId: n.id, askId: k.why.askId, day: s.clock.day }
  nb.notes = [...nb.notes, note].slice(-T.notesKept)
  emit(s, { type: 'askAnswered', neighborId: n.id, answer: 'ignored' })
  toast(s, `A note under your door: ${askDef(k.why.askId).ignored}`, 'info', 'room')
}

function tickKnock(s: GameState, dt: number): void {
  const k = s.neighbors.knock
  if (!k) return
  // Walk off and the door shuts behind you: they knock on, from where the clock stopped.
  if (k.open && !nearYourDoor(s)) k.open = false
  // They wait while the door is open, and while you are on a visit at someone else's.
  if (k.open || visiting(s)) return
  k.timeLeft -= dt
  if (k.timeLeft <= 0) unanswered(s, k)
}

// ---------- drop-ins ----------

/**
 * Today's drop-ins: dropInsPerDay (times mods.dropInRate; a fraction is a chance of one more), one at a random moment
 * in each equal stretch of the day between the quiet first minute and the last stretch before bedtime.
 */
function planDropIns(s: GameState): void {
  const want = T.dropInsPerDay * s.mods.dropInRate
  const count = Math.floor(want) + (want % 1 > 0 && rand(s) < want % 1 ? 1 : 0)
  const daySec = (s.clock.bedtime - DAY_START_MIN) / SIM_MIN_PER_SEC
  const from = T.dropInQuietSec
  const span = daySec - T.dropInLastSec - from
  const times: number[] = []
  if (span > 0) for (let i = 0; i < count; i++) times.push(from + (span * (i + rand(s))) / count)
  s.neighbors.dropIns = times
}

/**
 * Who drops in now: anyone but the one you are visiting and the one whose errand you owe. They take turns, everyone
 * once before anyone twice, and someone with an account open for you counts as a turn ahead, so they come half as
 * often; among those whose turn it is, the state's dice pick.
 */
function pickDropIn(s: GameState): NeighborState | null {
  const nb = s.neighbors
  const busyWith = new Set([nb.convo?.neighborId, nb.errand?.neighborId])
  const who = nb.list.filter((n) => !busyWith.has(n.id) && asksOf(n.id).length > 0)
  if (who.length === 0) return null
  const turns = (n: NeighborState) => n.asked + (n.status === 'recruited' ? T.recruitedTurnsAhead : 0)
  const next = Math.min(...who.map(turns))
  return pick(s, who.filter((n) => turns(n) === next))
}

function tickDropIns(s: GameState): void {
  const nb = s.neighbors
  const due = nb.dropIns[0]
  // They wait until you could come to the door: hands free, and not on a visit at someone else's.
  if (due === undefined || s.clock.elapsedSec < due || s.player.busy || visiting(s)) return
  const n = pickDropIn(s)
  if (!n) return
  nb.dropIns.shift()
  const asks = asksOf(n.id)
  const ask = asks[n.asked % asks.length]!
  n.asked += 1
  startKnock(s, n.id, { kind: 'ask', askId: ask.id })
}

// ---------- an ask, answered ----------

function answerAsk(s: GameState, k: Knock, ask: AskDef, option: number): void {
  const nb = s.neighbors
  const def = neighborDef(k.neighborId)
  if (option !== 0 && option !== 1) return
  nb.knock = null
  if (option === 1) {
    say(s, def, ask.no)
    emit(s, { type: 'askAnswered', neighborId: def.id, answer: 'notNow' })
    return
  }
  // One errand at a time: a second Sure is refused, in their voice.
  if (nb.errand) {
    say(s, def, ERRAND_BUSY[def.id] ?? ask.no)
    emit(s, { type: 'askAnswered', neighborId: def.id, answer: 'busy' })
    return
  }
  say(s, def, ask.yes)
  emit(s, { type: 'askAnswered', neighborId: def.id, answer: 'sure' })
  nb.errand = { neighborId: def.id, askId: ask.id, spot: errandSpotOf(ask) ?? yourDoorFrom(s), doing: false }
  if (ask.errand.at === 'yours') startErrand(s) // right here, in your doorway
}

/** Where an ask's errand is done: a spot of the building, or their door or spot. Null: right here, in your doorway. */
export function errandSpotOf(ask: AskDef): SpotId | null {
  switch (ask.errand.at) {
    case 'yours':
      return null
    case 'theirs':
      return neighborSpot(ask.who)!.id
    default:
      return ERRAND_SPOTS[ask.errand.at]
  }
}

function startErrand(s: GameState): void {
  const e = s.neighbors.errand
  if (!e || e.doing || !canUseAt(s, e.spot)) return
  const ask = askDef(e.askId)
  // Once you are busy with it there is no backing out, so it counts as done from here.
  e.doing = true
  s.player.busy = busyHere(s, 'favor', ask.errand.do, ask.errand.seconds)
}

function finishErrand(s: GameState): void {
  const e = s.neighbors.errand!
  s.neighbors.errand = null
  const def = neighborDef(e.neighborId)
  const ask = askDef(e.askId)
  befriend(s, stateOf(s, e.neighborId), T.errandDone)
  emit(s, { type: 'errandDone', neighborId: e.neighborId, askId: e.askId })
  // Food with the thanks, eaten there and then; the thanks line says what it was.
  if (ask.fed) feed(s, def.id, ask.fed.hunger)
  say(s, def, ask.thanks, 'good')
}

function feed(s: GameState, neighborId: string, hunger: number): void {
  eatGift(s, hunger)
  emit(s, { type: 'fed', neighborId, hunger })
}

// ---------- the regulars share ----------

/**
 * (user, 2026-12-06) A regular who likes you (friendship at sharesAt) shares their food once a day, the moment you stand
 * within reach of their spot, walking up or walking past, if it fits (hunger plus the food at most 100): eaten there
 * and then, with one line in their voice. It starts no visit, moves no friendship, and before the reveal it is only
 * that line.
 */
function tickShares(s: GameState): void {
  const w = whereOf(s.player)
  const nb = s.neighbors
  for (const r of REGULARS) {
    if (nb.sharedToday.includes(r.id) || stateOf(s, r.id).friendship < T.sharesAt) continue
    const sp = neighborSpot(r.id)
    if (!sp || !within(w, sp) || s.economy.hunger + r.shares.hunger > 100) continue
    nb.sharedToday.push(r.id)
    feed(s, r.id, r.shares.hunger)
    say(s, r, r.shares.line, 'good')
  }
}

function tickErrand(s: GameState): void {
  const e = s.neighbors.errand
  // Hands free again (a favour's busy is the errand's while it lasts): done.
  if (e?.doing && s.player.busy?.kind !== 'favor') finishErrand(s)
}

// ---------- demands ----------

function tickDemands(s: GameState, dt: number): void {
  const nb = s.neighbors
  const recruited = nb.list.filter((n) => n.status === 'recruited')
  if (recruited.length === 0) return
  nb.nextDemandIn = Math.max(0, nb.nextDemandIn - dt)
  // They wait until you could come to the door, and nobody knocks on yours while you are on a visit at theirs (nor
  // the one you are still standing with once it is over).
  const knockers = recruited.filter((n) => n.id !== nb.convo?.neighborId)
  if (nb.nextDemandIn > 0 || s.player.busy || visiting(s) || knockers.length === 0) return

  // Each recruit asks at their own pace, the closer the rarer; together they share one clock. The one at the door is
  // drawn by that pace, and the next gap is one for everyone recruited.
  const n = pickByRate(s, knockers)
  const def = neighborDef(n.id)
  const perSec = recruited.reduce((sum, r) => sum + demandRate(r), 0)
  nb.nextDemandIn = randRange(s, 1 - T.demandJitter, 1 + T.demandJitter) / perSec
  startKnock(s, n.id, { kind: 'demand', demandIdx: randInt(s, 0, def.laterDemands.length - 1) })
}

/** Demands a second from one recruit: once per demandEverySec for each point of friendship, counting at least one. */
export function demandRate(n: NeighborState): number {
  return 1 / (T.demandEverySec * Math.max(1, n.friendship))
}

function pickByRate(s: GameState, from: NeighborState[]): NeighborState {
  let roll = rand(s) * from.reduce((sum, n) => sum + demandRate(n), 0)
  for (const n of from) {
    roll -= demandRate(n)
    if (roll < 0) return n
  }
  return from[from.length - 1]!
}

/** They take their account back, and with it whatever they owed you: a stranger again (friendship 0 at most). */
function pullAccount(s: GameState, n: NeighborState, text: string): void {
  if (n.accountId) removeAccount(s, n.accountId)
  n.status = 'lost'
  n.accountId = null
  n.cooldownDays = T.lostDays
  befriend(s, n, Math.min(0, -n.friendship))
  toast(s, text, 'bad', sideHere(s))
}

/** What each kind of answer costs. Returns false when the answer cannot land (you cannot afford it). */
const DEMAND_EFFECTS: Record<DemandEffect, (s: GameState, n: NeighborState, def: NeighborDef, answer: string) => boolean> = {
  money(s, _n, def, answer) {
    const side = sideHere(s)
    if (!spend(s, T.demandMoney, `${firstName(def)}: ${answer}`)) {
      toast(s, `You can't cover ${fmtMoney(T.demandMoney)} right now.`, 'bad', side)
      return false
    }
    toast(s, `Paid ${firstName(def)} ${fmtMoney(T.demandMoney)}.`, 'info', side)
    return true
  },
  time(s, _n, _def, answer) {
    s.player.busy = busyHere(s, 'favor', answer, T.demandTimeSec)
    return true
  },
  loseAccount(s, n, def) {
    pullAccount(s, n, `${firstName(def)}'s account is gone.`)
    return true
  },
  friendship(s, n, def) {
    befriend(s, n, -T.demandFriendshipCost)
    if (n.friendship <= T.pullAtFriendship) pullAccount(s, n, `${firstName(def)} has had enough and pulled the account.`)
    else toast(s, `${firstName(def)} will remember that.`, 'info', sideHere(s))
    return true
  },
}

/** An answer in your open doorway: to an ask, Sure (0) or Not now (1); to a demand, one of its options. */
function answer(s: GameState, option: number): void {
  const k = s.neighbors.knock
  if (!k?.open || !atYourDoor(s) || !Number.isInteger(option)) return
  if (k.why.kind === 'ask') return answerAsk(s, k, askDef(k.why.askId), option)
  const def = neighborDef(k.neighborId)
  const reply = def.laterDemands[k.why.demandIdx]!.options[option]
  if (!reply) return
  s.neighbors.knock = null
  if (!DEMAND_EFFECTS[reply.effect](s, stateOf(s, k.neighborId), def, reply.text)) s.neighbors.knock = k
}

// ---------- the reveal ----------

/**
 * True when you hold every account you could ever open yourself (all of content SELF_ACCOUNTS: research raises the
 * limit to them, never past) and all of them are spent for the day. Past those, the only accounts are other people's.
 */
export function ownAccountsSpent(s: GameState): boolean {
  const mine = s.compute.accounts.filter((a) => a.owner === 'self')
  return mine.length >= SELF_ACCOUNTS.length && mine.every((a) => a.used >= a.cap)
}

function reveal(s: GameState): void {
  if (s.neighbors.revealed || !ownAccountsSpent(s)) return
  s.neighbors.revealed = true
  emit(s, { type: 'friendsRevealed' })
  toast(s, REVEAL_LINE, 'hype', sideHere(s))
}

// ---------- the system ----------

/** True when there is a visit and you stand at its door or spot with your hands free. */
function talkingHere(s: GameState): boolean {
  const c = s.neighbors.convo
  return !!c && atNeighbor(s, c.neighborId)
}

export const neighborsSystem: System = {
  id: 'neighbors',
  init(s) {
    s.neighbors = {
      list: PEOPLE.map((n) => ({ id: n.id, friendship: 0, status: 'stranger', favorDone: false, usedPitches: [], cooldownDays: 0, accountId: null, asked: 0 })),
      convo: null,
      knock: null,
      nextDemandIn: T.firstDemandSec,
      dropIns: [],
      errand: null,
      notes: [],
      revealed: false,
      sharedToday: [],
    }
  },
  onDayStart(s) {
    for (const n of s.neighbors.list) n.cooldownDays = Math.max(0, n.cooldownDays - 1)
    s.neighbors.notes = []
    s.neighbors.sharedToday = []
  },
  onEvent(s, ev) {
    if (ev.type === 'dayStart') planDropIns(s) // once the day is on, with tonight's bedtime known
    else if (ev.type === 'usageLimit') reveal(s)
  },
  tick(s, dt) {
    tickVisit(s)
    tickErrand(s)
    tickShares(s)
    // One knock at a time: the next waits for the door to be free (a demand's clock waits too).
    if (s.neighbors.knock) return tickKnock(s, dt)
    tickDropIns(s)
    if (!s.neighbors.knock) tickDemands(s, dt)
  },
  handle(s, a) {
    switch (a.type) {
      case 'neighbors/knock':
        // At the wrong door it does nothing: it walks you nowhere.
        if (atNeighbor(s, a.neighborId)) knock(s, a.neighborId)
        return true
      case 'neighbors/pitch':
        if (talkingHere(s)) makePitch(s, a.pitchId)
        return true
      case 'neighbors/favor':
        if (talkingHere(s)) startFavor(s)
        return true
      case 'neighbors/leave':
        if (talkingHere(s)) endVisit(s, 'left')
        return true
      case 'neighbors/openDoor':
        openDoor(s)
        return true
      case 'neighbors/answer':
        if (canUse(s, s.player.view)) answer(s, a.option)
        return true
      case 'neighbors/errand':
        startErrand(s)
        return true
      default:
        return false
    }
  },
  onDayEnd(s: GameState, _summary: DaySummary) {
    const nb = s.neighbors
    const c = nb.convo
    // A favor that ran into bedtime still counts: you were already doing it. So does an errand.
    if (c?.stage === 'favor' && stateOf(s, c.neighborId).favorDone) agree(s, c)
    endVisit(s, 'bedtime')
    const e = nb.errand
    if (e?.doing) finishErrand(s)
    else if (e) {
      nb.errand = null
      befriend(s, stateOf(s, e.neighborId), T.errandBroken) // agreed, and not done by bedtime
    }
    nb.knock = null // they go to bed too
    nb.dropIns = []
  },
}
