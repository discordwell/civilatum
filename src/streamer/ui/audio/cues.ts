// What the player hears, decided without a speaker: which cue each sim event makes, which survive when one moment
// makes several, how loud the warning that chat is leaving is, and what the stream-room bed plays. Pure, so it is
// tested; the engine only schedules what these say.
//
// Events of systems built after this file (chat, the inbox and its guests, the build) are matched by the words in
// their names and in their `kind` and `outcome` fields, so they sound when they merge: a `chat/giftSubs`, a
// `chat/shoutout` with `outcome: 'raid'`, an `inbox/guestsArrive`.
import type { MusicInputs } from '../../../ui/audio/mix'
import type { FeatureId } from '../../builds'
import { complete } from '../../sim/systems/build'
import { CLOCK } from '../../sim/systems/clock'
import type { GameState } from '../../sim/types'
import { NEAR_ZERO } from '../live/WhyLine'
import { happeningSound } from './happenings'
import { CUES } from './sounds'
import type { CueId } from './sounds'

export interface Cue {
  id: CueId
  n?: number
  v?: number
}

/** Any event, those of systems this file has not met included. */
export type AnyEvent = { type: string } & Record<string, unknown>

/** The systems this file knows by their events' exact types. */
const KNOWN = new Set(['clock', 'desk', 'stream', 'audience', 'money'])

/** 'chat/giftSubs' with outcome 'raid' -> ['chat', 'gift', 'subs', 'raid']. */
function words(ev: AnyEvent): string[] {
  const text = [ev.type, ev.kind, ev.outcome].filter((x) => typeof x === 'string').join(' ')
  return text
    .split(/(?=[A-Z])|[^A-Za-z]+/)
    .map((w) => w.toLowerCase())
    .filter(Boolean)
}

const SUB = new Set(['sub', 'subs', 'resub', 'subscription', 'subscribe', 'subscribed', 'gift', 'gifts', 'gifted'])
const DONATION = new Set(['donation', 'donations', 'donate', 'donated', 'bits', 'cheer'])
const RAID = new Set(['raid', 'raided', 'hype'])
const ARRIVE = new Set(['arrive', 'arrived', 'arrives', 'join', 'joined', 'joins', 'here', 'start', 'started', 'come'])
const LEAVE = new Set(['leave', 'leaves', 'left', 'gone', 'bye', 'end', 'ended', 'out'])

/** A cue for an event of a system built later, read from the words it is named with. */
function byName(ev: AnyEvent): Cue[] {
  const w = words(ev)
  const has = (set: Set<string>): boolean => w.some((x) => set.has(x))
  if (w.includes('guest') || w.includes('guests')) {
    if (has(LEAVE)) return [{ id: 'guestOut' }]
    if (has(ARRIVE)) return [{ id: 'guestIn' }]
    return []
  }
  if (has(RAID)) return [{ id: 'raid' }]
  if (has(DONATION)) return [{ id: 'donation' }]
  if (has(SUB)) return [{ id: 'sub' }]
  return []
}

/** The cues one sim event makes. */
export function cuesFor(ev: AnyEvent, s: GameState): Cue[] {
  if (ev.type === 'agents/moment' && (ev.kind === 'crash' || ev.kind === 'oneshot')) return [{ id: ev.kind }]
  if (ev.type === 'agents/own') return [{ id: 'allows' }]
  if (ev.type === 'build/landed') return complete(s, ev.feature as FeatureId) ? [{ id: 'built' }] : []
  if (ev.type === 'inbox/arrived') return [{ id: 'toast' }]
  if (ev.type === 'happening/on' || ev.type === 'happening/look') {
    const n = happeningSound(String(ev.kind), ev.type === 'happening/look' ? String(ev.look) : '')
    return n === null ? [] : [{ id: 'happening', n }]
  }
  if (ev.type.startsWith('happening/')) return []
  if (ev.type === 'build/title') return [{ id: 'title', n: Number(ev.tier) }]
  if (ev.type === 'chat/alert') return ev.alert === 'donation' ? [{ id: 'donation' }] : []
  if (!KNOWN.has(ev.type.split('/')[0]!)) return byName(ev)
  switch (ev.type) {
    case 'desk/cut':
      return [{ id: 'cut' }]
    case 'clock/live':
      return [{ id: 'goLive' }]
    case 'clock/end':
      return ev.by === 'dead' ? [{ id: 'chatLeft' }] : ev.by === 'won' ? [] : [{ id: 'streamEnd' }]
    case 'money/in':
      // Gacha Gamblor's wins sound in its own window, a donation with its card (chat/alert); the steady subs never come
      // as an event.
      if (ev.kind === 'gifts') return [{ id: 'sub' }]
      if (ev.kind === 'payouts' || ev.kind === 'sponsors') return [{ id: 'moneyIn' }]
      return []
    case 'audience/zero':
      // The countdown's first tick, on the event itself, so "Chat is leaving" does not chime over it.
      return s.clock.day === 1 ? [] : [{ id: 'countdown', n: 0 }]
    default:
      return []
  }
}

/** At most this many cues play from one moment. */
const MAX_AT_ONCE = 3

/** What is bigger news than the finished feature that came with it. */
const OVER_BUILT: CueId[] = ['title', 'oneshot', 'crash']

/**
 * The cues of one moment (one act, one tick) that play: each once, the most important first. A toast's chime is
 * dropped when the event behind it makes its own sound, a window's tock when it also cut the stream, and a finished
 * feature's when a new build's title comes with it.
 */
export function mergeBatch(cues: Cue[]): Cue[] {
  const seen = new Set<CueId>()
  const one = cues.filter((c) => !seen.has(c.id) && seen.add(c.id))
  const bigger = OVER_BUILT.some((id) => seen.has(id))
  const quiet = one.some((c) => c.id !== 'toast' && c.id !== 'toastBad')
  return one
    .filter((c) => !(quiet && (c.id === 'toast' || c.id === 'toastBad')) && !(seen.has('cut') && c.id === 'snap') && !(bigger && c.id === 'built'))
    .sort((a, b) => (CUES[b.id].prio ?? 1) - (CUES[a.id].prio ?? 1))
    .slice(0, MAX_AT_ONCE)
}

// ---------- chat is leaving: the warning ----------

export interface Warning {
  /** 0 silent .. 1 the worst: interest at 0. */
  level: number
  /** Seconds between heartbeats. */
  period: number
  /** Whole seconds gone in the 15 s countdown at interest 0, or null before it starts. */
  countdown: number | null
}

const QUIET: Warning = { level: 0, period: 0, countdown: null }

/**
 * Under the leaving line a heartbeat starts, faster and louder as interest falls; at 0 a tick climbs a semitone a
 * second for the 15 s chat gives you. Not on day 1, whose floor means chat cannot leave: a warning that never comes
 * true would teach the player to ignore it.
 */
export function warningOf(s: GameState): Warning {
  if (s.clock.phase !== 'live' || s.clock.paused || s.clock.day === 1) return QUIET
  const a = s.audience
  if (a.deadSec > 0) return { level: 1, period: 0.55, countdown: Math.floor(a.deadSec) }
  if (a.interest >= NEAR_ZERO) return QUIET
  const level = Math.min(1, Math.max(0, 1 - a.interest / NEAR_ZERO))
  return { level, period: 1.35 - 0.65 * level, countdown: null }
}

// ---------- the stream-room bed ----------

export interface Bed {
  /** What the score (src/ui/audio/music.ts) plays: calm off stream, a groove live. */
  music: MusicInputs
  /** 0..1 how energetic the groove is: it follows interest, so a hyped chat gets a fuller beat. */
  energy: number
  /** 0..1 how muffled the music is: the room goes quiet as chat leaves. */
  muffle: number
  /** The studio's air plays while live. */
  room: boolean
}

/** The score's phase for the run's: the calm before a stream, its groove, and the night, the one after the launch too. */
const musicPhase = (p: GameState['clock']['phase']): MusicInputs['phase'] =>
  p === 'live' ? 'day' : p === 'offline' ? 'brief' : 'summary'

export function bedOf(s: GameState): Bed {
  const c = s.clock
  const live = c.phase === 'live'
  const dayFrac = live ? Math.min(1, c.sec / CLOCK.liveSec) : 0
  const hype = Math.min(1, Math.max(0, (s.audience.interest - 25) / 65))
  return {
    music: {
      phase: musicPhase(c.phase),
      urgency: hype,
      dayFrac,
      // The second half of the stream, from 6 PM, plays the evening's chords: the six minutes do not loop one bar.
      evening: live && dayFrac >= 0.5,
      bedtimeIn: 999, // Civilatum's bedtime clock has no place on a stream
      tier: s.audience.inputs.tier,
    },
    energy: live ? Math.min(1, hype * 0.8 + 0.15 * dayFrac) : 0,
    muffle: warningOf(s).level,
    room: live && !c.paused,
  }
}
