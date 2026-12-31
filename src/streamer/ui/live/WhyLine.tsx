// The line in the top bar's middle: why interest is falling, or held at day 1's floor, and what to press
// (play-first10: a keys player typing a prompt with Gacha Gamblor idle on stream lost 10-40 interest each time, and
// nothing said why). The reason is the audience system's (sim/systems/audience/why.ts); this only words it, with keys
// the router takes. It holds a few seconds and waits for a new reason to last before it changes, so it never flickers.
import { useRef } from 'react'
import { WHY_TEXT } from '../../content/screens'
import { AUDIENCE, floorOf, pausedGame, stakeSize } from '../../sim/systems/audience'
import { interestWhy, mainSource } from '../../sim/systems/audience/why'
import type { Why } from '../../sim/systems/audience/why'
import { afterwards } from '../../sim/afterwards'
import { stalledForMoney } from '../../sim/systems/agents/stall'
import type { PaneId, Source } from '../../sim/systems/desk/types'
import { CLOCK, standsStill } from '../../sim/systems/clock'
import { breaksDeal, moneyWaiting } from '../../sim/systems/inbox'
import { isBroke } from '../../sim/systems/money'
import { deadwatchStatus } from '../../sim/systems/deadwatch'
import { handsOnGame, handsPlaying, midLine } from '../../sim/systems/senses'
import type { AutopilotWhy } from '../../deadwatch/report'
import type { GameState } from '../../sim/types'
import { onAir, shownOn } from '../../sim/systems/desk'
import { offered, typedText } from '../say'
import { fmtMoney } from '../format'
import { altCap } from '../KeyCap'
import { PANE_KEY, buildName, paneTitle } from '../panes'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

export interface WhySaid {
  words: string
  keys: string[]
  fix: string
  /** What it says, as the audience system had it: while that is not so, the line goes (belied). */
  why?: Why
}

/** The needle's cold mark: interest under it is near 0, and the line names Deadwatch (TopBar LEAVING_LINE). */
export const NEAR_ZERO = 20

const PANE: Partial<Record<Source, PaneId>> = { gacha: 'gacha', deadwatch: 'deadwatch', roblox: 'roblox', terminal: 'term:1' }

/** What the hands can do about each autopilot reading (deadwatch/report statusOf). */
const AIM: Record<AutopilotWhy, string> = {
  spraying: WHY_TEXT.fix.aim,
  'frozen-aim': WHY_TEXT.fix.moveAim,
  'not-shooting': WHY_TEXT.fix.fire,
}

const nameOf = (s: GameState, src: Source): string =>
  src === 'shop' ? WHY_TEXT.what.shop : src === 'gacha' ? paneTitle('gacha', s).title : src === 'deadwatch' ? 'Deadwatch' : src === 'roblox' ? buildName(s) : 'Claude'

/**
 * The reason in words, with the keys that act on it. A playtest the hands drive is the game's own ask (it stamps
 * features), and it ends by itself: a key that takes the hands to another window waits for it, whatever the reason
 * (verify-day1-w3h-r2: "Code would hold chat better [Alt 4 Alt ↵]" all through the first drive; following it ends the
 * drive. land-day1-w3h: since a build's first look is worth watching (AUDIENCE.gameLook) the code is no longer better
 * on the first drive, and "Questions go unanswered [Alt 1]" came instead). Keys the game takes, T and =, stay.
 */
export function whySaid(s: GameState, w: Why): WhySaid {
  const said = { ...sayWhy(s, w), why: w }
  const hands = handsOnGame(s)
  const away = said.keys.some((k) => k.startsWith(altCap('')))
  if (away && hands === 'roblox') return { ...said, keys: [], fix: afterwards(s) ? WHY_TEXT.fix.driveAfter : WHY_TEXT.fix.drive }
  return wayBack(s, w, said)
}

/**
 * With the money gone or interest near 0, the line names Deadwatch, free to play (user, 2026-12-19: "you do have to
 * play deadwatch to build up a critical audience again"), in place of the reason's own fix: both on one line ran 40-50
 * px past the interest cell (fit-streamer.mjs). Not while a playtest drive has the hands (a key away would end it).
 * Near 0 only where a stream can die: day 1's floor holds interest up, and there the reason's own fix is worth more
 * (verify-screens-w3i-r1: "Chat is nearly gone" replaced "Gacha Gamblor idle while you type [Alt ↵] code on stream").
 * With the hands already on Deadwatch and the money gone, a reason whose fix costs money (the code, Gacha Gamblor) is
 * not true: the code waits for money (verify-screens-w3i-r1: "Code would hold chat better" while broke on Deadwatch),
 * so the line says what the hands can do there. The code waits for money above the broke line too, when a job cannot
 * pay its next seconds (verify-screens-w3i-r2: "Code would hold chat better" for 6 s at $48-196, interest near 3, while
 * the terminal said "On hold: out of money"), and then the line says that. It says it at any interest
 * (verify-screens-w3i-r3: "Code would hold chat better" on Deadwatch at interest 20 and over, while the code was on
 * hold for money): what the hands can do there does not wait for chat to be nearly gone.
 * With a deal that Deadwatch would break, interest near 0 keeps the reason's own fix; with the money gone there is
 * nothing else to show, and the line says what it costs (deskcheck3: the line sent a player to Deadwatch over a
 * sponsor's "No Deadwatch on stream", and the deal was gone).
 */
function wayBack(s: GameState, w: Why, said: WhySaid): WhySaid {
  const broke = isBroke(s)
  const hands = handsOnGame(s)
  if (said.fix === free(s) || hands === 'roblox') return said
  if (hands === 'deadwatch') {
    const costs = w.kind === 'empty' || (w.kind === 'better' && (w.source === 'terminal' || w.source === 'gacha'))
    const codeWaits = w.kind === 'better' && w.source === 'terminal' && stalledForMoney(s)
    if (!costs || !(broke || codeWaits)) return said
    const words = broke ? WHY_TEXT.noMoney : WHY_TEXT.codeWaits
    return handsPlaying(s) ? { words, keys: ['T'], fix: WHY_TEXT.fix.callout } : { words, keys: [], fix: WHY_TEXT.fix.shoot }
  }
  const low = s.audience.interest < NEAR_ZERO && floorOf(s) === 0 && !breaksDeal(s, 'deadwatch')
  if (!(broke || low)) return said
  return { words: broke ? WHY_TEXT.noMoney : WHY_TEXT.nearZero, keys: [altCap(PANE_KEY.deadwatch)], fix: free(s) }
}

const free = (s: GameState): string => (breaksDeal(s, 'deadwatch') ? WHY_TEXT.fix.freeBut : WHY_TEXT.fix.free)

function sayWhy(s: GameState, w: Why): WhySaid {
  const T = WHY_TEXT
  const F = T.fix
  const mic = s.senses.config.mic !== 'off'
  const camera = s.senses.config.camera
  // Alt+Enter puts the terminal that has the keys on stream, or fills the stream with it, when the router says so.
  const enter = w.hands === 'terminal' && (shownOn(s.desk).length > 1 || !shownOn(s.desk).includes(s.desk.focus))
  // Alt+Enter fills the stream with the code when it is already in a half, else puts it on.
  const code = s.audience.share.terminal > 0 ? F.fill : F.code
  // A game that stops while the keys type: Gacha Gamblor spun by hand, Deadwatch played by hand. Claude Auto-Spin and
  // the autopilot play on (verify-day1-w3h-r1: "Gacha Gamblor idle while you type" over a ball a second).
  const i = s.audience.inputs
  const stops = (w.main === 'gacha' && !i.gacha.auto) || (w.main === 'deadwatch' && !i.deadwatch.autopilot)
  // Typing with such a game on stream: the machine stops and nobody talks, whichever of the two the audience feels
  // first; measured, the code on stream loses least (content/screens.ts WHY_TEXT). Whatever the reason the audience
  // names first, unanswered questions or a face (= types in a terminal) included: the typing is what changed
  // (verify-day1-w3h-r2: "Questions go unanswered" for 6-7 s before the typist's line). A game paused while the keys
  // type is not idle (audience pausedGame): the audience's own reason is the true one then (build-busy-w3l).
  if (enter && stops && !afterwards(s) && !w.broke && !pausedGame(s, w.main) && !breaksDeal(s, 'terminal'))
    return { words: fill(T.typing, { game: nameOf(s, w.main) }), keys: [altCap('↵')], fix: code }
  switch (w.kind) {
    case 'idle':
      if (w.broke) return { words: T.broke, keys: [altCap(PANE_KEY.deadwatch)], fix: free(s) }
      if (w.hands === 'game' && w.source === 'gacha')
        return { words: fill(T.idle, { game: nameOf(s, 'gacha') }), keys: ['Space'], fix: F.spin }
      if (w.hands === 'game') {
        // Played, but read as autopilot: what the match judged, not "sits idle" (verify-screens-w3i-r4).
        const o = deadwatchStatus(s)
        if (o.kind === 'autopilot') return { words: fill(T.autopilot, { game: nameOf(s, w.source) }), keys: [], fix: AIM[o.why] }
        return { words: fill(T.idle, { game: nameOf(s, w.source) }), keys: [], fix: F.shoot }
      }
      return { words: fill(T.idleAway, { game: nameOf(s, w.source) }), keys: [altCap(PANE_KEY[PANE[w.source]!])], fix: F.play }
    case 'empty':
      return { words: T.empty, keys: [altCap(PANE_KEY.gacha)], fix: F.gacha }
    case 'drive':
      return { words: fill(T.drive, { game: nameOf(s, 'roblox') }), keys: s.desk.focus === 'roblox' ? ['↵'] : [altCap(PANE_KEY.roblox), '↵'], fix: F.play }
    case 'quiet':
      if (mic) return { words: w.hands === 'terminal' ? T.typingQuiet : T.quiet, keys: [], fix: F.speak }
      // The keys type in a terminal, so T is a letter there: a Say line from chat is the talk in reach.
      if (w.hands === 'terminal') return { words: T.typingQuiet, keys: [altCap(PANE_KEY.chat)], fix: F.say }
      if (w.hands === 'game') return { words: T.quiet, keys: ['T'], fix: F.callout }
      // In the Say box already (a newcomer of 2026-12-29 was told to press Alt+1 with the cursor in it).
      if (s.desk.focus === 'chat') return { words: T.quiet, keys: typedText() ? ['↵'] : [], fix: typedText() ? F.enter : F.type }
      return { words: T.quiet, keys: [altCap(PANE_KEY.chat)], fix: F.say }
    case 'bored':
    case 'blank': {
      const words = w.kind === 'bored' ? T.bored : T.blank
      return camera ? { words, keys: [], fix: F.bigFace } : { words, keys: ['='], fix: F.grin }
    }
    case 'stake':
      return { words: T.stake, keys: w.hands === 'game' ? [']'] : [altCap(PANE_KEY.gacha), ']'], fix: F.raise }
    case 'better': {
      // Deadwatch wins by the excitement chat has saved up for it: say that, not that it is the better source.
      if (w.source === 'deadwatch' && s.audience.excitement.level >= AUDIENCE.exciteMissed)
        return { words: T.missed, keys: [altCap(PANE_KEY.deadwatch)], fix: F.play }
      if (w.source === 'terminal' && enter)
        return { words: fill(T.better, { best: nameOf(s, w.source) }), keys: [altCap('↵')], fix: s.audience.share.terminal > 0 ? F.fill : F.show }
      const keys =
        w.source === 'terminal' ? [altCap(PANE_KEY['term:1']), altCap('↵')] : [altCap(PANE_KEY[PANE[w.source] ?? 'gacha'])]
      return { words: fill(T.better, { best: nameOf(s, w.source) }), keys, fix: F.show }
    }
    case 'half': {
      const words = fill(T.half, { what: dullName(s, w.source), part: w.share > 0.6 ? T.parts.most : w.share < 0.4 ? T.parts.third : T.parts.half })
      const f = s.desk.focus
      const isDull = (p: PaneId): boolean => onAir({ ...s.desk, faceFills: false, air: [p] }).share[w.source] === 1
      // The keys on the duller one put it away, on the other one fill the stream with it; from elsewhere, two presses.
      if (shownOn(s.desk).includes(f)) return isDull(f) ? { words, keys: [altCap('⌫')], fix: F.off } : { words, keys: [altCap('↵')], fix: F.fill }
      const other = shownOn(s.desk).find((p) => !isDull(p))!
      return { words, keys: [altCap(PANE_KEY[other]), altCap('↵')], fix: F.fillIt }
    }
    case 'asks':
      return handsOnGame(s) ? { words: T.asks, keys: ['T'], fix: F.answers } : { words: T.asks, keys: s.desk.focus === 'chat' ? ['1', '2', '3'] : [altCap(PANE_KEY.chat)], fix: s.desk.focus === 'chat' ? F.answers : F.answer }
    case 'guest':
      return { words: fill(T.guest, { guest: s.guests.bye?.guest ?? 'The guest' }), keys: [], fix: '' }
    case 'worn':
      return { words: fill(T.worn, { what: w.source === 'terminal' ? 'code' : nameOf(s, w.source) }), keys: [], fix: '' }
    case 'calm':
      return { words: T.calm, keys: [], fix: '' }
  }
}

/** What drags a shared stream down, by a name that says why. */
function dullName(s: GameState, src: Source): string {
  const W = WHY_TEXT.what
  if (src === 'chat' || src === 'inbox' || src === 'gacha') return W[src]
  if (src !== 'terminal') return nameOf(s, src)
  if (afterwards(s)) return W.claude
  const a = s.audience
  if (!a.inputs.codeCan && !a.inputs.codeTyping) return W.idleCode
  return a.novelty.code < 0.6 ? W.oldCode : W.code
}

/** What he has put on may stay this long before the line would rather have something else: it sent somebody to the machine and five seconds later back again. */
const STAYS_SEC = 30

/** A line holds at least this long, and a new reason (or none) must last this long before it replaces it. */
export const WHY_HOLD_SEC = 4
export const WHY_SETTLE_SEC = 1.5

interface Held {
  said: WhySaid | null
  key: string
  since: number
  next: { key: string; since: number } | null
  /** The thing with most of the stream, and since when; nothing as the page opens. */
  on?: { main: Source; since: number }
  /** In which playtest it has spoken of his face or his silence, and until when it may. */
  told?: { test: number; until: number }
}

/** Both hands steer, and T stands beside his face anyway: in one playtest it is said once, for so long. It stood over a whole climb, and she stopped seeing it. */
const ONCE_SEC = 7
const OF_HIM: ReadonlySet<string> = new Set(['quiet', 'blank', 'bored'])

const keyOf = (w: WhySaid | null): string => (w ? `${w.words}|${w.keys.join()}|${w.fix}` : '')

/**
 * What the line shows at stream second `now`, given what it showed: a new reason, or none, shows only once it has
 * lasted WHY_SETTLE_SEC, a line after nothing too (verify-day1-w3h-r2: a line shown at once came back 0.1 s after it
 * went), and a line holds at least WHY_HOLD_SEC. With no line up, reasons that take turns are a reason all the same: the
 * one that stands when the time is up is said. Pure, for the test.
 */
export function holdWhy(prev: Held | null, said: WhySaid | null, now: number): Held {
  const key = keyOf(said)
  const p: Held = !prev || now < prev.since ? { said: null, key: '', since: now, next: null } : prev
  if (key === p.key) return { ...p, said, next: null }
  const same = p.next !== null && (p.next.key === key || p.said === null)
  const next = same ? { key, since: p.next!.since } : { key, since: now }
  const held = p.said === null || now - p.since >= WHY_HOLD_SEC
  if (held && now - next.since >= WHY_SETTLE_SEC) return { said, key, since: now, next: null }
  return { ...p, next }
}

/** It names a key that takes him to another window, and he is writing to chat (a tester, 2026-12-29: in the middle of a shout-out). */
const callsAway = (s: GameState, said: WhySaid): boolean =>
  s.desk.focus === 'chat' && (offered(s) !== null || midLine(s)) && said.keys.some((k) => k.startsWith(altCap('')))

/**
 * A line that names the player's own face or talk is not true the moment the facecam or the senses say otherwise
 * (audience why.ts names them only as the screen shows them). Such a line goes at once, with no hold (play3-first:
 * "Your face reads bored" beside a facecam labelled Happy, and it stayed while the player grinned). build-busy-w3l.
 * So does a line that calls a game idle or on autopilot once a short trip of the hands pauses it (verify-busy-w3l-r1:
 * "Deadwatch looks like autopilot" held 0.7-2.4 s into a trip, the match already paused), or once the hands play it
 * again (senses handsPlaying), and a line about typing once the keys are out of the terminal (verify-dip-w3o-r1:
 * "Deadwatch looks like autopilot" held 3-4 s over a report that read active play again; "Nobody talks while you type"
 * up to 3 s after the keys were back on the game), one that waits for the end of a playtest the hands have left
 * (look-games: "$100 a ball is small for 53k fans after the drive" with the hands on the machine), one about a small
 * ball once the ball is big, one that sends him where a deal just taken forbids, "Nothing on stream" once something is, and
 * any line once interest holds (launchcheck2: "Nothing on stream" beside the gold Publish).
 */
function belied(s: GameState, said: WhySaid): boolean {
  const T = WHY_TEXT
  const w = said.why
  if (callsAway(s, said)) return true
  // Of the money in the mail: nobody reads mail for a reason of the audience's.
  if (!w) return mailPays(s) === null
  if (s.audience.inputs.held) return true
  if (w?.kind === 'half') return s.audience.share[w.source] !== w.share
  if (w?.kind === 'empty') return shownOn(s.desk).length > 0
  if (w?.kind === 'blank') return s.senses.expr !== 'neutral'
  const idleWords = (g: 'gacha' | 'deadwatch'): string[] =>
    [T.idle, T.idleAway, T.autopilot, T.typing].map((t) => fill(t, { game: nameOf(s, g) }))
  const played = (g: 'gacha' | 'deadwatch'): boolean => pausedGame(s, g) || (handsOnGame(s) === g && handsPlaying(s))
  if ((['gacha', 'deadwatch'] as const).some((g) => played(g) && idleWords(g).includes(said.words))) return true
  const typing = [T.typingQuiet, ...(['gacha', 'deadwatch'] as const).map((g) => fill(T.typing, { game: nameOf(s, g) }))]
  if (typing.includes(said.words) && !s.desk.focus.startsWith('term:')) return true
  if ((said.fix === T.fix.drive || said.fix === T.fix.driveAfter) && handsOnGame(s) !== 'roblox') return true
  if (said.words === T.stake && stakeSize(s) !== 'small') return true
  if ((said.words === T.missed || said.words === T.nearZero) && breaksDeal(s, 'deadwatch')) return true
  if (said.words === WHY_TEXT.bored) return s.senses.expr !== 'bored'
  return (said.words === WHY_TEXT.quiet || said.words === WHY_TEXT.typingQuiet) && s.senses.talking
}

/** Less than this is no help. */
const HELPS = 300
/** The money is gone, or a Claude stands still for it, and a letter would bring some. */
function mailPays(s: GameState): WhySaid | null {
  const broke = isBroke(s)
  if (!(broke || stalledForMoney(s)) || handsOnGame(s) === 'roblox' || s.desk.focus === 'inbox') return null
  const sum = moneyWaiting(s)
  if (sum < HELPS) return null
  return { words: fill(broke ? WHY_TEXT.noMoneyMail : WHY_TEXT.codeWaitsMail, { sum: fmtMoney(sum) }), keys: [altCap(PANE_KEY.inbox)], fix: '' }
}

/**
 * One step of the line: the audience's reason (held up while a line is up), worded, then held. A line dropped for being
 * untrue gives way at once to the reason that stands now, if that one is true: the needle does not fall with no line
 * while it settles (verify-dip-w3o-r2: "Nobody talks while you type" went as the keys came back to Gacha Gamblor, and
 * interest fell 2.3 a second for 1.5 s under an empty line).
 */
export function stepWhy(prev: Held | null, s: GameState): Held {
  const dropped = !!prev?.said && belied(s, prev.said)
  const was = dropped ? null : prev
  const main = mainSource(s), { sec } = s.clock
  const on = !prev?.on || sec < prev.on.since ? { main, since: -Infinity } : prev.on.main === main ? prev.on : { main, since: sec }
  const w = interestWhy(s, !!was?.said, sec - on.since < STAYS_SEC)
  const words = mailPays(s) ?? (w ? whySaid(s, w) : null)
  const test = handsOnGame(s) === 'roblox' ? s.build.playtest!.seed : null
  const nags = test !== null && words !== null && OF_HIM.has(words.why?.kind ?? '')
  const told = nags && prev?.told?.test !== test ? { test, until: sec + ONCE_SEC } : prev?.told
  const said = (words && callsAway(s, words)) || (nags && sec > told!.until) ? null : words
  if (dropped && said && !belied(s, said)) return { said, key: keyOf(said), since: sec, next: null, on, told }
  return { ...holdWhy(was, said, sec), on, told }
}

/** The line to show now, held: null while there is nothing to say. */
export function useWhy(s: GameState): WhySaid | null {
  const held = useRef<Held | null>(null)
  held.current = stepWhy(held.current, s)
  return s.clock.phase === 'live' && !standsStill(s) ? held.current.said : null
}

/** After interest fell, the excitement has nothing to say for this long: it is there while things go well. */
const FELL_SEC = 2

/**
 * What is left of the Deadwatch excitement, to show under the needle once Deadwatch is played on stream; else null. Never
 * while interest falls, whatever takes it down.
 */
export function useExcitement(s: GameState): number | null {
  const seen = useRef({ interest: 0, sec: 0, fell: -Infinity })
  const { interest, share, excitement: e } = s.audience
  const now = s.clock.sec
  const was = seen.current
  const fell = now < was.sec ? -Infinity : interest < was.interest - 0.002 ? now : was.fell
  if (now !== was.sec) seen.current = { interest, sec: now, fell }
  const shown = s.clock.phase === 'live' && share.deadwatch > 0 && e.offSec === 0 && e.level > 0
  return shown && now - fell >= FELL_SEC ? e.level : null
}

/**
 * Why the stream does well: the Deadwatch excitement by the owner's name for it, and how much of it is left (user,
 * 2026-12-21). It has the why line's place, and gives way to a reason the stream does badly.
 */
export function ExcitementLine({ level }: { level: number }) {
  const hours = Math.ceil((level * AUDIENCE.exciteWearSec * CLOCK.minPerSec) / 60)
  return (
    <span className="sm-why sm-excited" data-excited title={WHY_TEXT.excitementTitle}>
      <span className="w">{WHY_TEXT.excitement}</span>
      <i className="sm-excited-bar">
        <b style={{ width: `${level * 100}%` }} />
      </i>
      <span className="f">{WHY_TEXT.excitementLeft.replace('{hours}', String(hours))}</span>
    </span>
  )
}

/** Why, then the keys and what they do. */
export function WhyLine({ said }: { said: WhySaid }) {
  return (
    <span className="sm-why" data-why role="status">
      <span className="w">{said.words}</span>
      {said.keys.map((k) => (
        <kbd key={k} className="sm-key">
          {k}
        </kbd>
      ))}
      {said.fix && <span className="f">{said.fix}</span>}
    </span>
  )
}
