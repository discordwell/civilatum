// What owns chat: while his game comes out, a big win, a match's end, a crash or ONESHOT plays or a guest drops in, for ten
// seconds after a win or a fall, from a playtest's goal until ten seconds after its end, over his first two bugs until he reports them, while a lesson of day 1 waits
// for a name, and while a game stands still because he types over it, nobody talks about anything else.
// The other systems own the moments; this reads off them which one is on.
import {
  BUG_CHAT,
  CRASH_CHAT,
  CRASH_SAYS,
  DAY_ONE,
  DEADWATCH_LOST_CHAT,
  OFFICE_LOST_CHAT,
  DEADWATCH_WON_CHAT,
  END_CHAT,
  FALL_CHAT,
  FIRST_BUG_CHAT,
  GUEST_CHAT,
  GUEST_EVENT_CHAT,
  JACKPOT_CHAT,
  LAUNCH_CHAT,
  ONESHOT_CHAT,
  PLAYTEST_CHAT,
  RESULT_CHAT,
  UNSEEN_CHAT,
  WAITS_CHAT,
  WIN_CHAT,
} from '../../../content/chat'
import type { LaunchBeat } from '../../../content/chat'
import { GUEST_PARTS } from '../../../content/mail'
import { PIVOT, buildOfTier, onWorld } from '../../../builds'
import type { EndBeat } from '../../../builds'
import { BIG_WIN_SEC, SLAM, counted } from '../../../gacha/bigwin'
import type { BigWin } from '../../../gacha/bigwin'
import { DINGS, launch, showAt, since, wishlistsAt } from '../../../launch/timing'
import { heldFor } from '../../dayOne'
import type { GameState } from '../../types'
import { AGENTS } from '../agents/tuning'
import { endingOn } from '../build'
import type { Launch, TestResult } from '../build/types'
import { onAir } from '../desk'
import { bigWinOn } from '../gacha'
import { gripped } from '../gacha/duel'
import type { Visit } from '../guests/types'
import { computerOff } from '../happening/off'
import { gameWaits, handsOnGame } from '../senses'
import { closedStage } from './calls'
import { allHold, buildOf } from './needs'
import { CHAT } from './tuning'
import type { Rest, Vars } from './words'

export interface Stage {
  /** Which moment it is: chat drops what it was about to say when this changes. */
  key: string
  lines: readonly string[]
  /** Said first of all, in the first second: what the moment is. */
  first: readonly string[]
  vars: Vars
  /** The clock second its first wall comes, when it is loud: wall after wall of its own emotes, not one wave at its start. */
  loud: number | null
  /** How long each of its sentences rests, when not as long as any other. */
  rest?: Rest
  /** Another system types all of it, line by line: the feed adds nothing. */
  written?: boolean
}

/** A sum chat can shout while it still rolls: $12,000 and not $12,413. */
const rounded = (n: number): number => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1)
  return Math.floor(n / step) * step
}

/** What the measure of a build's goal is called. */
const UNIT: Record<string, string> = { stops: 'stops', lap: 'gates', score: 'points' }

/** What the stream makes of a fall this long: a stumble is no clip. */
const fall = (metres: number, count: number): readonly string[] => [
  ...FALL_CHAT.any,
  ...(metres < CHAT.fall.small ? FALL_CHAT.small : metres >= CHAT.fall.big ? FALL_CHAT.big : []),
  ...(count >= CHAT.fall.often ? FALL_CHAT.often : []),
]

function result(t: TestResult): Pick<Stage, 'lines' | 'first' | 'vars'> {
  const goal = buildOfTier(t.tier).goal
  const n = Math.round(t.progress.have)
  const sec = Math.round(t.goalSec ?? t.seconds)
  const bugs = t.found.length
  const { any, made, short, quit, onward, fuel, storm, fell, clean, nice } = RESULT_CHAT
  const ends: Partial<Record<TestResult['ended'], readonly string[]>> = { quit: t.next === undefined ? quit : onward, fuel, storm }
  // A game of the open world has a clock of its own, or none: "53 SECONDS" stood beside a sign that said 51.53.
  const how = t.goalReached ? made.filter((x) => !(onWorld(t.tier) && x.includes('{sec}'))) : (ends[t.ended] ?? short)
  const vars = { n, need: Math.round(t.progress.need), unit: t.progress.unit ?? UNIT[goal.kind] ?? 'meters', sec, bugs, count: t.falls }
  // (chat, always) 69 is nice.
  const is69 = [t.goalReached ? sec : n, t.falls, bugs].includes(69)
  return {
    lines: [
      ...any,
      ...how,
      ...(t.goalReached || t.ended === 'quit' ? [] : short),
      ...(bugs > 1 ? RESULT_CHAT.bugs : bugs === 0 && t.missed.length === 0 && t.goalReached ? clean : []),
      ...(t.falls >= CHAT.fall.often ? fell : []),
    ],
    first: is69 ? nice : t.goalReached || t.ended === 'quit' ? how : short,
    vars,
  }
}

/** A guest drops in: what they look like is the first thing anybody says. */
function arrival({ guest, startedAt }: Visit): Stage {
  const { arrive } = GUEST_PARTS[guest]
  return {
    key: `guest:${startedAt}`,
    lines: [...arrive, ...GUEST_CHAT.arrive, ...GUEST_EVENT_CHAT.arrive],
    first: arrive.filter((x) => x.includes(' ')),
    vars: { guest },
    loud: startedAt,
  }
}

/** `on`: its show still plays. After it chat stays on the sum. */
function bigWin(win: BigWin, t: number, on: boolean): Stage {
  const at = t < SLAM ? 'climbs' : 'stands'
  const more = win.slot === 'jackpot' ? JACKPOT_CHAT[at] : []
  const so = counted(win, t)
  const minutes = Math.floor(win.amount / (AGENTS.costPerSec * 60))
  return {
    key: `win:${win.id}:${at}`,
    lines: [...WIN_CHAT[at], ...more],
    first: at === 'stands' ? ['${amount} FROM ONE BALL', '${amount}', ...more.slice(0, 2)] : more.slice(0, 5),
    vars: {
      amount: win.amount,
      ...(minutes > 1 && { minutes }),
      ...(so >= win.amount / 50 && { now: rounded(so) }),
    },
    loud: on ? win.at : null,
  }
}

/** His game goes to the shop, by the show's own times (launch/timing.ts): which of its beats begins when; null, and nobody types a word. And when a wall of emotes comes, if one does. */
const BEATS: readonly (readonly [from: number, beat: LaunchBeat | null, wall?: number])[] = [
  [0, 'press'], [launch.upload, 'upload'], [launch.check, 'check'], [launch.greg, 'greg'], [launch.unticks, 'spared'],
  [launch.take + 0.2, 'plop', launch.take + 1.6], [launch.gone, 'sinks'], [launch.sunk + 0.3, 'quiet'], [launch.over, null], [launch.title, 'title', launch.title + 0.5],
  [launch.release, null], [DINGS[0], 'one'], [launch.mom + 0.5, 'mom'], [launch.rolls, 'rolls', launch.rolls + 2], [launch.halts, 'halts'], [launch.bored, 'bored'], [launch.edits, 'edits'],
  [launch.slam, 'stands', launch.slam + 0.55], [launch.cut, 'dark'],
]
function out(l: Launch, now: number): Stage {
  const { t, hangs } = showAt(l, now), [from, beat, wall] = hangs ? [launch.stuck, 'hangs' as const] : since(BEATS, t) ?? BEATS[0]!
  if (!beat) return { key: `launch:${from}`, lines: [], first: [], vars: {}, loud: null, written: true }
  return { key: `launch:${beat}`, ...LAUNCH_CHAT[beat], vars: { n: l.wishlists, now: rounded(wishlistsAt(l, t)) }, loud: wall === undefined ? null : now + wall - t }
}

/** A wave of the dead is in the building, before everybody's eyes. */
export const deadThere = (s: GameState): boolean => s.audience.share.deadwatch > 0 && s.deadwatch.last?.phase === 'play'

/** The ending of the last game, beat by beat; before the BOING nobody types a word. */
function theEnd({ beat, at }: { beat: EndBeat; at: number }): Stage | null {
  if (beat === 'back') return null
  if (beat === 'still') return { key: 'end:still', lines: [], first: [], vars: {}, loud: null, written: true }
  return { key: `end:${beat}`, ...END_CHAT[beat], vars: {}, loud: beat === 'hangs' ? null : at }
}

/** What the day has of its own (sim/systems/happening). */
const written = (s: GameState): Stage => ({ key: `happening:${s.happening.on!.id}`, lines: [], first: [], vars: {}, loud: null, written: true })

export const stageOf = (s: GameState): Stage | null =>
  computerOff(s) ? written(s) : (loudest(s) ?? (s.happening.on && !gripped(s) ? written(s) : held(s)))

/** What nothing else may talk over: his game coming out, a name day 1 waits for, a guest, a win, a light. */
export function loudest(s: GameState): Stage | null {
  const now = s.clock.sec
  if (s.build.launch) return out(s.build.launch, now)
  const { share } = s.audience
  const beat = s.build.playtest?.beat
  if (beat && share.roblox > 0 && now - beat.at < CHAT.beatSec) {
    const stage = theEnd(beat)
    if (stage) return stage
  }
  const { rainbow } = s.chat
  if (rainbow && heldFor(s) === Infinity) {
    const vars = { name: rainbow.name }
    return { key: `name:${rainbow.id}`, lines: DAY_ONE.sayIt, first: [], vars, loud: null, rest: CHAT.sayItRestSec }
  }
  const { open } = s.senses.line
  const game = open !== null && s.lights.on === null && !s.happening.on && now - open >= CHAT.waitsSec && gameWaits(s) ? handsOnGame(s) : null
  if (game && share[game] > 0) {
    const lines = WAITS_CHAT[game === 'deadwatch' ? (deadThere(s) ? 'deadwatch' : 'nobody') : s.build.tier >= PIVOT ? 'mouse' : 'car']
    return { key: `waits:${open}`, lines, first: lines.slice(0, 3), vars: {}, loud: null }
  }
  const { visit } = s.guests
  if (visit && now - visit.startedAt < CHAT.arriveSec) return arrival(visit)
  const win = bigWinOn(s)
  if (win && share.gacha > 0) return bigWin(win, now - win.at, true)
  const l = s.lights.on
  // The light outlives a big win's show by a breath. Under a finished playtest's the result has its own lines, below.
  if (l && l.cue !== 'lesson' && l.cue !== 'finish' && !(l.cue === 'bigWin' && share.gacha > 0)) {
    const key = `${l.cue}:${Math.round(l.at * 10)}`
    const show = (lines: readonly string[], ...first: string[]): Stage => ({ key, lines, first, vars: {}, loud: l.at })
    if (l.cue === 'closed' && share.gacha > 0) return closedStage(s, l.at)
    if (l.cue === 'victory' && share.deadwatch > 0) return show(DEADWATCH_WON_CHAT)
    if (l.cue === 'defeat' && share.deadwatch > 0) return show(allHold(s, 'office') ? OFFICE_LOST_CHAT : DEADWATCH_LOST_CHAT)
    if (l.cue === 'crash' || l.cue === 'oneshot') {
      const on = onAir(s.desk).panes
      const t = s.agents.terminals.find((x) => x.scene && (on[`term:${x.id}`] ?? 0) > 0)
      if (t && l.cue === 'oneshot') return show(ONESHOT_CHAT, 'ONESHOT', 'ONE SHOT')
      if (t) {
        const says = CRASH_SAYS[t.scene!.pick] ?? []
        return show([...CRASH_CHAT, ...says], 'IT CRASHED', ...says.slice(0, 2))
      }
    }
    // Its game is off the stream: all chat has is his face.
    return show(UNSEEN_CHAT[l.feeling], 'WHAT HAPPENED', 'what is he looking at')
  }
  return null
}

/** What chat stays on for a while once it is over: a win, a fall, a bug on the screen, a playtest's end. */
function held(s: GameState): Stage | null {
  const now = s.clock.sec
  const { share } = s.audience
  const h = s.chat.hold
  // A game's ending is as long as it is.
  if (!h || (now >= h.until && !(h.what === 'goal' && endingOn(s)))) {
    const won = s.gacha.bigWin
    const after = won !== null && share.gacha > 0 && now - won.at < BIG_WIN_SEC + CHAT.holdSec
    return after ? bigWin(won, now - won.at, false) : null
  }
  if (h.what === 'fall') {
    const vars = { n: Math.round(h.metres), count: s.chat.falls }
    const first = vars.n === 69 ? RESULT_CHAT.nice : FALL_CHAT.first
    return { key: `fall:${h.at}`, lines: fall(h.metres, s.chat.falls), first, vars, loud: null }
  }
  if (h.what === 'bug') {
    if (!h.bug || s.build.playtest?.filed.includes(h.bug) !== false) return null
    const lines = BUG_CHAT[h.bug]
    return { key: `bug:${h.at}`, lines: [...FIRST_BUG_CHAT, ...lines], first: [lines[0]!, ...FIRST_BUG_CHAT.slice(0, 2)], vars: {}, loud: null }
  }
  if (h.what === 'goal') {
    const { goal } = PLAYTEST_CHAT[buildOf(s)]
    return { key: `goal:${h.at}`, lines: goal, first: goal, vars: {}, loud: null }
  }
  const t = s.build.lastTest
  return t && { key: `test:${h.at}`, ...result(t), loud: null }
}
