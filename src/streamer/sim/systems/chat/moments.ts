// What chat answers to each thing viewers see happen. Every kind of moment a system opens has its row, or this does not
// compile. Until 2026-12-28 the kinds were free text, and a kind chat had no lines for fell back on any good or bad line
// without anybody seeing it: no bug on the screen was ever named, and a car's near miss got the slot machine's words.
import {
  AGENT_MOMENT_CHAT as AGENT,
  BUG_CHAT,
  PLAYTEST_CHAT,
  PLAYTEST_MOMENT_CHAT as TEST,
  STREAM_MOMENT_CHAT as STREAM,
  WAY_CHAT,
} from '../../../content/chat'
import { ALP_SLAP, BELL_CHAT, SOLD_CHAT } from '../../../content/after'
import { TRUST_CHAT, UNASKED_BUG_CHAT } from '../../../content/allowed'
import type { BurstCue, MomentChat } from '../../../content/chat'
import type { BugId } from '../../../builds'
import { BUILDS, buildOfTier } from '../../../builds'
import type { ActId } from '../../../world/places/heap/way/acts'
import type { GameState } from '../../types'
import type { AudienceEvent, MomentKind } from '../audience/types'
import { knowsBugs } from '../build'
import { echo, remark, startWave, warmth } from './feed'
import { note } from './morning'
import { buildOf } from './needs'
import { stageOf } from './stage'
import { CHAT } from './tuning'
import type { Vars } from './words'

type Seen = Extract<AudienceEvent, { type: 'audience/moment' }>

interface Row {
  chat: MomentChat | readonly string[]
  cue?: BurstCue
  /** Two of these come early among them: what it is. */
  first?: readonly string[]
  vars?: Vars
}
/** null: chat answers it elsewhere, or it owns chat (stage.ts). */
type Answer = Row | null | ((s: GameState, m: Seen) => Row | null)

const row = (chat: Row['chat'], cue?: BurstCue): Row => (cue ? { chat, cue } : { chat })

const MOMENT: Record<MomentKind, Answer> = {
  // Gacha Gamblor
  common: null,
  rare: null,
  epic: row(STREAM.epic),
  legendary: row(STREAM.legendary, 'bigWin'),
  jackpot: row(STREAM.jackpot, 'jackpot'),
  'near miss': row(STREAM.gachaNearMiss, 'nearMiss'),
  called: null, // calls.ts, with every ball he calls
  calledWrong: null,
  closed: null, // stage.ts
  broke: (_, m) => row(m.source === 'gacha' ? STREAM.broke : AGENT.outOfMoney),
  // Deadwatch
  headshot: row(STREAM.deadwatchHeadshot),
  multikill: row(STREAM.deadwatchMultikill, 'multikill'),
  death: row(STREAM.deadwatchDeath, 'death'),
  sly: row(STREAM.officeSly, 'multikill'),
  caught: row(STREAM.officeCaught),
  plant: row(STREAM.officePlant, 'multikill'),
  lunch: row(STREAM.officeLunch),
  noted: row(STREAM.officeFiled),
  whistle: row(STREAM.bathsWhistle),
  slip: row(STREAM.bathsSlip, 'death'),
  duck: row(STREAM.bathsDuck),
  victory: row(STREAM.deadwatchVictory),
  defeat: row(STREAM.deadwatchDefeat, 'death'),
  // a playtest
  gag: (s, m) => {
    const lines = BUG_CHAT[m.about as BugId]
    // Chat knows whose it is.
    if (s.agents.ownBugs.includes(m.about as BugId)) echo(s, UNASKED_BUG_CHAT, 1, { delay: CHAT.blameDelay, rest: 'day' })
    if (knowsBugs(s)) return { chat: lines, first: lines.slice(0, 3), cue: 'gag' }
    // His first ones: chat stays on it until he has reported it (stage.ts).
    const at = s.clock.sec
    s.chat.hold = { what: 'bug', bug: m.about as BugId, at, until: at + CHAT.bugSec, metres: 0 }
    return null
  },
  filed: (s) => row(s.clock.sec - s.senses.heardAt <= 3 ? TEST.reportedAloud : TEST.reportedKey),
  falseReport: row(TEST.falseReport),
  // 'Big Air 1.3s' is a Big Air to anybody who shouts it.
  trick: (_, m) => ({
    chat: TEST.trick,
    vars: { trick: (m.about ?? 'flip').replace(/ [\d.]+s$/, ''), n: Math.abs(m.n ?? 0) },
  }),
  crash: (_, m) => (m.source === 'roblox' ? row(TEST.crash) : null),
  goal: (s) => {
    const at = s.clock.sec
    s.chat.hold = { what: 'goal', at, until: at + CHAT.goalSec, metres: 0 }
    return null
  },
  nearMiss: row(TEST.nearMiss),
  emptyBaseplate: row(PLAYTEST_CHAT.baseplate.goal),
  act: (_, m) => row(WAY_CHAT[m.about as keyof typeof WAY_CHAT].comes),
  fall: (s, m) => {
    const c = s.chat
    const now = s.clock.sec
    c.falls++
    // Something soft has thrown him back already: chat has a word for that and goes on with him.
    if (m.about) return row(WAY_CHAT[m.about as keyof typeof WAY_CHAT].falls)
    const metres = m.n ?? 0
    const sec = metres < CHAT.fall.small ? CHAT.stumbleSec : CHAT.holdSec
    c.hold = { what: 'fall', at: now, until: now + sec, metres }
    return null
  },
  save: row(TEST.save),
  thunk: (s) => row(buildOf(s) === 'alp' ? ALP_SLAP : TEST.thunk),
  hat: row(TEST.hat),
  mark: row(TEST.mark),
  beat: null, // stage.ts
  place: (_, m) => ({ chat: TEST.place, vars: { file: m.about ?? 'the trash' } }),
  wow: row(TEST.wow),
  bell: row(BELL_CHAT),
  memory: null, // nobody sees it
  stands: null,
  sold: (_, m) => ({ chat: SOLD_CHAT[m.about as keyof typeof SOLD_CHAT], first: SOLD_CHAT[m.about as keyof typeof SOLD_CHAT].warm.slice(0, 3), vars: { n: m.n ?? 0 }, cue: 'hypeTrain' }),
  itsBack: row(TEST.itsBack, 'itsBack'),
  fire: row(TEST.cleanFire),
  slop: row(TEST.cleanSlop),
  tier: (s) => ({ chat: AGENT.tierUp, cue: 'tierUp', vars: { build: BUILDS[buildOfTier(s.build.tier).id].title } }),
  firstLook: (s) => row(PLAYTEST_CHAT[buildOf(s)].firstLook, 'firstLook'),
  // the terminals
  steer: row(AGENT.steered),
  explosion: row(AGENT.explosion, 'explosion'),
  burnRecord: row(AGENT.burnRecord, 'burnRecord'),
  tierUp: null,
  mergeConflict: row(AGENT.mergeConflict),
  slam: row(AGENT.slam),
  pause: row(AGENT.workersOnBreak, 'workersOnBreak'),
  permission: row(AGENT.permission),
  trust: row(TRUST_CHAT),
  oneshot: null,
  escapeOwner: row(AGENT.escapeMyOwner, 'escapeMyOwner'),
  // the stream
  'two-track': row(STREAM.twoTrackFull, 'twoTrack'),
  donation: null, // its alert
  shoutout: null, // its flood
  guests: null, // the guests themselves, and index.ts watch
}

/** Viewers saw something: chat says what it was, and the more of them the bigger it is. */
export function onMoment(s: GameState, m: Seen): void {
  note(s, m)
  const a = MOMENT[m.kind]
  const r = typeof a === 'function' ? a(s, m) : a
  if (!r) return
  // The next thing in a playtest is news of its own: chat lets go of the last fall.
  if (m.source === 'roblox' && m.size >= 2) s.chat.hold = null
  const o = r.vars ? { vars: r.vars } : {}
  if (r.first) remark(s, r.first, 2, { ...o, delay: CHAT.nameDelay })
  remark(s, 'warm' in r.chat ? r.chat[warmth(s)] : r.chat, 1 + Math.min(4, m.size), o)
  if (r.cue && !stageOf(s)) startWave(s, r.cue, 0.4 + m.size / 7)
}

/** For the moments that have no window to react in: what he did, and what chat thinks of it. */
export const reacts = (s: GameState, chat: MomentChat, n: number, vars: Vars = {}): void =>
  remark(s, chat[warmth(s)], n, { vars })
