// The headless player's hands on the code (sim/bot.ts calls this): it types the suggested prompts at its own speed,
// picks a spell, steers the wrong turns it notices, answers permission prompts, playtests with the builds' own
// autopilot, and publishes. Actions only, read off the state as a player reads the screen, on the bot's own dice.
import { botPlaytest } from '../../../builds'
import type { PlaytestReport } from '../../../builds'
import { cursorAt, pressKey } from '../../../../ui/typing/model'
import { chance } from '../../rng'
import type { Dice } from '../../rng'
import type { Action, GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { bugsOf, complete, publishable } from '../build'
import { buildOfTier } from '../../../builds'
import { CLOCK } from '../clock'
import { canAfford, incomeRate } from '../money'
import { workerCap } from '../upgrades'
import { RAW, peakAgents } from './cards'
import { burnRate, harnessBurn, harnessOf, heldAgents, showingTurn, startCost, ticketFor } from './jobs'
import { AGENTS, STRAPS } from './tuning'
import type { Form, SlotCard, SpellWord, Terminal } from './types'

/** How a bot codes. A profile without one never touches the terminals. */
export interface CodeStyle {
  terminals: number // terminals it keeps open
  chars: number // characters it types before Enter: past 60 is a ramble
  form: Form
  mode: 'type' | 'mash'
  cps: number // characters a second
  share: number // the most of the stream it spends typing prompts
  seeTurn: number // the share of wrong turns it notices and steers
  permSec: number // how long it takes to answer a permission prompt
  permRight: number // how often it answers one right
  spells: 'raw' | 'best' | SpellWord // the chip: raw, the best for the ticket, or one spell's harness
  fast: boolean // it wants fast mode
  /** With 'best': it runs its biggest swarm (CRANK IT, once it owns a Swarm) whenever the money allows. */
  big?: boolean
  /** With a Conductor bought: COOK IT and its swarm wear the head ring, and those terminals prompt themselves. */
  conduct?: boolean
  /** Its swarm harness gets a Planner before the swarms and a Tester after the builder, as the sleeves allow. */
  careful?: boolean
  /**
   * How it treats money: fast mode and its biggest harness only while the balance and credit, past what it keeps
   * (codeActions' `keep`), carry this many seconds of what they burn over its income. Without it, it never looks at
   * the balance: it asks for both whatever the money says, and the terminals turn it down. Every profile that looks
   * uses the same few seconds (CARRY_SEC): profiles differ by how well they stream and how they play, not by thrift.
   * Regression (verify-money-w3g-r1): the expert kept seven minutes of income in hand live and the keys player two,
   * so they ended won seasons with 2 to 4 days of income unspent and money never ran out on them.
   */
  thrift?: number
  /** False: it leaves the terminals, harnesses and prompt forms as day 1 set them (benchCode does nothing). */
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
  // What money that is not there held back this tick: fast mode it wants and the balance and credit, with nothing kept
  // back, cannot carry, and per terminal the chip it chose because its biggest swarm, with room for it under the cap,
  // was more than they could carry. What it keeps for its next purchase is not counted: that money is there.
  heldFast: boolean
  lean: Record<number, number>
  // A player who follows the bench (sim/person.ts): the lever the bench named needs more money than there is.
  heldLever: boolean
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
  lean: {},
  heldLever: false,
})

/**
 * Before a stream: open its terminals, fill each harness from its spell's preset with the cards it owns now, set
 * shouts or rambles. A big spender's second harness is CRANK IT once it owns a Swarm; a conducting one puts the
 * Conductor on COOK IT and that swarm.
 */
export function benchCode(s: GameState, style: CodeStyle): Action[] {
  const a = s.agents
  const out: Action[] = []
  if (style.setup === false) return out
  for (let n = a.terminals.length; n < style.terminals; n++) out.push({ type: 'agents/open' })
  a.harnesses.forEach((h, i) => {
    const spell: SpellWord = i === 1 && style.big && a.cards.includes('swarm') ? 'CRANK IT' : h.spell
    out.push({ type: 'agents/spell', harness: i + 1, spell, preset: true })
  })
  if (style.careful && style.big && a.harnesses.length >= 2) out.push(...carefulSwarm(s))
  // The ring goes on the harnesses it builds with (COOK IT and its swarm); FIX IT stays a prompt of its own.
  const ring = STRAPS[a.strap].head && a.cards.includes('conductor')
  if (style.conduct && ring)
    a.harnesses.slice(0, 2).forEach((_, i) => out.push({ type: 'agents/head', harness: i + 1, on: true }))
  for (const t of a.terminals) {
    if (t.form !== style.form) out.push({ type: 'agents/form', term: t.id, form: style.form })
  }
  return out
}

/** The seconds of a step up's burn over income that the balance must carry before a bot that looks takes it. */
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
 * The swarm harness made careful: a Planner, two Swarms, the Builder, a Tester, cut to the strap's sleeves from the
 * least needed (the Tester, then the Planner, then a Swarm). Nine builders only while they are at most half the worker
 * cap: wider, the stage waits for the other terminals' agents and holds them all up behind it. Slots it does not own
 * the card for are left as the preset filled them.
 */
function carefulSwarm(s: GameState): Action[] {
  const a = s.agents
  const n = STRAPS[a.strap].slots
  const nine = AGENTS.swarmN ** 2 <= workerCap(s) / 2
  const order: SlotCard[] = ['planner', ...(nine ? ['swarm' as const] : []), 'swarm', 'builder', 'tester']
  const want = order.filter((c) => a.cards.includes(c))
  for (const drop of ['tester', 'planner', 'swarm'] as const) {
    if (want.length <= n) break
    const i = want.lastIndexOf(drop)
    if (i >= 0) want.splice(i, 1)
  }
  if (!want.includes('builder')) return []
  const slots = [...want, ...Array<SlotCard | null>(n).fill(null)].slice(0, n)
  return slots.map((card, slot) => ({ type: 'agents/slot', harness: 2, slot, card }))
}

/**
 * Fast mode, if it wants it and can keep every running job going in it, and one more of its biggest harness when a
 * terminal is free to start one. Regression (verify-money-w3g-r2): it always asked for room for that one more job, so
 * with every terminal busy it stayed in Regular with the money for its running jobs in hand, and `held` counted it.
 */
function wantsFast(s: GameState, style: CodeStyle, keep: number): boolean {
  if (!style.fast) return false
  const running = s.agents.terminals.reduce((x, t) => x + (t.job ? burnRate(s, t.job, Math.max(1, t.job.held)) : 0), 0)
  const fastNow = running * (s.agents.fast ? 1 : AGENTS.fastCost)
  // A little slack either way, so the switch does not flap at the line.
  const slack = { ...style, thrift: style.thrift && style.thrift * (s.agents.fast ? 0.7 : 1) }
  if (!affords(s, slack, fastNow, keep)) return false
  const biggest = Math.max(0, ...s.agents.harnesses.map((h) => harnessBurn(s, h, true)))
  // Whether a terminal is free to start one is asked last, only when it decides: ticketFor scans every feature, and
  // asking it of each idle terminal twice a tick made an expert's day three times slower (fix-money-w3g-r2).
  return affords(s, slack, fastNow + biggest, keep) || !s.agents.terminals.some((t) => !t.job && ticketFor(s, t) !== null)
}

/** Whether the balance carries its biggest swarm on top of what runs now (false when it owns none). */
export function crankPays(s: GameState, style: CodeStyle, keep: number): boolean {
  const h = s.agents.harnesses.find((x) => x.spell === 'CRANK IT')
  return h !== undefined && affords(s, style, s.agents.burn.perSec + harnessBurn(s, h), keep)
}

/** The chip for a terminal's next job: FIX IT for known bugs, its biggest swarm while it can pay, else COOK IT. */
export function chipFor(s: GameState, t: Terminal, style: CodeStyle, keep: number): number {
  const hs = s.agents.harnesses
  if (style.spells === 'raw') return 0
  if (style.spells !== 'best') {
    const i = hs.findIndex((h) => h.spell === style.spells)
    return i >= 0 ? i + 1 : 0
  }
  const f = ticketFor(s, t)
  const fix = f !== null && bugsOf(s, f, 'known').length > 0 ? hs.findIndex((h) => h.spell === 'FIX IT') : -1
  if (fix >= 0) return fix + 1
  // The swarm only while the worker cap has room for it now: a stage that cannot get its agents waits, burning nothing
  // and building nothing, while a smaller harness would have started.
  const crank = hs.findIndex((h) => h.spell === 'CRANK IT')
  const room = workerCap(s) - heldAgents(s) >= Math.min(peakAgents(hs[crank] ?? RAW), workerCap(s))
  if (style.big && room && crankPays(s, style, keep)) return crank + 1
  const cook = hs.findIndex((h) => h.spell === 'COOK IT')
  return cook >= 0 ? cook + 1 : hs.length > 0 ? 1 : 0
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
 * `keep`: money it keeps in hand past what it codes with (sim/bot.ts keepOf: the machine's next balls, and the price
 * of its next purchase while it saves for one).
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
  // Held back by money only where the balance and credit, keeping nothing, could not carry it either. A terminal kept
  // lean for money (a Conductor goes on with the chip it was given) is held back only while that is still so.
  c.heldFast = style.fast && !fast && !wantsFast(s, style, 0)
  if (crankPays(s, style, 0)) c.lean = {}

  // Permission prompts: it reads the command, and after a while says yes to the safe ones (mostly).
  for (const t of a.terminals) {
    const ask = t.job?.pass?.ask
    if (!ask || ask.state !== 'asking' || t.job!.auto) continue
    let due = c.asks.find((x) => x.term === t.id && x.job === t.job!.id)
    if (!due) {
      const right = chance(dice, style.permRight)
      due = { term: t.id, job: t.job!.id, at: now + style.permSec, allow: right === !ask.risky }
      c.asks.push(due)
    }
    if (now >= due.at) {
      out.push({ type: 'agents/answer', term: t.id, allow: due.allow })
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
      const key = `${t.job!.id}:${turn.agent}:${turn.id}`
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
    const t = a.terminals.find((x) => !x.job && !x.auto && ticketFor(s, x) !== null && rested(x.id))
    if (t) {
      c.typing = { term: t.id, steer: false }
      c.carry = 0
      const chip = chipFor(s, t, style, keep)
      const owned = chip === 0 || harnessOf(s, chip) !== RAW
      if (chip !== t.chip && owned) out.push({ type: 'agents/chip', term: t.id, chip })
      const lean = chip !== chipFor(s, t, { ...style, thrift: undefined }, 0) && chip === chipFor(s, t, style, 0)
      if (lean) c.lean[t.id] = chip
      else delete c.lean[t.id]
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
 * Whether money that is not there holds its build back now: a job waits for money, an idle terminal with a ticket
 * cannot pay to start, or it holds back from fast mode or from its biggest swarm (with room for it under the cap)
 * because the balance and credit, keeping nothing back, cannot carry them, or (a player who follows the bench) every
 * terminal is busy and the lever the bench named, more agents or faster ones, waits for them. Its hands, terminals and the worker cap are
 * the other limits; this one is the owner's (user, 2026-12-14) "money is your primary limit". The season script
 * reports its share of each stream. Regression (verify-money-w3g-r1): it counted fast mode the expert held back to
 * keep seven minutes of income in hand, so the column measured the bot's caution and not a shortage.
 */
export function moneyHolds(s: GameState, c: Coder): boolean {
  if (c.heldFast || (c.heldLever && s.agents.terminals.every((t) => t.job || t.auto))) return true
  return s.agents.terminals.some((t) => {
    if (t.job) return t.job.wait === 'money' || t.job.chip === c.lean[t.id]
    return !t.auto && ticketFor(s, t) !== null && !canAfford(s, startCost(s, harnessOf(s, t.chip)), 'tokens')
  })
}

/**
 * It plays the build when there is something to see: a tier it has not played, or a finished feature to stamp once
 * every bug it filed is fixed (a known blocker would only stop the run again).
 */
export function wantsPlaytest(s: GameState, c: Coder, gap: number): boolean {
  const b = s.build
  if (b.playtest || s.clock.sec - c.lastPlay < gap || b.points <= 0) return false
  // A playtest the stream ends before it is over files nothing: with too little of the day left, it waits.
  if (CLOCK.liveSec - s.clock.sec < buildOfTier(b.tier).seconds + 10) return false
  if (!b.played.includes(b.tier) && b.tier >= 1) return true
  const fs = buildOfTier(b.tier).features
  if (fs.some((f) => bugsOf(s, f, 'known').length > 0)) return false
  return fs.some((f) => complete(s, f) && !b.features[f].stamped)
}

/** The bot starts its playtest the tick after it asks: the engine runs headless now, its moments go out over time. */
export function startedPlaytest(s: GameState, c: Coder): void {
  const pt = s.build.playtest
  if (!pt || c.play) return
  const report = botPlaytest({ tier: pt.tier, seed: pt.seed, bugs: pt.bugs })
  const last = report.moments.reduce((x, m) => Math.max(x, m.t), 0)
  c.play = { at: s.clock.sec, endAt: s.clock.sec + Math.max(last + 1, report.seconds + 6), report, sent: 0, playedAt: -1e9 }
}
