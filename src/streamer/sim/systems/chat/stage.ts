// What owns chat: while a big win, a match's end, a crash or ONESHOT plays, for ten seconds after a fall, and from a
// playtest's goal until ten seconds after its end, nobody talks about anything else. The other systems own the moments;
// this reads off them which one is on.
import {
  CRASH_CHAT,
  CRASH_SAYS,
  DEADWATCH_LOST_CHAT,
  DEADWATCH_WON_CHAT,
  FALL_CHAT,
  JACKPOT_CHAT,
  ONESHOT_CHAT,
  PLAYTEST_CHAT,
  RESULT_CHAT,
  UNSEEN_CHAT,
  WIN_CHAT,
} from '../../../content/chat'
import { buildOfTier } from '../../../builds'
import { SLAM, counted } from '../../../gacha/bigwin'
import type { GameState } from '../../types'
import { AGENTS } from '../agents/tuning'
import type { TestResult } from '../build/types'
import { onAir } from '../desk'
import { bigWinOn } from '../gacha'
import { buildOf } from './needs'
import { CHAT } from './tuning'
import type { Vars } from './words'

export interface Stage {
  /** Which moment it is: chat drops what it was about to say when this changes. */
  key: string
  lines: readonly string[]
  /** Said first of all, in the first second: what the moment is. */
  first: readonly string[]
  vars: Vars
  /** The clock second it began, when it is loud: wall after wall of its own emotes, not one wave at its start. */
  loud: number | null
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
  const { any, made, short, quit, fuel, storm, fell, clean, nice } = RESULT_CHAT
  const ends: Partial<Record<TestResult['ended'], readonly string[]>> = { quit, fuel, storm }
  const how = t.goalReached ? made : (ends[t.ended] ?? short)
  const vars = { n, need: Math.round(t.progress.need), unit: UNIT[goal.kind] ?? 'meters', sec, bugs, count: t.falls }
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

export function stageOf(s: GameState): Stage | null {
  const now = s.clock.sec
  const { share } = s.audience
  const win = bigWinOn(s)
  if (win && share.gacha > 0) {
    const t = now - win.at
    const at = t < SLAM ? 'climbs' : 'stands'
    const more = win.slot === 'jackpot' ? JACKPOT_CHAT[at] : []
    const so = counted(win, t)
    return {
      key: `win:${win.id}:${at}`,
      lines: [...WIN_CHAT[at], ...more],
      first: at === 'stands' ? ['${amount} FROM ONE BALL', '${amount}', ...more.slice(0, 2)] : more.slice(0, 5),
      vars: {
        amount: win.amount,
        minutes: Math.floor(win.amount / (AGENTS.costPerSec * 60)),
        ...(so >= win.amount / 50 && { now: rounded(so) }),
      },
      loud: win.at,
    }
  }
  const l = s.lights.on
  // The light outlives a big win's show by a breath.
  if (l && l.cue !== 'lesson' && !(l.cue === 'bigWin' && share.gacha > 0)) {
    const key = `${l.cue}:${Math.round(l.at * 10)}`
    const show = (lines: readonly string[], ...first: string[]): Stage => ({ key, lines, first, vars: {}, loud: l.at })
    if (l.cue === 'victory' && share.deadwatch > 0) return show(DEADWATCH_WON_CHAT)
    if (l.cue === 'defeat' && share.deadwatch > 0) return show(DEADWATCH_LOST_CHAT)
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
  const h = s.chat.hold
  if (!h || now >= h.until) return null
  if (h.what === 'fall') {
    const vars = { n: Math.round(h.metres), count: s.chat.falls }
    const first = vars.n === 69 ? RESULT_CHAT.nice : FALL_CHAT.first
    return { key: `fall:${h.at}`, lines: fall(h.metres, s.chat.falls), first, vars, loud: null }
  }
  if (h.what === 'goal') {
    const { goal } = PLAYTEST_CHAT[buildOf(s)]
    return { key: `goal:${h.at}`, lines: goal, first: goal, vars: {}, loud: null }
  }
  const t = s.build.lastTest
  return t && { key: `test:${h.at}`, ...result(t), loud: null }
}
