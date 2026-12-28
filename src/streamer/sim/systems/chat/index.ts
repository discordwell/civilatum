// The chat system: a feed that follows what is on stream and chat's mood (feed.ts), asks aimed at the streamer, rainbow
// viewers to shout out, and the alerts for the money coming in (stream.md sections 6, 7 and 14; SPEC 6 and 7).
// Every way to answer is an action or a sense the sim already has, so a bot plays chat as a player does: a reply key,
// talking while pointing at a message (point and talk), a name heard by speech, or a name typed into a Say line.
import {
  AGENT_MOMENT_CHAT,
  ANY_MOMENT_CHAT,
  ASKS,
  ASK_OUTCOME_CHAT,
  BUG_CHAT,
  DEADWATCH_BACK_CHAT,
  DONATIONS,
  GUEST_CHAT,
  MONEY_CHAT,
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
  DAY_ONE_TITLE,
  SUB_ALERT_WEIGHTS,
} from '../../../content/chat'
import type {
  AskDef,
  AskOutcome,
  AskWants,
  BurstCue,
  DonationSize,
  MomentChat,
  ShoutOutcome,
  SubKind,
} from '../../../content/chat'
import { MOMENTS } from '../../../content/coding'
import { chance, pick, pickWeighted, randInt, randRange } from '../../rng'
import { dayOne } from '../../dayOne'
import type { Action, GameEvent, GameState, System } from '../../types'
import { emit } from '../../util'
import { bump, feedAudience, openMoment, sourceValue, viewerBurst, wantedOnAir } from '../audience'
import { hasPane } from '../desk'
import type { PaneId, Source } from '../desk/types'
import { earn } from '../money'
import { SENSES } from '../senses'
import { biggerBet, canSay, sayable } from './needs'
import { alertLine, buildOf, chatter, echo, fill, hueOf, notice, say, startWave, tickFeed } from './feed'
import { answersAsk, matchWords, namesViewer } from './match'
import { tickSilence } from './silence'
import { CHAT } from './tuning'
import type { Ask, AskKind, ChatAction, ChatDay, ChatState, Rainbow, ShoutVia, Want } from './types'

export { CHAT }
export { echo } from './feed'

const isChat = (a: Action): a is ChatAction => a.type.startsWith('chat/')

const freshDay = (): ChatDay => ({
  lines: 0,
  asks: 0,
  answered: 0,
  misread: 0,
  missed: 0,
  rainbows: 0,
  shoutouts: 0,
  rainbowsMissed: 0,
})

/** Clear the stream's chat: today starts clean, and what chat has met this run stays met. */
function freshStream(c: ChatState | undefined): ChatState {
  return {
    log: [],
    title: '',
    asks: [],
    rainbow: null,
    selected: null,
    pointed: null,
    closed: [],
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
    donosSeen: c?.donosSeen ?? [],
    today: c?.today ?? freshDay(),
    yesterday: c?.yesterday ?? null,
  }
}

export const chatSystem: System = {
  id: 'chat',
  init(s) {
    s.chat = freshStream(undefined)
  },
  onDayStart(s) {
    const c = s.chat
    if (s.clock.day > 1) c.yesterday = c.today
    c.today = freshDay()
  },
  onGoLive(s) {
    const c = (s.chat = freshStream(s.chat))
    const day = s.clock.day
    c.title = dayOne(s) ? DAY_ONE_TITLE : fill(s, STREAM_TITLES[(day - 2) % STREAM_TITLES.length]!, { day })
    c.nextAsk = randRange(s, CHAT.askFirst[0], CHAT.askFirst[1])
    c.nextRainbow = randRange(s, CHAT.rainbowFirst[0], CHAT.rainbowFirst[1])
    c.nextWave = randRange(s, CHAT.waveEvery[0], CHAT.waveEvery[1])
    c.subsNext = s.money.today.income.subs + randRange(s, CHAT.subsPerAlert[0], CHAT.subsPerAlert[1])
    c.mood = s.audience.mood
    c.tier = s.audience.inputs.tier
    c.guests = s.audience.inputs.guests
    notice(s, 'The stream is live. Chat is open.')
    echo(s, SESSION_CHAT.opening, 4)
    startWave(s, 'streamStart', 0.7)
  },
  tick(s, dt) {
    const c = s.chat
    const now = s.clock.sec
    tickAsks(s, dt)
    tickRainbow(s, dt)
    // Day 1 brings its key viewers as its lessons (intro), and then as any day does. Nobody asks for anything.
    const lessons = dayOne(s) && s.intro.learned.length < 4
    if (!dayOne(s) && now >= c.nextAsk && c.asks.length < CHAT.asksOpenMax) {
      c.nextAsk = now + randRange(s, CHAT.askEvery[0], CHAT.askEvery[1])
      newAsk(s)
    }
    if (!lessons && now >= c.nextRainbow && !c.rainbow) {
      c.nextRainbow = now + CHAT.rainbowSec + randRange(s, CHAT.rainbowEvery[0], CHAT.rainbowEvery[1])
      newRainbow(s)
    }
    subAlerts(s)
    watch(s)
    tickSilence(s)
    tickFeed(s, dt)
    c.closed = c.closed.filter((x) => now - x.at <= CHAT.answeredWindowSec)
    const ok = c.closed.filter((x) => x.ok).length
    feedAudience(s, { asksAnswered: c.closed.length === 0 ? null : ok / c.closed.length })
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
      case 'chat/cycle': {
        const ids = [...c.asks.map((x) => x.id), ...(c.rainbow ? [c.rainbow.id] : [])]
        if (ids.length === 0) break
        const at = c.selected === null ? -1 : ids.indexOf(c.selected)
        c.selected = at < 0 ? ids[a.dir > 0 ? 0 : ids.length - 1]! : ids[(at + a.dir + ids.length) % ids.length]!
        break
      }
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
    // What was still open goes unanswered without a cost: the stream ended under it.
    c.asks = []
    c.rainbow = null
    c.selected = null
    c.pointed = null
    c.waves = []
    c.echoes = []
  },
}

/** An ask or the rainbow name that is open now: something keys and talk can aim at. */
const aimable = (s: GameState, id: number): boolean => s.chat.asks.some((x) => x.id === id) || s.chat.rainbow?.id === id

/** What the player aims at: the pointer first, else the selection. */
const aim = (s: GameState): number | null => s.chat.pointed ?? s.chat.selected

/** The microphone hears speech now. Say lines are not the microphone: keys answer asks with their reply keys. */
function micTalking(s: GameState): boolean {
  const v = s.senses
  return v.config.mic !== 'off' && v.voice.speaking && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec
}

// ---------- asks ----------

/** The source a demand names, and the pane that shows it. */
const WANT_SOURCE: Partial<Record<Want, { src: Source; pane: PaneId }>> = {
  gacha: { src: 'gacha', pane: 'gacha' },
  deadwatch: { src: 'deadwatch', pane: 'deadwatch' },
  roblox: { src: 'roblox', pane: 'roblox' },
  terminal: { src: 'terminal', pane: 'term:1' },
}
const WANT_OF: Record<AskWants, Want> = {
  gacha: 'gacha',
  bet: 'bet',
  deadwatch: 'deadwatch',
  game: 'roblox',
  code: 'terminal',
  cam: 'cam',
  anything: 'anything',
}
/** What a question is about, from the source with most of the frame. */
const ABOUT: Partial<Record<Source, AskDef['about']>> = {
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

/** The demand chat makes now: the frame is empty, or another source would do clearly better on stream. */
function demandWant(s: GameState): Want | null {
  const sh = s.audience.share
  if (sh.empty >= 0.5) return 'anything'
  const main = mainSource(s)
  // A bigger bet only where one can be chosen (needs.ts), asked after the dice are drawn as they always were.
  if (main === 'gacha' && chance(s, 0.4) && biggerBet(s)) return 'bet'
  let best: Want | null = null
  let bestValue = sourceValue(s, main) * CHAT.demandEdge
  for (const [want, w] of Object.entries(WANT_SOURCE) as [Want, { src: Source; pane: PaneId }][]) {
    if (sh[w.src] >= CHAT.demandShare || !hasPane(s.desk, w.pane)) continue
    const v = wantedOnAir(s, w.src)
    if (v > bestValue) {
      best = want
      bestValue = v
    }
  }
  return best
}

/** A question about what is on stream, or a demand that names what would do better: content's ASKS. */
function newAsk(s: GameState): void {
  const c = s.chat
  const wanted = chance(s, CHAT.demandOdds) || s.audience.share.empty >= 0.5 ? demandWant(s) : null
  // One demand for a thing at a time: chat repeats itself in the feed, not in the tray.
  const want = wanted && !c.asks.some((a) => a.wants === wanted) ? wanted : null
  const about = ABOUT[mainSource(s)] ?? 'any'
  const spending = s.money.rate.out > s.money.rate.in || s.audience.inputs.gacha.bet >= 2
  const fits = (d: AskDef): boolean =>
    canSay(s, d.text) &&
    (want
      ? d.kind === 'demand' && WANT_OF[d.wants ?? 'anything'] === want
      : d.kind === 'question' && (d.about === about || d.about === 'any' || (spending && d.about === 'money')))
  let options = ASKS.filter((d) => fits(d) && !c.asksSeen.includes(d.id))
  if (options.length === 0) options = ASKS.filter(fits)
  if (options.length === 0) return
  const d = pick(s, options)
  c.asksSeen.push(d.id)
  if (c.asksSeen.length > 20) c.asksSeen.shift()
  openAsk(s, {
    kind: d.kind,
    text: d.text,
    keywords: d.keywords,
    replies: d.replies,
    wrong: d.wrong,
    wants: d.kind === 'demand' ? WANT_OF[d.wants ?? 'anything'] : null,
  })
}

function tickAsks(s: GameState, dt: number): void {
  const c = s.chat
  const now = s.clock.sec
  const at = aim(s)
  const talking = micTalking(s)
  for (const ask of [...c.asks]) {
    if (ask.wants && met(s, ask)) close(s, ask, 'demandMet')
    else if (ask.id === at && talking && (ask.talk += dt) >= CHAT.answerTalkSec)
      close(s, ask, ask.kind === 'demand' ? 'talkedOut' : 'answered')
    else if (now > ask.until) close(s, ask, 'missed')
  }
}

/** A demand is met when what it wants holds half the frame, the bet went up, or anything at all is on. */
function met(s: GameState, ask: Ask): boolean {
  const sh = s.audience.share
  switch (ask.wants) {
    case null:
      return false
    case 'anything':
      return sh.empty < 0.5
    case 'bet':
      return s.audience.inputs.gacha.bet > ask.betAt
    case 'cam':
      return sh.chat >= CHAT.demandShare
    default:
      return sh[WANT_SOURCE[ask.wants]!.src] >= CHAT.demandShare
  }
}

/** A reply by key: to the ask given, else the selected one, else the oldest open. Its wrong reply misreads it. */
function reply(s: GameState, option: number, id?: number): void {
  const c = s.chat
  const target = id ?? c.selected
  const ask = c.asks.find((x) => x.id === target) ?? (id === undefined ? c.asks[0] : undefined)
  if (!ask || option < 0 || option >= ask.replies.length) return
  if (option === ask.wrong) close(s, ask, 'misread')
  else close(s, ask, ask.kind === 'demand' ? 'talkedOut' : 'answered')
}

/** An ask closes: interest moves at once, the share answered moves S, and chat says what it thinks. */
function close(s: GameState, ask: Ask, end: AskOutcome): void {
  const c = s.chat
  const left = Math.max(0, ask.until - s.clock.sec) / CHAT.askSec
  const points =
    end === 'answered'
      ? ask.answer * (0.5 + 0.5 * left)
      : end === 'demandMet'
        ? CHAT.demandPoints
        : end === 'talkedOut'
          ? CHAT.talkedOutPoints
          : ask.miss
  c.asks = c.asks.filter((x) => x !== ask)
  if (c.selected === ask.id) c.selected = null
  if (c.pointed === ask.id) c.pointed = null
  const ok = end === 'answered' || end === 'demandMet' || end === 'talkedOut'
  c.closed.push({ at: s.clock.sec, ok })
  if (ok) c.today.answered++
  else if (end === 'misread') c.today.misread++
  else c.today.missed++
  bump(s, points)
  emit(s, { type: 'chat/askClosed', id: ask.id, kind: ask.kind, end, points })
  if (ask.kind === 'guest') echo(s, ok ? GUEST_CHAT.answered : GUEST_CHAT.missed, 2)
  else {
    // The asker answers first: "he read my comment holy".
    if (end !== 'missed' && chance(s, 0.6)) echo(s, ASK_OUTCOME_CHAT[end], 1, ask.from)
    echo(s, ASK_OUTCOME_CHAT[end], end === 'missed' ? 1 : 2)
  }
}

// ---------- rainbow viewers ----------

/** A viewer no one has met lately, painted in a rainbow, with 20 s to be shouted out. */
function newRainbow(s: GameState): void {
  const c = s.chat
  let options = RAINBOW_VIEWERS.filter((v) => !c.rainbowsSeen.includes(v.id))
  if (options.length === 0) {
    c.rainbowsSeen.splice(0, Math.ceil(c.rainbowsSeen.length / 2))
    options = RAINBOW_VIEWERS.filter((v) => !c.rainbowsSeen.includes(v.id))
  }
  const v = pick(s, options)
  c.rainbowsSeen.push(v.id)
  const line = say(s, pick(s, sayable(s, v.arrive)), v.name, 'rainbow')
  const now = s.clock.sec
  const until = now + CHAT.rainbowSec
  c.rainbow = { id: line.id, viewer: v.id, name: v.name, say: v.say, text: line.text, at: now, until, talk: 0 }
  c.today.rainbows++
  echo(s, RAINBOW_CHAT.arrives, 2)
  emit(s, { type: 'chat/rainbow', id: line.id, name: v.name })
}

/** Day 1's key viewers: one who has just paid, one who has subscribed for years. They wait longer than the rest. */
export function keyViewer(s: GameState, why: { paid: number } | { months: number }): void {
  newRainbow(s)
  const c = s.chat
  const r = c.rainbow!
  r.until = s.clock.sec + CHAT.rainbowSec * 2
  c.selected = r.id // whatever he says next is meant for them
  if ('paid' in why) {
    c.pendingDono = { amount: why.paid, from: r.name }
    earn(s, why.paid, 'donations')
  } else {
    alertLine(s, 'resub', r.name, { months: why.months }, 0, '')
    emit(s, { type: 'chat/alert', alert: 'resub', from: r.name, amount: 0 })
  }
}

function tickRainbow(s: GameState, dt: number): void {
  const r = s.chat.rainbow
  if (!r) return
  // (user, 2026-12-14) shout-outs are generous: pointing at the name (or selecting it) and talking is enough, with
  // a microphone or with Say lines.
  if (r.id === aim(s) && s.senses.talking && (r.talk += dt) >= CHAT.shoutTalkSec) shoutOut(s, 'talk')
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
  say(s, pick(s, v.ignored), v.name, 'rainbow')
  echo(s, v.chatIgnored, 1)
  echo(s, RAINBOW_CHAT.ignored, 2)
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
  bump(s, CHAT.shoutPoints + o.points)
  viewerBurst(s, o.viewers, CHAT.burstSec)
  const gift = Math.round((viewers / 1000) * o.giftPer1k)
  say(s, pick(s, v.shouted), v.name, 'rainbow')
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
      echo(s, [v.pasta], 4)
      break
  }
  if (gift > 0) earn(s, gift, 'gifts')
  openMoment(s, { kind: 'shoutout', valence: 1, size: 2 })
  echo(s, v.chatShouted, 2)
  echo(s, RAINBOW_CHAT.shouted, 2)
  echo(s, SHOUTOUT_CHAT[outcome], 3)
  startWave(s, 'shoutout')
  emit(s, { type: 'chat/shoutout', id: r.id, name: r.name, outcome, via })
}

// ---------- alerts: the subs money as it comes in ----------

const SUB_KINDS = Object.keys(SUB_ALERT_WEIGHTS) as SubKind[]
const SUB_WEIGHTS = SUB_KINDS.map((k) => SUB_ALERT_WEIGHTS[k])

/** Each sub alert stands for some of the subs money already paid: a hyped, crowded chat shows more of them. */
function subAlerts(s: GameState): void {
  const c = s.chat
  const now = s.clock.sec
  if (s.money.today.income.subs < c.subsNext || now - c.subAlertAt < CHAT.subAlertGapSec) return
  c.subsNext = s.money.today.income.subs + randRange(s, CHAT.subsPerAlert[0], CHAT.subsPerAlert[1])
  c.subAlertAt = now
  const kind = pickWeighted(s, SUB_KINDS, SUB_WEIGHTS)
  const name = chatter(s)
  const months = randInt(s, 2, 80)
  const count = kind === 'giftBomb' ? pick(s, [1, 2, 3, 5, 5, 10, 20]) : kind === 'watchStreak' ? randInt(s, 3, 30) : 1
  const resub = kind === 'resub' || kind === 'primeRenew'
  // Read aloud as a donation's message is: one that does not hold is not drawn (needs.ts), with the same one die.
  const message = resub && chance(s, 0.4) ? fill(s, pick(s, sayable(s, RESUB_MESSAGES)), { months }) : ''
  alertLine(s, kind, name, { months, count }, 0, message)
  const beat = kind === 'giftBomb' ? 'giftBomb' : kind === 'gift' ? 'giftSmall' : resub ? 'resub' : 'sub'
  if (chance(s, 0.6)) echo(s, MONEY_CHAT[beat], 1, null, 'plain', { months, count })
  emit(s, { type: 'chat/alert', alert: kind, from: name, amount: 0 })
}

const sizeOf = (amount: number): DonationSize =>
  amount < 25 ? 'small' : amount < 100 ? 'medium' : amount < 500 ? 'big' : 'huge'

/** A donation arrived (money rolls them, or a shout-out drew one): its alert, its message read aloud, chat's take. */
function donated(s: GameState, amount: number): void {
  const c = s.chat
  const own = c.pendingDono && c.pendingDono.amount === amount ? c.pendingDono : null
  if (own) c.pendingDono = null
  const from = own?.from ?? chatter(s)
  const size = sizeOf(amount)
  // A message that asks for what the player cannot do now is not sent (needs.ts: "ship the game" only once it can be
  // published), nor is one sent lately: two thirds of each size wait. About what is on stream when one is left for it:
  // chat's money follows the show. Always two dice, whatever is left out.
  const about = ABOUT[mainSource(s)] ?? 'any'
  const sized = DONATIONS.filter((x) => x.size === size && canSay(s, x.tts))
  const lately = c.donosSeen.filter((id) => sized.some((x) => x.id === id)).slice(0, Math.floor((sized.length * 2) / 3))
  const fresh = sized.filter((x) => !lately.includes(x.id))
  const topical = fresh.filter((x) => x.about === about)
  const onTopic = chance(s, 0.6) && topical.length > 0
  const d = fresh.length > 0 ? pick(s, onTopic ? topical : fresh) : null // money may come without a word
  if (d) c.donosSeen = [d.id, ...c.donosSeen].slice(0, DONATIONS.length)
  alertLine(s, 'donation', from, { amount }, amount, d?.tts)
  if (d) echo(s, d.chat, 1)
  const big = size === 'big' || size === 'huge'
  echo(s, big ? MONEY_CHAT.bigDonation : MONEY_CHAT.donation, 2, null, 'plain', { amount })
  if (chance(s, 0.3)) echo(s, MONEY_CHAT.tts, 1)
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
    echo(s, i.guests ? GUEST_CHAT.arrive : GUEST_CHAT.leave, 5)
    startWave(s, i.guests ? 'guestsArrive' : 'guestsLeave', 1.5)
  }
  if (!c.closing && s.clock.sec >= 345) {
    c.closing = true
    echo(s, SESSION_CHAT.closing, 4)
    startWave(s, 'streamEnd')
  }
}

/** A moment's kind as chat knows it: 'near-miss', 'Near miss' and 'nearMiss' are one. */
const kindKey = (kind: string): string => kind.toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * What chat says to a moment, by its kind (audience/moment). Kinds come from whichever system opens the moment, so
 * this is keyed by name and open to new ones: each terminal moment's own script lines (content/coding.ts), the
 * content's own pools by their keys (terminal moments, playtest moments, every named bug), plus the names the systems open them by
 * where those differ from the pools' keys. A later row wins. Unknown kinds fall back on good or bad.
 */
interface MomentLines {
  chat: MomentChat | readonly string[]
  cue?: BurstCue
}
const MOMENT_TABLE = new Map<string, MomentLines>([
  ...MOMENTS.map((m) => [kindKey(m.kind), { chat: m.chat }] as const),
  ...Object.entries(AGENT_MOMENT_CHAT).map(([k, chat]) => [kindKey(k), { chat }] as const),
  ...Object.entries(PLAYTEST_MOMENT_CHAT).map(([k, chat]) => [kindKey(k), { chat }] as const),
  ...Object.entries(BUG_CHAT).map(([k, chat]) => [kindKey(k), { chat, cue: 'gag' as BurstCue }] as const),
  ...Object.entries(STREAM_MOMENT_CHAT).map(([k, chat]) => [kindKey(k), { chat }] as const),
  ...(
    [
      ['epic', STREAM_MOMENT_CHAT.gachaSmallWin],
      ['legendary', STREAM_MOMENT_CHAT.gachaBigWin, 'bigWin'],
      ['jackpot', STREAM_MOMENT_CHAT.gachaJackpot, 'jackpot'],
      ['nearmiss', STREAM_MOMENT_CHAT.gachaNearMiss, 'nearMiss'],
      ['bigloss', STREAM_MOMENT_CHAT.gachaBigLoss, 'bigLoss'],
      ['betup', STREAM_MOMENT_CHAT.gachaBetUp, 'betUp'],
      ['headshot', STREAM_MOMENT_CHAT.deadwatchHeadshot],
      ['multikill', STREAM_MOMENT_CHAT.deadwatchMultikill, 'multikill'],
      ['death', STREAM_MOMENT_CHAT.deadwatchDeath, 'death'],
      ['victory', STREAM_MOMENT_CHAT.deadwatchVictory],
      ['defeat', STREAM_MOMENT_CHAT.deadwatchDefeat, 'death'],
      ['twotrack', STREAM_MOMENT_CHAT.twoTrackFull, 'twoTrack'],
      ['tier', AGENT_MOMENT_CHAT.tierUp, 'tierUp'],
      ['tierup', AGENT_MOMENT_CHAT.tierUp, 'tierUp'],
      ['explosion', AGENT_MOMENT_CHAT.explosion, 'explosion'],
      ['pause', AGENT_MOMENT_CHAT.workersOnBreak, 'workersOnBreak'],
      ['escapeowner', AGENT_MOMENT_CHAT.escapeMyOwner, 'escapeMyOwner'],
      ['steer', AGENT_MOMENT_CHAT.steered],
      ['broke', AGENT_MOMENT_CHAT.outOfMoney],
      ['burnrecord', AGENT_MOMENT_CHAT.burnRecord, 'burnRecord'],
      ['published', PLAYTEST_MOMENT_CHAT.published, 'published'],
      ['itsback', PLAYTEST_MOMENT_CHAT.itsBack, 'itsBack'],
    ] as [string, MomentChat, BurstCue?][]
  ).map(([k, chat, cue]) => [k, cue ? { chat, cue } : { chat }] as const),
])
// Moments chat answers elsewhere: a donation by its alert, a shout-out by its flood.
const ANSWERED_ELSEWHERE = new Set(['donation', 'shoutout'])

function onMoment(s: GameState, kind: string, valence: 1 | -1, size: number): void {
  const key = kindKey(kind)
  if (ANSWERED_ELSEWHERE.has(key)) return
  const hit = MOMENT_TABLE.get(key)
  const chat = hit?.chat ?? (valence > 0 ? ANY_MOMENT_CHAT.good : ANY_MOMENT_CHAT.bad)
  const pool = chat as MomentChat
  const lines = Array.isArray(chat) ? (chat as readonly string[]) : s.audience.mood >= 2 ? pool.warm : pool.cold
  echo(s, lines, 1 + Math.min(4, size))
  const cue = hit?.cue ?? (size >= 3 ? (valence > 0 ? 'bigWin' : 'bigLoss') : undefined)
  if (cue) startWave(s, cue, Math.min(2, 0.6 + size / 4))
}

/**
 * Chat's answers to the other systems' events, by type: the one place to add a reaction when a system lands. Moments
 * go through MOMENT_TABLE by kind, so most systems need no row here.
 */
const ON_EVENT: { [T in GameEvent['type']]?: (s: GameState, ev: Extract<GameEvent, { type: T }>) => void } = {
  'audience/moment': (s, ev) => onMoment(s, MOMENT_TABLE.has(kindKey(ev.about ?? '')) ? ev.about! : ev.kind, ev.valence, ev.size),
  'audience/reacted': (s) => {
    if (chance(s, 0.5)) echo(s, STREAM_MOMENT_CHAT.reacted[s.audience.mood >= 2 ? 'warm' : 'cold'], 1)
  },
  'audience/missed': (s) => echo(s, STREAM_MOMENT_CHAT.reactionMissed.cold, 2),
  'audience/mood': (s, ev) => {
    const c = s.chat
    const was = c.mood
    c.mood = ev.band
    // Chat turns on a stream as it sinks: FASTER as it gets bored, o7 as it leaves; an emote wall when it is hyped.
    if (ev.band < was && ev.band <= 1) startWave(s, ev.band === 0 ? 'leaving' : 'bored', ev.band === 0 ? 1.3 : 1)
    else if (ev.band === 3) startWave(s, 'hypeTrain')
  },
  // A good while off Deadwatch and he is on it again: somebody says the owner's line that moment, before anybody else has
  // a word on it, and as many answer as there is excitement.
  'audience/deadwatchBack': (s) => {
    const { level } = s.audience.excitement
    say(s, DEADWATCH_BACK_CHAT.relief[0]!)
    echo(s, DEADWATCH_BACK_CHAT.relief, Math.round(CHAT.helloLines * level))
    startWave(s, 'deadwatchBack', level)
  },
  'gacha/bigBall': (s, ev) => {
    if (s.audience.viewers >= CHAT.stakeCrowd && ev.lost > 0 && chance(s, CHAT.stakeLanded))
      echo(s, STAKE_CHAT.landed, 2, null, 'plain', { amount: ev.lost })
  },
  'audience/zero': (s) => echo(s, SESSION_CHAT.deadStream, 4),
  'stream/words': (s, ev) => heard(s, ev.words),
  'stream/said': (s, ev) => {
    // A Say line addressed to a name: the name typed, matched like a name heard (SPEC 6: typed or heard).
    const r = s.chat.rainbow
    if (ev.to !== undefined && r && namesViewer(matchWords(ev.to), r.say)) shoutOut(s, 'typed')
  },
  // The guests system owns their lines; chat shows them in the guests' colours and counts each one in the share of
  // asks answered (stream.md 13).
  'guests/line': (s, ev) => void say(s, ev.text, ev.guest, 'guest'),
  'guests/answered': (s, ev) => guestClosed(s, ev.right),
  'guests/missed': (s) => guestClosed(s, false),
  'guests/bye': (s, ev) => void say(s, ev.text, ev.guest, 'guest'),
  'money/in': (s, ev) => {
    if (ev.kind === 'donations') donated(s, ev.amount)
  },
  'money/refused': (s) => {
    const c = s.chat
    if (s.clock.sec - c.brokeAt < 20) return
    c.brokeAt = s.clock.sec
    echo(s, STREAM_MOMENT_CHAT.broke[s.audience.mood >= 2 ? 'warm' : 'cold'], 2)
  },
}

function guestClosed(s: GameState, ok: boolean): void {
  s.chat.closed.push({ at: s.clock.sec, ok })
  echo(s, ok ? GUEST_CHAT.answered : GUEST_CHAT.missed, 2)
}

/** Words the player said: a rainbow name shouts it out, an ask's keyword or asker answers it. */
function heard(s: GameState, words: readonly string[]): void {
  const c = s.chat
  if (c.rainbow && namesViewer(words, c.rainbow.say)) shoutOut(s, 'speech')
  for (const ask of [...c.asks])
    if (answersAsk(words, ask.keywords, ask.from)) close(s, ask, ask.kind === 'demand' ? 'talkedOut' : 'answered')
}

// ---------- for other systems ----------

/**
 * Open an ask aimed at the streamer: chat's own questions and demands come from content's ASKS. The guests' lines do
 * not come through here: the guests system keeps them, and chat follows them by its events (ON_EVENT).
 */
export function openAsk(
  s: GameState,
  a: {
    kind: AskKind
    text: string
    from?: string
    keywords: readonly string[]
    replies: readonly string[]
    wrong?: number | null
    wants?: Want | null
    sec?: number
    answer?: number
    miss?: number
  },
): Ask | null {
  if (s.clock.phase !== 'live') return null
  const from = a.from ?? chatter(s)
  const line = say(s, a.text, from, a.kind === 'guest' ? 'guest' : 'ask')
  const now = s.clock.sec
  const ask: Ask = {
    id: line.id,
    kind: a.kind,
    from,
    hue: hueOf(from),
    text: a.text,
    keywords: [...a.keywords],
    replies: [...a.replies],
    wrong: a.wrong ?? null,
    wants: a.wants ?? null,
    betAt: s.audience.inputs.gacha.bet,
    at: now,
    until: now + (a.sec ?? CHAT.askSec),
    talk: 0,
    answer: a.answer ?? CHAT.answerPoints,
    miss: a.miss ?? CHAT.missPoints,
  }
  s.chat.asks.push(ask)
  s.chat.today.asks++
  emit(s, { type: 'chat/ask', id: ask.id, kind: ask.kind })
  return ask
}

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
    for (let i = shouted ? CHAT.hearShouts : 1; i > 0; i--) {
      const at = s.clock.sec + randRange(s, CHAT.hearDelay[0], CHAT.hearDelay[1])
      const said = shouted ? Array.from({ length: randInt(s, 1, 3) }, () => text).join(' ') : text
      s.chat.echoes.push({ at, text: said, from: null, paint: 'plain' })
    }
  }
}

/** Make chat burst: another system's big moment that is not a moment (the guests' email, a sponsor's scam). */
export function chatBurst(s: GameState, cue: BurstCue, scale = 1): void {
  if (s.clock.phase === 'live') startWave(s, cue, scale)
}
