// The agents system: terminals the player prompts, harnesses built on the bench, and the jobs that build VIBESLOP
// (harness.md 3 to 11). Every hand on it is an action; the rules live in jobs.ts and cards.ts, the words in words.ts.
import { cursorAt, pressKey } from '../../../../ui/typing/model'
import { chance } from '../../rng'
import type { Action, GameState, System } from '../../types'
import { emit } from '../../util'
import { feedAudience } from '../audience'
import { addPane, removePane } from '../desk'
import { TIERS } from '../../../builds'
import { bugsOf, featureOpen, unstamped } from '../build'
import { notePromptKey } from '../senses'
import { CARDS, presetHarness, runnable } from './cards'
import {
  agentMoment,
  answer,
  codeAtWork,
  codeTyped,
  guestBrief,
  harnessOf,
  heldAgents,
  resuggest,
  showingTurn,
  slam,
  startJob,
  steer,
  termOf,
  tickJobs,
  ticketFor,
} from './jobs'
import { buy } from './shop'
import { AGENTS, STRAPS } from './tuning'
import type { AgentsAction, AgentsDay, CardKind, TermNo, Terminal } from './types'
import { eventReply, lettersToSend, print, promptPower, rambleOf } from './words'

export { AGENTS, STRAPS }
export {
  CARDS,
  RAW,
  agentShare,
  SPELLS,
  SPELL_PRESETS,
  cardNotes,
  cardsInWords,
  compile,
  coordinated,
  peakAgents,
  presetHarness,
  runnable,
  workSec,
} from './cards'
export { UNLOCKS, buy, grant, lockLabel, owns, shopItems, unlockStatus } from './shop'
export type { Unlock, UnlockId } from './shop'
export {
  BROKE_WAY_BACK,
  agentsWanted,
  burnRate,
  canCode,
  codeAtWork,
  codeTyped,
  greenfield,
  harnessBurn,
  harnessOf,
  heldAgents,
  newProject,
  nextSlamSec,
  showingTurn,
  speedOf,
  stageLeft,
  startCost,
  termOf,
  ticketFor,
} from './jobs'
export { lettersToSend, promptPower, rambleOf, stageBanner } from './words'
export { gauges } from './measure'

const isAgents = (a: Action): a is AgentsAction => a.type.startsWith('agents/')

/**
 * The toast fast mode shows as it comes on, read from the tuning when the switch is pressed. Regression (verify-
 * tidysim-w3f-r1): it was written out as 2.5x and 5x and went on saying so after fast mode became 2x for 2.5x.
 */
const fastOn = (): string => `Fast mode: ${AGENTS.fastSpeed}x the speed, ${AGENTS.fastCost}x the money a second`

function freshDay(): AgentsDay {
  const byHarness = [0, 1, 2, 3].map(() => ({ jobs: 0, points: 0, cost: 0, bugs: 0 }))
  return { jobs: 0, points: 0, cost: 0, prompts: 0, chars: 0, steers: 0, slams: 0, typingSec: 0, byHarness }
}

function newTerminal(s: GameState, id: TermNo): Terminal {
  const t: Terminal = {
    id,
    feature: null,
    chip: s.agents.harnesses.length > 0 ? 1 : 0,
    form: 'short',
    prompt: { text: '', kind: 'first', rung: 'calm', feature: null, at: 0 },
    saved: null,
    job: null,
    auto: false,
    autoLeft: 0,
    autoSec: 0,
    interrupts: 0,
    fade: 0,
    lines: [],
    lineLeft: 0,
    idleSec: 0,
    waitSec: 0,
    script: null,
    event: null,
  }
  resuggest(s, t)
  return t
}

/** Open the lowest free terminal, 1 to 4, and its window. */
function openTerminal(s: GameState): Terminal | null {
  const a = s.agents
  if (a.terminals.length >= AGENTS.maxTerminals) return null
  const id = ([1, 2, 3, 4] as const).find((n) => !a.terminals.some((t) => t.id === n))!
  const t = newTerminal(s, id)
  a.terminals.push(t)
  a.terminals.sort((x, y) => x.id - y.id)
  addPane(s, `term:${id}`)
  return t
}

export const agentsSystem: System = {
  id: 'agents',
  init(s) {
    const cards: CardKind[] = ['builder']
    s.agents = {
      terminals: [],
      // One Builder, not COOK IT's recipe with what a new run owns (a Builder and a tired Builder after it): that strap
      // is worse than one Builder on Speed, Cost and Bugs, and better only on Hands (play3-season, run 2's day 1).
      harnesses: [{ spell: 'COOK IT', head: false, slots: ['builder', ...Array<null>(STRAPS.lanyard.slots - 1).fill(null)] }],
      cards,
      strap: 'lanyard',
      fast: false,
      paused: false,
      firsts: { swarm: false, conductor: false },
      burn: { perSec: 0, minute: 0, spent: 0, record: 0 },
      lastKeyAt: -1e9,
      everSent: false,
      tierSeen: 0,
      dice: { rng: (s.seed ^ 0x5bd1e995) | 0 },
      today: freshDay(),
      yesterday: null,
    }
    openTerminal(s) // term:1, which the default desk already shows
  },
  onDayStart(s) {
    const a = s.agents
    if (s.clock.day > 1) a.yesterday = a.today
    a.today = freshDay()
    feedCode(s)
  },
  // Jobs wait overnight where they stopped (nothing runs off stream); clock times start again at 0. An idle terminal's
  // idle time carries on: it asked its question once for this idle stretch, and a new day does not make it ask again.
  onGoLive(s) {
    const a = s.agents
    a.lastKeyAt = -1e9
    a.burn = { ...a.burn, perSec: 0, minute: 0, spent: 0 }
    for (const t of a.terminals) {
      t.interrupts = 0
      t.fade = 0
      t.lineLeft = 0
      if (t.prompt.at === 0 && t.prompt.kind !== 'steer') resuggest(s, t)
    }
    feedCode(s)
  },
  tick(s, dt) {
    tickJobs(s, dt)
    feedCode(s)
  },
  handle(s, a) {
    if (!isAgents(a)) return false
    act(s, a)
    return true
  },
  onEvent(s, ev) {
    if (ev.type === 'build/tier') {
      // A new build: one idle terminal's next suggestion cheers it, and the agents say it is playable.
      const t = s.agents.terminals.find((x) => !x.job && x.prompt.at === 0) ?? s.agents.terminals[0]
      if (!t) return
      const line = eventReply(s, 'tierUp', { tier: TIERS[ev.tier]!.title, left: unstamped(s).length }, ev.tier)
      if (line) print(t, line, 'reply')
      if (t.prompt.at === 0 && t.prompt.kind !== 'steer') {
        t.event = 'tierUp'
        resuggest(s, t)
      }
    } else if (ev.type === 'build/report') {
      // A fix that did not hold shows its true colours: the terminal on that feature says so.
      for (const bug of ev.back) {
        const onIt = s.agents.terminals.find((x) => x.feature !== null && bugsOf(s, x.feature, 'hidden').includes(bug))
        const t = onIt ?? s.agents.terminals[0]
        if (t) print(t, `IT'S BACK. Reopened: the fix covered one case, not the one you drove.`, 'error')
      }
    }
  },
}

/** What chat sees of the code now: at work (with the audience's grace after), or a prompt being typed (none after). */
const feedCode = (s: GameState): void => feedAudience(s, { codeCan: codeAtWork(s), codeTyping: codeTyped(s) })

function refuse(s: GameState, term: number | null, why: string): void {
  emit(s, { type: 'agents/refused', term, why })
}

function act(s: GameState, a: AgentsAction): void {
  const st = s.agents
  const live = s.clock.phase === 'live'
  const bench = s.clock.phase === 'bench'
  switch (a.type) {
    case 'agents/key':
    case 'agents/mash': {
      const t = termOf(s, a.term)
      if (!t || !live) return
      const p = t.prompt
      if (a.type === 'agents/key') {
        const r = pressKey(p.text, p.at, a.key)
        if (r.kind !== 'right' && r.kind !== 'complete') return
        p.at = r.to
      } else {
        if (!(a.keys > 0) || p.at >= p.text.length) return
        p.at = cursorAt(p.text, Math.min(p.text.length, p.at + Math.floor(a.keys) * AGENTS.mashChars))
      }
      st.lastKeyAt = s.clock.sec
      notePromptKey(s, { mash: a.type === 'agents/mash', words: p.text.split(/\s+/) })
      return
    }
    case 'agents/back': {
      // (verify-tidyui-w3f-r1) Option+Backspace takes back a word: the typed part only shrinks.
      const t = termOf(s, a.term)
      if (!t || !live || !(a.to >= 0 && a.to < t.prompt.at)) return
      t.prompt.at = Math.floor(a.to)
      st.lastKeyAt = s.clock.sec
      return
    }
    case 'agents/send': {
      const t = termOf(s, a.term)
      if (!t || !live) return
      send(s, t)
      return
    }
    case 'agents/form': {
      const t = termOf(s, a.term)
      if (!t || t.form === a.form) return
      t.form = a.form
      if (t.prompt.kind !== 'steer') resuggest(s, t)
      return
    }
    case 'agents/chip': {
      const t = termOf(s, a.term)
      if (!t || a.chip < 0 || a.chip > st.harnesses.length) return
      t.chip = a.chip
      if (t.prompt.at === 0 && t.prompt.kind !== 'steer' && t.prompt.kind !== 'event') resuggest(s, t)
      return
    }
    case 'agents/assign': {
      const t = termOf(s, a.term)
      if (!t) return
      if (a.feature && !featureOpen(s, a.feature) && bugsOf(s, a.feature, 'known').length === 0)
        return refuse(s, t.id, 'That feature is not open yet.')
      t.feature = a.feature
      if (t.prompt.at === 0 && t.prompt.kind !== 'steer') resuggest(s, t)
      return
    }
    case 'agents/answer': {
      const t = termOf(s, a.term)
      if (!t?.job?.pass?.ask || t.job.pass.ask.state !== 'asking' || !live) return
      answer(s, t, a.allow)
      return
    }
    case 'agents/stop': {
      const t = termOf(s, a.term)
      if (!t?.auto) return
      t.auto = false
      print(t, 'Stopping after this ticket.', 'reply')
      return
    }
    case 'agents/fast':
      if (st.fast === a.on) return
      st.fast = a.on
      for (const t of st.terminals) if (t.job) print(t, eventReply(s, a.on ? 'fastOn' : 'fastOff') ?? '', 'reply')
      emit(s, { type: 'agents/notice', text: a.on ? fastOn() : 'Regular mode' })
      return
    case 'agents/pause': {
      if (st.paused === a.paused) return
      const held = heldAgents(s)
      st.paused = a.paused
      const said = eventReply(s, a.paused ? 'pause' : 'unpause', { n: held }) ?? ''
      for (const t of st.terminals) if (t.job) print(t, said, 'reply')
      // (harness.md 13) PAUSE IT with six or more agents running is a moment: PAUSE PAUSE PAUSE IT PAUSE IT.
      if (a.paused && held >= 6 && live) agentMoment(s, st.terminals.find((t) => t.job) ?? null, 'pause', 1, 3, 'pause')
      return
    }
    case 'agents/open':
      if (!openTerminal(s)) refuse(s, null, 'Four terminals is all the desk holds.')
      return
    case 'agents/close': {
      const t = termOf(s, a.term)
      if (!t) return
      if (t.job || t.auto || st.terminals.length === 1)
        return refuse(s, t.id, 'Only an idle terminal can close, and one stays.')
      st.terminals = st.terminals.filter((x) => x !== t)
      removePane(s, `term:${t.id}`)
      return
    }
    case 'agents/slot':
    case 'agents/head':
    case 'agents/spell': {
      if (!bench) return refuse(s, null, 'Harnesses are built on the bench.')
      const h = st.harnesses[a.harness - 1]
      if (!h) return
      if (a.type === 'agents/slot') {
        if (a.slot < 0 || a.slot >= h.slots.length) return
        if (a.card && !st.cards.includes(a.card)) return refuse(s, null, `No ${CARDS[a.card].name} card yet.`)
        h.slots[a.slot] = a.card
      } else if (a.type === 'agents/head') {
        const ring = STRAPS[st.strap].head && st.cards.includes('conductor')
        if (a.on && !ring) return refuse(s, null, 'The Conductor needs a head ring.')
        h.head = a.on
      } else if (a.preset) st.harnesses[a.harness - 1] = presetHarness(a.spell, st.cards, st.strap)
      else h.spell = a.spell
      return
    }
    case 'agents/buy':
      if (!bench) return refuse(s, null, 'Harness tech is bought on the bench.')
      buy(s, a.id)
      return
  }
}

/**
 * Enter in a terminal. Idle: the prompt starts a job on the harness its chip names. Busy: a steer, if a wrong turn is
 * showing and this is its steer; anything else is a slam.
 */
function send(s: GameState, t: Terminal): void {
  const a = s.agents
  const p = t.prompt
  if (lettersToSend(p) > 0) return refuse(s, t.id, 'Type a little more first.')
  const said = p.text.slice(0, p.at)
  if (t.job) {
    print(t, said, 'you')
    if (p.kind === 'steer' && showingTurn(t.job)) steer(s, t)
    else slam(s, t)
    return
  }
  const h = harnessOf(s, t.chip)
  if (!runnable(h)) return refuse(s, t.id, 'That harness has no Builder.')
  const feature = ticketFor(s, t)
  // A fix typed for a bug fixed meanwhile says so (play3-season: it said "Nothing left to build.").
  if (!feature) return refuse(s, t.id, `${p.kind === 'fix' ? 'That bug is fixed already. ' : ''}Nothing left to build.`)
  const auto = t.chip > 0 && h.head && a.cards.includes('conductor') && STRAPS[a.strap].head
  const chars = p.at
  const order = { chip: t.chip, feature, power: guestBrief(s, promptPower(chars)), ramble: rambleOf(chars), auto }
  print(t, said, 'you')
  const you = t.lines[t.lines.length - 1]!
  if (!startJob(s, t, { ...order, rung: p.rung, kickoff: !a.everSent })) {
    // A start the balance refuses keeps the prompt for another Enter, so its words are not shown twice.
    const i = t.lines.indexOf(you)
    if (i >= 0) t.lines.splice(i, 1)
    // The refusal was printed under the prompt, so print() could not see the same refusal above it: said once.
    const [before, now] = t.lines.slice(-2)
    if (before?.kind === 'error' && now?.kind === 'error' && before.text === now.text) t.lines.pop()
    return
  }
  a.everSent = true
  a.today.prompts++
  a.today.chars += chars
  t.auto = auto
  t.autoSec = 0
  // His ladder ends in an apology (research/prompts.md 13): after a prompt in caps the next line may say sorry.
  if (p.rung === 'caps' && chance(a.dice, 0.4)) t.event = 'apology'
  resuggest(s, t)
}
