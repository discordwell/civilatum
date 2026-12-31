// The terminals: the player types a prompt and presses Enter, and Claude builds VIBESLOP from it. Every hand on them is
// an action; the rules live in jobs.ts, the words in words.ts.
import { cursorAt, pressKey } from '../../../../ui/typing/model'
import { EVENT_REPLIES, FIX_REPLIES, TIER_REPLIES, TYPE_AHEAD } from '../../../content/coding'
import { afterwards } from '../../afterwards'
import { dayOne } from '../../dayOne'
import { chance } from '../../rng'
import type { Action, GameState, System } from '../../types'
import { emit } from '../../util'
import { feedAudience } from '../audience'
import { addPane } from '../desk'
import { bugsOf, publishable, unstamped } from '../build'
import { notePromptKey } from '../senses'
import {
  agentMoment,
  answer,
  breakOff,
  canStart,
  codeAtWork,
  codeTyped,
  guestBrief,
  nextUp,
  resuggest,
  ticketFor,
  showingTurn,
  slam,
  startJob,
  steer,
  termOf,
  tickJobs,
  working,
} from './jobs'
import { toTheChair } from './chair'
import { metInGame, tickActing, trustOver } from './own'
import { AGENTS } from './tuning'
import type { AgentsAction, AgentsDay, TermNo, Terminal } from './types'
import { fill, heard, justSaid, lettersToSend, print, promptPower, say, unsaid } from './words'

export { AGENTS }
export { burnRate, jobLeft, leaveGone, nextSlamSec, nextUp, showingTurn, speedOf, startCost, termOf, ticketFor, working } from './jobs'
export { restsNow } from './chair'
export { lettersToSend, promptPower } from './words'

const isAgents = (a: Action): a is AgentsAction => a.type.startsWith('agents/')

/** The toast Fast shows as it comes on. */
const fastOn = (): string => `Fast: ${AGENTS.fastSpeed}x the speed, ${AGENTS.fastCost}x the money`

const freshDay = (): AgentsDay => ({
  jobs: 0, points: 0, cost: 0, prompts: 0, chars: 0, steers: 0, slams: 0, typingSec: 0,
})

/** Open the lowest free terminal, 1 to 4, and its window. */
function openTerminal(s: GameState): void {
  const a = s.agents
  const id = ([1, 2, 3, 4] as const).find((n) => !a.terminals.some((t) => t.id === n)) as TermNo
  const t: Terminal = {
    id,
    feature: null,
    prompt: { text: '', kind: 'first', rung: 'calm', feature: null, at: 0 },
    saved: null,
    job: null,
    interrupts: 0,
    fade: 0,
    lines: [],
    lineLeft: 0,
    idleSec: 0,
    script: null,
    event: null,
    scene: null,
  }
  resuggest(s, t)
  a.terminals.push(t)
  a.terminals.sort((x, y) => x.id - y.id)
  addPane(s, `term:${id}`)
}

export const agentsSystem: System = {
  id: 'agents',
  init(s) {
    s.agents = {
      terminals: [],
      fast: false,
      paused: false,
      burn: { perSec: 0, minute: 0, spent: 0, record: 0 },
      lastKeyAt: -1e9,
      everSent: false,
      clean: 0,
      sceneFrom: 0,
      dice: { rng: (s.seed ^ 0x5bd1e995) | 0 },
      said: {},
      today: freshDay(),
      yes: 0,
      own: [],
      ownBugs: [],
      title: null,
      tape: null,
      guys: 0,
      acting: [],
    }
  },
  onDayStart(s) {
    const a = s.agents
    a.today = freshDay()
    trustOver(s)
    if (afterwards(s)) return
    if (!dayOne(s) && a.terminals.length === 0) openTerminal(s)
    feedCode(s)
  },
  // Jobs wait overnight where they stopped (nothing runs off stream); clock times start again at 0. An idle terminal's
  // idle time carries on: it asked its question once for this idle stretch, and a new day does not make it ask again.
  onGoLive(s) {
    const a = s.agents
    a.lastKeyAt = -1e9
    a.burn = { ...a.burn, perSec: 0, minute: 0, spent: 0 }
    if (afterwards(s)) return
    a.sceneFrom = AGENTS.sceneFirstSec
    // One terminal the first day with Claude, then a second, for whoever has not found the + (the balance pass: the money was
    // there from day 3 and the ordinary player never opened one).
    if (s.clock.day === AGENTS.secondOnDay && a.terminals.length === 1) {
      openTerminal(s)
      emit(s, { type: 'agents/notice', text: 'claude 2 is up. Two prompts at once.' })
    }
    for (const t of a.terminals) {
      t.scene = null
      t.interrupts = 0
      t.fade = 0
      t.lineLeft = 0
      // Regression (a newcomer, 2026-12-29): a question left open at midnight took no answer the next day, by key or by click, until that day's clock had passed the second it came up at.
      if (t.job?.pass.ask) t.job.pass.ask.since = 0
      if (t.prompt.at === 0 && t.prompt.kind !== 'steer') resuggest(s, t)
    }
    feedCode(s)
  },
  tick(s, dt) {
    if (afterwards(s)) return
    tickJobs(s, dt)
    tickActing(s, dt)
    feedCode(s)
  },
  handle(s, a) {
    if (!isAgents(a)) return false
    if (afterwards(s)) toTheChair(s, a)
    else act(s, a)
    return true
  },
  onEvent(s, ev) {
    if (afterwards(s)) return
    if (ev.type === 'build/playtest') metInGame(s)
    if (ev.type === 'build/tier') {
      // A new build: one idle terminal's next suggestion cheers it, and Claude says it is playable.
      const t = speaker(s)
      if (!t) return
      print(t, fill(TIER_REPLIES[ev.tier] ?? '', { left: unstamped(s).length }), 'reply')
      if (t.prompt.at === 0 && t.prompt.kind !== 'steer') {
        t.event = 'tierUp'
        resuggest(s, t)
      }
    } else if (ev.type === 'build/bug' && ev.status === 'known') {
      // He has just found it: what he was going to say about something else gives way to that.
      for (const t of s.agents.terminals) {
        const f = t.prompt.at === 0 && t.prompt.kind === 'event' ? ticketFor(s, t) : null
        if (f && bugsOf(s, f, 'known').length > 0) resuggest(s, t)
      }
    } else if (ev.type === 'build/report') {
      // A fix that did not hold shows its true colours: the terminal on that feature says so.
      for (const bug of ev.back) {
        const onIt = s.agents.terminals.find((x) => x.feature !== null && bugsOf(s, x.feature, 'hidden').includes(bug))
        const t = onIt ?? s.agents.terminals[0]
        if (t) print(t, `IT'S BACK. ${FIX_REPLIES[bug].back}`, 'error')
      }
      const t = speaker(s)
      if (t && ev.stamped.length > 0 && publishable(s)) print(t, 'Every feature is clean. It is ready.', 'reply')
    }
  },
}

/** The Claude that has a word on the whole project: one with nothing to do. */
const speaker = (s: GameState): Terminal | undefined =>
  s.agents.terminals.find((x) => !x.job && x.prompt.at === 0) ?? s.agents.terminals[0]

/** What chat sees of the code now: at work (with the audience's grace after), or a prompt being typed (none after). */
const feedCode = (s: GameState): void => feedAudience(s, { codeCan: codeAtWork(s), codeTyping: codeTyped(s) })

/** Crashed: it takes no keys until it is back up. */
const down = (t: Terminal): boolean => t.scene?.kind === 'crash'

function refuse(s: GameState, term: number | null, why: string): void {
  emit(s, { type: 'agents/refused', term, why })
}

function act(s: GameState, a: AgentsAction): void {
  const st = s.agents
  const live = s.clock.phase === 'live'
  switch (a.type) {
    case 'agents/key':
    case 'agents/mash': {
      const t = termOf(s, a.term)
      if (!t || !live || down(t)) return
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
      const t = termOf(s, a.term)
      if (!t || !live || !(a.to >= 0 && a.to < t.prompt.at)) return
      t.prompt.at = Math.floor(a.to)
      st.lastKeyAt = s.clock.sec
      return
    }
    case 'agents/send': {
      const t = termOf(s, a.term)
      if (t && live && !down(t)) send(s, t)
      return
    }
    case 'agents/answer': {
      const t = termOf(s, a.term)
      if (t?.job?.pass.ask?.state === 'asking' && live && !down(t)) answer(s, t, a.allow, a.always)
      return
    }
    case 'agents/fast': {
      if (st.fast === a.on) return
      st.fast = a.on
      emit(s, { type: 'agents/notice', text: a.on ? fastOn() : 'Regular' })
      if (justSaid(s, [...EVENT_REPLIES.fastOn, ...EVENT_REPLIES.fastOff], AGENTS.switchSec)) return
      for (const t of st.terminals) if (t.job) print(t, say(s, EVENT_REPLIES[a.on ? 'fastOn' : 'fastOff']), 'reply')
      return
    }
    case 'agents/pause': {
      if (st.paused === a.paused) return
      st.paused = a.paused
      const jobs = st.terminals.filter((t) => t.job)
      for (const t of jobs) print(t, say(s, EVENT_REPLIES[a.paused ? 'pause' : 'unpause']), 'reply')
      if (a.paused && jobs.length >= AGENTS.pauseMoment && live) agentMoment(s, jobs[0]!, 'pause', 1, 3, 'pause')
      return
    }
    case 'agents/open':
      if (st.terminals.length === 0) return // no Claude yet
      if (st.terminals.length >= AGENTS.maxTerminals) return refuse(s, null, 'Four terminals is all the desk holds.')
      openTerminal(s)
      return
  }
}

/** The line as far as he typed it, without a word he had not finished. */
const wholeWords = ({ text, at }: Terminal['prompt']): string => (/^\w/.test(text.slice(at)) ? text.slice(0, at).replace(/\S+$/, '') : text.slice(0, at)).trim()

/**
 * He types ahead, as one does with the real one: Claude does it when he is done with what he is at. False when something is in line already. Until 2026-12-29
 * every prompt on top of a job threw him off it, and whoever went to play his own game left three sleeping Claudes behind: "I feel punished for playing".
 */
function waitsInLine(s: GameState, t: Terminal): boolean {
  const p = t.prompt, feature = t.next ? null : nextUp(s, t)
  if (!feature) return false
  t.next = { text: wholeWords(p), feature, power: guestBrief(s, promptPower(p.at)), rung: p.rung }
  s.agents.today.prompts++
  s.agents.today.chars += p.at
  print(t, say(s, EVENT_REPLIES.inLine), 'reply')
  resuggest(s, t)
  return true
}

/**
 * Enter in a terminal. Idle, or at work on something he gave himself: the prompt starts a job. Busy: a steer, if a wrong
 * turn is showing and this is its steer; else it waits its turn, and one more on top of that is a slam.
 */
function send(s: GameState, t: Terminal): void {
  const a = s.agents
  const p = t.prompt
  if (lettersToSend(p) > 0) return refuse(s, t.id, 'Type a little more first.')
  const said = p.text.slice(0, p.at)
  if (t.job && (!t.job.own || p.kind === 'steer')) {
    print(t, said, 'you')
    heard(s, p.row ?? p.text)
    emit(s, { type: 'agents/sent', said: wholeWords(p) })
    if (p.kind === 'steer' && showingTurn(t.job)) steer(s, t)
    else if (!waitsInLine(s, t)) slam(s, t)
    return
  }
  if (t.job && canStart(s)) breakOff(s, t)
  const feature = nextUp(s, t)
  // A fix typed for a bug fixed meanwhile says so.
  if (!feature) return refuse(s, t.id, `${p.kind === 'fix' ? 'That bug is fixed already. ' : ''}Nothing left to build.`)
  const chars = p.at
  const order = { feature, power: guestBrief(s, promptPower(chars)), rung: p.rung, kickoff: !a.everSent }
  print(t, said, 'you')
  const you = t.lines[t.lines.length - 1]!
  if (!startJob(s, t, order)) {
    // A start the balance refuses keeps the prompt for another Enter, so its words are not shown twice.
    const i = t.lines.indexOf(you)
    if (i >= 0) t.lines.splice(i, 1)
    // The refusal was printed under the prompt, so print() could not see the same refusal above it: said once.
    const [before, now] = t.lines.slice(-2)
    if (before?.kind === 'error' && now?.kind === 'error' && before.text === now.text) t.lines.pop()
    return
  }
  heard(s, p.row ?? p.text)
  emit(s, { type: 'agents/sent', said: wholeWords(p) })
  a.everSent = true
  a.today.prompts++
  a.today.chars += chars
  // His ladder ends in an apology: after a prompt in caps the next line may say sorry.
  if (p.rung === 'caps' && chance(a.dice, 0.4)) t.event = 'apology'
  if (a.today.prompts === 2 && unsaid(s, TYPE_AHEAD)) print(t, say(s, [TYPE_AHEAD]), 'reply')
  resuggest(s, t)
}
