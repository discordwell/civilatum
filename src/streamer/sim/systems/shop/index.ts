// The shop: his game sells by itself, more while he plays it on the stream, and people write under it what they have just seen him do. It begins as he goes on
// after Publish (sim/afterwards.ts); before that all of it stands still.
import { FINISHED_TIER, buildOfTier } from '../../../builds'
import type { GoalProgress, Moment as DriveMoment, Tier } from '../../../builds'
import { REVIEWS } from '../../../content/reviews'
import type { ReviewCue, ReviewDef } from '../../../content/reviews'
import { afterwards } from '../../afterwards'
import { chance, pick, pickWeighted, rand, randRange } from '../../rng'
import type { GameEvent, GameState, System } from '../../types'
import { emit } from '../../util'
import { openMoment } from '../audience'
import { customer } from '../chat/names'
import { CLOCK } from '../clock/tuning'
import { earn } from '../money'
import { handsOnGame, sayAloud } from '../senses'
import { SENSES } from '../senses/tuning'
import { SHOP, nextRound } from './tuning'
import type { Deed, Review, ShopDay, Stood } from './types'

export { SHOP }

const freshDay = (): ShopDay => ({ copies: 0, reviews: 0, earned: 0, wrote: 0 })

export const shopSystem: System = {
  id: 'shop',
  init(s) {
    s.shop = {
      from: null, copies: 0, wishlists: 0, reviews: 0, playing: 0, base: 0, page: [], nextAt: 0, deeds: [], said: {}, stood: null, falls: { n: 0, at: 0 }, still: 0,
      dice: { rng: (s.seed ^ 0x73686f70) | 0 }, // 'shop'
      today: freshDay(), yesterday: null,
    }
  },
  onDayStart(s) {
    if (!afterwards(s)) return
    s.shop.yesterday = s.shop.today
    s.shop.today = freshDay()
  },
  onGoLive(s) {
    const b = s.shop
    Object.assign(b, { deeds: [], nextAt: 4, falls: { n: 0, at: -SHOP.oftenSec }, still: 0 })
    if (afterwards(s)) sees(s, { cue: 'morning' })
  },
  tick(s, dt) {
    if (!afterwards(s)) return
    sells(s, dt)
    looks(s, dt)
    if (s.clock.sec >= s.shop.nextAt) writes(s)
  },
  handle(s, a) {
    if (a.type !== 'shop/read') return false
    const r = s.shop.page.find((x) => x.id === a.id)
    // One at a time: the last word of the one before has to be out.
    if (r && s.clock.phase === 'live' && s.clock.sec >= s.senses.say.airUntil) {
      sayAloud(s, r.text)
      emit(s, { type: 'shop/reads', text: r.text })
      sees(s, { cue: 'read' })
    }
    return true
  },
  onEvent(s, ev) {
    if (afterwards(s) && s.clock.phase === 'live') hears(s, ev)
  },
}

/** Publish is behind him and he goes on: from what the show said, or worked out from who plays it. */
export function openShop(s: GameState): void {
  const { launch } = s.build
  const playing = launch?.playing ?? 1000
  Object.assign(s.shop, {
    from: s.clock.day + 1,
    copies: Math.round(playing * SHOP.copiesPerPlayer),
    wishlists: launch?.wishlists ?? Math.round(playing * SHOP.wishlistsPerPlayer),
    reviews: launch?.reviews ?? Math.round(playing / SHOP.playersPerReview),
    playing,
    base: playing,
  })
  emit(s, { type: 'shop/open' })
}

// ---------- what it sells ----------

/** How the finished game is on now: in his hands, by itself, or not at all. */
export function shownHow(s: GameState): 'played' | 'watched' | 'off' {
  if (s.audience.share.roblox <= 0) return 'off'
  return s.build.playtest !== null && s.clock.sec - s.senses.playedAt <= SENSES.playedSec * 4 ? 'played' : 'watched'
}

function sells(s: GameState, dt: number): void {
  const b = s.shop
  const how = shownHow(s)
  const pull = how === 'played' ? 1 : how === 'watched' ? SHOP.watched : SHOP.off
  const sold = s.audience.viewers * SHOP.perViewer * pull * dt
  const wrote = sold / SHOP.copiesPerReview
  rounds(s, 'copies', b.copies, b.copies + sold)
  rounds(s, 'reviews', b.reviews, b.reviews + wrote)
  b.copies += sold
  b.reviews += wrote
  b.wishlists += sold * SHOP.wishlistsPerCopy
  b.today.copies += sold
  b.today.reviews += wrote
  b.today.earned += sold * SHOP.share
  earn(s, sold * SHOP.share, 'sales')
  const lift = how === 'played' ? SHOP.playedLift : how === 'watched' ? SHOP.watchedLift : SHOP.offLift
  const grown = Math.sqrt(b.copies / Math.max(1, b.base * SHOP.copiesPerPlayer))
  const want = b.base * grown * lift
  b.playing += (want - b.playing) * Math.min(1, dt / SHOP.playingTau) + b.playing * SHOP.flicker * (rand(b.dice) - 0.5)
}

/** A round number goes by: chat has a moment for it. */
function rounds(s: GameState, what: 'copies' | 'reviews', was: number, now: number): void {
  const n = nextRound(was)
  if (now < n) return
  emit(s, { type: 'shop/round', what, n })
  openMoment(s, { kind: 'sold', valence: 1, size: 3, about: what, n })
}

// ---------- what they see ----------

/** He has done something somebody will write about. */
function sees(s: GameState, d: Omit<Deed, 'at'>): void {
  const b = s.shop
  b.deeds = [...b.deeds.filter((x) => x.cue !== d.cue && s.clock.sec - x.at <= SHOP.freshSec), { ...d, at: s.clock.sec }]
  const last = b.page.at(-1)
  const soon = s.clock.sec + randRange(b.dice, SHOP.soon[0], SHOP.soon[1])
  const least = last && last.day === s.clock.day ? last.at + SHOP.leastSec : 0
  b.nextAt = Math.min(b.nextAt, Math.max(soon, least))
}

/** Something in the finished game that viewers have seen (the build system tells it). */
export function seenInGame(s: GameState, m: DriveMoment): void {
  const b = s.shop
  switch (m.kind) {
    case 'fall': {
      b.falls = { n: s.clock.sec - b.falls.at <= SHOP.oftenSec ? b.falls.n + 1 : 1, at: s.clock.sec }
      const n = Math.round(m.metres)
      const cue = n >= SHOP.bigFall ? 'bigFall' : b.falls.n >= SHOP.often ? 'often' : 'fall'
      return sees(s, { cue, ...(n >= 2 && { n }), ...(m.where && { where: m.where }) })
    }
    case 'hat': {
      const n = s.build.hats.length
      return sees(s, n >= SHOP.hats && chance(b.dice, 0.5) ? { cue: 'hats', n } : { cue: 'hat' })
    }
    case 'place':
      return sees(s, { cue: 'place', ...(m.where && { where: m.where }) })
    case 'bell':
    case 'save':
    case 'thunk':
    case 'trick':
    case 'goal':
      return sees(s, { cue: m.kind })
  }
}

const plays = (s: GameState): boolean => s.build.playtest !== null && handsOnGame(s) === 'roblox' && s.audience.share.roblox > 0

/**
 * What lasts, and whether it does: nobody writes that he is at the machine once he is back with the mouse. (A stranger who was playing read "nobody is playing
 * it", 2026-12-31.) Everything else has happened, and has happened for as long as it is fresh.
 */
const LASTS: Partial<Record<ReviewCue, (s: GameState) => boolean>> = {
  begins: (s) => s.build.playtest !== null,
  leaves: (s) => s.build.playtest === null,
  still: (s) => s.shop.still >= SHOP.stillSec,
  auto: (s) => shownHow(s) === 'watched' && !plays(s),
  page: (s) => s.audience.share.shop > 0,
  mail: (s) => s.audience.share.inbox > 0,
  face: (s) => s.audience.share.chat >= 0.9,
  gacha: (s) => s.audience.share.gacha > 0 && s.audience.inputs.gacha.rate > 0.1,
  deadwatch: (s) => s.audience.share.deadwatch > 0 && !s.audience.inputs.deadwatch.idle,
  silent: (s) => s.senses.silentSec >= SHOP.silentSec,
  night: (s) => s.clock.sec >= CLOCK.liveSec - 25,
  // At the machine he makes that face at the machine.
  grin: (s) => s.audience.share.roblox > 0,
  rage: (s) => s.audience.share.roblox > 0,
}
const holds = (s: GameState, cue: ReviewCue): boolean => LASTS[cue]?.(s) ?? true
/** Of these one at a time is news, the first that holds. */
const ON_IT: readonly ReviewCue[] = ['still', 'auto', 'page', 'mail', 'face', 'gacha', 'deadwatch']

/** What goes on without an event: his hands are off it, it drives itself, what is on the stream, that he is silent, and that it is late. */
function looks(s: GameState, dt: number): void {
  const b = s.shop
  b.still = plays(s) && s.clock.sec - s.senses.playedAt > 1 ? b.still + dt : 0
  const on = ON_IT.find((cue) => holds(s, cue))
  if (on) goesOn(s, on)
  if (holds(s, 'silent')) goesOn(s, 'silent')
  if (holds(s, 'night')) goesOn(s, 'night')
}

/** It is news as it begins, and again after a good while. */
function goesOn(s: GameState, cue: ReviewCue): void {
  const { page, deeds } = s.shop
  if (deeds.some((d) => d.cue === cue)) return
  const last = page.filter((r) => r.about === cue && r.day === s.clock.day).at(-1)
  if (!last || s.clock.sec - last.at >= SHOP.againSec) sees(s, { cue })
}

function hears(s: GameState, ev: GameEvent): void {
  switch (ev.type) {
    case 'build/playtest':
      return sees(s, { cue: 'begins' })
    case 'build/report':
      return ev.ended === 'quit' ? sees(s, { cue: 'leaves' }) : undefined
    case 'audience/moment': {
      const cue = OF_THE_STREAM[ev.kind]
      return cue && sees(s, { cue })
    }
    case 'stream/gesture':
      return ev.via === 'keys' || ev.via === 'camera' ? sees(s, { cue: ev.valence > 0 ? 'grin' : 'rage' }) : undefined
    case 'agents/sent':
      return s.audience.share.terminal > 0 ? sees(s, { cue: 'chair' }) : undefined
    case 'guests/arrive':
      return sees(s, { cue: 'guest' })
    case 'happening/on':
      return sees(s, { cue: ev.kind === 'restart' || ev.kind === 'door' || ev.kind === 'meeting' ? ev.kind : ev.kind === 'clip' ? 'face' : 'raid' })
    case 'stuff/bought':
      return sees(s, { cue: 'bought' })
    case 'chat/shoutout':
      return sees(s, { cue: 'shout' })
  }
}

/** The moments of the other windows. */
const OF_THE_STREAM: Partial<Record<Extract<GameEvent, { type: 'audience/moment' }>['kind'], ReviewCue>> = {
  legendary: 'bigWin', jackpot: 'bigWin', calledWrong: 'wrong', death: 'death', defeat: 'death', victory: 'victory',
}

// ---------- what they write ----------

const today = (s: GameState, text: string): boolean => s.shop.said[text] === s.clock.day
/** Nobody has written it today or in the last days, and what it answers somebody has just written. */
const free = (s: GameState, r: ReviewDef): boolean =>
  s.clock.day - (s.shop.said[r.text] ?? -Infinity) > (r.cue === undefined ? 0 : SHOP.restDays) && (r.then === undefined || today(s, r.then))

/** One of those that nobody has written for the longest time: never, before anything else. */
function fresh(s: GameState, all: readonly ReviewDef[]): ReviewDef | null {
  const can = all.filter((r) => free(s, r))
  if (can.length === 0) return null
  const oldest = Math.min(...can.map((r) => s.shop.said[r.text] ?? 0))
  return pick(s.shop.dice, can.filter((r) => (s.shop.said[r.text] ?? 0) === oldest))
}

/** What can be said of it: of that place or of any, and with the number it has. */
const wordsOn = (deed: Deed, cue: ReviewCue): ReviewDef[] =>
  REVIEWS.filter((r) => r.cue === cue && (r.where === undefined || r.where === deed.where) && (deed.n !== undefined || !r.text.includes('{n}')))

/** About the latest thing he has done that there is still a word for; of that place before any other. */
function aboutHim(s: GameState): { def: ReviewDef; deed: Deed } | null {
  for (const deed of [...s.shop.deeds].reverse()) {
    const own = wordsOn(deed, deed.cue)
    // A great fall has a word of its own, or is a fall like any other.
    const more = deed.cue === 'bigFall' || deed.cue === 'often' ? wordsOn(deed, 'fall') : []
    const def = fresh(s, own.filter((r) => r.where !== undefined)) ?? fresh(s, own) ?? fresh(s, more)
    if (def) return { def, deed }
  }
  return null
}

function writes(s: GameState): void {
  const b = s.shop
  const d = b.dice
  const [from, to] = SHOP.every[shownHow(s) === 'played' ? 'played' : 'else']
  b.nextAt = s.clock.sec + randRange(d, from, to)
  b.deeds = b.deeds.filter((x) => s.clock.sec - x.at <= SHOP.freshSec && holds(s, x.cue))
  const about = b.deeds.length > 0 && chance(d, SHOP.aboutHim) ? aboutHim(s) : null
  if (about) b.deeds = b.deeds.filter((x) => x !== about.deed)
  const answer = fresh(s, REVIEWS.filter((r) => r.then !== undefined))
  const def = about?.def ?? (answer && chance(d, 0.5) ? answer : null) ?? fresh(s, REVIEWS.filter((r) => r.cue === undefined && r.then === undefined))
  if (!def) return
  b.said[def.text] = s.clock.day
  const review: Review = {
    id: s.nextId++,
    from: def.from ?? customer(d),
    hours: def.h ?? hours(s),
    text: def.text.replace('{n}', String(about?.deed.n ?? '')),
    up: !def.down,
    at: s.clock.sec,
    day: s.clock.day,
    about: about?.deed.cue ?? null,
  }
  b.page = [...b.page, review].slice(-SHOP.keeps)
  b.today.wrote++
  emit(s, { type: 'shop/review', id: review.id, about: review.about })
}

function hours(s: GameState): number {
  const [from, to] = pickWeighted(s.shop.dice, SHOP.hours, SHOP.hours.map((x) => x[2]))
  // As many between one and two as between a hundred and two hundred.
  return Math.round(from * (to / from) ** rand(s.shop.dice) * 10) / 10
}

// ---------- where he stands in it ----------

const gameOf = (tier: Tier) => buildOfTier(tier).id

/** Where he was when he left it, if it is the same game still. */
export const stoodIn = (s: GameState, tier: Tier): Stood | null => (s.shop.stood?.game === gameOf(tier) ? s.shop.stood : null)

export function standsAt(s: GameState, at: Stood['at'], got: GoalProgress): void {
  s.shop.stood = { game: gameOf(FINISHED_TIER), at, got }
}

/** He has been all the way: the next time it begins at its start. */
export function startsOver(s: GameState): void {
  s.shop.stood = null
}
