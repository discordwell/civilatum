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
import { RAW } from './cards'
import { harnessOf, showingTurn, ticketFor } from './jobs'
import { AGENTS } from './tuning'
import type { Form, SpellWord, Terminal } from './types'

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
  fast: boolean
  playtest: boolean
  publish: boolean
}

/** What it is in the middle of. */
export interface Coder {
  typing: { term: number; steer: boolean } | null
  carry: number // characters owed from the last tick
  typedSec: number // seconds of today's stream spent typing
  decided: string[] // wrong turns it has looked at
  asks: { term: number; job: number; at: number; allow: boolean }[]
  play: { endAt: number; at: number; report: PlaytestReport; sent: number } | null
  lastPlay: number // clock sec the last playtest ended
  sentAt: Record<number, number> // clock sec it last pressed Enter in each terminal: a refused start waits a moment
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
})

/** Before a stream: open its terminals, fill each harness from its spell's preset, set shouts or rambles. */
export function benchCode(s: GameState, style: CodeStyle): Action[] {
  const a = s.agents
  const out: Action[] = []
  for (let n = a.terminals.length; n < style.terminals; n++) out.push({ type: 'agents/open' })
  a.harnesses.forEach((h, i) => out.push({ type: 'agents/spell', harness: i + 1, spell: h.spell, preset: true }))
  for (const t of a.terminals) {
    if (t.form !== style.form) out.push({ type: 'agents/form', term: t.id, form: style.form })
  }
  return out
}

/** The chip it would use for a terminal's next job. */
function chipFor(s: GameState, t: Terminal, style: CodeStyle): number {
  const hs = s.agents.harnesses
  if (style.spells === 'raw') return 0
  if (style.spells !== 'best') {
    const i = hs.findIndex((h) => h.spell === style.spells)
    return i >= 0 ? i + 1 : 0
  }
  const f = ticketFor(s, t)
  const fix = f !== null && bugsOf(s, f, 'known').length > 0 ? hs.findIndex((h) => h.spell === 'FIX IT') : -1
  if (fix >= 0) return fix + 1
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
 */
export function codeActions(s: GameState, c: Coder, style: CodeStyle, dice: Dice, hands: boolean): Action[] {
  const a = s.agents
  const now = s.clock.sec
  const out: Action[] = []
  if (a.fast !== style.fast) out.push({ type: 'agents/fast', on: style.fast })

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

  // A playtest under way: the builds' autopilot drove it already; its moments go out live, then its report.
  if (c.play) {
    const p = c.play
    const ms = p.report.moments
    while (p.sent < ms.length && now - p.at >= ms[p.sent]!.t) out.push({ type: 'build/moment', moment: ms[p.sent++]! })
    if (now >= p.endAt) {
      out.push({ type: 'build/report', report: p.report })
      c.play = null
      c.lastPlay = now
    }
    return out
  }
  if (style.publish && publishable(s)) return [...out, { type: 'build/publish' }]
  if (style.playtest && wantsPlaytest(s, c)) {
    out.push({ type: 'build/playtest' })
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
      const chip = chipFor(s, t, style)
      const owned = chip === 0 || harnessOf(s, chip) !== RAW
      if (chip !== t.chip && owned) out.push({ type: 'agents/chip', term: t.id, chip })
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
 * It plays the build when there is something to see: a tier it has not played, or a finished feature to stamp once
 * every bug it filed is fixed (a known blocker would only stop the run again).
 */
function wantsPlaytest(s: GameState, c: Coder): boolean {
  const b = s.build
  if (b.playtest || s.clock.sec - c.lastPlay < 20 || b.points <= 0) return false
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
  c.play = { at: s.clock.sec, endAt: s.clock.sec + Math.max(last + 1, report.seconds + 6), report, sent: 0 }
}
