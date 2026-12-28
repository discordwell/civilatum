// What chat types: lines about what is on stream in chat's mood, bursts of one token, the reactions that follow a
// moment, and the log they all go into. The words are content/chat.ts; this picks them.
import {
  ALERT_TEXT,
  BURSTS,
  DEADWATCH_BACK_CHAT,
  DEADWATCH_LOST_CHAT,
  DEADWATCH_WON_CHAT,
  GUEST_CHAT,
  HANDLES,
  HANDLE_PARTS,
  NEW_MODEL_CHAT,
  PLAYTEST_CHAT,
  SCENE_CHAT,
  SILENCE_CHAT,
  STAKE_CHAT,
  STREAM_MOMENT_CHAT,
} from '../../../content/chat'
import type { AlertKind, Burst, BurstCue, ByMood, Mood } from '../../../content/chat'
import { buildOfTier } from '../../../builds'
import type { Tier } from '../../../builds'
import { CHANNEL_TOKENS } from '../../../identity/tokens'
import { chance, pick, rand, randInt, randRange } from '../../rng'
import { EASE_CHAT, NAME_CHAT } from '../../../content/waiting'
import { dayOne, easingIn, heldFor } from '../../dayOne'
import type { GameState } from '../../types'
import { clamp } from '../../util'
import { pausedGame, playsDeadwatch, reading, stakeHeat } from '../audience'
import { PLAYING_SEC } from '../../../deadwatch/report'
import { deadwatchStarting } from '../deadwatch'
import { SOURCES } from '../desk'
import { GACHA } from '../gacha/tuning'
import type { Source } from '../desk/types'
import { canSay, sayable } from './needs'
import { CHAT } from './tuning'
import type { Badge, ChatAlert, ChatLine, ChatMessage, ChatState, Paint } from './types'

/** Chat's mood by the audience's band: under 25 leaving, to 50 bored, to 75 fine, over 75 hyped. */
export const MOODS: readonly Mood[] = ['leaving', 'bored', 'fine', 'hyped']
export const moodOf = (s: GameState): Mood => MOODS[s.audience.mood]!

function hash(text: string, salt: number): number {
  let h = salt
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0
  return h
}

/** A name's colour: one handle always has the same one, as on Twitch. */
export const hueOf = (name: string): number => hash(name, 7) % CHAT.hues

/** A name's badge, the same every time: about a third of chat is subscribed, a few gift, a handful are VIPs or mods. */
export function badgeOf(name: string): Badge | null {
  const r = hash(name, 101) % 1000
  return r < 5 ? 'mod' : r < 15 ? 'vip' : r < 35 ? 'gifter' : r < 80 ? 'og' : r < 335 ? 'sub' : null
}

/** Someone in chat: a written handle, or one made of two parts the way people make them. */
export function chatter(s: GameState): string {
  if (chance(s, CHAT.writtenHandles)) return pick(s, HANDLES)
  const a = pick(s, HANDLE_PARTS.first)
  const b = pick(s, HANDLE_PARTS.second)
  const r = rand(s)
  if (r < 0.35) return a + b
  if (r < 0.55) return `${a}_${b}`
  if (r < 0.85) return `${a}${b}${randInt(s, 1, 99)}`
  return `${a}${b}_${randInt(s, 1, 9)}`
}

/** 612, 48k: a crowd as chat types it. */
const inK = (n: number): string => (n < 1000 ? String(Math.round(n)) : `${Math.round(n / 1000)}k`)

export interface Vars {
  name?: string
  to?: string
  count?: number
  amount?: number
  months?: number
  day?: number
}

/**
 * Fill a line's placeholders: {name}, {to}, {count}, {amount}, {months}, {day}, {crowd}; others get a plausible value.
 * The channel's tokens ({ch} and the rest) stay as they are: the sim never knows the name, and the view fills them.
 */
export function fill(s: GameState, text: string, vars: Vars = {}): string {
  if (!text.includes('{')) return text
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    switch (k) {
      case 'name':
        return vars.name ?? chatter(s)
      case 'to':
        return vars.to ?? chatter(s)
      case 'count':
        return String(vars.count ?? randInt(s, 2, 20))
      case 'amount':
        return (vars.amount ?? 50).toLocaleString('en-US')
      case 'months':
        return String(vars.months ?? randInt(s, 2, 80))
      case 'day':
        return String(vars.day ?? s.clock.day)
      case 'crowd':
        return inK(s.audience.viewers)
      case 'points':
        return String(randInt(s, 100, 9000))
      case 'trick':
        return pick(s, ['kickflip', 'barrel roll', 'double flip', 'wheelie'])
      default:
        return CHANNEL_TOKENS.has(k) ? `{${k}}` : k
    }
  })
}

/** Put a line in the log, which keeps the newest CHAT.logMax. */
function push<L extends ChatLine>(s: GameState, line: L): L {
  const c = s.chat
  c.log.push(line)
  if (c.log.length > CHAT.logMax) c.log.splice(0, c.log.length - CHAT.logMax)
  c.today.lines++
  return line
}

/** Does a line mention the channel: its name's token after an @, in any case (content/chat.ts), whatever the name. */
const mentions = (text: string): boolean => /@\{ch\}/i.test(text)

/** A viewer types a line. */
export function say(s: GameState, text: string, from: string = chatter(s), paint?: Paint): ChatMessage {
  const p = paint ?? (mentions(text) ? 'mention' : 'plain')
  const id = s.nextId++
  return push(s, { kind: 'msg', id, at: s.clock.sec, from, hue: hueOf(from), badge: badgeOf(from), text, paint: p })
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

/** Lines a second: about 1 + viewers / 8000, at most 12, fewer in a bored chat. */
export function lineRate(s: GameState): number {
  const base = Math.min(CHAT.linesMax, CHAT.linesBase + s.audience.viewers / CHAT.viewersPerLine)
  return Math.max(CHAT.linesMin, base * CHAT.linesByMood[s.audience.mood]!)
}

/** What a line is about: a source on stream, in proportion to its share of the frame. */
function topic(s: GameState): Source {
  const sh = s.audience.share
  let left = rand(s)
  for (const src of SOURCES) {
    left -= sh[src]
    if (left < 0) return src
  }
  return 'empty'
}

/**
 * Deadwatch's idle lines that are true of a match a short trip of the hands has paused (audience pausedGame): the keys
 * are typing a prompt, answering chat or a mail, so none may call him AFK, idle or asleep (verify-busy-w3l-r3, seen on
 * the page during the trip and in the column 2 s after the return: "he's AFK"). "he is typing in the other window LOL"
 * stays, as does what the match does meanwhile ("they are shooting u").
 */
const UNTRUE_ON_A_TRIP = /afk|wake|not even playing|idle|left the shooter|wokege/i
const withoutAfk = (lines: ByMood, untrue: RegExp): ByMood =>
  Object.fromEntries(Object.entries(lines).map(([mood, ls]) => [mood, ls.filter((l) => !untrue.test(l))])) as unknown as ByMood
const DEADWATCH_PAUSED = withoutAfk(SCENE_CHAT.deadwatchIdle, UNTRUE_ON_A_TRIP)
/**
 * Deadwatch's autopilot lines that are true of hands that move the mouse: not shooting, a frozen aim or a spray, never
 * AFK, asleep or a bot: a bad shot is a person (a tester, 2026-12-28: "I hit nothing but headshots and the game called me
 * a bot, then chat walked out"). Regression (verify-back-w3p-r1): back from a trip, a hand that had not fired yet read "not shooting"
 * for a moment, and chat said "wake up" and "@xqc wake up" to a player who was aiming.
 */
const DEADWATCH_AWAKE = withoutAfk(SCENE_CHAT.deadwatchAutopilot, /afk|wake|zzz|wokege|autopilot|npc|even trying/i)

/** While a big win's show is on, chat screams about it, and one wave of happy faces follows the other. */
const bigWinOn = (s: GameState): boolean => s.lights.on?.cue === 'bigWin'
const { warm: won } = STREAM_MOMENT_CHAT.gachaBigWin
const BIG_WIN: ByMood = { hyped: won, fine: won, bored: won, leaving: won }
const WON_FACES = { tokens: ['OOOO', 'MAXWIN', 'BAND', 'WW', 'SOYSCREAM'], repeat: [1, 3] } as const

/** Deadwatch played well enough for chat to praise the aim. */
const playsWell = (s: GameState): boolean => s.audience.inputs.deadwatch.perf >= 0.5

/** Chat's lines for a source as it is played now: an idle machine, Deadwatch on autopilot, a build being playtested. */
function scene(s: GameState, src: Source): ByMood {
  const i = s.audience.inputs
  if (heldFor(s) === Infinity) return NAME_CHAT // day 1: everybody waits for him to say it
  if (easingIn(s)) return EASE_CHAT
  switch (src) {
    case 'terminal':
      return SCENE_CHAT.code
    case 'gacha':
      if (bigWinOn(s)) return BIG_WIN
      return i.gacha.rate < 0.1 ? SCENE_CHAT.gachaIdle : i.gacha.auto ? SCENE_CHAT.gachaAuto : SCENE_CHAT.gacha
    case 'deadwatch':
      // The match has ended and its scene is on: there is nothing to shoot.
      if (s.lights.on?.cue === 'victory') return DEADWATCH_WON_CHAT
      if (s.lights.on?.cue === 'defeat') return DEADWATCH_LOST_CHAT
      if (pausedGame(s, 'deadwatch') && s.desk.focus !== 'deadwatch') return DEADWATCH_PAUSED
      if (deadwatchStarting(s)) return SCENE_CHAT.deadwatchUp
      if (i.deadwatch.idle || i.deadwatch.away) return SCENE_CHAT.deadwatchIdle
      if (i.deadwatch.autopilot) return (s.deadwatch.last?.idleSec ?? Infinity) < PLAYING_SEC ? DEADWATCH_AWAKE : SCENE_CHAT.deadwatchAutopilot
      if (!s.deadwatch.last?.fired) return SCENE_CHAT.deadwatchUp
      return playsWell(s) ? SCENE_CHAT.deadwatchGood : SCENE_CHAT.deadwatchBad
    case 'roblox':
      return i.playtesting ? PLAYTEST_CHAT[buildOf(s)] : SCENE_CHAT.gameIdle
    case 'chat':
      return SCENE_CHAT.justChatting
    case 'inbox':
      return SCENE_CHAT.inbox
    case 'empty':
      return dayOne(s) ? SCENE_CHAT.justChatting : reading(s) ? NEW_MODEL_CHAT : SCENE_CHAT.empty // on day 1 he fills it himself
  }
}

/** What chat says now about a source beside the play on it: the lines, and the share they are of the source's. */
interface Aside {
  odds: number
  lines: readonly string[]
}

/**
 * The Deadwatch excitement as chat says it, only while he really plays and once his return has been announced (offSec
 * is 0 from there): relief in his first minute back, until his keys first leave the match (a typed prompt is no
 * comeback), then asking for more, and content once little of it is left. The aim is praised only while it is good.
 */
function excitedAside(s: GameState): Aside | null {
  const { level, offSec, backSec, left } = s.audience.excitement
  if (level <= 0 || offSec > 0 || !playsDeadwatch(s)) return null
  const { relief, pro, aim, old, more, fed } = DEADWATCH_BACK_CHAT
  const odds = CHAT.excitedShare * level
  const first = backSec < CHAT.reliefSec
  if (!first && level < CHAT.fedUnder) return { odds, lines: [...more, ...fed] }
  return { odds, lines: [...pro, ...old, ...(playsWell(s) ? aim : []), ...(!first ? more : left ? [] : relief)] }
}

/** The size of the balls dropping, when it is worth a word: small for the channel, or big before a crowd having fun. */
function stakeAside(s: GameState): Aside | null {
  if (s.audience.inputs.gacha.rate < 0.1) return null
  const odds = CHAT.stakeShare
  const heat = stakeHeat(s)
  if (heat < GACHA.smallHeat) return { odds, lines: STAKE_CHAT.small }
  const gasps = heat >= GACHA.bigHeat && s.audience.viewers >= CHAT.stakeCrowd && s.audience.mood >= 2
  return gasps ? { odds, lines: STAKE_CHAT.big } : null
}

export const buildOf = (s: GameState) => buildOfTier(s.audience.inputs.tier as Tier).id

/** The step of SILENCE_CHAT chat is on in the silence under way: -1 while the quiet is still free (silence.ts). */
export const wonderStep = (c: ChatState): number => Math.min(c.asked, SILENCE_CHAT.steps.length) - 1

/**
 * One of `lines` that nobody has typed lately or is about to: a sentence is one viewer's, and the same one twice on the
 * screen reads as a machine. A single word is everybody's. Null when chat has said nearly all of them.
 */
function unsaid(s: GameState, lines: readonly string[], vars: Vars): string | null {
  const { log, echoes } = s.chat
  for (let i = 0; i < 6; i++) {
    const text = fill(s, pick(s, lines), vars)
    if (!text.includes(' ')) return text
    if (!log.some((l) => l.text === text) && !echoes.some((e) => e.text === text)) return text
  }
  return null
}

/** One ordinary line: where the streamer went if chat wonders, the guests if they are here, else what is on stream. */
function feedLine(s: GameState): void {
  const step = wonderStep(s.chat)
  if (step >= 0 && chance(s, CHAT.silence.share)) {
    say(s, pick(s, SILENCE_CHAT.steps[step]!))
  } else if (s.audience.inputs.guests && chance(s, CHAT.guestShare)) say(s, fill(s, pick(s, GUEST_CHAT.visit)))
  else {
    const src = topic(s)
    const aside = src === 'deadwatch' ? excitedAside(s) : src === 'gacha' ? stakeAside(s) : null
    const beside = aside && chance(s, aside.odds) ? sayable(s, aside.lines) : []
    const own = beside.length > 0 ? unsaid(s, beside, { amount: s.gacha.bet }) : null
    const lines = sayable(s, scene(s, src)[moodOf(s)])
    const words = lines.filter((l) => !l.includes(' '))
    say(s, own ?? unsaid(s, lines, {}) ?? fill(s, pick(s, words.length > 0 ? words : lines)))
  }
}

// ---------- bursts and reactions ----------

/**
 * Chat bursts on a cue: one of the bursts written for it (BURSTS) that has a token chat can say now, with only those
 * tokens (needs.ts).
 */
export function startWave(s: GameState, cue: BurstCue, scale = 1): void {
  const options = BURSTS.filter((b) => b.cues.includes(cue) && b.tokens.some((x) => canSay(s, x)))
  if (options.length === 0) return
  const b = pick(s, options)
  wave(s, { tokens: sayable(s, b.tokens), repeat: b.repeat }, scale)
}

/** Many chatters post one of a burst's tokens within a few seconds; a bigger chat makes a bigger wave. */
export function wave(s: GameState, b: Pick<Burst, 'tokens' | 'repeat'>, scale = 1): void {
  const crowd = clamp(Math.sqrt(s.audience.viewers / CHAT.waveViewersRef), 0.5, 2)
  const n = Math.round(randRange(s, CHAT.waveLines[0], CHAT.waveLines[1]) * crowd * scale)
  const c = s.chat
  c.waves.push({ tokens: b.tokens, repeat: b.repeat, left: n, perSec: n / CHAT.waveSec, owed: 0 })
  if (c.waves.length > 4) c.waves.shift()
}

/**
 * Chat answers something: `n` lines from `lines` (those it can say now), each after a moment. It repeats a sentence only
 * when it has nearly run out of them.
 */
export function echo(
  s: GameState,
  lines: readonly string[],
  n: number,
  from: string | null = null,
  paint: Paint = 'plain',
  vars: Vars = {},
): void {
  const c = s.chat
  const pool = sayable(s, lines)
  for (let i = 0; i < n && pool.length > 0; i++) {
    const at = s.clock.sec + randRange(s, CHAT.echoDelay[0], CHAT.echoDelay[1])
    c.echoes.push({ at, text: unsaid(s, pool, vars) ?? fill(s, pick(s, pool), vars), from, paint })
  }
  if (c.echoes.length > 60) c.echoes.splice(0, c.echoes.length - 60)
}

/** Chat bursts on its own in its mood: FASTER when bored, emote walls when hyped, GAMBA at the machine. */
function spontaneous(s: GameState): BurstCue | null {
  const sh = s.audience.share
  switch (s.audience.mood) {
    case 0:
      return 'leaving'
    case 1:
      return sh.terminal >= 0.5 ? 'slowAgents' : 'bored'
    case 2:
      return sh.gacha >= 0.5 ? 'betUp' : sh.terminal >= 0.5 ? 'cooking' : null
    default:
      return chance(s, 0.5) ? 'hypeTrain' : 'bigWin'
  }
}

/** Post what is due: the steady feed, the bursts, the reactions, and a burst of chat's own now and then. */
export function tickFeed(s: GameState, dt: number): void {
  const c = s.chat
  const now = s.clock.sec
  c.owed += lineRate(s) * dt
  for (; c.owed >= 1; c.owed -= 1) feedLine(s)
  // A wave's tokens and a reaction's line hold when they show, not only when they were drawn (needs.ts): a wave started
  // while the money paid a ball stops its GAMBA the moment it does not, and an echo that no longer holds is not said.
  // A line left out draws the dice it would have said (its token, its repeats, its chatter): needs.ts, the dice.
  for (const w of c.waves) {
    w.owed += w.perSec * dt
    const tokens = sayable(s, w.tokens)
    for (; w.owed >= 1 && w.left > 0; w.owed -= 1, w.left--) {
      const token = pick(s, tokens.length > 0 ? tokens : w.tokens)
      const line = Array.from({ length: randInt(s, w.repeat[0], w.repeat[1]) }, () => token).join(' ')
      const from = chatter(s)
      if (tokens.length > 0) say(s, line, from)
    }
  }
  c.waves = c.waves.filter((w) => w.left > 0)
  if (c.echoes.some((e) => e.at <= now)) {
    const due = c.echoes.filter((e) => e.at <= now).sort((a, b) => a.at - b.at)
    c.echoes = c.echoes.filter((e) => e.at > now)
    for (const e of due) {
      const from = e.from ?? chatter(s)
      if (canSay(s, e.text)) say(s, e.text, from, e.paint === 'plain' ? undefined : e.paint)
    }
  }
  if (bigWinOn(s) && c.waves.length === 0) wave(s, WON_FACES)
  if (now >= c.nextWave) {
    c.nextWave = now + randRange(s, CHAT.waveEvery[0], CHAT.waveEvery[1])
    const cue = spontaneous(s)
    if (cue) startWave(s, cue)
  }
}
