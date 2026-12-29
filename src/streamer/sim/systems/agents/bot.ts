// The headless player's hands on the code (sim/bot.ts calls this): it types the suggested prompts at its own speed,
// steers the wrong turns it notices, answers permission prompts, playtests with the builds' own autopilot, and
// publishes. Actions only, read off the state as a player reads the screen, on the bot's own dice.
import { botPlaytest } from '../../../builds'
import type { PlaytestReport } from '../../../builds'
import { cursorAt, pressKey } from '../../../../ui/typing/model'
import { chance } from '../../rng'
import type { Dice } from '../../rng'
import type { Action, GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { bugsOf, complete, publishable } from '../build'
import { buildOfTier, isMouse, lasts, onWorld } from '../../../builds'
import { CLOCK } from '../clock'
import { canAfford, incomeRate } from '../money'
import { burnRate, showingTurn, startCost, ticketFor } from './jobs'
import { AGENTS } from './tuning'
import type { Ask, Terminal } from './types'

/** How a bot codes. A profile without one never touches the terminals. */
export interface CodeStyle {
  terminals: number // terminals it keeps open
  chars: number // characters it types before Enter
  mode: 'type' | 'mash'
  cps: number // characters a second
  share: number // the most of the stream it spends typing prompts
  seeTurn: number // the share of wrong turns it notices and steers
  permSec: number // how long it takes to answer a permission prompt
  permRight: number // how often it answers one right
  /** It presses "Yes, and don't ask again" where a prompt has it, as everybody does in the end. */
  trusts?: boolean
  fast: boolean // it wants Fast
  /**
   * How it treats money: Fast only while the balance and credit, past what it keeps (codeActions' `keep`), carry this
   * many seconds of what that burns over its income. Without it, it never looks at the balance: it asks whatever the
   * money says, and the terminals turn it down. Every profile that looks uses the same few seconds (CARRY_SEC): profiles
   * differ by how well they stream and how they play, not by thrift.
   */
  thrift?: number
  /** False: it keeps the one terminal the game gives it. */
  setup?: boolean
  playtest: boolean
  /** Seconds it waits after a playtest before the next one; without it, 20 (a breath, a look at chat). */
  playGap?: number
  publish: boolean
}

/** What it is in the middle of. */
export interface Coder {
  typing: { term: number; steer: boolean } | null
  carry: number // characters owed from the last tick
  typedSec: number // seconds of today's stream spent typing
  decided: string[] // wrong turns it has looked at
  asks: { term: number; job: number; at: number; allow: boolean }[]
  // Its playtest: when it started and ends, the builds' autopilot report it replays, the moments sent, and when it last
  // told the sim its hands were driving (stream/played, as the Roblox window does about twice a second).
  play: { endAt: number; at: number; report: PlaytestReport; sent: number; playedAt: number } | null
  lastPlay: number // clock sec the last playtest ended
  sentAt: Record<number, number> // clock sec it last pressed Enter in each terminal: a refused start waits a moment
  // It wants Fast and the balance and credit, with nothing kept back, cannot carry it.
  heldFast: boolean
}

export const makeCoder = (): Coder => ({
  typing: null,
  carry: 0,
  typedSec: 0,
  decided: [],
  asks: [],
  play: null,
  lastPlay: -1e9,
  sentAt: {},
  heldFast: false,
})

/** It answers this prompt with the third button. */
export const trusts = (style: CodeStyle, ask: Ask): boolean => style.trusts === true && ask.third === true

/** Before a stream: it opens the terminals it keeps. */
export function setUpCode(s: GameState, style: CodeStyle): Action[] {
  const have = s.agents.terminals.length
  if (style.setup === false || have === 0) return []
  return Array.from({ length: Math.max(0, style.terminals - have) }, () => ({ type: 'agents/open' }) as const)
}

/** The seconds of Fast's burn over income that the balance must carry before a bot that looks takes it. */
export const CARRY_SEC = 30

/**
 * Whether a burn of `perSec` can be kept up for `thrift` seconds, or to midnight if that is sooner: the balance and
 * credit past `keep`, and that long of income, cover it. Late in a stream it spends what it has; nothing runs
 * overnight.
 */
function affords(s: GameState, style: CodeStyle, perSec: number, keep: number): boolean {
  if (style.thrift === undefined) return true
  const sec = Math.min(style.thrift, CLOCK.liveSec - s.clock.sec)
  return s.money.balance + s.money.credit - keep >= sec * Math.max(0, perSec - incomeRate(s))
}

/**
 * Fast, if it wants it and can keep every running job going in it, and one more when a terminal is free to start one.
 * With every terminal busy it does not ask for that one more: it stayed in Regular with the money for its running jobs in
 * hand.
 */
function wantsFast(s: GameState, style: CodeStyle, keep: number): boolean {
  if (!style.fast) return false
  const jobs = s.agents.terminals.filter((t) => t.job).length
  const burn = burnRate(s, true)
  // A little slack either way, so the switch does not flap at the line.
  const slack = { ...style, thrift: style.thrift && style.thrift * (s.agents.fast ? 0.7 : 1) }
  if (!affords(s, slack, jobs * burn, keep)) return false
  // Whether a terminal is free to start one is asked last, only when it decides: ticketFor scans every feature.
  return affords(s, slack, (jobs + 1) * burn, keep) || !s.agents.terminals.some((t) => !t.job && ticketFor(s, t) !== null)
}

/** Keys for `n` more characters of a terminal's prompt, as type-mode letters or mashed keys. */
function keys(t: Terminal, n: number, mode: CodeStyle['mode'], until: number): Action[] {
  if (n <= 0) return []
  if (mode === 'mash') return [{ type: 'agents/mash', term: t.id, keys: n }]
  const out: Action[] = []
  let at = t.prompt.at
  for (let i = 0; i < n && at < until; i++) {
    const c = cursorAt(t.prompt.text, at)
    if (c >= t.prompt.text.length) break
    const key = t.prompt.text[c]!
    const r = pressKey(t.prompt.text, at, key)
    if (r.kind !== 'right' && r.kind !== 'complete') break
    at = r.to
    out.push({ type: 'agents/key', term: t.id, key })
  }
  return out
}

/**
 * Its coding this tick. `hands`: whether its hands are free of the Say box (a bot with no microphone mashes Say with
 * the same keyboard). It types only when it has the hands and the budget, and never while it drives a playtest.
 * `keep`: money it keeps in hand past what it codes with (sim/bot.ts keepOf: the machine's next balls).
 */
export function codeActions(
  s: GameState,
  c: Coder,
  style: CodeStyle,
  dice: Dice,
  hands: boolean,
  keep = 0,
): Action[] {
  const a = s.agents
  const now = s.clock.sec
  const out: Action[] = []
  const fast = wantsFast(s, style, keep)
  if (a.fast !== fast) out.push({ type: 'agents/fast', on: fast })
  // Held back by money only where the balance and credit, keeping nothing, could not carry it either.
  c.heldFast = style.fast && !fast && !wantsFast(s, style, 0)

  // Permission prompts: it reads the command, and after a while says yes to the safe ones (mostly).
  for (const t of a.terminals) {
    const ask = t.job?.pass.ask
    if (!ask || ask.state !== 'asking') continue
    let due = c.asks.find((x) => x.term === t.id && x.job === t.job!.id)
    if (!due) {
      const right = chance(dice, style.permRight)
      due = { term: t.id, job: t.job!.id, at: now + style.permSec, allow: right === !ask.risky || trusts(style, ask) }
      c.asks.push(due)
    }
    if (now >= due.at) {
      out.push({ type: 'agents/answer', term: t.id, allow: due.allow, ...(trusts(style, ask) && { always: true }) })
      c.asks = c.asks.filter((x) => x !== due)
    }
  }
  if (c.asks.length > 20) c.asks.splice(0, c.asks.length - 20)

  // A playtest under way: the builds' autopilot drove it already; its moments go out live, then its report. While the
  // drive lasts the hands are on it, as the Roblox window tells the sim for a player.
  if (c.play) {
    const p = c.play
    const ms = p.report.moments
    while (p.sent < ms.length && now - p.at >= ms[p.sent]!.t) out.push({ type: 'build/moment', moment: ms[p.sent++]! })
    if (now - p.at <= p.report.seconds && now - p.playedAt >= 0.5) {
      p.playedAt = now
      out.push({ type: 'stream/played' })
    }
    if (now >= p.endAt) {
      out.push({ type: 'build/report', report: p.report })
      c.play = null
      c.lastPlay = now
    }
    return out
  }
  if (style.publish && publishable(s)) return [...out, { type: 'build/publish' }]
  if (style.playtest && wantsPlaytest(s, c, style.playGap ?? 20)) {
    // Play is pressed in the Roblox window, which has the keys from then on.
    out.push({ type: 'build/playtest' }, { type: 'desk/focus', pane: 'roblox' })
    return out
  }

  // Steers first: a wrong turn it noticed gets the hands at once.
  if (!c.typing?.steer)
    for (const t of a.terminals) {
      const turn = showingTurn(t.job)
      if (!turn || t.prompt.kind !== 'steer') continue
      const key = `${t.job!.id}:${turn.at}:${turn.id}`
      if (c.decided.includes(key)) continue
      c.decided.push(key)
      if (c.decided.length > 40) c.decided.shift()
      if (chance(dice, style.seeTurn)) {
        c.typing = { term: t.id, steer: true }
        c.carry = 0
        break
      }
    }
  if (!c.typing && hands && c.typedSec < style.share * Math.max(now, 1)) {
    const rested = (id: number) => now - (c.sentAt[id] ?? -1e9) >= 3 // a refused start waits a moment
    const t = a.terminals.find((x) => !x.job && ticketFor(s, x) !== null && rested(x.id))
    if (t) {
      c.typing = { term: t.id, steer: false }
      c.carry = 0
    }
  }
  if (!c.typing || !hands) return out
  const t = a.terminals.find((x) => x.id === c.typing!.term)
  const busyNow = t?.job && !c.typing.steer
  if (!t || busyNow || (c.typing.steer && (t.prompt.kind !== 'steer' || !showingTurn(t.job)))) {
    c.typing = null
    return out
  }
  const want = c.typing.steer ? t.prompt.text.length : Math.min(style.chars, t.prompt.text.length)
  c.typedSec += TICK_SEC
  c.carry += style.cps * TICK_SEC
  const n = Math.floor(c.carry)
  c.carry -= n
  out.push(...keys(t, n, style.mode, want))
  // Enter once it has typed what it meant to (the line moves under it on the next tick, so it judges from here).
  if (t.prompt.at + n >= Math.max(want, AGENTS.minChars) || t.prompt.at + n >= t.prompt.text.length) {
    out.push({ type: 'agents/send', term: t.id })
    c.sentAt[t.id] = now
    c.typing = null
  }
  return out
}

/**
 * Whether money that is not there holds its build back now: a job is on hold, an idle terminal with a ticket cannot pay
 * to start, or it stays out of Fast because the balance and credit, keeping nothing back, cannot carry it. Its hands and
 * its terminals are the other limits; this one is the owner's (user, 2026-12-14) "money is your primary limit". The
 * season script reports its share of each stream.
 */
export const moneyHolds = (s: GameState, c: Coder): boolean =>
  c.heldFast ||
  s.agents.terminals.some((t) => (t.job ? t.job.held : ticketFor(s, t) !== null && !canAfford(s, startCost(s), 'tokens')))

/**
 * It plays the build when there is something to see: a tier it has not played, or a finished feature to stamp once
 * every bug it filed is fixed (a known blocker would only stop the run again).
 */
export function wantsPlaytest(s: GameState, c: Coder, gap: number): boolean {
  const b = s.build
  if (b.playtest || s.clock.sec - c.lastPlay < gap || b.points <= 0) return false
  // With too little of the day left for all of it, it waits. A person need not: what a test has found by midnight counts, and
  // with every bug reported he lets go. So the last days of a scripted run are longer than his (`quits` in
  // scripts/balance/streamer-players.ts plays them as he would). The climb's cap is there for the slowest beginner: most are
  // over in a third of it.
  const cfg = buildOfTier(b.tier)
  const sec = lasts(b.tier)
  if (CLOCK.liveSec - s.clock.sec < (isMouse(cfg) && !onWorld(b.tier) ? sec / 2 : sec + 10)) return false
  if (!b.played.includes(b.tier) && b.tier >= 1) return true
  const fs = cfg.features
  if (fs.some((f) => bugsOf(s, f, 'known').length > 0)) return false
  return fs.some((f) => complete(s, f) && !b.features[f].stamped)
}

/**
 * The bot starts its playtest the tick after it asks: the engine runs headless now, its moments go out over time. It
 * stops when the playtest is gone from under it: the cheese arrived, and the car game was deleted mid-drive.
 */
export function startedPlaytest(s: GameState, c: Coder): void {
  const pt = s.build.playtest
  if (!pt && c.play) {
    c.play = null
    c.lastPlay = s.clock.sec
  }
  if (!pt || c.play) return
  const report = botPlaytest({ tier: pt.tier, seed: pt.seed, bugs: pt.bugs })
  const last = report.moments.reduce((x, m) => Math.max(x, m.t), 0)
  c.play = { at: s.clock.sec, endAt: s.clock.sec + Math.max(last + 1, report.seconds + 6), report, sent: 0, playedAt: -1e9 }
}
