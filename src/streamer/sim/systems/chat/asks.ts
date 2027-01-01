// Viewers who want something of him, one at a time: a question about what is on the stream, or a demand for something else
// (content/asks.ts has their words and his). He says one of his three answers, talks, or does what they want. Everything he
// says is said out loud, the asker answers him, and the misheard one goes round chat. An ask nobody answers fades, and
// costs nothing.
import {
  ANSWER_CHAT,
  DEMANDS,
  DEMAND_MET_CHAT,
  NEVERMIND_CHAT,
  OWN_WORDS_CHAT,
  QUESTIONS,
  QUOTE_CHAT,
  STILL_CHAT,
} from '../../../content/asks'
import { AFTER_DEMANDS, AFTER_QUESTIONS } from '../../../content/after'
import type { AnswerHow, AskDef, Want } from '../../../content/asks'
import type { AskAbout } from '../../../content/chat'
import { afterwards } from '../../afterwards'
import { chance, pick, randRange } from '../../rng'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { AUDIENCE, bump, sourceValue, wantedOnAir } from '../audience'
import { hasPane, shownOn } from '../desk'
import type { PaneId, Source } from '../desk/types'
import { openLine } from '../guests'
import { SENSES, handsFull, sayAloud } from '../senses'
import { LAUGHS, fill, remark, say } from './feed'
import { answersAsk } from './match'
import { chatter, hueOf } from './names'
import { allHold, biggerBet, buildOf, ofMaking } from './needs'
import { CHAT } from './tuning'
import type { Ask, AskEnd, Reply } from './types'

/** What the player aims at: the pointer first, else the selection. */
export const aim = (s: GameState): number | null => s.chat.pointed ?? s.chat.selected

/** The source a demand names, and the pane that shows it. */
const WANT_SOURCE: Partial<Record<Want, { src: Source; pane: PaneId }>> = {
  gacha: { src: 'gacha', pane: 'gacha' },
  deadwatch: { src: 'deadwatch', pane: 'deadwatch' },
  roblox: { src: 'roblox', pane: 'roblox' },
  terminal: { src: 'terminal', pane: 'term:1' },
}
/** What a question is about, from the source with most of the frame. */
const ABOUT: Partial<Record<Source, AskAbout>> = {
  gacha: 'gacha',
  deadwatch: 'deadwatch',
  terminal: 'code',
  roblox: 'game',
  empty: 'empty',
}

function mainSource(s: GameState): Source {
  const sh = s.audience.share
  return (Object.keys(sh) as Source[]).reduce((a, b) => (sh[b] > sh[a] ? b : a))
}

/** What viewers talk about, by what they mostly see. */
export const subject = (s: GameState): AskAbout => ABOUT[mainSource(s)] ?? 'any'

/**
 * The demand chat makes now: the frame is empty, or another source would do clearly better on stream. What has just been
 * put there, because chat wanted it or not, is left in peace for a while (CHAT.peaceSec): a bigger bet takes nothing off.
 */
function demandWant(s: GameState): Want | null {
  const sh = s.audience.share
  if (sh.empty >= 0.5) return 'anything'
  const main = mainSource(s)
  // A bigger bet only where one can be chosen (needs.ts), asked after the dice are drawn as they always were.
  if (main === 'gacha' && chance(s, 0.4) && biggerBet(s)) return 'bet'
  if (s.clock.sec - s.chat.air.at < CHAT.peaceSec) return null
  let best: Want | null = null
  let bestValue = sourceValue(s, main) * CHAT.demandEdge
  for (const [want, w] of Object.entries(WANT_SOURCE) as [Want, { src: Source; pane: PaneId }][]) {
    if (sh[w.src] >= CHAT.demandShare || !hasPane(s.desk, w.pane) || (afterwards(s) && w.src === 'terminal')) continue
    const v = afterwards(s) && w.src === 'roblox' ? AUDIENCE.finishedPlayed : wantedOnAir(s, w.src)
    if (v > bestValue) {
      best = want
      bestValue = v
    }
  }
  return best
}

/** What it speaks of is on the screen, and what it says holds. */
export const fits = (s: GameState, d: AskDef): boolean =>
  (!d.on || d.on.includes(buildOf(s))) && allHold(s, d.needs ?? []) && !(afterwards(s) && [d.text, ...d.honest, ...d.bluff, ...d.misheard].some(ofMaking))

/** One that fits and that nobody has asked all run. */
function unasked(s: GameState, defs: readonly AskDef[]): AskDef | null {
  const free = defs.filter((d) => !s.chat.asksSeen.includes(d.text) && fits(s, d))
  return free.length > 0 ? pick(s, free) : null
}

/** All that fit have been asked: the one asked longest ago comes round again. */
function oldest(s: GameState, defs: readonly AskDef[]): AskDef | null {
  const last = (d: AskDef): number => s.chat.asksSeen.lastIndexOf(d.text)
  return defs.filter((d) => fits(s, d)).sort((a, b) => last(a) - last(b))[0] ?? null
}

/** A question about what is on the stream, or about nothing on it, or a demand that names what would do better. */
export function newAsk(s: GameState): void {
  const wanted = chance(s, CHAT.demandOdds) || s.audience.share.empty >= 0.5 ? demandWant(s) : null
  const demand = wanted && unasked(s, wanted === 'roblox' && afterwards(s) ? AFTER_DEMANDS : DEMANDS[wanted])
  if (demand) return void openAsk(s, demand, wanted)
  const spending = s.money.rate.out > s.money.rate.in || s.audience.inputs.gacha.bet >= 2
  const about = subject(s)
  const own = afterwards(s) && (about === 'game' || about === 'code' || about === 'any') ? AFTER_QUESTIONS : QUESTIONS[about]
  const others = [...QUESTIONS.any, ...(spending ? QUESTIONS.money : [])]
  const [first, then] = chance(s, CHAT.aboutOdds) ? [own, others] : [others, own]
  // What he has only just done is asked about now or never.
  const now = own.filter((d) => d.needs === 'fell')
  const question = unasked(s, now) ?? unasked(s, first) ?? unasked(s, then) ?? oldest(s, [...own, ...others])
  if (question) openAsk(s, question)
}

/** Somebody asks. His three answers stand on the card in any order. */
export function openAsk(s: GameState, d: AskDef, wants: Want | null = null): Ask {
  const c = s.chat
  const from = chatter(s)
  const line = say(s, d.text, from, 'ask')
  const words = (t: string): string => fill(s, t, { name: from })
  const left: AnswerHow[] = ['honest', 'bluff', 'misheard']
  const replies: Reply[] = []
  while (left.length > 0) {
    const how = pick(c.dice, left)
    left.splice(left.indexOf(how), 1)
    replies.push({ how, say: words(d[how][0]), back: words(d[how][1]) })
  }
  // Never the same kind of answer twice: T had always misheard them, and "first 5 funny, then the same joke" (a newcomer, 2026-12-29).
  const { how } = pick(c.dice, replies.filter((r) => r.how !== c.tHow))
  c.tHow = how
  const now = s.clock.sec
  const ask: Ask = {
    id: line.id,
    from,
    hue: hueOf(from),
    text: d.text,
    keys: d.keys.split(' '),
    replies,
    t: replies.findIndex((r) => r.how === how),
    quote: d.misheard[2],
    wants,
    betAt: s.audience.inputs.gacha.bet,
    at: now,
    until: now + CHAT.askSec,
    stood: 0,
    talk: 0,
  }
  c.ask = ask
  c.asksSeen.push(d.text)
  c.today.asks++
  emit(s, { type: 'chat/ask', id: ask.id })
  return ask
}

/** The microphone hears speech now. Say lines are not the microphone: keys answer an ask with its reply keys. */
function micTalking(s: GameState): boolean {
  const v = s.senses
  return v.config.mic !== 'off' && v.voice.speaking && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec
}

/** A guest has asked him something meanwhile: the viewer's question stands back until that is answered. */
const waits = (s: GameState): boolean => openLine(s) !== null

export function tickAsk(s: GameState, dt: number): void {
  const c = s.chat
  const on = shownOn(s.desk).join()
  if (on !== c.air.on) c.air = { on, at: s.clock.sec }
  const { ask } = c
  if (!ask) return
  const full = handsFull(s)
  if (full || waits(s)) {
    ask.at += dt
    ask.until += dt
  }
  // T could have answered it all through the wave: once that is over it does not stay for another.
  if (full) ask.stood += dt
  else if (ask.stood >= CHAT.stoodSec) ask.until = Math.min(ask.until, s.clock.sec + CHAT.lastCallSec)
  if (ask.wants && met(s, ask, ask.wants)) return over(s, ask, 'met', CHAT.demandPoints)
  if (ask.id === aim(s) && micTalking(s) && (ask.talk += dt) >= CHAT.answerTalkSec) return ownWords(s, ask)
  if (s.clock.sec > ask.until) over(s, ask, 'faded', 0)
}

/** A demand is met when what it wants holds half the frame, the bet went up, or anything at all is on. */
function met(s: GameState, ask: Ask, wants: Want): boolean {
  const sh = s.audience.share
  switch (wants) {
    case 'anything':
      return sh.empty < 0.5
    case 'bet':
      return s.audience.inputs.gacha.bet > ask.betAt
    case 'cam':
      return sh.chat >= CHAT.demandShare
    default:
      return sh[WANT_SOURCE[wants]!.src] >= CHAT.demandShare
  }
}

/** The one T gives. */
export const tReply = (ask: Ask): number => ask.t ?? ask.replies.findIndex((r) => r.how === 'misheard')

/** What saying something to it is worth: whichever of the three it is, more the sooner. */
const worthOf = (s: GameState, ask: Ask): number =>
  ask.wants ? CHAT.excusePoints : CHAT.answerPoints * (0.5 + 0.5 * Math.max(0, (ask.until - s.clock.sec) / CHAT.askSec))

/** One of the three, by its key or a press. */
export function reply(s: GameState, option: number, id?: number): void {
  const { ask } = s.chat
  const r = ask?.replies[option]
  if (!ask || !r || (id !== undefined && id !== ask.id)) return
  sayAloud(s, r.say)
  s.chat.toAsker = s.senses.say.airUntil
  over(s, ask, 'answered', worthOf(s, ask), r)
}

/** T while a game has both his hands. */
export function replyInPlay(s: GameState): void {
  const option = s.chat.ask ? tReply(s.chat.ask) : -1
  reply(s, option)
}

const ownWords = (s: GameState, ask: Ask): void => over(s, ask, 'answered', worthOf(s, ask))

/**
 * Words he said or typed: one of the ask's own, or its asker's name, answers it. Whoever has a microphone on talks all the time; but a whole line that he typed
 * (`line`) with a question before his eyes is an answer, whatever is in it. ("own words did not answer, no sign on screen", a stranger, 2026-12-29)
 */
export function heardByAsker(s: GameState, words: readonly string[], line: boolean): void {
  const { ask } = s.chat
  if (!ask || waits(s)) return
  const his = line && words.length > 1 && s.clock.sec - ask.at >= CHAT.ownAfterSec
  if (his || answersAsk(words, ask.keys, ask.from)) ownWords(s, ask)
}

function over(s: GameState, ask: Ask, end: AskEnd, points: number, r: Reply | null = null): void {
  const c = s.chat
  const now = s.clock.sec
  c.ask = null
  if (c.selected === ask.id) c.selected = null
  if (c.pointed === ask.id) c.pointed = null
  c.nextAsk = now + randRange(s, CHAT.askGap[0], CHAT.askGap[1])
  if (end !== 'faded') {
    c.closed.push({ at: now })
    c.today.answered++
    bump(s, points, 'answer')
  }
  emit(s, { type: 'chat/askClosed', ask, end, reply: r })
  if (r) talkOfIt(s, ask, r)
  else if (end === 'faded') {
    if (chance(c.dice, 0.5)) remark(s, NEVERMIND_CHAT, 1, { from: ask.from })
  } else {
    remark(s, end === 'met' ? DEMAND_MET_CHAT : OWN_WORDS_CHAT, 1, { from: ask.from, paint: 'mention' })
    remark(s, end === 'met' ? DEMAND_MET_CHAT : ANSWER_CHAT.honest, 2)
  }
}

/** Once he has said it: the asker has his answer, and everybody has the misheard one. */
function talkOfIt(s: GameState, ask: Ask, r: Reply): void {
  const c = s.chat
  const lands = r.say.length / CHAT.lettersPerSec
  const after = ([a, b]: readonly [number, number]): [number, number] => [lands + a, lands + b]
  const back = after(CHAT.backDelay)
  c.echoes.push({ at: s.clock.sec + randRange(c.dice, back[0], back[1]), text: r.back, from: ask.from, paint: 'mention', re: r.say })
  if (r.how === 'misheard') quoted(s, ask.quote, lands)
  else remark(s, ANSWER_CHAT[r.how], 2, { delay: after(CHAT.crowdDelay) })
}

/** What he misheard goes round, from `lands` seconds from now: chat laughs, says it back, and somebody cannot let it go. */
export function quoted(s: GameState, quote: string, lands: number): void {
  const vars = { quote }
  const after = ([a, b]: readonly [number, number]): [number, number] => [lands + a, lands + b]
  s.chat.laughs = s.clock.sec + lands + CHAT.laughSec
  remark(s, LAUGHS, CHAT.laughs, { delay: after([0, 2.2]) })
  remark(s, QUOTE_CHAT.slice(0, 1), 1, { vars, delay: after(CHAT.crowdDelay), rest: 0 })
  remark(s, QUOTE_CHAT.slice(1), CHAT.quotes - 1, { vars, delay: after(CHAT.crowdDelay) })
  remark(s, STILL_CHAT, 1, { vars, delay: CHAT.stillDelay })
}
