// The chat system: a feed that follows what is on stream and chat's mood (feed.ts), asks aimed at the streamer, rainbow
// viewers to shout out, and the alerts for the money coming in (stream.md sections 6, 7 and 14; SPEC 6 and 7).
// Every way to answer is an action or a sense the sim already has, so a bot plays chat as a player does: a reply key,
// talking while pointing at a message (point and talk), a name heard by speech, or a name typed into a Say line.
import {
  AD_CHAT,
  AGENT_MOMENT_CHAT,
  DAY_ONE,
  DAY_ONE_TITLE,
  DEADWATCH_BACK_CHAT,
  DONATIONS,
  FEATURE_CHAT,
  FOLLOWS,
  GUEST_CHAT,
  MONEY_CHAT,
  PIVOT_CHAT,
  PLAYTEST_CHAT,
  PLAYTEST_MOMENT_CHAT,
  RAINBOW_CHAT,
  RAINBOW_VIEWERS,
  RESUB_MESSAGES,
  SESSION_CHAT,
  SHOUTOUT_CHAT,
  STAKE_CHAT,
  STREAM_MOMENT_CHAT,
  STREAM_TITLES,
  SUB_ALERT_WEIGHTS,
} from '../../../content/chat'
import { titleAfter } from '../../../content/titles'
import type { BurstCue, Donation, ShoutOutcome, SubKind } from '../../../content/chat'
import { BUILDS, FEATURES } from '../../../builds'
import { chance, pick, pickWeighted, randInt, randRange } from '../../rng'
import { afterwards } from '../../afterwards'
import { dayOne } from '../../dayOne'
import type { Action, GameEvent, GameState, System } from '../../types'
import { emit } from '../../util'
import { bump, feedAudience, openMoment, viewerBurst } from '../audience'
import { complete, gone } from '../build'
import { OVERTIME_CHAT } from '../../../content/chat'
import { standsStill } from '../clock'
import { onAir } from '../desk'
import type { TermNo } from '../agents/types'
import { earn } from '../money'
import { comesBack, computerOff } from '../happening/off'
import { came, handsFull, midLine, roomFor } from '../senses'
import { aim, heardByAsker, newAsk, quoted, reply, replyInPlay, subject, tickAsk } from './asks'
import { alertLine, draw, echo, fill, hasRoom, lineRate, moodOf, notice, remark, say, sceneInChat, startWave, tickFeed } from './feed'
import { freshCalls, onCalled } from './calls'
import { heard } from './heard'
import { matchWords, namesViewer } from './match'
import { onMoment, reacts } from './moments'
import { goodMorning, remember } from './morning'
import { badgeOf, chatter, chatterWho, monthsOf } from './names'
import { buildOf, canSay, sayable } from './needs'
import { tickSilence } from './silence'
import { loudest, stageOf } from './stage'
import { fresh, noteSaid, saidToday } from './words'
import { CHAT } from './tuning'
import type { Rest } from './words'
import type { ChatAction, ChatDay, ChatState, Dono, Rainbow, ShoutVia } from './types'

export { CHAT }
export { alertLine, echo, fill, lineRate, say, wave } from './feed'
export { goesRound, oddLine, says } from './heard'
export { chatter } from './names'
export { openAsk, tReply } from './asks'

const isChat = (a: Action): a is ChatAction => a.type.startsWith('chat/')

const freshDay = (): ChatDay => ({
  lines: 0,
  asks: 0,
  answered: 0,
  rainbows: 0,
  shoutouts: 0,
  rainbowsMissed: 0,
})

/** Clear the stream's chat: today starts clean, and what chat has said and met this run stays said and met. */
function freshStream(s: GameState, c?: ChatState): ChatState {
  return {
    dice: c?.dice ?? { rng: (s.seed ^ 0x63686174) | 0 }, // 'chat'
    said: c?.said ?? {},
    lately: [],
    stage: null,
    hold: null,
    falls: 0,
    calls: freshCalls(),
    faster: c?.faster ?? 0,
    donos: [],
    nextDono: 0,
    hearing: null,
    answeredAt: -1e9,
    quotedAt: -1e9,
    news: c?.news ?? [],
    morning: c?.morning ?? [],
    log: [],
    title: '',
    ask: null,
    rainbow: null,
    selected: null,
    pointed: null,
    closed: [],
    air: { on: '', at: 0 },
    slow: null,
    laughs: 0,
    owed: 0,
    waves: [],
    echoes: [],
    nextAsk: 0,
    nextRainbow: 0,
    nextWave: 0,
    closing: false,
    subsNext: 0,
    subAlertAt: 0,
    brokeAt: -1e9,
    mood: 2,
    tier: 0,
    guests: false,
    pendingDono: null,
    asked: 0,
    rainbowsSeen: c?.rainbowsSeen ?? [],
    asksSeen: c?.asksSeen ?? [],
    today: c?.today ?? freshDay(),
    yesterday: c?.yesterday ?? null,
  }
}

export const chatSystem: System = {
  id: 'chat',
  init(s) {
    s.chat = freshStream(s)
  },
  onDayStart(s) {
    const c = s.chat
    if (s.clock.day > 1) c.yesterday = c.today
    c.today = freshDay()
    c.morning = c.news
    c.news = []
  },
  onGoLive(s) {
    const c = (s.chat = freshStream(s, s.chat))
    const day = s.clock.day
    c.title = dayOne(s) ? DAY_ONE_TITLE : afterwards(s) ? titleAfter(day - s.shop.from!, day) : fill(s, STREAM_TITLES[(day - 2) % STREAM_TITLES.length]!, { day })
    c.nextAsk = randRange(s, CHAT.askFirst[0], CHAT.askFirst[1])
    c.nextRainbow = randRange(s, CHAT.rainbowFirst[0], CHAT.rainbowFirst[1])
    c.nextWave = randRange(s, CHAT.waveEvery[0], CHAT.waveEvery[1])
    c.subsNext = s.money.today.income.subs + randRange(s, CHAT.subsPerAlert[0], CHAT.subsPerAlert[1])
    c.mood = s.audience.mood
    c.tier = s.audience.inputs.tier
    c.guests = s.audience.inputs.guests
    notice(s, 'The stream is live. Chat is open.')
    // On a later day nobody says anything of today before somebody has spoken of yesterday.
    if (day > 1) {
      goodMorning(s)
      c.owed = -lineRate(s) * CHAT.openingDelay[0]
    }
    echo(s, SESSION_CHAT.opening, 4, day > 1 ? { delay: CHAT.openingDelay } : {})
    startWave(s, 'streamStart', 0.7)
  },
  tick(s, dt) {
    const c = s.chat
    const now = s.clock.sec
    tickAsk(s, dt)
    tickRainbow(s, dt)
    // Day 1 brings its key viewers as its lessons (intro), and then as any day does. Nobody asks for anything.
    // A big moment has chat to itself: whoever wants something of him waits until it is over.
    const lessons = dayOne(s) && s.intro.learned.length < 4
    const lit = s.lights.on !== null && s.lights.on.cue !== 'lesson'
    if (lit || s.audience.inputs.held || s.happening.on || standsStill(s) || sceneInChat(s) || typeof stageOf(s)?.loud === 'number') {
      c.nextAsk = Math.max(c.nextAsk, now + CHAT.askAfterSec)
      c.nextRainbow = Math.max(c.nextRainbow, now + CHAT.nameAfterSec)
    }
    // Nor does anybody ask him anything while a guest waits for his answer: the feed has to have room beside the two. A question and a rainbow name take turns: a
    // stranger had six things to do at once on the right side (2026-12-29).
    if (!dayOne(s) && !s.guests.visit?.open && now >= c.nextAsk && !c.ask && !c.rainbow) newAsk(s)
    // A name takes other keys than the game he is in, so it waits until his hands are free.
    if (!lessons && now >= c.nextRainbow && !c.rainbow && !c.ask && roomFor(s)) {
      c.nextRainbow = now + CHAT.rainbowSec + randRange(s, CHAT.rainbowEvery[0], CHAT.rainbowEvery[1])
      newRainbow(s)
      came(s)
    }
    if (!stageOf(s) && !sceneInChat(s)) subAlerts(s)
    donations(s)
    watch(s)
    tickSilence(s)
    tickFeed(s, dt)
    c.closed = c.closed.filter((x) => now - x.at <= CHAT.answeredWindowSec)
    feedAudience(s, { answered: c.closed.length > 0 })
  },
  handle(s, a) {
    if (!isChat(a)) return false
    if (s.clock.phase !== 'live') return true
    const c = s.chat
    switch (a.type) {
      case 'chat/select':
        c.selected = a.id !== null && aimable(s, a.id) ? a.id : null
        break
      case 'chat/point':
        c.pointed = a.id !== null && aimable(s, a.id) ? a.id : null
        break
      case 'chat/reply':
        reply(s, a.option, a.id)
        break
    }
    return true
  },
  onEvent(s, ev) {
    if (s.clock.phase !== 'live') return
    const react = ON_EVENT[ev.type] as ((s: GameState, ev: GameEvent) => void) | undefined
    react?.(s, ev)
  },
  onDayEnd(s) {
    const c = s.chat
    if (s.clock.endedBy === 'dead') remember(s, 'left')
    c.ask = null
    c.rainbow = null
    c.selected = null
    c.pointed = null
    c.waves = []
    c.echoes = []
    c.donos = []
    c.hearing = null
  },
}

/** An ask or the rainbow name that is open now: something keys and talk can aim at. */
const aimable = (s: GameState, id: number): boolean => s.chat.ask?.id === id || s.chat.rainbow?.id === id

// ---------- rainbow viewers ----------

/** One of a viewer's own lines that can be said now. */
const oneOf = (s: GameState, lines: readonly string[]): string => {
  const now = sayable(s, lines)
  return pick(s.chat.dice, now.length > 0 ? now : lines)
}

/** A viewer no one has met lately, painted in a rainbow, with 20 s to be shouted out. */
function newRainbow(s: GameState, arrive?: readonly string[]): void {
  const c = s.chat
  let options = RAINBOW_VIEWERS.filter((v) => !c.rainbowsSeen.includes(v.id))
  if (options.length === 0) {
    c.rainbowsSeen.splice(0, Math.ceil(c.rainbowsSeen.length / 2))
    options = RAINBOW_VIEWERS.filter((v) => !c.rainbowsSeen.includes(v.id))
  }
  const v = pick(s, options)
  c.rainbowsSeen.push(v.id)
  const line = say(s, oneOf(s, arrive ?? v.arrive), v.name, 'rainbow')
  const now = s.clock.sec
  const until = now + CHAT.rainbowSec
  c.rainbow = { id: line.id, viewer: v.id, name: v.name, say: v.say, text: line.text, at: now, until, talk: 0 }
  c.today.rainbows++
  remark(s, RAINBOW_CHAT.arrives, 2, { vars: { name: v.name } })
  emit(s, { type: 'chat/rainbow', id: line.id, name: v.name })
}

/**
 * Day 1's key viewers: one who has just paid, one who has subscribed for years, and each says why his name matters to
 * them. They wait longer than the rest.
 */
export function keyViewer(s: GameState, why: { paid: number } | { months: number }): void {
  newRainbow(s, Object.keys('paid' in why ? DAY_ONE.paid : DAY_ONE.years))
  const c = s.chat
  const r = c.rainbow!
  r.until = s.clock.sec + CHAT.rainbowSec * 2
  c.selected = r.id // whatever he says next is meant for them
  if ('paid' in why) {
    c.pendingDono = { amount: why.paid, from: r.name, wrote: r.text }
    earn(s, why.paid, 'donations')
  } else {
    alertLine(s, 'resub', r.name, { months: why.months }, 0, '')
    emit(s, { type: 'chat/alert', alert: 'resub', from: r.name, amount: 0 })
  }
}

function tickRainbow(s: GameState, dt: number): void {
  const r = s.chat.rainbow
  if (!r) return
  // Whoever has picked the name and is writing to them is waited for: a long line of a stranger's came after they had gone (2026-12-29).
  if (handsFull(s) || s.happening.on || comesBack(s) || (r.id === s.chat.selected && midLine(s))) {
    r.at += dt
    r.until += dt
  }
  // (user, 2026-12-14) shout-outs are generous: pointing at the name (or selecting it) and talking is enough, with
  // a microphone or with Say lines.
  // What he says while others have just come is theirs.
  // So is what he says to somebody who has asked: the card of the name slides under the pointer as the answer is picked (two newcomers, 2026-12-29).
  const free = !s.happening.on && s.clock.sec >= (s.chat.toAsker ?? 0)
  if (r.id === aim(s) && s.senses.talking && free && (r.talk += dt) >= CHAT.shoutTalkSec) shoutOut(s, 'talk')
  else if (s.clock.sec > r.until) rainbowLeaves(s)
}

const viewerOf = (r: Rainbow) => RAINBOW_VIEWERS.find((v) => v.id === r.viewer)!

/** Missed: the viewer leaves, and chat notices. A mild cost. */
function rainbowLeaves(s: GameState): void {
  const c = s.chat
  const r = c.rainbow!
  const v = viewerOf(r)
  c.rainbow = null
  if (c.selected === r.id) c.selected = null
  if (c.pointed === r.id) c.pointed = null
  c.today.rainbowsMissed++
  bump(s, CHAT.rainbowMissPoints)
  say(s, oneOf(s, v.ignored), v.name, 'rainbow')
  remark(s, RAINBOW_CHAT.ignored, 3, { vars: { name: v.name } })
  startWave(s, 'rainbowIgnored', 0.5)
  emit(s, { type: 'chat/rainbowLeft', id: r.id, name: r.name })
}

const OUTCOMES = Object.keys(CHAT.outcomes) as ShoutOutcome[]
const OUTCOME_WEIGHTS = OUTCOMES.map((o) => CHAT.outcomes[o].weight)

/**
 * The shout-out landed in time: interest at once, viewers arriving, money, a moment to react to, and chat floods the
 * name. What else it draws is the outcome: gift subs, a big donation, a raid, a hype train or a copypasta.
 */
function shoutOut(s: GameState, via: ShoutVia): void {
  const c = s.chat
  const r = c.rainbow
  if (!r) return
  const v = viewerOf(r)
  c.rainbow = null
  if (c.selected === r.id) c.selected = null
  if (c.pointed === r.id) c.pointed = null
  c.today.shoutouts++
  const drawn = pickWeighted(s, OUTCOMES, OUTCOME_WEIGHTS)
  // On day 1 no copypasta about Claude: they gift subs instead.
  const outcome = drawn === 'copypasta' && !canSay(s, v.pasta) ? 'giftSubs' : drawn
  const o = CHAT.outcomes[outcome]
  const viewers = s.audience.viewers
  bump(s, CHAT.shoutPoints + o.points, 'name')
  viewerBurst(s, o.viewers, CHAT.burstSec)
  const gift = Math.round((viewers / 1000) * o.giftPer1k)
  say(s, DAY_ONE.paid[r.text] ?? DAY_ONE.years[r.text] ?? oneOf(s, v.shouted), v.name, 'rainbow')
  switch (outcome) {
    case 'giftSubs': {
      const count = Math.max(5, Math.min(100, Math.round(viewers / 2000)))
      alertLine(s, 'giftSubs', v.name, { count }, gift)
      startWave(s, 'giftBomb')
      break
    }
    case 'donation': {
      const amount = Math.round(((viewers / 1000) * CHAT.donationPer1k * randRange(s, 1, 2)) / 50) * 50
      c.pendingDono = { amount, from: v.name }
      earn(s, amount, 'donations')
      break
    }
    case 'raid': {
      const count = Math.round(viewers * o.viewers)
      alertLine(s, 'raid', v.name, { count }, gift)
      startWave(s, 'raid', 1.4)
      break
    }
    case 'hypeTrain':
      alertLine(s, 'hypeTrain', v.name, {}, gift)
      startWave(s, 'hypeTrain', 1.6)
      break
    case 'copypasta':
      // The viewer posts it, and chat copies it.
      say(s, v.pasta, v.name, 'rainbow')
      echo(s, [v.pasta], 3, { rest: 0 })
      break
  }
  if (gift > 0) earn(s, gift, 'gifts')
  openMoment(s, { kind: 'shoutout', valence: 1, size: 2 })
  echo(s, RAINBOW_CHAT.shouted, 4, { vars: { name: v.name } })
  echo(s, SHOUTOUT_CHAT[outcome], 3)
  startWave(s, 'shoutout')
  emit(s, { type: 'chat/shoutout', id: r.id, name: r.name, outcome, via })
}

// ---------- alerts: the subs money as it comes in ----------

/** An alert with a message under it. */
const ALERT_ROWS = 3

const SUB_KINDS = Object.keys(SUB_ALERT_WEIGHTS) as SubKind[]
const SUB_WEIGHTS = SUB_KINDS.map((k) => SUB_ALERT_WEIGHTS[k])

/** Each sub alert stands for some of the subs money already paid, on a big stream for more of it. */
function subAlerts(s: GameState): void {
  const c = s.chat
  const now = s.clock.sec
  if (s.money.today.income.subs < c.subsNext || now < c.subAlertAt || !hasRoom(s, ALERT_ROWS)) return
  const d = c.dice
  c.subsNext = s.money.today.income.subs + randRange(d, CHAT.subsPerAlert[0], CHAT.subsPerAlert[1])
  c.subAlertAt = now + randRange(d, CHAT.subAlertGapSec[0], CHAT.subAlertGapSec[1])
  const kind = pickWeighted(d, SUB_KINDS, SUB_WEIGHTS)
  const again = kind === 'resub' || kind === 'primeRenew'
  const first = kind === 'sub' || kind === 'prime'
  const wears = (b: ReturnType<typeof badgeOf>): boolean => (again ? b === 'sub' || b === 'og' : !first || b === null)
  let name = chatterWho(s, wears)
  // Nobody renews twice in a day.
  for (let i = 0; i < 12 && saidToday(s, `sub of ${name}`); i++) name = chatterWho(s, wears)
  noteSaid(s, `sub of ${name}`)
  const months = monthsOf(s, name)
  const count = kind === 'giftBomb' ? pick(d, [2, 3, 5, 5, 10, 20]) : kind === 'watchStreak' ? randInt(d, 3, 30) : 1
  // Read aloud as a donation's message is: each once a day, and a resub may come without a word.
  const words = dayOne(s) ? DAY_ONE.resubs : RESUB_MESSAGES
  const message = again && chance(d, CHAT.resubWords) ? (draw(s, words, { months }, 'day') ?? '') : ''
  const to = chatter(s)
  alertLine(s, kind, name, { months, count, to }, 0, message)
  const beat = kind === 'giftBomb' ? 'giftBomb' : kind === 'gift' ? 'giftSmall' : again ? 'resub' : 'sub'
  if (chance(d, 0.5)) echo(s, MONEY_CHAT[beat], 1, { vars: { months, count, to } })
  emit(s, { type: 'chat/alert', alert: kind, from: name, amount: 0 })
}

/** From small to large (content's DonationSize). */
const SIZES = ['small', 'medium', 'big', 'huge'] as const
const sizeOf = (amount: number): number => (amount < 25 ? 0 : amount < 100 ? 1 : amount < 500 ? 2 : 3)
const HUGE = 3

/** Money has come in (money rolls donations, or a shout-out drew one). */
function donated(s: GameState, amount: number): void {
  const c = s.chat
  const own = c.pendingDono?.amount === amount ? c.pendingDono : null
  if (own) c.pendingDono = null
  c.donos.push({ amount, from: own?.from ?? null, ...(own?.wrote && { wrote: own.wrote }) })
}

/** Somebody on the desk gives money of his own accord, with a word. */
export function donateAs(s: GameState, from: string, amount: number, wrote: string): void {
  s.chat.donos.push({ amount, from, wrote })
  earn(s, amount, 'gifts')
}

/** And subscribes. */
export function subscribeAs(s: GameState, from: string): void {
  alertLine(s, 'sub', from, {}, 0, '')
  emit(s, { type: 'chat/alert', alert: 'sub', from, amount: 0 })
}

/** The donation told next: what a shout-out drew first, then the biggest. */
const dueDono = (c: ChatState): Dono | undefined =>
  c.donos.find((x) => x.from !== null) ?? [...c.donos].sort((a, b) => b.amount - a.amount)[0]

/**
 * What somebody wrote with this much money: about what is on stream as often as not, one nobody has sent all run while
 * there is one, and none that has been read out today. Written for a sum this large, or for a smaller one. One that
 * answers another comes on the day of that one, and soon: the rice, and then the rice burned.
 */
function message(s: GameState, amount: number): Donation | null {
  const size = sizeOf(amount)
  const d = s.chat.dice
  const one = (rest: Rest, of: (x: Donation) => boolean): Donation | null => {
    const those = DONATIONS.filter(of)
    const tts = fresh(s, those.map((x) => x.tts), { amount }, rest)
    return those.find((x) => x.tts === tts) ?? null
  }
  if (chance(d, CHAT.sequels)) {
    const next = one('day', (x) => x.tts in FOLLOWS && saidToday(s, FOLLOWS[x.tts]!) && SIZES.indexOf(x.size) <= size)
    if (next) return next
  }
  const main: string[] = [subject(s)]
  const others = ['any', 'money']
  const abouts = chance(d, 0.6) ? [main, others] : [others, main]
  for (const rest of [Infinity, 'day'] as const)
    for (const about of abouts)
      for (const fits of [(x: number) => x === size, (x: number) => x < size]) {
        const next = one(rest, (x) => !(x.tts in FOLLOWS) && about.includes(x.about) && fits(SIZES.indexOf(x.size)))
        if (next) return next
      }
  return null
}

/**
 * One donation at a time is told: its alert, its message read aloud, and chat's take. A big stream gets one every two
 * or three seconds, and told one by one they were a bank statement without a word on it: now the small ones that come
 * while another is told are money and no card.
 */
function donations(s: GameState): void {
  const c = s.chat
  const now = s.clock.sec
  const it = dueDono(c)
  // What somebody he named sends comes at once, and the others wait for a moment that has chat to itself.
  if (!it || (it.from === null && (stageOf(s) || sceneInChat(s) || now < c.nextDono || !hasRoom(s, ALERT_ROWS)))) return
  const d = c.dice
  c.nextDono = now + randRange(d, CHAT.donoGapSec[0], CHAT.donoGapSec[1])
  c.donos = c.donos.filter((x) => x !== it && (x.from !== null || sizeOf(x.amount) === HUGE))
  const { amount } = it
  const from = it.from ?? chatter(s)
  // What he wrote with it stands under his name in the tray too, and in the lesson beside it: one gift, one text.
  const wrote = it.wrote === undefined ? message(s, amount) : { tts: it.wrote, chat: [] }
  if (wrote) noteSaid(s, wrote.tts)
  alertLine(s, 'donation', from, { amount }, amount, wrote ? fill(s, wrote.tts, { amount }) : '')
  if (wrote && wrote.chat.length > 0) echo(s, wrote.chat, 1, { vars: { amount } })
  const words = wrote !== null && chance(d, CHAT.onTheWords)
  echo(s, words ? MONEY_CHAT.tts : MONEY_CHAT[amount < 100 ? 'donation' : 'bigDonation'], 1, { vars: { amount } })
  emit(s, { type: 'chat/alert', alert: 'donation', from, amount })
}

// ---------- what chat notices on its own ----------

/** Things chat sees without an event: a new tier on stream, the guests coming and going, the stream's last minute. */
function watch(s: GameState): void {
  const c = s.chat
  const i = s.audience.inputs
  if (i.tier !== c.tier) {
    c.tier = i.tier
    if (s.audience.share.roblox > 0) {
      echo(s, PLAYTEST_CHAT[buildOf(s)].firstLook, 4)
      startWave(s, 'firstLook')
    }
  }
  if (i.guests !== c.guests) {
    c.guests = i.guests
    if (i.guests) {
      // What everybody says of it is stage.ts's. Nobody waits any more for an answer to what he asked before.
      const name = (id: number | null): number | null => (id === c.rainbow?.id ? id : null)
      c.ask = null
      c.selected = name(c.selected)
      c.pointed = name(c.pointed)
    } else {
      echo(s, GUEST_CHAT.leave, 5)
      startWave(s, 'guestsLeave', 1.5)
    }
  }
  if (!c.closing && s.clock.sec >= 345 && !s.audience.inputs.held) {
    c.closing = true
    echo(s, SESSION_CHAT.closing, 4)
    startWave(s, 'streamEnd')
  }
}

/**
 * Chat's answers to the other systems' events, by type: the one place to add a reaction when a system lands. Moments
 * go through MOMENT_TABLE by kind, so most systems need no row here.
 */
const ON_EVENT: { [T in GameEvent['type']]?: (s: GameState, ev: Extract<GameEvent, { type: T }>) => void } = {
  'audience/moment': onMoment,
  'audience/reacted': (s) => {
    if (chance(s.chat.dice, 0.5)) reacts(s, STREAM_MOMENT_CHAT.reacted, 1)
  },
  'audience/missed': (s) => reacts(s, STREAM_MOMENT_CHAT.reactionMissed, 2),
  'audience/mood': (s, ev) => {
    const c = s.chat
    const was = c.mood
    c.mood = ev.band
    if (stageOf(s)) return
    // Chat turns on a stream as it sinks: FASTER as it gets bored, o7 as it leaves; an emote wall when it is hyped.
    const mood = moodOf(s)
    if (ev.band < was && (mood === 'leaving' || mood === 'bored')) startWave(s, mood, mood === 'leaving' ? 1.3 : 1)
    else if (ev.band === 3) startWave(s, 'hypeTrain')
    else if (was === 0) reacts(s, STREAM_MOMENT_CHAT.comeback, 3)
  },
  // A good while off Deadwatch and he is on it again: somebody says the owner's line that moment, before anybody else has
  // a word on it, and as many answer as there is excitement.
  'audience/deadwatchBack': (s) => {
    const { level } = s.audience.excitement
    const { relief } = DEADWATCH_BACK_CHAT
    say(s, relief[0]!)
    noteSaid(s, relief[0]!)
    if (dayOne(s)) return echo(s, DAY_ONE.deadwatch, 4)
    echo(s, relief, Math.round(CHAT.helloLines * level), { rest: CHAT.excitedRestSec })
    startWave(s, 'deadwatchBack', level)
  },
  'gacha/bigBall': (s, ev) => {
    if (s.audience.viewers >= CHAT.stakeCrowd && ev.lost > 0 && chance(s.chat.dice, CHAT.stakeLanded))
      remark(s, STAKE_CHAT.landed, 2, { vars: { amount: ev.lost } })
  },
  'gacha/called': onCalled,
  'gacha/saves': (s, ev) => remark(s, STAKE_CHAT.saves, 3, { vars: { amount: ev.bet } }),
  'audience/zero': (s) => remark(s, SESSION_CHAT.deadStream, 4),
  // What he says to those who have just come is theirs (sim/systems/happening).
  'stream/words': (s, ev) => heard(s, ev, named(s, ev.words, ev.final && ev.typed === true) || s.happening.on !== null),
  'stream/said': (s, ev) => {
    // A Say line addressed to a name: the name typed, matched like a name heard (SPEC 6: typed or heard).
    const r = s.chat.rainbow
    if (ev.to !== undefined && r && namesViewer(matchWords(ev.to), r.say)) shoutOut(s, 'typed')
  },
  'stream/calledOut': (s, ev) => {
    if (s.chat.ask && ev.to === `ask:${s.chat.ask.id}`) replyInPlay(s)
  },
  // The guests system owns their lines; chat shows them in the guests' colours, and an answer to one counts as to an ask.
  'guests/line': (s, ev) => void say(s, ev.text, ev.guest, 'guest'),
  'guests/answered': guestAnswered,
  'guests/missed': (s) => remark(s, GUEST_CHAT.missed, 2),
  'guests/bye': (s, ev) => void say(s, ev.text, ev.guest, 'guest'),
  'money/in': (s, ev) => {
    if (ev.kind === 'donations') donated(s, ev.amount)
  },
  'inbox/adSaid': (s) => remark(s, AD_CHAT, 4, { delay: CHAT.crowdDelay }),
  'clock/overtime': (s) => echo(s, OVERTIME_CHAT, 5, { delay: [0.6, 9] }),
  'inbox/scammed': (s) => {
    reacts(s, STREAM_MOMENT_CHAT.sketchySponsor, 4)
    startWave(s, 'scam')
  },
  'build/playtest': (s) => void (s.chat.falls = 0),
  'build/report': (s, ev) => {
    if (s.audience.share.roblox <= 0 || ev.ended === 'stream' || afterwards(s)) return
    const at = s.clock.sec
    if (s.build.lastTest!.tier > 0) s.chat.hold = { what: 'test', at, until: at + CHAT.holdSec, metres: 0 }
  },
  'build/pivot': (s, ev) => {
    remember(s, 'mouse', 0, BUILDS.mouseGame.title)
    remark(s, PIVOT_CHAT, 9, { vars: { n: ev.closed }, delay: CHAT.pivotDelay })
  },
  // Nobody waits for an answer now: chat is the show's (stage.ts).
  'build/published': (s) => {
    Object.assign(s.chat, { ask: null, rainbow: null, selected: null, pointed: null, donos: [], hold: null } satisfies Partial<ChatState>)
  },
  'agents/receipt': (s, ev) => {
    if ((onAir(s.desk).panes[`term:${ev.term as TermNo}`] ?? 0) <= 0) return
    const done = ev.points > 0 && complete(s, ev.feature) && !gone(s, ev.feature)
    if (done) remark(s, FEATURE_CHAT[ev.feature].done, 2)
    reacts(s, AGENT_MOMENT_CHAT[done ? 'finished' : 'receipt'], done ? 3 : 1, { work: FEATURES[ev.feature].name })
  },
  'guests/arrive': (s, ev) => remember(s, 'guest', 0, ev.guest),
  'money/refused': (s) => {
    const c = s.chat
    if (s.clock.sec - c.brokeAt < 20) return
    c.brokeAt = s.clock.sec
    reacts(s, STREAM_MOMENT_CHAT.broke, 2)
  },
}

/** He has answered a guest: with the reply that misheard them, chat says that back to him. */
function guestAnswered(s: GameState, ev: Extract<GameEvent, { type: 'guests/answered' }>): void {
  s.chat.closed.push({ at: s.clock.sec })
  if (ev.reply?.quote) quoted(s, ev.reply.quote, ev.reply.say.length / CHAT.lettersPerSec)
  else remark(s, GUEST_CHAT.answered, 2)
}

/**
 * Words the player said: a rainbow name shouts it out, an ask's word or its asker's name answers it, and so does any line he typed (`line`). Returns whether the
 * line was a viewer's by name.
 */
function named(s: GameState, words: readonly string[], line: boolean): boolean {
  const { rainbow } = s.chat
  const out = rainbow !== null && namesViewer(words, rainbow.say)
  if (out) shoutOut(s, 'speech')
  heardByAsker(s, words, line && !out)
  return out
}

// ---------- for other systems ----------

/** Chat answers something another system did, in `n` lines from `lines` (the guests system's GUEST_EVENT_CHAT). */
export function chatEcho(s: GameState, lines: readonly string[], n: number): void {
  if (s.clock.phase === 'live') echo(s, lines, n)
}

/**
 * Chat hears what somebody on the stream says (content GUEST_PARTS) and answers a second later: a sentence once, and a
 * single word from many at once.
 */
export function chatHears(s: GameState, answers: readonly string[]): void {
  if (s.clock.phase !== 'live') return
  for (const text of answers) {
    const shouted = !text.includes(' ')
    if (!shouted) echo(s, [text], 1, { delay: CHAT.hearDelay })
    else echo(s, [text], CHAT.hearShouts, { delay: CHAT.hearDelay, rest: 0 })
  }
}

/** Nothing bigger has chat than what the day has of its own. */
export const nothingLouder = (s: GameState): boolean => computerOff(s) || loudest(s) === null
/** And Claude has no scene in it (agents/own.ts). */
export const chatIsFree = (s: GameState): boolean => nothingLouder(s) && s.agents.acting.length === 0
/** And nobody still talks about the last thing. */
export const chatIsCalm = (s: GameState): boolean => stageOf(s) === null

/** The day opens with something somebody has to say: what chat would say of its own from `from` on comes `sec` later. */
export function chatWaits(s: GameState, from: number, sec: number): void {
  const c = s.chat
  c.owed = -lineRate(s) * (from + sec)
  c.waves = []
  for (const e of c.echoes) if (e.at >= from) e.at += sec
}

/** Make chat burst: another system's big moment that is not a moment (the guests' email, a sponsor's scam). */
export function chatBurst(s: GameState, cue: BurstCue, scale = 1): void {
  if (s.clock.phase === 'live') startWave(s, cue, scale)
}
