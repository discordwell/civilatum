// What chat types: about three lines in ten are sentences, each somebody else's and none said twice in a minute and a
// half, and the rest are emotes, which carry the speed. A line is about what is on stream in chat's mood, about what he
// just said, or about nothing at all; a big moment owns all of them while it lasts (stage.ts). The words are
// content/chat.ts; this picks them.
import {
  AD_CHAT,
  ALERT_TEXT,
  ANYTIME_CHAT,
  BURSTS,
  DAY_ONE,
  DEADWATCH_BACK_CHAT,
  OFFICE_CHAT,
  BATHS_CHAT,
  EXCHANGES,
  FAST_CHAT,
  FEATURE_CHAT,
  GUEST_CHAT,
  MOOD_EMOTES,
  NEW_MODEL_CHAT,
  PLAYTEST_CHAT,
  SCENE_CHAT,
  SHIP_IT_CHAT,
  SILENCE_CHAT,
  STAKE_CHAT,
  TALKED_CHAT,
  WRONG_TURN_CHAT,
} from '../../../content/chat'
import { AFTER_ANYTIME, AFTER_GAME, AFTER_WATCHED, CHAIR_CHAT, SHOP_CHAT } from '../../../content/after'
import type { AlertKind, Burst, BurstCue, ByMood, Mood } from '../../../content/chat'
import { FEATURES } from '../../../builds'
import { chance, pick, rand, randInt, randRange } from '../../rng'
import { EASE_CHAT } from '../../../content/waiting'
import { afterwards } from '../../afterwards'
import { dayOne, easingIn } from '../../dayOne'
import type { GameState } from '../../types'
import { clamp } from '../../util'
import { interestRate, pausedGame, playsDeadwatch, reading, stakeHeat } from '../audience'
import { BATHS_DAY, OFFICE_DAY } from '../../../deadwatch/days'
import { PLAYING_SEC } from '../../../deadwatch/report'
import { showingTurn } from '../agents/jobs'
import type { Job } from '../agents/types'
import { publishable, readyShown } from '../build'
import { deadwatchStarting } from '../deadwatch'
import { SOURCES, onAir } from '../desk'
import { GACHA } from '../gacha/tuning'
import { gripped } from '../gacha/duel'
import { comesBack } from '../happening/off'
import type { Source } from '../desk/types'
import { HUSHED, duelAside, hushed } from './calls'
import { badgeOf, chatter, hueOf } from './names'
import { allHold, buildOf, canSay, sayable } from './needs'
import { stageOf } from './stage'
import type { Stage } from './stage'
import { CHAT } from './tuning'
import type { ChatAlert, ChatLine, ChatMessage, ChatState, Paint } from './types'
import { fill, fresh, isCry, isSentence, noteSaid } from './words'
import type { Rest, Vars } from './words'

export { fill } from './words'

/** Chat's mood by the audience's band: under 25 leaving, to 50 bored, to 75 fine, over 75 hyped. */
const MOODS: readonly Mood[] = ['leaving', 'bored', 'fine', 'hyped']

/** A guest has just walked in: nobody calls the stream dead. */
const guestCame = (s: GameState): boolean => {
  const v = s.guests.visit
  return v !== null && s.clock.sec - v.startedAt < CHAT.guestHelloSec
}

/**
 * Chat's mood. It follows the show and not the needle: interest that climbs is no bored or leaving chat, however low it
 * still stands (six headshots at interest 49 and rising were called mid), and neither is one that sees him go for ten in a row
 * ("FASTER", "zzz" and "this machine has one trick" between "HOW" and "FIVE IN A ROW", 2026-12-29).
 */
export function moodOf(s: GameState): Mood {
  const band = s.audience.mood
  if (band < 2 && (waitsToShip(s) || s.clock.sec < CHAT.helloSec || guestCame(s) || gripped(s) || interestRate(s) > CHAT.climbing)) return 'fine'
  return MOODS[band]!
}

/** Which half of a moment's lines chat has for it. */
export const warmth = (s: GameState): 'warm' | 'cold' => (['hyped', 'fine'].includes(moodOf(s)) ? 'warm' : 'cold')

// ---------- the log ----------

/** How often it says FASTER. */
const shouts = (l: ChatLine): number => (l.kind === 'notice' ? 0 : (l.kind === 'msg' ? l.text : l.message).split(/\bFASTER\b/).length - 1)

/** Put a line in the log, which keeps the newest CHAT.logMax. */
function push<L extends ChatLine>(s: GameState, line: L): L {
  const c = s.chat
  c.log.push(line)
  if (c.log.length > CHAT.logMax) c.log.splice(0, c.log.length - CHAT.logMax)
  c.today.lines++
  c.faster += shouts(line)
  return line
}

/** Does a line mention the channel: its name's token after an @, in any case (content/chat.ts), whatever the name. */
const mentions = (text: string): boolean => /@\{ch\}/i.test(text)

/** It is there to be read, and no noise: a sentence, or a word said to him, as when somebody throws his own back ('PIGEON??'). */
const toRead = (l: { text: string; paint: Paint }): boolean => l.paint === 'mention' || isSentence(l.text)

/** A viewer types a line. */
export function say(s: GameState, text: string, from: string = chatter(s), paint?: Paint, re?: string): ChatMessage {
  const p = paint ?? (mentions(text) ? 'mention' : 'plain')
  const id = s.nextId++
  if (toRead({ text, paint: p })) s.chat.lately = [...s.chat.lately, s.clock.sec].slice(-CHAT.sentencesPerSec)
  return push(s, { kind: 'msg', id, at: s.clock.sec, from, hue: hueOf(from), badge: badgeOf(from), text, paint: p, ...(re && { re }) })
}

/** Rows no card takes from the column: an ask with its replies, a guest's line, a name to shout out, a big donation. */
function freeRows({ chat, guests, clock }: GameState): number {
  const { from, sec, rows } = CHAT.bigDono
  const stands = (l: ChatLine): boolean =>
    l.kind === 'alert' && l.alert === 'donation' && l.amount >= from && clock.sec - l.at < sec
  const taken =
    (chat.ask ? CHAT.askRows : 0) +
    (guests.visit?.open ? CHAT.askRows : 0) +
    (chat.rainbow ? CHAT.nameRows : 0) +
    (chat.log.some(stands) ? rows : 0)
  return Math.max(CHAT.rowsLeast, CHAT.rows - taken)
}

const wrapped = (letters: number): number => Math.ceil(letters / CHAT.rowLetters)
/** Rows a line fills, an alert with the air around it. */
function rowsOf(l: ChatLine): number {
  if (l.kind === 'alert') return 1.5 + wrapped(l.message.length)
  if (l.kind === 'notice') return 1
  if (l.re) return 1.6 + wrapped(l.re.length)
  return isCry(l.text) ? CHAT.emoteRows : wrapped(l.text.length + l.from.length)
}

/**
 * Whether so many rows more may come now. What somebody wrote stays on the screen until it has been read (CHAT.readSec),
 * so under the oldest line still being read no more may come than the column holds. Noise that finds no room is left
 * out, and while there is nothing to read it is a wall as fast as the crowd is big. Until 2026-12-28 the best lines about
 * a bug on the screen were gone in a second.
 */
export function hasRoom(s: GameState, rows: number): boolean {
  const { log } = s.chat
  let came = 0
  let under = 0
  for (let i = log.length - 1; i >= 0 && s.clock.sec - log[i]!.at < CHAT.readSec; i--) {
    const l = log[i]!
    if (l.kind === 'msg' ? l.re || toRead(l) : l.kind === 'alert' && l.message !== '') under = came
    came += rowsOf(l)
  }
  return under + rows <= freeRows(s)
}

/** A loud moment's wall of emotes is up: nobody says anything until it thins out. */
function walled(s: GameState, stage: Stage | null): boolean {
  if (typeof stage?.loud !== 'number') return false
  const t = s.clock.sec - stage.loud
  return t >= 0 && t % CHAT.wall.every < CHAT.wall.sec
}

/** One more sentence can be read: not too many came in the last second, half the column's rows are the noise's. */
function canTalk(s: GameState, stage: Stage | null): boolean {
  if (walled(s, stage)) return false
  const { lately } = s.chat
  const perSec = clamp(Math.round(freeRows(s) / 2 / CHAT.readSec), 1, CHAT.sentencesPerSec)
  return (lately.length < perSec || s.clock.sec - lately.at(-perSec)! >= 1 - 1e-9) && hasRoom(s, 1)
}

/** An alert row in our words (ALERT_TEXT): a sub, a gift, a donation, a raid, with what they wrote, if anything. */
export function alertLine(
  s: GameState,
  alert: AlertKind,
  from: string,
  vars: Vars,
  amount: number,
  message = '',
): ChatAlert {
  const text = fill(s, ALERT_TEXT[alert], { name: from, ...vars })
  return push(s, { kind: 'alert', id: s.nextId++, at: s.clock.sec, alert, from, text, message, amount })
}

/** The channel's own word. */
export function notice(s: GameState, text: string): void {
  push(s, { kind: 'notice', id: s.nextId++, at: s.clock.sec, text })
}

// ---------- the steady feed ----------

/** Lines a second: more with more viewers, fewer in a bored chat, and never so many that no line can be read. */
export function lineRate(s: GameState): number {
  const base = Math.min(CHAT.linesMax, CHAT.linesBase + s.audience.viewers / CHAT.viewersPerLine)
  return Math.max(CHAT.linesMin, base * CHAT.linesByMood[MOODS.indexOf(moodOf(s))]!)
}

/** What a line is about: a source on stream, in proportion to its share of the frame. */
function topic(s: GameState): Source {
  const sh = s.audience.share
  let left = rand(s.chat.dice)
  for (const src of SOURCES) {
    left -= sh[src]
    if (left < 0) return src
  }
  return 'empty'
}

/**
 * Deadwatch's idle lines that are true of a match a short trip of the hands has paused (audience pausedGame): the keys
 * are typing a prompt, answering chat or a mail, so none may call him AFK, idle or asleep. "he is typing in the other
 * window LOL" stays, as does what the match does meanwhile ("they are eating u").
 */
const UNTRUE_ON_A_TRIP = /afk|wake|not even playing|idle|left the shooter|wokege|lunch|mannequin|no plan|nobody is home/i
const without = (lines: ByMood, untrue: RegExp): ByMood =>
  Object.fromEntries(Object.entries(lines).map(([mood, ls]) => [mood, ls.filter((l) => !untrue.test(l))])) as unknown as ByMood
const DEADWATCH_PAUSED = without(SCENE_CHAT.deadwatchIdle, UNTRUE_ON_A_TRIP)
/**
 * Deadwatch's autopilot lines that are true of hands that move the mouse: not shooting, a frozen aim or a spray, never
 * AFK, asleep or a bot: a bad shot is a person (a tester, 2026-12-28: "I hit nothing but headshots and the game called me
 * a bot, then chat walked out"). Regression (verify-back-w3p-r1): back from a trip, a hand that had not fired yet read
 * "not shooting" for a moment, and chat said "wake up" to a player who was aiming.
 */
const DEADWATCH_AWAKE = without(SCENE_CHAT.deadwatchAutopilot, /afk|wake|zzz|wokege|autopilot|npc|even trying/i)

/** Deadwatch played well enough for chat to praise the aim. */
const playsWell = (s: GameState): boolean => s.audience.inputs.deadwatch.perf >= 0.5

/** The game can be published and is not: nobody is bored, whatever is on. */
const waitsToShip = (s: GameState): boolean => publishable(s)

/** The same wish in every mood. */
const SHIP_IT: ByMood = { hyped: SHIP_IT_CHAT, fine: SHIP_IT_CHAT, bored: SHIP_IT_CHAT, leaving: SHIP_IT_CHAT }

/** Chat's lines for a source as it is played now: an idle machine, Deadwatch on autopilot, a build being playtested. */
function scene(s: GameState, src: Source): ByMood {
  const i = s.audience.inputs
  if (easingIn(s)) return EASE_CHAT
  if (afterwards(s) && src === 'roblox') return i.playtesting ? AFTER_GAME : AFTER_WATCHED
  if (afterwards(s) && src === 'terminal') return CHAIR_CHAT
  switch (src) {
    case 'terminal':
      return SCENE_CHAT.code
    case 'gacha':
      return i.gacha.rate < 0.1 ? SCENE_CHAT.gachaIdle : i.gacha.auto ? SCENE_CHAT.gachaAuto : SCENE_CHAT.gacha
    case 'deadwatch':
      if (pausedGame(s, 'deadwatch') && s.desk.focus !== 'deadwatch') return DEADWATCH_PAUSED
      if (deadwatchStarting(s)) return SCENE_CHAT.deadwatchUp
      if (i.deadwatch.idle || i.deadwatch.away) return SCENE_CHAT.deadwatchIdle
      if (i.deadwatch.autopilot) return (s.deadwatch.last?.idleSec ?? Infinity) < PLAYING_SEC ? DEADWATCH_AWAKE : SCENE_CHAT.deadwatchAutopilot
      if (!s.deadwatch.last?.fired) return SCENE_CHAT.deadwatchUp
      return playsWell(s) ? SCENE_CHAT.deadwatchGood : SCENE_CHAT.deadwatchBad
    case 'roblox':
      return i.playtesting ? PLAYTEST_CHAT[buildOf(s)] : waitsToShip(s) ? SHIP_IT : SCENE_CHAT.gameIdle
    case 'chat':
      return SCENE_CHAT.justChatting
    case 'inbox':
      return SCENE_CHAT.inbox
    case 'shop':
      return SHOP_CHAT
    case 'empty':
      return dayOne(s) ? SCENE_CHAT.justChatting : reading(s) ? NEW_MODEL_CHAT : SCENE_CHAT.empty // on day 1 he fills it himself
  }
}

/** What Claude works on in a terminal on stream; the one that goes the wrong way first. */
function jobOnAir(s: GameState): Job | null {
  const on = onAir(s.desk).panes
  const jobs = s.agents.terminals.flatMap((t) => (t.job && (on[`term:${t.id}`] ?? 0) > 0 ? [t.job] : []))
  return jobs.find((j) => showingTurn(j)) ?? jobs[0] ?? null
}

/** What chat says now about a source beside the play on it: the lines, and the share they are of the source's. */
interface Aside {
  odds: number
  lines: readonly string[]
  rest?: Rest
}

/**
 * The Deadwatch excitement as chat says it, only while he really plays and once his return has been announced (offSec
 * is 0 from there): relief in his first minute back, until his keys first leave the match (a typed prompt is no
 * comeback), then asking for more, and content once little of it is left. The aim is praised only while it is good. On
 * day 1 nobody can have waited for anything.
 */
function excitedAside(s: GameState): Aside | null {
  const { level, offSec, backSec, left } = s.audience.excitement
  if (level <= 0 || offSec > 0 || !playsDeadwatch(s)) return null
  if (dayOne(s)) return { odds: 0.6, lines: DAY_ONE.deadwatch }
  const { relief, pro, aim, old, more, fed } = DEADWATCH_BACK_CHAT
  // (user, 2026-12-21) "when they stop saying them after about a day that's when the "Deadwatch excitement" buff wears
  // off": the player tells how much is left by how often they come, so they may come again sooner than other lines.
  const it = { odds: CHAT.excitedShare * level, rest: CHAT.excitedRestSec }
  const first = backSec < CHAT.reliefSec
  if (!first && level < CHAT.fedUnder) return { ...it, lines: [...more, ...fed] }
  return { ...it, lines: [...pro, ...old, ...(playsWell(s) ? aim : []), ...(!first ? more : left ? [] : relief)] }
}

/** The tram stopped somewhere else: all of chat looks round on the first day, and later says hello to it in his first minute there. */
function placeAside(s: GameState): Aside | null {
  const at = allHold(s, 'office') ? { chat: OFFICE_CHAT, day: OFFICE_DAY } : allHold(s, 'baths') ? { chat: BATHS_CHAT, day: BATHS_DAY } : null
  if (!at || !playsDeadwatch(s)) return null
  const { today } = s.deadwatch
  const seen = today.playSec + today.idleSec + today.autopilotSec
  if (seen < CHAT.newPlaceSec) return { odds: 0.75, lines: s.clock.day === at.day ? at.chat.first : at.chat.again }
  return chance(s.chat.dice, 0.55) ? { odds: 0.8, lines: at.chat.plays } : null
}

/** The size of the balls dropping, when it is worth a word: small for the channel, or big before a crowd having fun. */
function stakeAside(s: GameState): Aside | null {
  if (s.audience.inputs.gacha.rate < 0.1) return null
  const odds = CHAT.stakeShare
  const heat = stakeHeat(s)
  if (heat < GACHA.smallHeat) return { odds, lines: STAKE_CHAT.small }
  const gasps = heat >= GACHA.bigHeat && s.audience.viewers >= CHAT.stakeCrowd && warmth(s) === 'warm'
  return gasps ? { odds, lines: STAKE_CHAT.big } : null
}

/** Claude heads the wrong way before everybody's eyes; else what he builds, and what Fast costs while it is on. */
function codeAside(s: GameState): Aside | null {
  const job = jobOnAir(s)
  if (!job) return null
  if (showingTurn(job)) return { odds: 0.8, lines: WRONG_TURN_CHAT }
  return { odds: CHAT.workShare, lines: [...FEATURE_CHAT[job.feature].work, ...(s.agents.fast ? FAST_CHAT : [])] }
}

function aside(s: GameState, src: Source): Aside | null {
  if (s.audience.inputs.adRead) return { odds: 0.8, lines: AD_CHAT }
  if (src === 'deadwatch') return placeAside(s) ?? excitedAside(s)
  if (src === 'gacha') return duelAside(s) ?? stakeAside(s)
  return src === 'terminal' ? codeAside(s) : null
}

/** The step of SILENCE_CHAT chat is on in the silence under way: -1 while the quiet is still free (silence.ts). */
export const wonderStep = (c: ChatState): number => Math.min(c.asked, SILENCE_CHAT.steps.length) - 1

/** Day 1 before his first word. */
const unheard = (s: GameState): boolean => dayOne(s) && s.senses.today.talkSec === 0

/** One of `lines` that nobody has typed lately or is about to, ready to type. Null when chat has said them all. */
export function draw(s: GameState, lines: readonly string[], vars: Vars = {}, rest?: Rest): string | null {
  const line = fresh(s, lines, vars, rest)
  if (line === null) return null
  noteSaid(s, line)
  return fill(s, line, vars)
}

const sentences = (lines: readonly string[]): readonly string[] => lines.filter((x) => !isCry(x))
const cries = (lines: readonly string[]): readonly string[] => lines.filter(isCry)
/** What a whole crowd shouts at once: one emote, or one word in capitals. */
const chant = (lines: readonly string[]): readonly string[] =>
  lines.filter((x) => !x.includes(' ') && (isCry(x) || /^[A-Z]{3,}$/.test(x)))

/** What chat says about what is on stream: hyped, it says the fine lines too, and leaving, the bored ones. */
function sceneLines(s: GameState, src: Source): readonly string[] {
  const lines = scene(s, src)
  const mood = moodOf(s)
  const also = mood === 'hyped' ? 'fine' : mood === 'leaving' ? 'bored' : null
  return sentences(also && lines[also] !== lines[mood] ? [...lines[mood], ...lines[also]] : lines[mood])
}

/**
 * Of `pool`, an exchange nobody has heard for days: somebody says its first line, `after` seconds from now, and the answers follow. ("soup is ready", three words,
 * had rested only until the next day, and a newcomer read the whole talk three times, 2026-12-29.)
 */
export function exchange(s: GameState, pool: readonly (readonly string[])[], after = 0): boolean {
  const d = s.chat.dice
  const said = fresh(s, pool.map((e) => e[0]!), {}, CHAT.longRestSec)
  if (said === null) return false
  noteSaid(s, said)
  const from = chatter(s)
  let at = s.clock.sec + after
  if (after > 0) s.chat.echoes.push({ at, text: fill(s, said), from, paint: 'plain' })
  for (const reply of pool.find((e) => e[0] === said)!.slice(1)) {
    at += randRange(d, CHAT.replyDelay[0], CHAT.replyDelay[1])
    if (!canSay(s, reply)) continue
    const own = reply.startsWith('<')
    const text = fill(s, own ? reply.slice(1) : reply, { to: from })
    s.chat.echoes.push({ at, text, from: own ? from : null, paint: 'plain' })
  }
  if (after <= 0) say(s, fill(s, said), from)
  return true
}

/** Two or three viewers talk among themselves, or one says something. */
const smallTalk = (s: GameState): string | null => (chance(s.chat.dice, CHAT.exchanges) && exchange(s, EXCHANGES) ? '' : draw(s, afterwards(s) && chance(s.chat.dice, CHAT.ofFame) ? AFTER_ANYTIME : ANYTIME_CHAT))

/**
 * One ordinary sentence: where he went if chat wonders, the guests if they are here, what he just said, what is on
 * stream, or something of their own. '' when it has been said, null when chat has nothing new to say.
 */
function sentence(s: GameState): string | null {
  const d = s.chat.dice
  const step = wonderStep(s.chat)
  if (waitsToShip(s) && chance(d, CHAT.shipShare)) {
    const wish = draw(s, sentences(SHIP_IT_CHAT))
    if (wish !== null) return wish
  }
  if (readyShown(s)) return smallTalk(s)
  if (step >= 0 && !dayOne(s) && chance(d, CHAT.silence.share)) return draw(s, sentences(SILENCE_CHAT.steps[step]!))
  const wonders = s.clock.sec < CHAT.unheardSec ? CHAT.unheardShare : CHAT.silence.share
  if (unheard(s) && chance(d, wonders)) {
    const wonder = draw(s, DAY_ONE.unheard, {}, 'day')
    if (wonder !== null) return wonder
  }
  const came = guestCame(s)
  if (s.audience.inputs.guests && chance(d, came ? CHAT.guestHelloShare : CHAT.guestShare))
    return draw(s, sentences(came ? [...GUEST_CHAT.visit, ...GUEST_CHAT.arrive] : GUEST_CHAT.visit))
  const talked = s.senses.today.talkSec > 0 && s.senses.silentSec <= CHAT.talkedSec
  if (talked && chance(d, CHAT.talkedShare)) return draw(s, sentences(TALKED_CHAT))
  if (chance(d, CHAT.anytime[moodOf(s)])) return smallTalk(s)
  const src = topic(s)
  const beside = aside(s, src)
  const bet = { amount: s.gacha.bet }
  const own = beside && chance(d, beside.odds) ? draw(s, sentences(beside.lines), bet, beside.rest) : null
  const job = src === 'terminal' ? jobOnAir(s) : null
  if (own !== null) return own
  const vars: Vars = job ? { work: FEATURES[job.feature].name } : {}
  const lines = sceneLines(s, src)
  const again = (): string | null => (chance(d, CHAT.againShare) ? smallTalk(s) : draw(s, lines, vars))
  return draw(s, lines, vars, 'day') ?? again() ?? smallTalk(s)
}

/**
 * Claude is in chat, and his next line, or the answer to it, is a moment away (agents/own.ts). Until it is over nobody else says a
 * sentence and no money is told: a donation of $1,000 and a resubscription stood between "HE HAS A BADGE" and "I made the badge
 * myself." (2026-12-29).
 */
const claudeActs = (s: GameState): boolean => s.agents.acting.some((c) => c.at - s.clock.sec < 5)
/** Somebody has a scene in chat, and the others look on: Claude, or whoever comes back to what the day had of its own. */
export const sceneInChat = (s: GameState): boolean => claudeActs(s) || comesBack(s)

/** Their faces meanwhile: nothing that has to be read. ("zzz" came twice between his lines, 2026-12-29.) */
const LOOKS_ON: readonly string[] = ['LOL', 'OMEGALUL', 'PepeLaugh', 'HUH', 'Sus', 'modCheck', 'Clueless', 'Concerned', 'hesRight']

/** What it types at a misheard answer. */
export const LAUGHS: readonly string[] = ['LOL', 'LMAO', 'HUH', 'LO']

function feedLine(s: GameState, stage: Stage | null, looksOn: boolean): void {
  const d = s.chat.dice
  const share = Math.min(CHAT.talkShare, CHAT.talkPerSec / lineRate(s))
  if (!looksOn && canTalk(s, stage) && chance(d, stage ? CHAT.stageShare : share)) {
    const line = stage ? draw(s, sentences(stage.lines), stage.vars, stage.rest) : sentence(s)
    if (line === '') return
    if (line !== null) return void say(s, line)
  }
  if (!hasRoom(s, CHAT.emoteRows)) return
  if (looksOn) return void say(s, pick(d, LOOKS_ON))
  const mood = moodOf(s)
  if (!stage && s.clock.sec < s.chat.laughs) return void say(s, pick(d, LAUGHS))
  const own = sayable(s, cries(stage ? stage.lines : scene(s, topic(s))[mood]))
  say(s, pick(d, own.length > 0 && (stage || chance(d, 0.5)) ? own : sayable(s, MOOD_EMOTES[mood])))
}

// ---------- bursts and reactions ----------

/**
 * Chat bursts on a cue: one of the bursts written for it (BURSTS) that has a token chat can say now, with only those
 * tokens (needs.ts).
 */
export function startWave(s: GameState, cue: BurstCue, scale = 1): void {
  const options = BURSTS.filter((b) => b.cues.includes(cue) && b.tokens.some((x) => canSay(s, x)))
  if (options.length === 0) return
  const b = pick(s.chat.dice, options)
  wave(s, { tokens: sayable(s, b.tokens), repeat: b.repeat }, scale)
}

/** Many chatters post one of a burst's tokens within a few seconds; a bigger chat makes a bigger wave. */
export function wave(s: GameState, b: Pick<Burst, 'tokens' | 'repeat'>, scale = 1): void {
  if (b.tokens.length === 0) return
  const crowd = clamp(Math.sqrt(s.audience.viewers / CHAT.waveViewersRef), 0.5, 2)
  const n = Math.round(randRange(s.chat.dice, CHAT.waveLines[0], CHAT.waveLines[1]) * crowd * scale)
  const c = s.chat
  c.waves.push({ tokens: b.tokens, repeat: b.repeat, left: n, perSec: n / CHAT.waveSec, owed: 0 })
  if (c.waves.length > 2) c.waves.shift()
}

interface EchoOptions {
  from?: string | null // null: any chatter
  paint?: Paint
  vars?: Vars
  rest?: Rest
  /** Clock seconds until it is said, between these; a moment's while otherwise. */
  delay?: readonly [number, number]
}

/** Chat answers something: `n` lines from `lines` (those it can say now), each after a moment, no sentence twice. */
export function echo(s: GameState, lines: readonly string[], n: number, o: EchoOptions = {}): void {
  const c = s.chat
  const d = c.dice
  const noise = sayable(s, cries(lines))
  const [soon, late] = o.delay ?? CHAT.echoDelay
  for (let i = 0; i < n; i++) {
    // A pool that holds both is drawn from as it is written; one whose sentences are used up answers in emotes.
    const talks = noise.length === 0 || !chance(d, noise.length / lines.length)
    const text = talks ? draw(s, sentences(lines), o.vars, o.rest) : null
    if (text === null && noise.length === 0) return
    c.echoes.push({
      at: s.clock.sec + randRange(d, soon, late),
      text: text ?? pick(d, noise),
      from: o.from ?? null,
      paint: o.paint ?? 'plain',
    })
  }
  if (c.echoes.length > 60) c.echoes.splice(0, c.echoes.length - 60)
}

/** What chat adds to a small thing: nothing, while a big moment owns it. */
export function remark(s: GameState, lines: readonly string[], n: number, o: EchoOptions = {}): void {
  if (!stageOf(s)) echo(s, lines, n, o)
}

/** Chat bursts on its own in its mood: FASTER when bored, emote walls when hyped, GAMBA at the machine. */
function spontaneous(s: GameState): BurstCue | null {
  const sh = s.audience.share
  if (waitsToShip(s)) return 'shipIt'
  if (gripped(s)) return null // every ball has its own (calls.ts)
  switch (moodOf(s)) {
    case 'leaving':
      return 'leaving'
    case 'bored':
      return sh.terminal >= 0.5 && !afterwards(s) ? 'slowAgents' : 'bored'
    case 'fine':
      return sh.gacha >= 0.5 ? 'betUp' : sh.terminal >= 0.5 && !afterwards(s) ? 'cooking' : null
    case 'hyped':
      return chance(s.chat.dice, 0.5) ? 'hypeTrain' : 'bigWin'
  }
}

/** An answer to what he has just said (heard.ts). */
const toHim = (e: { paint: Paint }): boolean => e.paint === 'mention'

/** A big moment takes chat over: what it was about to say is forgotten, but for an answer to him, and what the moment is comes first. */
function enter(s: GameState, stage: Stage | null): void {
  const c = s.chat
  c.stage = stage?.key ?? null
  if (!stage) return
  c.echoes = c.echoes.filter(toHim)
  c.waves = []
  if (stage.written) return
  echo(s, stage.first, CHAT.stageFirst, { vars: stage.vars, delay: [0.1, 1] })
  // 69 meters: chat has one word for it.
  const word = stage.first.length > 0 && stage.first.every(isCry)
  if (stage.loud === null) wave(s, { tokens: chant(word ? stage.first : stage.lines), repeat: [1, 2] }, CHAT.quietWave)
}

/** Post what is due: the reactions, the bursts, the steady feed, and a burst of chat's own now and then. */
export function tickFeed(s: GameState, dt: number): void {
  const c = s.chat
  const d = c.dice
  const now = s.clock.sec
  const stage = stageOf(s)
  if ((stage?.key ?? null) !== c.stage) enter(s, stage)
  if (stage?.written) {
    // What nobody got to say meanwhile is old news when it is over.
    c.echoes = c.echoes.filter((e) => toHim(e) || e.re || e.at > now)
    return
  }

  if (!stage && c.slow && now >= c.slow.from && now < c.slow.until) {
    c.echoes = c.echoes.filter((e) => e.re || e.at > c.slow!.until)
    c.waves = []
    return
  }

  // The others look on: a face now and then, and whatever is said to him.
  const looksOn = !stage && sceneInChat(s)
  if (looksOn) c.echoes = c.echoes.filter((e) => toHim(e) || e.re || e.at > now + CHAT.staleSec)

  // Reactions first, so that they get what room there is for sentences, and of those the ones said to him; one that waited too
  // long for it is old news.
  const due = c.echoes.filter((e) => e.at <= now).sort((a, b) => Number(toHim(b)) - Number(toHim(a)) || a.at - b.at)
  if (due.length > 0) {
    const wait: typeof due = []
    for (const e of due) {
      if (e.re) say(s, e.text, e.from ?? chatter(s), e.paint, e.re)
      if (e.re || !canSay(s, e.text)) continue
      if (toRead(e) && !canTalk(s, stage)) {
        if (now - e.at < CHAT.staleSec) wait.push(e)
      } else if (toRead(e) || hasRoom(s, CHAT.emoteRows))
        say(s, e.text, e.from ?? chatter(s), e.paint === 'plain' ? undefined : e.paint)
    }
    c.echoes = [...wait, ...c.echoes.filter((e) => e.at > now)]
  }

  // A wave's tokens hold when they show, not only when it started (needs.ts): one started while the money paid a ball
  // stops its GAMBA the moment it does not.
  for (const w of c.waves) {
    w.owed += w.perSec * dt
    const noise = sayable(s, w.tokens.filter((x) => !isSentence(x)))
    for (; w.owed >= 1 && w.left > 0; w.owed -= 1, w.left--) {
      const token = pick(d, w.tokens)
      const own = isSentence(token) && canTalk(s, stage) ? draw(s, [token]) : null
      if (own !== null) say(s, own)
      else if (noise.length > 0 && hasRoom(s, CHAT.emoteRows)) {
        const t = isSentence(token) || !noise.includes(token) ? pick(d, noise) : token
        say(s, Array.from({ length: randInt(d, w.repeat[0], w.repeat[1]) }, () => t).join(' '))
      }
    }
  }
  c.waves = c.waves.filter((w) => w.left > 0)
  if (stage && walled(s, stage) && c.waves.length === 0)
    wave(s, { tokens: chant(stage.lines), repeat: [1, 2] }, CHAT.wall.size)

  const quiet = !stage && hushed(s)
  if (quiet) c.waves = []
  c.owed += lineRate(s) * dt * (comesBack(s) ? 0 : looksOn ? CHAT.lookOn : quiet ? HUSHED : 1)
  for (; c.owed >= 1; c.owed -= 1) feedLine(s, stage, looksOn)

  if (now >= c.nextWave) {
    c.nextWave = now + randRange(d, CHAT.waveEvery[0], CHAT.waveEvery[1])
    const cue = stage || looksOn ? null : spontaneous(s)
    if (cue) startWave(s, cue)
  }
}
