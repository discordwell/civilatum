// An ordinary day has something of its own. Once a day, from day 3 on, on a day without a guest, in the middle of it: another
// channel sends its viewers over, or something happens. It has chat to itself for most of a minute, there is one thing to say to
// it, and it takes no keys from anything. What is said is content/happenings, and it is a script, not a pool.
import { HAPPENINGS, RAIDS, goingBy, isRaider, showOf } from '../../../content/happenings'
import type { Choice, HappeningId, Item, Raider } from '../../../content/happenings/script'
import { CHANNELS } from '../../../content/login'
import { afterwards } from '../../afterwards'
import { rand, randRange } from '../../rng'
import type { Dice } from '../../rng'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { showingTurn } from '../agents/jobs'
import { bump, gainFans, interestRate, viewerBurst } from '../audience'
import { ceremony, titleUp } from '../build'
import { alertLine, chatIsCalm, chatIsFree, chatWaits, goesRound, nothingLouder, says } from '../chat'
import { CLOCK } from '../clock'
import { bigWinOn } from '../gacha'
import { gripped, onARun } from '../gacha/duel'
import { writesToday } from '../guests'
import { letterLies, writesTomorrow } from '../inbox'
import { SENSES, handsFull, handsOnGame, holdFace, midLine, sayAloud, soundKey } from '../senses'
import { computerOff } from './off'
import { crowd, next, sees, types } from './play'
import { HAPPENING } from './tuning'
import type { Been, OpenAsk, Scene } from './types'

export { HAPPENING }

const T = HAPPENING

function shuffled<X>(d: Dice, of: readonly X[]): X[] {
  const left = [...of]
  const out: X[] = []
  while (left.length > 0) out.push(...left.splice(Math.floor(rand(d) * left.length), 1))
  return out
}

/** The raids and the rest take turns, as long as there are both. */
function inTurn(d: Dice): HappeningId[] {
  const raids = shuffled(d, HAPPENINGS.filter(isRaider))
  const rest = shuffled(d, HAPPENINGS.filter((k) => !isRaider(k)))
  const [a, b] = rand(d) < 0.5 ? [raids, rest] : [rest, raids]
  return raids.flatMap((_, i) => [a[i], b[i]]).filter((k) => k !== undefined)
}

/** The one that is on, or null. */
export const happeningOn = (s: GameState): Scene | null => s.happening.on

/**
 * Nothing of it is on the stream, and its question waits with it: he goes for ten in a row against Gamblor, or a light wants his face. Until 2026-12-29 the
 * restart window stood over Gamblor's eyes through a whole run, its seconds stopped at 0:08.
 */
export const isAside = (s: GameState): boolean => s.happening.on !== null && !computerOff(s) && (gripped(s) || s.lights.on !== null)

const openAsk = (s: GameState): OpenAsk | null => (s.clock.phase === 'live' ? (s.happening.on?.ask ?? null) : null)

/** What he can answer to now. A question on its card in chat's tray stays there under a light. */
export const askedNow = (s: GameState): OpenAsk | null =>
  gripped(s) || (s.happening.on?.kind === 'restart' && isAside(s)) ? null : openAsk(s)

/** Where T's ready answer stands in it. */
export const readyOf = (a: OpenAsk): number => Math.max(0, a.choices.findIndex((c) => c.id === a.ready))

export const happeningSystem: System = {
  id: 'happening',
  init(s) {
    const dice = { rng: (s.seed ^ 0x68617070) | 0 } // 'happ'
    s.happening = { dice, order: inTurn(dice), on: null, been: [], due: null, after: null, quote: null, typed: 0 }
  },
  onGoLive(s) {
    const h = s.happening
    h.on = null
    h.due = s.clock.day >= T.fromDay ? randRange(h.dice, T.due[0], T.due[1]) : null
    const last = h.been.at(-1)
    h.after = null
    if (last?.day !== s.clock.day - 1) return
    const queue = [...goingBy(showOf(last.kind).morning, last.answer)]
    h.after = { from: T.morningSec, queue, wait: 0, alone: false }
    chatWaits(s, T.morningSec, queue.reduce((sec, x) => sec + spoken(x), 0))
  },
  tick(s, dt) {
    const h = s.happening
    if (h.on) return play(s, h.on, dt)
    if (h.after) return echoes(s, dt)
    if (h.due !== null && s.clock.sec >= h.due && breath(s)) {
      h.due = null
      let kind = h.order.find((k) => fits(s, k))
      // The days after his game is out have no end, and what has been comes again.
      if (!kind && afterwards(s)) kind = (h.order = inTurn(h.dice)).find((k) => fits(s, k))
      if (!kind) return
      writesTomorrow(s)
      begin(s, kind)
    }
  },
  handle(s, a) {
    if (a.type === 'happening/typed') {
      s.happening.typed = s.clock.day
      return true
    }
    if (a.type !== 'happening/answer') return false
    const ask = openAsk(s)
    const c = ask?.id === a.id ? ask.choices[a.option] : undefined
    if (c && c.id === ask?.faces?.grin) {
      holdFace(s, 'happy', SENSES.emoteSec)
      answer(s, c.id)
    } else if (c) {
      sayAloud(s, c.say)
      answer(s, c.id, c.say)
    }
    return true
  },
  onEvent(s, ev) {
    if (ev.type === 'chat/askClosed' && ev.reply?.how === 'misheard') s.happening.quote = { day: s.clock.day, text: ev.ask.quote }
    const ask = openAsk(s)
    if (!ask) return
    const to = `happening:${ask.id}`
    const ready = ask.choices[readyOf(ask)]!
    switch (ev.type) {
      // T, or the line that stood ready, said by the page. It was meant for it, whatever has come between.
      case 'stream/calledOut':
        return ev.to === to ? answer(s, ready.id, ready.say) : undefined
      case 'stream/said':
        return ev.to === to ? answer(s, ready.id) : undefined
      case 'stream/words':
        return ev.final && askedNow(s) ? hears(s, ask, ev.words, ev.raw) : undefined
      case 'stream/gesture':
        return ask.faces && ev.valence !== 0 && askedNow(s) ? answer(s, ev.valence > 0 ? ask.faces.grin : ask.faces.rage) : undefined
    }
  },
  onDayEnd(s) {
    const h = s.happening
    if (h.on) over(s, h.on)
    h.after = null
  },
}

// ---------- when ----------

const guestToday = ({ guests }: GameState): boolean => guests.today.guests.length > 0

/**
 * A good moment: no title is to come, Claude goes the right way, and chat has done with the last thing. A name to shout out and a
 * thing on trial are there half the day, and their time stands still meanwhile: until 2026-12-29 it waited for them, and came late.
 */
const calm = (s: GameState): boolean =>
  s.build.arrival === null && chatIsCalm(s) && !s.agents.terminals.some((t) => showingTurn(t.job))

/** It has waited long enough. */
const late = ({ clock, happening: { due } }: GameState): boolean => due !== null && clock.sec >= due + T.waitsSec

/** The dead are in and he is at them. Between two waves, and while he is down, there is a breath; in a playtest there may be none for hours. */
const inWave = (s: GameState): boolean => handsFull(s) && handsOnGame(s) === 'deadwatch'

/** A guest has written and may still come today. */
const guestMay = (s: GameState): boolean =>
  writesToday(s) || (s.guests.invite === 'sent' && !letterLies(s, T.letterSec, late(s) ? T.letterLateSec : Infinity))

/** Nothing minds: no light, no show, no run against Gamblor, no title, nobody typing, chat not walking out; and it is a good moment, or getting late. */
function breath(s: GameState): boolean {
  const { audience, build, clock, lights } = s
  if (clock.sec > T.lastSec || guestToday(s)) {
    s.happening.due = null
    return false
  }
  return (
    build.launch === null &&
    !guestMay(s) &&
    titleUp(s) === null &&
    ceremony(s) === null &&
    lights.on === null &&
    bigWinOn(s) === null &&
    !onARun(s) &&
    chatIsFree(s) &&
    audience.deadSec === 0 &&
    !audience.inputs.held &&
    !midLine(s) &&
    !s.agents.terminals.some((t) => t.scene !== null) &&
    (clock.sec >= T.mustSec || (late(s) ? !inWave(s) : !handsFull(s) && calm(s)))
  )
}

/** The clip is of yesterday: there has to be something he said. */
const fits = (s: GameState, kind: HappeningId): boolean => (afterwards(s) && kind === 'code' ? false : clipOf(s, kind))
const clipOf = ({ happening, clock }: GameState, kind: HappeningId): boolean =>
  kind !== 'clip' || happening.quote?.day === clock.day - 1 || happening.typed === clock.day - 1

// ---------- the show ----------

/** It comes now, whatever the day (a script, a page to look at it). */
export function begin(s: GameState, kind: HappeningId): void {
  const h = s.happening
  h.order = h.order.filter((k) => k !== kind)
  h.due = null
  h.after = null
  const [first, ...rest] = showOf(kind).script
  const opens = first !== undefined && 'ask' in first
  h.on = {
    kind, id: s.nextId++, at: s.clock.sec, t: 0, queue: opens ? rest : [first!, ...rest], wait: 0.8, mass: null, massOwed: 0, ask: null, part: 'alert', answer: null,
    spoke: false, who: {}, said: null, told: null, look: '', lookAt: 0, says: null,
  }
  if (opens) turn(s, h.on, first) // he sees them come, and can speak to them that moment
  s.chat.ask = null // nobody waits any more for an answer to what he asked before
  bump(s, T.comes)
  if (isRaider(kind)) {
    const { viewers } = CHANNELS[kind]
    alertLine(s, 'raid', RAIDS[kind].name, { count: viewers }, 0)
    viewerBurst(s, viewers / Math.max(1, s.audience.viewers), T.arriveSec, 0)
  }
  emit(s, { type: 'happening/on', kind })
}

function play(s: GameState, scene: Scene, dt: number): void {
  // Something bigger has chat: it goes on after it. A scene of Claude's waits for this one (agents/own.ts tickActing).
  if (!nothingLouder(s) || (gripped(s) && !computerOff(s))) return
  scene.t += dt
  crowd(s, scene, dt)
  listen(s, scene, dt)
  if (computerOff(s)) bump(s, (T.circlePerSec + Math.max(0, -interestRate(s))) * dt)
  if (scene.ask && scene.ask.until !== null && scene.t >= scene.ask.until) runsOut(s, scene)
  scene.wait -= dt
  while (scene.wait <= 0 && scene.queue.length > 0) {
    const item = scene.queue[0]!
    // Its seconds run down first, and whoever is in the middle of a line has the time to finish it.
    if ('ask' in item && item.ask === 'closes' && scene.ask && (scene.ask.until !== null || midLine(s))) return void (scene.wait = 0)
    scene.wait += next(s, scene)
    if ('ask' in item) turn(s, scene, item)
  }
  if (scene.queue.length === 0 && scene.wait <= 0 && !scene.mass) over(s, scene)
}

function turn(s: GameState, scene: Scene, item: Extract<Item, { ask: string }>): void {
  if (scene.part !== 'alert') scene.part = 'here'
  if (item.ask === 'opens') {
    scene.answer = null
    scene.said = null
    scene.ask = { ...(item.asked ?? showOf(scene.kind).asked), id: s.nextId++, at: s.clock.sec, talk: 0, until: item.sec === undefined ? null : scene.t + item.sec }
  } else if (scene.answer === null) unanswered(scene)
}

/** What comes of the question that is open, if he says this to it. */
const comesOf = ({ kind, ask }: Scene, id: string): readonly Item[] | undefined => ask?.answers?.[id] ?? showOf(kind).answers[id]

function unanswered(scene: Scene): void {
  scene.queue.unshift(...comesOf(scene, 'none')!)
  scene.ask = null
  scene.answer = 'none'
}

/** Its seconds are over, whoever is in the middle of a sentence. */
function runsOut(s: GameState, scene: Scene): void {
  scene.queue.splice(0, scene.queue.findIndex((x) => 'ask' in x && x.ask === 'closes') + 1)
  scene.mass = null
  scene.wait = 0
  unanswered(scene)
  if (s.senses.line.open !== null) s.senses.line.open = null
}

/** A microphone that hears no words: he talks to them. */
function listen(s: GameState, { ask }: Scene, dt: number): void {
  const { config, voice, chatHears } = s.senses
  if (!ask || config.mic !== 'level' || !voice.speaking || !chatHears || s.clock.sec - ask.at < T.seesSec) return
  ask.talk += dt
  if (ask.talk >= T.talkSec) answer(s, ask.ready, null, false)
}

/** A wish. */
const NEEDS = /\b(need|needs|want|looking for|get me|gimme|give me)\b/i
const isIn = (words: readonly string[], { hears }: Choice): boolean => hears?.split(' ').some((x) => says(words, x.split('+').map(soundKey))) ?? false

/** His own words: one of the choices, or they go round. */
function hears(s: GameState, ask: OpenAsk, words: readonly string[], raw: readonly string[]): void {
  const scene = s.happening.on!
  const known = ask.choices.find((c) => isIn(words, c))
  if (known) return answer(s, known.id, null, false)
  if (comesOf(scene, 'own')!.length === 0) return // a computer
  const letters = raw.join('').replace(/[^\p{L}]/gu, '')
  // He says what he needs before they have asked: then nobody asks. "i need a dentist" got "who is he saying dentist to", and in the end "he didnt say nothing".
  if (ask.answers && showOf(scene.kind).repeats === 'wish' && NEEDS.test(raw.join(' '))) {
    scene.queue = scene.queue.filter((x) => !('ask' in x))
    scene.ask = { ...ask, answers: undefined }
    return hears(s, scene.ask, words, raw)
  }
  const loud = comesOf(scene, 'loud') && (s.senses.voice.yell || (letters.length > 2 && letters === letters.toLocaleUpperCase('en')))
  const word = goesRound(raw, ask.answers?.own ? undefined : showOf(scene.kind).repeats)
  if (word) {
    scene.said = s.nextId++
    emit(s, { type: 'chat/quote', id: scene.said, word })
  }
  answer(s, loud ? 'loud' : word ? 'own' : ask.ready, null, false)
}

/** He has said something to it. `say`: one of the ready ones, which the page now has him say. `exactly`: it was one of them word for word, and chat shows it with the first answer. */
function answer(s: GameState, id: string, say: string | null = null, exactly = true): void {
  const scene = s.happening.on!
  const ask = scene.ask!
  const lines = comesOf(scene, id) ?? comesOf(scene, 'own')!
  scene.ask = null
  scene.answer = id
  scene.spoke = true
  if (exactly && id !== ask.faces?.grin) scene.told = ask.choices.find((c) => c.id === id)?.say ?? null
  const { queue, part } = scene
  const said = (say ? say.length / T.lettersPerSec : 0) + T.answerSec
  if (part === 'here') {
    // The exchange he spoke into is over: they turn to him.
    scene.queue = [...lines, ...queue.slice(Math.max(0, queue.findIndex((x) => 'beat' in x || 'ask' in x)))]
    scene.mass = null
    scene.wait = said
  } else {
    // They are still coming in: whoever types ends his line and turns to him, and then the others come.
    const first = part === 'alert' ? 1 : 0
    scene.queue = [...queue.slice(0, first), ...lines, ...queue.slice(first)]
    scene.wait = Math.max(scene.wait, said)
  }
  bump(s, T.answered)
  emit(s, { type: 'happening/answered', kind: scene.kind, answer: id, from: ask.from, asked: ask.text, say })
}

function over(s: GameState, scene: Scene): void {
  const h = s.happening
  const { kind, who, said, spoke } = scene
  const been: Been = { kind, day: s.clock.day, answer: scene.answer ?? 'none', who, said }
  h.on = null
  h.been.push(been)
  if (isRaider(kind)) stay(s, kind, spoke)
  const from = Math.min(s.clock.sec + T.laterSec, Math.max(s.clock.sec + 8, CLOCK.liveSec - 14))
  h.after = { from, queue: [...goingBy(showOf(kind).later, been.answer)], wait: 0, alone: false }
  emit(s, { type: 'happening/off', kind })
}

/** Whoever likes what is on the stream stays. */
function stay(s: GameState, kind: Raider, greeted: boolean): void {
  const { stay: rate } = T
  const likes = RAIDS[kind].likes.includes(sees(s))
  gainFans(s, Math.min(rate.most, CHANNELS[kind].viewers * (greeted ? rate.greeted : rate.not) * (likes ? rate.likes : 1)))
}

// ---------- an hour later, and the next morning ----------

function echoes(s: GameState, dt: number): void {
  const h = s.happening
  const a = h.after!
  const last = h.been.at(-1)
  if (!last || a.queue.length === 0) return void (h.after = null)
  if (s.clock.sec < a.from || !chatIsFree(s)) return
  // The morning has kept chat free for it (chatWaits). Later in the day it waits for a quiet moment, and then the others look on.
  if (!a.alone && last.day === s.clock.day) {
    if (!chatIsCalm(s) && s.clock.sec < a.from + T.laterWaitsSec) return
    a.alone = true
  }
  if ((a.wait -= dt) > 0) return
  const item = a.queue.shift()!
  if (isLine(item)) types(s, last, item[0], item[1])
  a.wait = spoken(item)
}

const isLine = (item: Item): item is Extract<Item, readonly unknown[]> => Array.isArray(item)
/** With all of chat between them they take a little longer to be read. */
const spoken = (item: Item): number => (isLine(item) ? 1 + item[1].length * 0.02 : 0)
