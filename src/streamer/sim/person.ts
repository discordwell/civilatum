// A scripted player with one pair of hands: a person (sim/bot.ts's `person` and `personMic` profiles). The other
// profiles are sketches whose hands click the machine while they type a prompt; this one does one thing at a time,
// each at a person's speed, and its numbers come from the hand-played season (play3-season, seed 270575650, played
// by hands.mjs through the real keys: notes/play3-season.md). A measuring instrument, not a rule: nothing here is read
// by the game, and the actions it sends are the ones the keys and the mouse send (ui/keys.ts).
//
// The hands run tasks, one at a time. A task is a list of steps, each a few actions and the seconds the hands spend on
// them; the hands are next free when the last step's seconds are up (`free`, kept exact across the 0.1-s ticks). The
// keys go to the focused window, so a step whose window does not have the keys is preceded by the key that moves
// them there, which costs PERSON.switchSec. The microphone and the camera are not hands: they run beside the task
// (mouth and face below), at a share that falls while the hands do something that takes thought.
import { MAIL_BY_ID } from '../content/mail'
import { chance, randRange } from './rng'
import type { Dice } from './rng'
import type { Bot } from './bot'
import { CHAT } from './systems/chat/tuning'
import { chipFor, crankPays, startedPlaytest, wantsPlaytest } from './systems/agents/bot'
import type { CodeStyle } from './systems/agents/bot'
import { harnessOf, showingTurn, ticketFor } from './systems/agents/jobs'
import { RAW } from './systems/agents/cards'
import { AGENTS } from './systems/agents/tuning'
import type { Terminal } from './systems/agents/types'
import { publishable } from './systems/build'
import { onCall, openLine } from './systems/guests'
import { pick } from './systems/inbox/bot'
import { GACHA, betsOpen } from './systems/gacha'
import { criticalFans } from './systems/money'
import { INBOX, replyOf, timeLeft, waiting } from './systems/inbox'
import type { Mail } from './systems/inbox/types'
import { deadwatchHands, playDeadwatch } from './systems/deadwatch/play'
import { handsOnGame, handsPlaying } from './systems/senses'
import type { Expr } from './systems/senses/types'
import { savingFor } from './systems/upgrades/bot'
import type { PaneId } from './systems/desk/types'
import type { Action, GameState } from './types'
import { TICK_SEC } from './types'

/**
 * Every number a person's hands and mouth take, in one place. Where a number is the hand's, it is play3-season's
 * hands.mjs (the script that pressed the real keys for that season) or its notes; where it is a person's, it says why.
 */
export const PERSON = {
  /**
   * Letters of a prompt a second, typed one by one (Mash: AGENTS.mashChars, one letter a key). The hand typed the
   * suggested line, about 46 letters (the short form's suggestions: 45.8 first, 46.2 more, 49.6 finish, measured over
   * the content), in about 12 s with a look at the page between keys (play3-season.md). 5 a second, with
   * `readPromptSec` and the two window switches, is 12 s for that line: an ordinary typist's 60 words a minute.
   */
  promptKeysPerSec: 5,
  /** The look at the suggested line before the first key (the hand read the page before typing, hands.mjs). */
  readPromptSec: 1.5,
  /**
   * Mashed keys a second in the Say box and in a mail's reply (3 characters a key in both: ui/say.ts MASH_CHARS,
   * INBOX.mashChars). hands.mjs pressed one every 45 ms, a script's pace; 10 a second is a quick person mashing with
   * two hands, and never faster.
   */
  mashKeysPerSec: 10,
  /** Characters a mashed key writes in the Say box (ui/say.ts MASH_CHARS; a mail's reply: INBOX.mashChars, also 3). */
  sayCharsPerPress: 3,
  /** Presses for a Say line: the lines are 43 characters on average (content's SAY_LINES, measured), 3 a press. */
  sayPresses: 15,
  /** Presses for a shout-out: "yo {name}, welcome in brother" and its like, about 35 characters. */
  shoutPresses: 12,
  /**
   * A shout-out is a Say line on air (12 presses, 36 characters: about 4.5 s at SENSES.airCharsPerSec), so the next
   * Say line comes no sooner than this after it. A person's breath between two lines, not a number of the hand's.
   */
  sayAfterShoutSec: 3,
  /**
   * Moving the keys to another window (Alt+1..9) and finding your place there: hands.mjs waited 300 ms after each
   * switch before the next key, and a person's eyes need the moment too.
   */
  switchSec: 0.5,
  /** One key: a spin, a reply key, Enter, T, = or -. A person's quick press and release. */
  pressSec: 0.15,
  /** The mouse to a button and a click: hands.mjs moved 220 ms, waited 60 and clicked over 200. */
  clickSec: 0.5,
  /** From a thing on screen to the person seeing it: hands.mjs reacted to a moment 0.65 s after it showed. */
  noticeSec: 0.65,
  /**
   * Reading an ask in chat before clicking a reply: hands.mjs read for 2 to 4 s, its hands going on meanwhile (an ask
   * was due 2 to 4 s after it was seen, and the loop kept spinning until then). So are a guest's line and email
   * (`lineReadSec`) and a rainbow name (`nameReadSec`: hands.mjs pressed Alt+S 1.8 s after the name showed, the notice
   * and this). The eyes read; the hands are not held.
   */
  askReadSec: [2, 4] as const,
  nameReadSec: 1.15,
  /**
   * What it took in and has not acted on for this long, it lets go: longer than an ask stays up (CHAT.askSec, 15 s) or
   * a rainbow name (CHAT.rainbowSec, 20 s), so what goes has already left the screen.
   */
  letGoSec: 30,
  /** Asks, guests' lines and permission prompts answered right: hands.mjs chose the right reply 85% of the time. */
  right: 0.85,
  /** Reading a permission prompt's command before the key: hands.mjs waited 1.5 s. */
  allowReadSec: 1.5,
  /** A guest's line or their email read before the answer: hands.mjs pressed Alt+Y 1.5 s after the email showed. */
  lineReadSec: 1.5,
  /** Reading a mail before its choice: hands.mjs took about 3 to 4 s a mail with the reply typed (play3-season.md). */
  mailReadSec: 2.5,
  /** Gaps the hands keep at home on Gacha Gamblor, as hands.mjs: Space every 0.6 to 0.7 s, X every 5 to 6 s. */
  spinGapSec: [0.6, 0.7] as const,
  tenGapSec: [5, 6] as const,
  /**
   * T on a game while the last line runs out (this little of its air left: bot.ts mouth()'s 0.3 s): hands.mjs pressed
   * it every 1.5 to 2.5 s.
   */
  calloutGapSec: [1.5, 2.5] as const,
  calloutLeadSec: 0.3,
  /** A Say line every 7 to 9 s (hands.mjs: Alt+1, the line, Enter, back to the game). */
  sayGapSec: [7, 9] as const,
  /** = every 5 s to hold the grin (SENSES.emoteSec is 10), and a swing: - every 15 s and = 2.5 s after (hands.mjs). */
  grinGapSec: 5,
  swingGapSec: 15,
  swingBackSec: 2.5,
  /**
   * The prompt cadence. The gap is hands.mjs's: a prompt waits 3 to 7 s from the moment the hands took up the last one
   * (hands.mjs sets `last.prompt = now` at the top of its loop's pass, before the terminal's key and the letters; a steer
   * leaves it alone), and for chat's interest at 30 or more. The hand's plans (play3-season/commands.log) set that gap to
   * 3, 4, 5, 6 or 7 s with interest 25 to 35 on its Gacha days from day 3 (10 to 12 s and 40 on days 1 and 2, as it
   * learned; 0 to 1.5 s and 0 on a guest's call, which `codeOnCall` gives). A prompt takes the hands 9 to 12 s, so the
   * gap never holds them: with no Say line due they go from one idle terminal straight to the next.
   * The order is the person's, not hands.mjs's: a due Say line (`sayGapSec`) goes before a prompt, where hands.mjs
   * checked a prompt first (step 8 of its loop; the Say line is step 9). With hands.mjs's order the person on the hand's
   * own build and seed (471535b, 270575650) streams worse than the hand did: $17.3k a day against its $22.1k, a job
   * waiting for money on 6 days against its 1, $41k left against its $98k. With the line first: $23.6k, 1 day, $96k
   * (notes/fix-person-w3m-r2.md).
   */
  promptGapSec: [3, 7] as const,
  promptMinInterest: 30,
  /**
   * A start the terminal refused (money short, or a prompt it would not take) waits this long before the hands try
   * that terminal again: agents/bot.ts codeActions's 3 s.
   */
  refusedRestSec: 3,
  /**
   * A playtest waits for chat's interest at 50 or more, and for the first `mailOpenSec` of a stream: a drive takes the
   * hands for a minute and a half and costs 20 to 50 interest (the hand's), so a person starts one on a warm stream, not
   * a cold open. Without it the person drove its first minute away on a new build and the stream died (seed 4201,
   * three terminals from day 2: day 4 dead at 97 s, interest 14).
   */
  playMinInterest: 50,
  /** Seconds after a playtest before the next: agents/bot.ts's default (CodeStyle.playGap: a breath, a look at chat). */
  playGapSec: 20,
  /** Seconds between looks at what is on stream: broke goes to Deadwatch, a guest's call puts the code up (bot.ts's 5). */
  lookSec: 5,
  /** Home is up when it fills more than this share of the frame (audience.share; a game shown whole fills all of it). */
  homeUpShare: 0.9,
  /**
   * Mail is answered in a sitting, not one at a time: when this many wait, when one is due within `mailSoonSec`, or at
   * go-live (the hand answered most of its mail as the stream opened; the guest's email it took at once, with Alt+Y).
   */
  mailBatch: 3,
  mailSoonSec: 90,
  mailOpenSec: 30,
  /**
   * Interest under which somebody reading (a mail, or the screen) looks up and goes back to the stream: the needle is in
   * the red and the line under it says chat is nearly gone. Regression (build-money-w3t): a slow reader answered its
   * go-live mail for half a minute while chat went to 0, and the stream died with the inbox open.
   */
  nearlyGone: 15,
  /** The drive: the Roblox window tells the sim the hands play about twice a second (stream/played), the hands' beat. */
  drivePulseSec: 0.5,
  /**
   * The microphone's share of the time it talks: most of the time while the hands spin, shoot, drive or click (a
   * streamer narrates play: the keys profile's 0.85), and a third of that share's time while the hands do something that
   * takes thought, typing a prompt or a mail or reading a permission prompt. (user, 2026-12-14) "I'm mostly expecting
   * people to swap back and forth because humans are not made for two streams of verbal processing at the same time":
   * mostly quiet while typing, a few words now and then.
   */
  talkFree: 0.85,
  talkThought: 0.3,
  /** The microphone's level for a yell, for talk and between words: bot.ts mouth()'s. */
  voiceLevel: { yell: 0.95, talk: 0.6, quiet: 0.05 },
  /** The camera: the resting grin holds while the hands play, and a third of the time while they think (a typing face). */
  faceThought: 0.3,
  /**
   * The camera's reactions, as bot.ts face(): a moment's face held 1.5 s; when the face already smiles at a good one
   * and the microphone is on, a 0.3-s yell instead; a swing's frown held 1.2 s, the swings `swingGapSec` times 0.8 to
   * 1.2 apart.
   */
  reactFaceSec: 1.5,
  yellSec: 0.3,
  swingFaceSec: 1.2,
  swingJitter: [0.8, 1.2] as const,
  /** The burst a person talks in before a breath: bot.ts's 3 to 7 s. */
  burstSec: [3, 7] as const,
  /** Talk this long after selecting an ask or pointing at a name (CHAT.answerTalkSec, CHAT.shoutTalkSec), plus a breath. */
  talkAfterClickSec: 0.3,
  /**
   * What a person keeps in hand after a purchase on the bench (SHOPS.person, SHOPS.personBest): this many seconds of the
   * last stream's income, 1/18 of it (CLOCK.liveSec 360), the sketch profiles' choice (SHOPS best, expert, keys,
   * careful). Not a number of the hand's: it kept $15.5k to $20.0k after its purchases (play3-season.md, days 2, 4 and
   * 8) and bought on the days it chose; the person buys down its list as soon as the price and these seconds are there.
   */
  shopKeepSec: 20,
} as const

/** A person's speeds and habits: PERSON's numbers, or another person's where they differ (sim/beginner.ts). */
export type Speeds = {
  [K in keyof typeof PERSON]: (typeof PERSON)[K] extends number
    ? number
    : (typeof PERSON)[K] extends readonly number[]
      ? readonly [number, number]
      : (typeof PERSON)[K]
}

/** What a person gets wrong today, or has not found out yet (sim/beginner.ts). */
export interface Slips {
  /** Stretches the hands do nothing while they work something out: [from, seconds, the game taken off the stream]. */
  lost: readonly (readonly [number, number, boolean])[]
  /** It holds X on Gacha Gamblor for this stretch, whatever the money says: [from, seconds]. */
  binge: readonly [number, number] | null
  /** It never opens its mail, a guest's included. */
  noMail: boolean
  /** On the bench it leaves the cards of harness 1 in the wrong sleeves. */
  wrongSleeve: boolean
  /** It has not found = and -, T, X (ten balls) or the shout-out yet. */
  noFace: boolean
  noCallout: boolean
  noTens: boolean
  noShout: boolean
}

/** What a profile's person does that is a choice, not a speed: its terminals by day, and its guests' days. */
export interface PersonPlan {
  /** Pairs of hands: one. The test gives it two, to show that its check finds the second. */
  pairs: number
  /** Terminals it keeps open from each day on: [day, count], in order. A follower's are the bench's (`follows`). */
  terminals: readonly (readonly [number, number])[]
  /** On a guest's call it puts the code on stream filling the frame and types prompts back to back, as the hand did. */
  codeOnCall: boolean
  /**
   * It does what the bench tells it (bot.ts Adviser): on a morning, with this chance, it takes the lever the bench names,
   * and the next, while the money carries them. It buys nothing else and sets nothing else up: day 1's desk stands until
   * a lever changes it. Without it, the plan's terminals and the profile's shop list.
   */
  follows?: (day: number) => number
  /** Its own speeds on a day, where they differ from PERSON's. */
  speeds?: (day: number) => Partial<Speeds>
  /** What it gets wrong on a day. */
  slips?: (day: number, dice: Dice) => Slips
}

/** The hand's plan: one terminal on day 1, three from day 2, four from day 9 (play3-season's benches). */
export const PERSON_PLAN: PersonPlan = { pairs: 1, terminals: [[1, 1], [2, 3], [9, 4]], codeOnCall: true }

/**
 * Its hands on the code: the whole suggested line in Mash, the short form, in Regular (the hand turned fast mode off
 * live on day 2 and hit a money wall with it on day 6; Regular is the ordinary play), the best chip for the ticket
 * (COOK IT's preset fills the Planner and the Tester it buys, the hand's harness), steers and permission prompts at its
 * own speed, each new build played and stamped, and publish. `terminals` is day 2's; `PersonPlan.terminals` sets them.
 */
export const PERSON_CODE: CodeStyle = {
  ...{ terminals: 3, chars: AGENTS.fullChars, form: 'short', mode: 'mash', cps: PERSON.promptKeysPerSec, share: 1 },
  ...{ seeTurn: 1, permSec: PERSON.allowReadSec, permRight: PERSON.right, spells: 'best', fast: false },
  ...{ playtest: true, publish: true },
}

type Kind =
  | 'steer' | 'invite' | 'line' | 'react' | 'allow' | 'shout' | 'ask' | 'publish' | 'playtest' | 'mail' | 'ad'
  | 'place' | 'say' | 'prompt' | 'press' | 'lost'

/** What a step needs still to be so, or the task (or the mail's part of it) is dropped. */
type Guard =
  | { k: 'idle'; term: number }
  | { k: 'turn'; term: number; key: string }
  | { k: 'perm'; term: number; key: string }
  | { k: 'ask'; id: number }
  | { k: 'rainbow'; id: number }
  | { k: 'line'; id: number }
  | { k: 'invite'; id: number }
  | { k: 'moment'; id: number }
  | { k: 'mail'; id: number }
  | { k: 'calm'; over: number }

interface Step {
  sec: number // the hands' seconds on it
  acts: Action[]
  pane?: PaneId // the window that must have the keys
  guard?: Guard
}

interface Task {
  kind: Kind
  steps: Step[]
  thought: boolean // takes the verbal mind: the microphone and camera fall to their thought shares
  eyes: boolean // takes the eyes: nothing new on screen is seen until it ends
  term?: number // the terminal it types in
  drive?: { waited: number } // a playtest: driven by the hands to its end once Play is pressed
}

interface Hands {
  free: number // clock sec these hands are next free
  task: Task | null
}

/** Something seen, and when the person will have taken it in. */
interface Seen {
  key: string
  at: number
}

export interface PersonState {
  speed: Speeds // today's: PERSON's, or its plan's
  slips: Slips | null // today's
  /** What the lever its bench named last needs in hand, when the money did not carry it: what a follower saves for. */
  saving: number | null
  /**
   * It read the bench's way back this morning ("The way back: Deadwatch is free", under the critical audience) and keeps
   * Deadwatch on stream till the channel is over it. Regression (fix-money-w3t-r1): since fans come back in full only for
   * Deadwatch, a floored person who put its first $100 into Gacha Gamblor took 5.4 days to climb where it took 3.
   */
  climbs: boolean
  hands: Hands[]
  seen: string[] // what it has looked at: moments, asks, names, turns, prompts, emails, lines
  due: Seen[]
  home: 'gacha' | 'deadwatch' | 'code'
  nextLook: number
  lastPrompt: number // clock sec the hands took up its last prompt
  promptGap: number
  nextSpin: number
  nextTen: number
  nextCall: number
  nextSay: number
  nextGrin: number
  nextSwing: number
  swingBack: number // keys: the = that ends a swing, due then
  steps: number // hand steps taken this tick (Deadwatch's aim pauses for them)
  // The microphone and camera.
  speaking: boolean
  voiceUntil: number
  talkUntil: number // it must talk until then: an ask it selected, a name it pointed at
  yellUntil: number
  face: Expr | null
  faceUntil: number
  thinkFace: boolean // during this thought, the grin holds
}

export function makePerson(plan: PersonPlan): PersonState {
  return {
    speed: PERSON,
    slips: null,
    saving: null,
    climbs: false,
    hands: Array.from({ length: plan.pairs }, () => ({ free: 0, task: null })),
    seen: [],
    due: [],
    home: 'gacha',
    nextLook: 0,
    lastPrompt: -1e9,
    promptGap: 0,
    nextSpin: 0,
    nextTen: 0,
    nextCall: 0,
    nextSay: 0,
    nextGrin: 0,
    nextSwing: 0,
    swingBack: 0,
    steps: 0,
    speaking: false,
    voiceUntil: 0,
    talkUntil: 0,
    yellUntil: 0,
    face: null,
    faceUntil: 0,
    thinkFace: true,
  }
}

/**
 * A new stream: the clock starts again at 0, the hands start empty, and what it saw yesterday is gone. Its speeds are
 * the day's; its slips, what it saves for and whether it climbs stand as the bench left them (bot.ts playDay).
 */
export function resetPerson(p: PersonState, plan: PersonPlan, day: number): void {
  const { slips, saving, climbs } = p
  Object.assign(p, makePerson(plan), { speed: { ...PERSON, ...plan.speeds?.(day) }, slips, saving, climbs })
}

/**
 * Fast mode for the day, set on the bench (live it is a click the hands would have to find time for): on when the
 * money in hand carries yesterday's tokens at fast mode's price, off when it does not. Only a style that wants it.
 */
export function personBench(s: GameState, style: CodeStyle): Action[] {
  if (!style.fast) return []
  const on = carriesFast(s)
  return on === s.agents.fast ? [] : [{ type: 'agents/fast', on }]
}

/** personBench's bar: the money in hand carries yesterday's tokens at fast mode's price. Day 1 has no yesterday. */
function carriesFast(s: GameState): boolean {
  const y = s.money.yesterday
  return y !== null && s.money.balance + s.money.credit >= AGENTS.fastCost * (y.spent.tokens + y.creditUsed)
}

/**
 * What money holds back, written where codeActions writes it for the sketch profiles (agents/bot.ts moneyHolds reads
 * it, and the season script's money short with it). Fast mode the bench left off because the money in hand did not
 * carry it, while that is still so: once the day's money clears the bar it is not money that keeps it in Regular. And
 * a terminal kept off its biggest swarm for want of money (promptTask), until the money carries the swarm. And, for a
 * player who follows the bench, the lever the bench named and the money did not carry, until it does. Regression
 * (verify-personfix-w3o-r1): the person wrote neither, so personBest's money short was only its money stopped, though
 * its bench kept it out of fast mode for want of money on every building day of seeds 4601-4608.
 */
function noteMoney(s: GameState, bot: Bot, code: CodeStyle): void {
  const c = bot.coder
  const saving = bot.person!.saving
  c.heldLever = saving !== null && s.money.balance + s.money.credit < saving
  c.heldFast = code.fast && !s.agents.fast && s.money.yesterday !== null && !carriesFast(s)
  if (code.big && crankPays(s, code, 0)) c.lean = {}
}

/** The terminals it keeps open on `day`. */
export function terminalsOn(plan: PersonPlan, day: number): number {
  return plan.terminals.reduce((n, [d, k]) => (day >= d ? k : n), 1)
}

const isGamePane = (p: PaneId): boolean => p === 'gacha' || p === 'deadwatch' || p === 'roblox'
const termPane = (id: number): PaneId => `term:${id}` as PaneId

/** The key that moves the keys to `pane`: a game's key shows it too (Alt+2, 3, 8), the others only focus. */
const switchTo = (pane: PaneId): Action => (isGamePane(pane) ? { type: 'desk/show', pane } : { type: 'desk/focus', pane })

const homePane = (p: PersonState): PaneId | null => (p.home === 'gacha' ? 'gacha' : p.home === 'deadwatch' ? 'deadwatch' : null)

const termOf = (s: GameState, id: number): Terminal | undefined => s.agents.terminals.find((t) => t.id === id)

function turnKey(t: Terminal): string | null {
  const turn = showingTurn(t.job)
  return turn && t.prompt.kind === 'steer' ? `t:${t.job!.id}:${turn.agent}:${turn.id}` : null
}

function permKey(t: Terminal): string | null {
  const ask = t.job?.pass?.ask
  return ask && ask.state === 'asking' && !t.job!.auto ? `p:${t.job!.id}:${ask.at}:${ask.command}` : null
}

const inviteOf = (s: GameState): Mail | null =>
  s.inbox.mail.find((m) => m.kind === 'invite' && (m.state === 'unread' || m.state === 'read')) ?? null

const pendingMail = (s: GameState, id: number): Mail | null =>
  waiting(s).find((m) => m.id === id) ?? null

/** Whether what a step needs is still so. */
function holds(s: GameState, g: Guard): boolean {
  switch (g.k) {
    case 'idle': {
      const t = termOf(s, g.term)
      return !!t && !t.job && !t.auto
    }
    case 'turn': {
      const t = termOf(s, g.term)
      return !!t && turnKey(t) === g.key
    }
    case 'perm': {
      const t = termOf(s, g.term)
      return !!t && permKey(t) === g.key
    }
    case 'ask':
      return s.chat.asks.some((a) => a.id === g.id)
    case 'rainbow':
      return s.chat.rainbow?.id === g.id
    case 'line':
      return openLine(s)?.id === g.id
    case 'invite':
      return inviteOf(s)?.id === g.id
    case 'moment':
      return s.audience.moments.some((m) => m.id === g.id && m.until > s.clock.sec)
    case 'mail':
      return pendingMail(s, g.id) !== null
    case 'calm':
      return s.audience.interest >= g.over
  }
}

const sameGuard = (a: Guard | undefined, b: Guard | undefined): boolean =>
  a !== undefined && b !== undefined && JSON.stringify(a) === JSON.stringify(b)

// ---------- seeing ----------

/** What is on screen to be seen now, by key. */
function onScreen(s: GameState, bot: Bot): string[] {
  const out: string[] = []
  for (const m of s.audience.moments) if (m.until > s.clock.sec) out.push(`m:${m.id}`)
  for (const a of s.chat.asks) out.push(`a:${a.id}`)
  if (s.chat.rainbow) out.push(`r:${s.chat.rainbow.id}`)
  if (bot.profile.code) {
    for (const t of s.agents.terminals) {
      const turn = turnKey(t)
      if (turn) out.push(turn)
      const perm = permKey(t)
      if (perm) out.push(perm)
    }
  }
  const inv = inviteOf(s)
  if (inv) out.push(`i:${inv.id}`)
  const line = openLine(s)
  if (line) out.push(`l:${line.id}`)
  return out
}

/**
 * The person sees what is new, PERSON.noticeSec after it shows, unless its eyes are on a task (a prompt, a steer, a
 * permission prompt, a mail): then what is still there is seen once they are free.
 */
function look(s: GameState, bot: Bot, p: PersonState): void {
  const now = s.clock.sec
  if (p.hands.some((h) => h.task?.eyes)) return
  for (const key of onScreen(s, bot)) {
    if (p.seen.includes(key)) continue
    p.seen.push(key)
    p.due.push({ key, at: now + p.speed.noticeSec + readSec(bot, p, key) })
  }
  if (p.seen.length > 200) p.seen.splice(0, p.seen.length - 200)
}

/** How long it reads a thing once seen, before it acts on it (its hands go on meanwhile). */
function readSec(bot: Bot, p: PersonState, key: string): number {
  if (key.startsWith('a:')) return randRange(bot.dice, p.speed.askReadSec[0], p.speed.askReadSec[1])
  if (key.startsWith('l:') || key.startsWith('i:')) return p.speed.lineReadSec
  if (key.startsWith('r:')) return p.speed.nameReadSec
  return 0
}

/** The things it has taken in by now, of a kind, oldest first. */
const ready = (p: PersonState, now: number, prefix: string): Seen[] =>
  p.due.filter((d) => d.at <= now && d.key.startsWith(prefix))

const drop = (p: PersonState, key: string): void => {
  p.due = p.due.filter((d) => d.key !== key)
}

// ---------- choosing ----------

const taken = (p: PersonState, key: string): boolean =>
  p.hands.some((h) => h.task?.steps.some((st) => st.guard && guardKey(st.guard) === key))

function guardKey(g: Guard): string {
  switch (g.k) {
    case 'turn':
    case 'perm':
      return g.key
    case 'ask':
      return `a:${g.id}`
    case 'rainbow':
      return `r:${g.id}`
    case 'line':
      return `l:${g.id}`
    case 'invite':
      return `i:${g.id}`
    case 'moment':
      return `m:${g.id}`
    case 'idle':
      return `idle:${g.term}`
    case 'mail':
      return `mail:${g.id}`
    case 'calm':
      return 'calm'
  }
}

const keysPlayer = (bot: Bot): boolean => bot.profile.mic === 'off'

/** The next task for free hands, most pressing first; null when nothing wants them. */
function choose(s: GameState, bot: Bot, p: PersonState, plan: PersonPlan): Task | null {
  const now = s.clock.sec
  const prof = bot.profile
  const code = prof.code
  const slips = p.slips

  // Working something out: the hands do nothing, and nothing new on screen is taken in.
  // Chat nearly gone is what breaks it off: the line under the needle says so in red, and what to press.
  const lost = slips?.lost.find(([at, sec]) => now >= at && now < at + sec)
  if (slips && lost && s.audience.interest < p.speed.nearlyGone) p.slips = { ...slips, lost: slips.lost.filter((x) => x !== lost) }
  else if (lost) {
    const off = lost[2] ? homePane(p) : null
    const acts: Action[] = off && s.audience.share[off === 'gacha' ? 'gacha' : 'deadwatch'] > 0 ? [{ type: 'desk/air', pane: off, zone: 'off' }] : []
    const steps: Step[] = Array.from({ length: Math.max(1, Math.ceil(lost[0] + lost[1] - now)) }, () => ({ sec: 1, acts: [], guard: { k: 'calm', over: p.speed.nearlyGone } }))
    steps[0]!.acts = acts
    return { kind: 'lost', steps, thought: true, eyes: true }
  }
  // A night at the machine: X again and again, for as long as the money pays ten balls.
  const binge = slips?.binge
  if (binge && now >= binge[0] && now < binge[0] + binge[1] && s.money.balance >= 10 * s.gacha.bet)
    return { kind: 'press', steps: [{ sec: 2 * p.speed.pressSec, acts: [{ type: 'gacha/spin', count: 10 }], pane: 'gacha' }], thought: false, eyes: false }

  // A wrong turn it saw: the steer, at once (AGENTS.steerSec to catch it).
  for (const d of ready(p, now, 't:')) {
    drop(p, d.key)
    const t = s.agents.terminals.find((x) => turnKey(x) === d.key)
    if (!t) continue
    const g: Guard = { k: 'turn', term: t.id, key: d.key }
    const n = Math.max(0, t.prompt.text.length - t.prompt.at)
    return typing(p, 'steer', t.id, n, g, false)
  }
  // The guest's email: Alt+Y from wherever the keys are, once read.
  for (const d of ready(p, now, 'i:')) {
    drop(p, d.key)
    const m = inviteOf(s)
    if (!m || `i:${m.id}` !== d.key || !prof.mail || prof.mail === 'decline' || slips?.noMail) continue
    const choice = MAIL_BY_ID[m.def]!.choices.findIndex((c) => c.verb === 'accept')
    if (choice < 0) continue
    const acts: Action[] = [{ type: 'inbox/open', id: m.id }, { type: 'inbox/choose', id: m.id, choice }]
    return { kind: 'invite', steps: [{ sec: p.speed.pressSec, acts, guard: { k: 'invite', id: m.id } }], thought: false, eyes: false }
  }
  // The guest's line: T while a game has the keys (it answers them), else the right reply clicked, mostly.
  for (const d of ready(p, now, 'l:')) {
    drop(p, d.key)
    const line = openLine(s)
    if (!line || `l:${line.id}` !== d.key || prof.mail !== 'answer') continue
    const g: Guard = { k: 'line', id: line.id }
    const game = handsOnGame(s)
    if (game) return { kind: 'line', steps: [{ sec: p.speed.pressSec, acts: [{ type: 'stream/callout' }], pane: game, guard: g }], thought: false, eyes: false }
    const wrong = line.def.ask?.wrong ?? -1
    const right = chance(bot.dice, p.speed.right)
    const option = (right ? (wrong === 0 ? 1 : 0) : Math.max(0, wrong)) as 0 | 1 | 2
    return { kind: 'line', steps: [{ sec: p.speed.clickSec, acts: [{ type: 'guests/answer', id: line.id, option }], guard: g }], thought: false, eyes: false }
  }
  // A moment: = or - from any window (keys). The camera reacts with the face, which is not the hands (face()).
  if (!prof.camera) {
    for (const d of ready(p, now, 'm:')) {
      drop(p, d.key)
      const id = Number(d.key.slice(2))
      const m = s.audience.moments.find((x) => x.id === id)
      if (!m || m.until <= now || slips?.noFace) continue
      const expr: Expr = m.valence > 0 ? 'happy' : 'frustrated'
      p.nextGrin = now + p.speed.grinGapSec // the reaction holds the face
      return { kind: 'react', steps: [{ sec: p.speed.pressSec, acts: [{ type: 'stream/emote', expr }], guard: { k: 'moment', id } }], thought: false, eyes: false }
    }
  }
  // A permission prompt: to its terminal, read the command, the key.
  if (code) {
    for (const d of ready(p, now, 'p:')) {
      drop(p, d.key)
      const t = s.agents.terminals.find((x) => permKey(x) === d.key)
      if (!t) continue
      const ask = t.job!.pass!.ask!
      const allow = chance(bot.dice, p.speed.right) === !ask.risky
      const g: Guard = { k: 'perm', term: t.id, key: d.key }
      const pane = termPane(t.id)
      const steps: Step[] = [
        { sec: p.speed.allowReadSec, acts: [], pane, guard: g },
        { sec: p.speed.pressSec, acts: [{ type: 'agents/answer', term: t.id, allow }], pane, guard: g },
      ]
      return { kind: 'allow', steps, thought: true, eyes: true, term: t.id }
    }
  }
  // A rainbow name: keys, Alt+S, the shout line mashed and Enter; a microphone points and talks.
  for (const d of ready(p, now, 'r:')) {
    drop(p, d.key)
    const r = s.chat.rainbow
    if (!r || `r:${r.id}` !== d.key || slips?.noShout) continue
    const g: Guard = { k: 'rainbow', id: r.id }
    if (!keysPlayer(bot))
      return { kind: 'shout', steps: [{ sec: p.speed.clickSec, acts: [{ type: 'chat/point', id: r.id }], guard: g }], thought: false, eyes: false }
    const alt: Action[] = s.desk.focus === 'chat' ? [{ type: 'chat/select', id: r.id }] : [{ type: 'chat/select', id: r.id }, { type: 'desk/focus', pane: 'chat' }]
    const steps: Step[] = [{ sec: s.desk.focus === 'chat' ? p.speed.pressSec : p.speed.switchSec, acts: alt, guard: g }]
    for (let i = 0; i < p.speed.shoutPresses; i++) steps.push(mash(p, 'chat', g))
    steps.push({ sec: p.speed.pressSec, acts: [{ type: 'stream/sayEnter', to: r.name }], pane: 'chat', guard: g })
    p.nextSay = Math.max(p.nextSay, now + p.speed.sayAfterShoutSec) // a shout-out is a line on air
    return { kind: 'shout', steps, thought: false, eyes: false }
  }
  // An ask: read it, then the reply clicked (keys) or selected and talked to (microphone), one selection at a time.
  for (const d of ready(p, now, 'a:')) {
    const id = Number(d.key.slice(2))
    const ask = s.chat.asks.find((x) => x.id === id)
    if (!ask) {
      drop(p, d.key)
      continue
    }
    if (!keysPlayer(bot) && s.chat.asks.some((x) => x.id === s.chat.selected)) break
    drop(p, d.key)
    const g: Guard = { k: 'ask', id }
    if (!keysPlayer(bot))
      return { kind: 'ask', steps: [{ sec: p.speed.clickSec, acts: [{ type: 'chat/select', id }], guard: g }], thought: false, eyes: false }
    const rightOne = ask.replies.findIndex((_, i) => i !== ask.wrong)
    const option = chance(bot.dice, p.speed.right) || ask.wrong === null ? rightOne : ask.wrong
    return { kind: 'ask', steps: [{ sec: p.speed.clickSec, acts: [{ type: 'chat/reply', id, option }], guard: g }], thought: false, eyes: false }
  }
  p.due = p.due.filter((d) => d.at > now - p.speed.letGoSec) // what it saw and let go

  if (code?.publish && publishable(s)) {
    // Publish: to the Roblox window, P and P again.
    const press: Step = { sec: p.speed.pressSec, acts: [], pane: 'roblox' }
    return { kind: 'publish', steps: [press, { ...press, acts: [{ type: 'build/publish' }] }], thought: false, eyes: false }
  }
  // What is on stream: home, if it is not up (a playtest just over leaves the Roblox window there).
  const place = placeTask(s, p)
  if (place) return place
  if (code) {
    // A playtest: to the Roblox window (on stream), Enter, and the drive to its end. Not on a guest's call it spends
    // coding (the hand's guest days: the code filling the frame, prompt after prompt).
    const coding = plan.codeOnCall && onCall(s)
    const warm = now >= p.speed.mailOpenSec && s.audience.interest >= p.speed.playMinInterest
    if (code.playtest && warm && !coding && !s.build.playtest && wantsPlaytest(s, bot.coder, code.playGap ?? p.speed.playGapSec)) {
      return { kind: 'playtest', steps: [{ sec: p.speed.pressSec, acts: [{ type: 'build/playtest' }], pane: 'roblox' }], thought: false, eyes: false, drive: { waited: 0 } }
    }
  }
  // Mail, in a sitting.
  if (prof.mail && !slips?.noMail) {
    const task = mailTask(s, bot, p)
    if (task) return task
    const ad = s.inbox.deals.find((x) => x.kind === 'adRead')
    if (ad && ad.kind === 'adRead' && !ad.reading && !s.inbox.deals.some((x) => x.kind === 'adRead' && x.reading))
      return { kind: 'ad', steps: [{ sec: p.speed.clickSec, acts: [{ type: 'inbox/adRead' }] }], thought: false, eyes: false }
  }
  // The Say line when it is due, before a prompt: the person's order, not hands.mjs's (PERSON.promptGapSec says why).
  // Not from Deadwatch: there the hands stay on the game and T is the mouth (the hand's climbs, play3-climb kind D).
  if (keysPlayer(bot) && p.home !== 'deadwatch' && now >= p.nextSay && bot.profile.talk > 0) return sayTask(s, bot, p)
  // A prompt.
  const prompt = code ? promptTask(s, bot, p, plan, code) : null
  if (prompt) return prompt
  return homePress(s, bot, p)
}

function mash(p: PersonState, pane: PaneId, guard?: Guard): Step {
  return { sec: 1 / p.speed.mashKeysPerSec, acts: [{ type: 'stream/say', keys: p.speed.sayCharsPerPress }], pane, guard }
}

/** A prompt or a steer: to the terminal, a look (prompts), the letters one by one, Enter. */
function typing(p: PersonState, kind: 'prompt' | 'steer', term: number, letters: number, g: Guard, look: boolean, chip?: number): Task {
  const pane = termPane(term)
  const steps: Step[] = []
  if (chip !== undefined) steps.push({ sec: p.speed.pressSec, acts: [{ type: 'agents/chip', term, chip }], pane, guard: g })
  if (look) steps.push({ sec: p.speed.readPromptSec, acts: [], pane, guard: g })
  for (let i = 0; i < letters; i++)
    steps.push({ sec: 1 / p.speed.promptKeysPerSec, acts: [{ type: 'agents/mash', term, keys: 1 }], pane, guard: g })
  steps.push({ sec: p.speed.pressSec, acts: [{ type: 'agents/send', term }], pane, guard: g })
  return { kind, steps, thought: true, eyes: true, term }
}

function promptTask(s: GameState, bot: Bot, p: PersonState, plan: PersonPlan, code: CodeStyle): Task | null {
  const now = s.clock.sec
  const call = plan.codeOnCall && onCall(s)
  if (!call && (now - p.lastPrompt < p.promptGap || s.audience.interest < p.speed.promptMinInterest)) return null
  const rested = (id: number): boolean => now - (bot.coder.sentAt[id] ?? -1e9) >= p.speed.refusedRestSec
  const t = s.agents.terminals.find(
    (x) => !x.job && !x.auto && rested(x.id) && !taken(p, `idle:${x.id}`) && ticketFor(s, x) !== null,
  )
  if (!t) return null
  const keep = keepOf(s, bot)
  const chip = chipFor(s, t, code, keep)
  const owned = chip === 0 || harnessOf(s, chip) !== RAW
  // Smaller than it would run with money no object, and the same keeping nothing: money chose it (codeActions' test).
  const lean = chip !== chipFor(s, t, { ...code, thrift: undefined }, 0) && chip === chipFor(s, t, code, 0)
  if (lean) bot.coder.lean[t.id] = chip
  else delete bot.coder.lean[t.id]
  const want = Math.min(code.chars, t.prompt.text.length)
  const letters = Math.max(AGENTS.minChars, want) - t.prompt.at
  // The gap runs from now, as the hands take the prompt up (hands.mjs's last.prompt = now).
  p.lastPrompt = now
  p.promptGap = randRange(bot.dice, p.speed.promptGapSec[0], p.speed.promptGapSec[1])
  return typing(p, 'prompt', t.id, Math.max(0, letters), { k: 'idle', term: t.id }, true, chip !== t.chip && owned ? chip : undefined)
}

/** bot.ts keepOf: the machine's next ten balls, and the price of its next purchase while it saves for one. */
function keepOf(s: GameState, bot: Bot): number {
  const p = bot.profile
  return 10 * s.gacha.bet + (p.shop ? savingFor(s, p.shop) : 0)
}

function sayTask(s: GameState, bot: Bot, p: PersonState): Task {
  const now = s.clock.sec
  p.nextSay = now + randRange(bot.dice, p.speed.sayGapSec[0], p.speed.sayGapSec[1])
  const steps: Step[] = []
  const left = Math.max(0, p.speed.sayPresses - Math.ceil(s.senses.say.chars / p.speed.sayCharsPerPress))
  for (let i = 0; i < left; i++) steps.push(mash(p, 'chat'))
  steps.push({ sec: p.speed.pressSec, acts: [{ type: 'stream/sayEnter' }], pane: 'chat' })
  return { kind: 'say', steps, thought: false, eyes: false }
}

/**
 * Mail in a sitting: the inbox (Alt+9), then each waiting mail in the mail bot's order: opened, read, its reply mashed
 * if it needs one, its choice. When three wait, one is due soon, or the stream has just opened.
 */
function mailTask(s: GameState, bot: Bot, p: PersonState): Task | null {
  const now = s.clock.sec
  const all = waiting(s).filter((m) => m.kind !== 'invite' && !taken(p, `mail:${m.id}`))
  if (all.length === 0 || s.audience.interest < p.speed.nearlyGone) return null
  const due = (m: Mail): number => {
    const left = timeLeft(s, m)
    return left === 'tomorrow' ? Infinity : left
  }
  const soon = all.some((m) => due(m) <= p.speed.mailSoonSec)
  if (all.length < p.speed.mailBatch && !soon && now > p.speed.mailOpenSec) return null
  const money = (k: string): boolean => k === 'payout' || k === 'sale' || k === 'tokens'
  const order = (m: Mail): number => (money(m.kind) ? 0 : 1)
  const list = [...all].sort((a, b) => order(a) - order(b) || due(a) - due(b))
  const steps: Step[] = []
  for (const m of list) {
    const g: Guard = { k: 'mail', id: m.id }
    const d = MAIL_BY_ID[m.def]!
    const choice = pick(s, d, bot.profile.mail ?? 'answer')
    if (choice < 0) continue
    steps.push({ sec: p.speed.clickSec, acts: [{ type: 'inbox/open', id: m.id }], pane: 'inbox', guard: g })
    steps.push({ sec: p.speed.mailReadSec, acts: [], pane: 'inbox', guard: g })
    const reply = d.choices[choice]?.verb === 'respond' ? (replyOf(d) ?? '') : ''
    for (let i = Math.ceil((reply.length - m.typed) / INBOX.mashChars); i > 0; i--)
      steps.push({ sec: 1 / p.speed.mashKeysPerSec, acts: [{ type: 'inbox/type', keys: 1 }], pane: 'inbox', guard: g })
    steps.push({ sec: p.speed.pressSec, acts: [{ type: 'inbox/choose', id: m.id, choice }], pane: 'inbox', guard: g })
  }
  return steps.length > 0 ? { kind: 'mail', steps, thought: true, eyes: true } : null
}

/** Home on stream: Gacha Gamblor, Deadwatch when broke, the code filling the frame on a guest's call. */
function placeTask(s: GameState, p: PersonState): Task | null {
  const sh = s.audience.share
  if (p.home === 'code') {
    if (sh.terminal > p.speed.homeUpShare) return null
    return {
      kind: 'place',
      steps: [
        { sec: p.speed.switchSec, acts: [{ type: 'desk/focus', pane: 'term:1' }] },
        { sec: p.speed.pressSec, acts: [{ type: 'desk/air', pane: 'term:1', zone: 'fill' }], pane: 'term:1' },
      ],
      thought: false,
      eyes: false,
    }
  }
  const pane = homePane(p)!
  if (sh[p.home === 'gacha' ? 'gacha' : 'deadwatch'] > p.speed.homeUpShare) return null
  return { kind: 'place', steps: [{ sec: p.speed.switchSec, acts: [{ type: 'desk/show', pane }] }], thought: false, eyes: false }
}

/** The presses that keep a stream going at home, whichever is due first. */
function homePress(s: GameState, bot: Bot, p: PersonState): Task | null {
  const now = s.clock.sec
  const prof = bot.profile
  const keys = keysPlayer(bot)
  const home = homePane(p)
  // Deadwatch at home: the keys go back to it (Alt+3) once a task has taken them, as a spin's pane brings them back to
  // Gacha Gamblor; hands.mjs pressed the home key after every task (its step 9). Regression (verify-person-w3m-r3):
  // Deadwatch has no step of its own (T needs the keys there already, = and - work from any window), so after the go-live
  // mail, a refused prompt's Enter or a shout-out the keys stayed away, Deadwatch idled on stream and a broke person's
  // stream died: from the floor, seed 4502, dead at 46 s with Deadwatch played 0 s.
  if (home === 'deadwatch' && s.desk.focus !== 'deadwatch')
    return { kind: 'press', steps: [{ sec: p.speed.switchSec, acts: [switchTo('deadwatch')] }], thought: false, eyes: false }
  const opts: { at: number; step: Step; then: () => void }[] = []
  const press = (acts: Action[], pane?: PaneId): Step => ({ sec: p.speed.pressSec, acts, pane })
  const face = keys && !p.slips?.noFace
  if (face && prof.swingEverySec && p.swingBack > 0)
    opts.push({ at: p.swingBack, step: press([{ type: 'stream/emote', expr: 'happy' }]), then: () => {
      p.swingBack = 0
      p.nextGrin = now + p.speed.grinGapSec
    } })
  else if (face && prof.swingEverySec)
    opts.push({ at: p.nextSwing, step: press([{ type: 'stream/emote', expr: 'frustrated' }]), then: () => {
      p.nextSwing = now + p.speed.swingGapSec
      p.swingBack = now + p.speed.swingBackSec
    } })
  if (face && prof.grin && p.swingBack === 0)
    opts.push({ at: p.nextGrin, step: press([{ type: 'stream/emote', expr: 'happy' }]), then: () => {
      p.nextGrin = now + p.speed.grinGapSec
    } })
  // A bet over the machine's own that the money lasts under a minute at goes down a size ([). Never to $20 balls, which
  // bore a channel of this size: with no money for its own bet it goes to Deadwatch (home, below).
  const lower = betsOpen(s).filter((b) => b < s.gacha.bet && b >= GACHA.startBet).at(-1)
  if (home === 'gacha' && lower !== undefined && s.money.balance < 40 * s.gacha.bet)
    opts.push({ at: now, step: press([{ type: 'gacha/bet', bet: lower }], 'gacha'), then: () => {} })
  else if (home === 'gacha' && s.money.balance >= s.gacha.bet) {
    opts.push({ at: p.nextSpin, step: press([{ type: 'gacha/spin', count: 1 }], 'gacha'), then: () => {
      p.nextSpin = now + randRange(bot.dice, p.speed.spinGapSec[0], p.speed.spinGapSec[1])
    } })
    if (s.money.balance >= 10 * s.gacha.bet && !p.slips?.noTens)
      opts.push({ at: p.nextTen, step: press([{ type: 'gacha/spin', count: 10 }], 'gacha'), then: () => {
        p.nextTen = now + randRange(bot.dice, p.speed.tenGapSec[0], p.speed.tenGapSec[1])
      } })
  }
  // T while the last line runs out, on a game the hands play.
  if (keys && !p.slips?.noCallout && home && s.desk.focus === home && handsPlaying(s) && s.senses.say.airUntil - now <= p.speed.calloutLeadSec)
    opts.push({ at: p.nextCall, step: press([{ type: 'stream/callout' }], home), then: () => {
      p.nextCall = now + randRange(bot.dice, p.speed.calloutGapSec[0], p.speed.calloutGapSec[1])
    } })
  const due = opts.filter((o) => o.at <= now).sort((a, b) => a.at - b.at)[0]
  if (!due) return null
  due.then()
  return { kind: 'press', steps: [due.step], thought: false, eyes: false }
}

// ---------- the hands ----------

/** The next step of a task now: a switch first if its window lacks the keys; null when the task is over. */
function nextStep(s: GameState, bot: Bot, p: PersonState, task: Task): Step | null {
  const now = s.clock.sec
  while (task.steps.length > 0) {
    const st = task.steps[0]!
    if (task.kind === 'mail' && s.audience.interest < p.speed.nearlyGone) return null // the rest of the mail waits
    if (st.guard && !holds(s, st.guard)) {
      // What it needed is gone: the rest of what needed it goes too (a mail answered elsewhere, a turn gone by).
      const g = st.guard
      task.steps = task.steps.filter((x) => !sameGuard(x.guard, g))
      continue
    }
    if (st.pane && s.desk.focus !== st.pane) return { sec: p.speed.switchSec, acts: [switchTo(st.pane)] }
    task.steps.shift()
    return st
  }
  if (!task.drive) return null
  // The drive: once Play has started it, the hands are on the build to its end; the sim's playtest is the builds' own
  // autopilot's run (agents/bot.ts startedPlaytest), its moments sent as they come.
  const c = bot.coder
  startedPlaytest(s, c)
  if (!c.play) {
    if (s.build.playtest || task.drive.waited++ < 2) return { sec: TICK_SEC, acts: [] }
    return null
  }
  const play = c.play
  const acts: Action[] = []
  const ms = play.report.moments
  while (play.sent < ms.length && now - play.at >= ms[play.sent]!.t) acts.push({ type: 'build/moment', moment: ms[play.sent++]! })
  if (now >= play.endAt) {
    acts.push({ type: 'build/report', report: play.report })
    c.play = null
    c.lastPlay = now
    task.drive = undefined
    return { sec: p.speed.pressSec, acts }
  }
  if (now - play.at <= play.report.seconds) acts.push({ type: 'stream/played' })
  return { sec: p.speed.drivePulseSec, acts }
}

/** The step's bookkeeping in the bot's coder (the season script reads what it types) and the plan's clocks. */
function began(s: GameState, bot: Bot, p: PersonState, st: Step): void {
  const now = s.clock.sec
  const talk = (sec: number): void => {
    if (bot.profile.mic === 'level') p.talkUntil = Math.max(p.talkUntil, now + st.sec + sec + p.speed.talkAfterClickSec)
  }
  for (const a of st.acts) {
    if (a.type === 'chat/point') talk(CHAT.shoutTalkSec)
    if (a.type === 'chat/select') talk(CHAT.answerTalkSec)
    if (a.type === 'agents/send') bot.coder.sentAt[a.term] = s.clock.sec
  }
}

/** The hands this tick: the steps that fall due in it, one pair at a time. */
function handsTick(s: GameState, bot: Bot, p: PersonState, plan: PersonPlan, out: Action[]): void {
  const now = s.clock.sec
  for (const h of p.hands) {
    if (!h.task && h.free < now) h.free = now // idle hands bank no time
    for (let guard = 0; h.free < now + TICK_SEC - 1e-9 && guard < 50; guard++) {
      h.task ??= choose(s, bot, p, plan)
      if (!h.task) break
      const st = nextStep(s, bot, p, h.task)
      if (!st) {
        h.task = null
        continue
      }
      began(s, bot, p, st)
      out.push(...st.acts)
      h.free = Math.max(h.free, now) + st.sec
      p.steps++
    }
  }
  const typingTask = p.hands.find((h) => h.task?.kind === 'prompt' || h.task?.kind === 'steer')?.task
  bot.coder.typing = typingTask ? { term: typingTask.term!, steer: typingTask.kind === 'steer' } : null
}

// ---------- the mouth and the face ----------

const thinking = (p: PersonState): boolean => p.hands.some((h) => h.task?.thought === true)

/** The microphone: bursts of talk at the free share, or the thought share while the hands think. */
function mouth(s: GameState, bot: Bot, p: PersonState): Action[] {
  const now = s.clock.sec
  if (bot.profile.mic !== 'level') return []
  const share = thinking(p) ? p.speed.talkThought : p.speed.talkFree
  if (now >= p.voiceUntil) {
    p.speaking = !p.speaking
    const burst = randRange(bot.dice, p.speed.burstSec[0], p.speed.burstSec[1])
    p.voiceUntil = now + (p.speaking ? burst : (burst * (1 - share)) / share)
  }
  const yell = now < p.yellUntil
  const speaking = p.speaking || yell || now < p.talkUntil
  return [{ type: 'stream/voice', speaking, level: p.speed.voiceLevel[yell ? 'yell' : speaking ? 'talk' : 'quiet'], yell }]
}

/** The camera: a grin at rest (a third of the time while thinking), reactions to what it sees, and the swings. */
function face(s: GameState, bot: Bot, p: PersonState): Action[] {
  const now = s.clock.sec
  const prof = bot.profile
  if (!prof.camera) return []
  const out: Action[] = []
  const show = (expr: Expr, until: number): void => {
    p.faceUntil = until
    if (p.face !== expr) out.push({ type: 'stream/face', expr })
    p.face = expr
  }
  for (const d of ready(p, now, 'm:')) {
    drop(p, d.key)
    const m = s.audience.moments.find((x) => x.id === Number(d.key.slice(2)))
    if (!m || m.until <= now) continue
    if (m.valence > 0 && prof.mic === 'level') p.yellUntil = now + p.speed.yellSec // smiling already: a yell is the reaction
    else show(m.valence > 0 ? 'happy' : 'frustrated', now + p.speed.reactFaceSec)
  }
  const think = thinking(p)
  const resting: Expr = prof.grin && (!think || p.thinkFace) ? 'happy' : 'neutral'
  if (prof.swingEverySec && now >= p.nextSwing) {
    p.nextSwing = now + p.speed.swingGapSec * randRange(bot.dice, p.speed.swingJitter[0], p.speed.swingJitter[1])
    show('frustrated', now + p.speed.swingFaceSec)
  } else if (now >= p.faceUntil && p.face !== resting) show(resting, now)
  return out
}

// ---------- the whole person ----------

/**
 * Its actions this tick, live: what it sees, what its hands do (one task at a time per pair), its Deadwatch aim when
 * Deadwatch has the keys, and its microphone and camera.
 */
export function personActions(s: GameState, bot: Bot): Action[] {
  const prof = bot.profile
  const plan = prof.person!
  const p = bot.person!
  const now = s.clock.sec
  const out: Action[] = []
  if (prof.code) noteMoney(s, bot, prof.code)
  if (now >= p.nextLook) {
    p.nextLook = now + p.speed.lookSec
    p.home = plan.codeOnCall && prof.code && onCall(s) ? 'code' : prof.deadwatch && (s.money.balance < s.gacha.bet || (p.climbs && s.audience.fans < criticalFans())) ? 'deadwatch' : 'gacha'
  }
  look(s, bot, p)
  const wasThinking = thinking(p)
  p.steps = 0
  handsTick(s, bot, p, plan, out)
  if (thinking(p) && !wasThinking) p.thinkFace = chance(bot.dice, p.speed.faceThought)
  // Deadwatch: the aim plays while the keys are there and the hands do nothing else; still for a press there; away
  // while the keys are elsewhere (its reports say unfocused).
  if (prof.deadwatch && s.audience.share.deadwatch > 0) {
    bot.deadwatch ??= deadwatchHands(prof.deadwatch, bot.dice.rng)
    const idle = p.hands.every((h) => !h.task) && p.steps === 0
    // Where the keys are once this tick's keys have gone out (a switch among them moves them).
    const moved = out.filter((a) => a.type === 'desk/focus' || a.type === 'desk/show').at(-1)
    const focus = moved && (moved.type === 'desk/focus' || moved.type === 'desk/show') ? moved.pane : s.desk.focus
    const at = focus !== 'deadwatch' ? 'away' : idle ? 'play' : 'still'
    out.push(...playDeadwatch(bot.deadwatch, TICK_SEC, at))
  }
  out.push(...mouth(s, bot, p), ...face(s, bot, p))
  return out
}
