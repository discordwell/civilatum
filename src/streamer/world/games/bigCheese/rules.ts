import { switchSound } from '../../../roll/hears'
import { arriving, nowhere, type Seen } from '../../isle/arrive'
import { typeInside } from '../../isle/machine'
import { fallIn, fallOnto } from '../../isle/sky'
import { glide, setOut, tour, type Tour } from '../../isle/tour'
import { shuts, storyOf, tells, told, type Told } from '../../isle/story'
import { climbs, darkOf, glide as passes, goesOn, HOURS, lightAt, morning, type Day } from '../../isle/story/hour'
import { PRESS, type Paused } from '../../isle/trashkeys'
import { choose } from '../../hats/works'
import { say, standsStill } from '../../ride'
import { heightAt } from '../../solid'
import type { Input, State, V3, Wheel, World } from '../../types'
import { climbFrom, climbKeys, climbOf, climbShows, gateOf, partOf, shut, TOP } from '../../places/heap/gate'
import * as opening from '../../places/plate/opening'
import { onTrack } from '../../places/heap/ball'
import { ACTS } from '../../places/heap/way/acts'
import { beside, locate, ROUTE, yawOf } from '../../places/heap/way/route'
import { facesOn } from '../../ride/pen'
import { newWheel } from '../../ride/state'
import { clamp } from '../../ride/tuning'
import { ends, finaleHands, finaleKeys, finaleOf, inFinale, owns, rises } from '../../isle/finale'
import { awake, chaseKeys, cursorOf, waits } from '../../isle/cursor'
import { HALT } from '../../isle/eyes'
import * as play from '../../isle/first'
import { bringAll, brought, justThere } from '../../isle/lift'
import { haltOf, nextOne } from '../../isle/next'
import { begins, ending, type End } from './end'
import { after, before, odd, shows, type Odd } from './odd'
import * as painting from './paint'
import { ownNight, set } from './rounds'
import { tells as itches, whirl, type Whirl } from './whirl'

/** What Big Cheese keeps of its own in State.game: plain JSON. */
export interface Rules {
  level: number
  beta: boolean
  seen: Seen
  /** The title stands in his way, and he has not been past it yet: places/plate/opening.ts. */
  open: opening.Opening | null
  /** The window called Trash lies over the picture, and the world stands still. */
  pause: Paused | null
  /** The autopilot's way round, once it has the wheel. */
  tour: Tour | null
  /** The button is down: the ending (1.0). The tick at which he touched the little flag (the beta), 0 before. */
  end: End | null
  won: boolean
  /** The tick at which the ending was over: he stands on the button for a while, whatever is still held down, for that is the picture under the stamps. */
  stands?: number
  flag: number
  /** Which places have their colour, and the one that gets it now. */
  paint: painting.Paint
  /** What its bugs remember. */
  odd: Odd
  /** Where he has been in this playtest, the place in which he began first; and the parts of the climb behind him, `from` the one he began in. */
  been?: string[]
  /** It began in the sky; and the tick at which he was on his cheese again. */
  drops?: boolean
  up?: number
  parts?: { from: number; got: number }
  /** The hour of the day, in 1.0 before the button was ever reached: what comes after that has a light of its own (rounds.ts). */
  day?: Day | null
  /** Where the act of the way up begins that he is in or has come through, in metres; 0 anywhere else. */
  way?: number
  /** Whether he knows what Space does in the air. */
  whirl?: Whirl
}

/** What the next playtest gets again: where he has been, and whom he has brought where they wanted to go. */
interface Kept {
  seen: string[]
  brought: string[]
  /** The part of the climb he is in: he goes on there. Or how far he has got on the way up to it, in its metres. */
  part?: number
  way?: number
  /** He was at the top already, and the window stood there. */
  top?: boolean
  /** The window is gone and the pointer his, and he has not pressed the button yet. */
  yours?: boolean
  /** Which of the two builds it was, and which places had their colour. */
  beta?: boolean
  painted?: string[]
  day?: Day
  story?: Told
  whirl?: Whirl
}
const inColour = (s: State): string[] => Object.entries(s.finish ?? {}).flatMap(([id, u]) => (u >= 1 ? [id] : []))
export const keep = (r: Rules, s: State): Kept => ({ beta: r.beta, whirl: r.whirl, ...(r.beta ? null : { day: r.day ?? undefined, story: told(s) }), painted: inColour(s), seen: r.seen.all, brought: Object.keys(s.cast).filter((id) => brought(s, id)), ...(r.won || r.flag ? null : climbOf(s) ? { part: partOf(s) } : asks(s) ? { top: true } : finaleOf(s)?.first ? { yours: true } : r.way ? { way: r.way } : null) })
/** Ticks for which whoever has come out of the sky thinks of the mountain. */
export const THINKS = 320
/** The last window stands there, or he is on the arrow already. */
const asks = (s: State): boolean => inFinale(s) && !finaleOf(s)!.own
/** How often he has got somewhere: each place he comes to in this playtest, and each part of the climb he gets behind him. */
export const marks = (r: Rules): number => Math.max(0, (r.been?.length ?? 0) - 1) + (r.parts ? r.parts.got - r.parts.from : 0)
/** After the engine's tick. */
function gets(r: Rules, s: State): void {
  const been = (r.been ??= [])
  for (const m of s.moments) if (m.tick === s.tick && m.kind === 'place' && m.what && !been.includes(m.what)) been.push(m.what)
  // He has begun somewhere, wherever that is.
  if (!been.length && s.tick > 30) been.push('')
  if (s.place !== 'heap') r.way = 0
  const here = s.fall || s.held ? null : locate(s.ride.at, 5)
  if (here) r.way = ACTS.reduce((at, { from }) => (here.d >= from - BEFORE ? from - BEFORE : at), 0)
  if (!climbOf(s)) return
  const part = partOf(s)
  r.parts ??= { from: part, got: part }
  r.parts.got = Math.max(r.parts.got, part)
}

/** The places in which one has been somewhere: not the plate he begins on, not the mountain. */
const FAR = ['trail', 'rally', 'coast', 'flips', 'exit']
/** How high the way up is where it begins to climb, and at its end. */
const HILL = { foot: beside(24)[1], top: beside(280)[1] }
/** What he has done says what hour it is: the first place, the second one, the chase, and then the way up into the next morning. */
function ages(day: Day, r: Rules, s: State): void {
  const arrow = s.cast.cursor as { chase?: unknown; won?: number } | undefined, away = s.place !== 'heap' && !climbOf(s)
  // He has seen the sun rise from up there and is down again: it is another day.
  if (day.now >= HOURS.next - 0.001 && away) Object.assign(day, { ...morning(), won: arrow?.won ?? 0, night: false })
  if (s.place && FAR.includes(s.place) && !day.been.includes(s.place)) day.been.push(s.place)
  if ((arrow?.won ?? 0) > (day.won ?? 0)) day.night = true
  const n = day.been.length, late = day.now >= HOURS.next - 0.05 && away
  const goal: number = r.end || late || (r.won && day.now > 0.5) ? HOURS.next : day.night ? HOURS.night : arrow?.chase ? HOURS.red : n > 1 ? HOURS.afternoon : n ? HOURS.noon : HOURS.morning
  // The higher he is the later it is: at the top he is in the sunrise, whenever he set out. Fallen down it he has the light back that he set out in: from two thirds of the way up
  // it had been evening for the rest of the game (a check, 2026-12-30).
  if (away || goal >= HOURS.next) return passes(day, goal)
  if (!s.fall) passes(day, climbs(day, goal, climbOf(s) ? 1 : clamp((s.ride.at[1] - HILL.foot) / (HILL.top - HILL.foot))))
}

/** So long before an act he begins it again. */
const BEFORE = 2.4
/** Midnight had put a newcomer back to the foot of the mountain, 100 s of climbing for nothing (2026-12-29). */
function onTheWay(s: State, d: number): void {
  const at = beside(d, 0, 0.3), yaw = yawOf(onTrack(ROUTE, d).go)
  s.ride = { ...newWheel({ at, yaw }), radius: (s.ride as Wheel).radius }
  s.safe = { at, yaw }
}

/** He was at the top when it was over: there he goes on, and the arrow opens its window once more. */
function comesOut(s: State): void {
  s.ride = { ...newWheel({ at: TOP, yaw: Math.PI }), radius: (s.ride as Wheel).radius }
  s.safe = { at: TOP, yaw: Math.PI }
  rises(s)
}

/** The playtest began in the sky, and he is still up there. */
export const drops = (r: Rules, s: State): boolean => s.held === 'sky' && s.tick < 600 && !!r.drops
/** He falls out of the sky over the first of these that has its colour and that he has not been to. */
const ROUND = ['trail', 'rally', 'coast', 'flips', 'exit']

export function begin(s: State, w: World, level: number, beta: boolean, kept?: unknown): Rules {
  const last = (kept ?? {}) as Partial<Kept>
  // What the beta has left is only where he has been.
  const mine = last.beta === undefined || last.beta === beta
  const { brought: there = [], part, way = 0, top, yours } = mine ? last : {}
  const { seen = [] } = last
  if (beta) shut(s)
  else tells(s, last.story)
  set(s, beta ? 0 : level)
  bringAll(w, s, there)
  awake(s)
  // Back to where he was in the climb.
  if (!beta && (level || yours)) owns(s, yours && !level)
  if (!beta && top && !level) comesOut(s)
  else if (!beta && part !== undefined) climbFrom(s, part)
  else if (way) onTheWay(s, way)
  const { at } = w.map.start
  const first = !climbOf(s) && !inFinale(s) && !s.auto && Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2]) < 3
  // The title is for a new build. After that every playtest shows him another place: straight ahead lies the mountain, and most had gone up it each time and never
  // seen the rest (2026-12-29).
  const over = first && last.beta === beta ? ROUND.find((id) => !seen.includes(id) && inColour(s).includes(id)) : undefined
  if (over) fallOnto(s, w.spots[`${over}.land`] ?? w.spots[over]!, 3)
  if (!beta) play.begin(s, isNew(last, level) && !over && !climbOf(s))
  return { level: beta ? 0 : level, beta, seen: { ...nowhere(), all: [...seen] }, open: first && !over ? opening.begin(s, w, beta) : null, pause: null, tour: null, end: null, won: false, flag: 0,
    paint: painting.unpainted(over && last.painted && !last.painted.includes(over) ? over : undefined, s), odd: odd(), whirl: { ...whirl(), ...last.whirl, at: 0 }, day: beta || level ? null : goesOn(last.day), ...(over && { been: [over], drops: true }) }
}

/** He has never seen the window: then he has seen none of it. */
const isNew = (last: Partial<Kept>, level: number): boolean => !level && !last.story?.n && !last.way && last.part === undefined

const STANDS = 4 * 60
export const input = (r: Rules, s: State, w: World, i: Input): Input => play.keys(s, chaseKeys(cursorOf(s), s, keys(r, s, w, i)))
const keys = (r: Rules, s: State, w: World, i: Input): Input => (r.stands && s.tick - r.stands < STANDS ? {} : s.inside ? i : inFinale(s) ? finaleKeys(s, i) : before(r.odd, s, halts(s, w) ?? i))
/** The bus stops: whoever has just been brought where he wanted to be gets off, and one sees him sit down. Then the keys are his again. */
function halts(s: State, w: World): Input | null {
  if (s.fall || s.held || !justThere(w, s, haltOf(s))) return null
  return Math.abs(s.ride.v) > 0.5 ? { drive: -Math.sign(s.ride.v) } : {}
}

export function step(r: Rules, s: State, w: World, i: Input): void {
  // The window opens by itself at the first folder, and Resume opens another one on top. Reported, all of them are gone.
  if (r.odd.stuck) {
    if (!s.bugs.includes('pauseSoftlock')) {
      r.odd.stuck = false
      r.pause = null
    } else if (!r.pause) r.pause = { windows: 1, sure: 0 }
    // Whoever only holds W presses Resume as well, and sees what is wrong with it.
    else if (i.drive && (r.odd.pushes = (r.odd.pushes ?? 0) + 1) % 45 === 0) resume(r, s)
  }
  if (r.pause) {
    // The world stands still, but he behind the window does not.
    if (s.act) s.act.tick--
    standsStill(s)
    return
  }
  // Not in `begin`: the stream only hears of what happens in a tick.
  if (s.tick === 40 && drops(r, s)) say(s, 'act', 3, s.ride.at, 1, 'spawn')
  if (r.drops && !r.up && s.tick > 60 && !s.held && !s.fall) {
    r.up = s.tick
    s.words = s.tick + THINKS
  }
  arriving(r.seen, s)
  // The name of a place waits until the window over the mountain has been read, and the first time until that has been there at all: it had come twice, before and after it. Whoever is somewhere else by then gets none.
  if (r.seen.card && (storyOf(s)?.show || justThere(w, s, HALT) || play.waitsFor(s, 'window'))) r.seen.card = s.place === r.seen.card.place ? { ...r.seen.card, tick: s.tick + 1 } : null
  gets(r, s)
  if (s.tick - (justThere(w, s, HALT)?.since ?? s.tick) > 70) facesOn(w, s, nextOne(s))
  itches((r.whirl ??= whirl()), s, w, !r.open && !s.auto && s.place !== 'heap' && !climbOf(s) && !inFinale(s) && !storyOf(s)?.show)
  if (r.day) ages(r.day, r, s)
  s.night = darkOf(s, r.day ? lightAt(r.day.now).night : ownNight(r.level))
  painting.step(r.paint, s, w)
  // While it carries the bucket (paint.ts) the arrow has nothing else on its mind.
  if (painting.watches(r.paint, s)) waits(s)
  if (r.open) opening.step(r.open, s, i)
  if (r.end) {
    r.won = ending(r.end, s, w, s.input.jump || s.input.squeak) || r.won
    if (r.end.phase === 'done') {
      // And the pointer he keeps, who has taken hold of it.
      if (finaleOf(s)?.done) owns(s)
      r.end = null
      r.stands = s.tick
    }
    return
  }
  // Whoever had reached the button before there was a last window has the pointer as well.
  if (r.won && !s.auto && (!finaleOf(s)?.own || finaleOf(s)?.first)) owns(s)
  // On the top of everything, by the climb and not out of the sky. The first time the arrow is there before him (isle/finale), and the button comes after that; but not for the
  // autopilot, which would give away how it ends.
  if (!r.beta && !r.won && gateOf(s)?.top === s.tick) {
    if (finaleOf(s)?.own || s.auto) r.end = begins(s)
    else rises(s)
  }
  if (finaleOf(s)?.done === s.tick) {
    ends(s)
    r.end = begins(s)
  }
  // Into the paper at the end of the way counts too: a newcomer held W before it for half a minute, one metre beside the flag (2026-12-29).
  if (r.beta && !r.flag && !s.fall && (near(s, FLAG) || gateOf(s)?.drum === s.tick)) {
    r.flag = s.tick
    s.act = { kind: 'cheer', tick: s.tick }
    say(s, 'won', 5, s.ride.at)
  }
  if (r.flag) rests(r, s, w)
  after(r.odd, s, w)
}

/** Under the flag he stands and cheers, whatever is still held down: the wind had blown him off the ramp in the middle of it. */
const FLAGGED = 'flag'
function rests(r: Rules, s: State, w: World): void {
  const [on, me] = [s.tick - r.flag < STANDS, s.ride]
  if (s.held === FLAGGED && (!on || s.fall)) s.held = null
  if (!on || s.fall || me.kind !== 'wheel' || (s.held && s.held !== FLAGGED)) return
  const here = locate(me.at)
  if (!here) return
  s.held = FLAGGED
  const [x, y, z] = beside(here.d + me.v / 60, here.aside + (clamp(here.aside, -0.7, 0.7) - here.aside) * 0.1)
  const ground = w.solid.under(x, y + 1.5, z)?.y ?? y
  me.turn += me.v / 60 / me.radius
  Object.assign(me, { at: [x, me.at[1] + (ground - me.at[1]) * 0.25, z], v: me.v * 0.92, side: 0, vy: 0, air: 0, lean: me.lean * 0.88, leanV: 0, crouch: me.crouch * 0.8, wait: null, danger: 0, trouble: 0 })
}

/** The beta's goal: a little flag at the end of the ramp, before the tape that is not open yet. */
export const FLAG_AT = 288.6
export const FLAG: V3 = beside(FLAG_AT, 1.75)
/** It blows out to his right, over nothing: on the other side of its pole is what stands on the paper. */
export const BLOWS = yawOf(onTrack(ROUTE, FLAG_AT).go) - Math.PI / 2 + 0.3
const near = (s: State, p: V3): boolean => Math.abs(s.ride.at[1] - p[1]) < 5 && Math.hypot(s.ride.at[0] - p[0], s.ride.at[2] - p[2]) < 3

export function key(r: Rules, k: string, s: State, w: World): void {
  if (typeInside(s, k)) return
  if (r.open) opening.key(r.open, k, s)
  if (k === 'p' || k === 'P') return r.pause ? resume(r, s) : pause(r)
  if (k === PRESS.ok) return shuts(s)
  if (!r.pause) return
  if (k === 'Enter' || k === 'Escape' || k === PRESS.resume) return resume(r, s)
  if (k === PRESS.sound) return switchSound()
  if (k === PRESS.empty) return empty(r.pause, s)
  // The hat he has clicked goes on top, and he looks up at it.
  if (k.startsWith(PRESS.wear)) {
    if (choose(s, k.slice(PRESS.wear.length))) s.act = { kind: 'hat', tick: s.tick }
    return
  }
  if (!k.startsWith(PRESS.go)) return
  // Out of the sky over the folder he has clicked, a little towards the middle of it.
  const place = w.map.places.find((p) => p.id === k.slice(PRESS.go.length))
  if (!place) return
  resume(r, s)
  r.open = null
  // The name of the place he leaves has nothing to say up there.
  r.seen.card = null
  ends(s)
  // Onto what is soft there, whatever he still holds: a thumb that lay on the stick had carried him through a cloud and behind a beam.
  const spot = w.spots[`${place.id}.land`]
  if (spot) fallOnto(s, spot, 3)
  else fallIn(s, place.x, place.z)
  // And he looks at whoever has done that to him, all the way down.
  s.act = { kind: 'look', tick: s.tick, what: 'hi' }
}

/** Esc shuts the window called Trash, unless that is broken: then it is the way out of the game, as always. */
export const esc = (r: Rules): boolean => r.pause !== null && !r.odd.stuck

const pause = (r: Rules): void => void (r.pause = { windows: 1, sure: 0 })
function resume(r: Rules, s: State): void {
  if (r.odd.stuck && r.pause) return void (r.pause.windows = Math.min(12, r.pause.windows + 1))
  r.pause = null
  if (s.act && ['shrug', 'sign', 'hat'].includes(s.act.kind)) s.act = null
}
/** Are you sure? He is not; and pressed again he says so. */
function empty(p: Paused, s: State): void {
  p.sure = p.sure === 0 ? 1 : 2
  s.act = p.sure === 1 ? { kind: 'shrug', tick: s.tick } : { kind: 'sign', tick: s.tick, what: 'no' }
}

export function bot(r: Rules, s: State, w: World): Input {
  r.open = null
  const gate = painting.towards(r.paint, s, w)
  if (gate && s.fall) return glide(s, gate)
  if (painting.watches(r.paint, s)) return Math.abs(s.ride.v) > 0.5 ? { drive: -1 } : {}
  if (climbOf(s)) return climbKeys(s)
  if (inFinale(s)) return finaleHands(s)
  const round = (r.tour ??= setOut(s.seed))
  const keys = tour(round, s, w)
  // Up the mountain it takes other hands. He is on his way as long as they have him.
  const up = w.map.places.find((p) => p.id === 'heap')?.leads?.(s)
  if (up) round.since = s.tick
  return up ? { ...up, squeak: keys.squeak } : keys
}
export const showing = (r: Rules, s: State): readonly string[] => (climbOf(s) ? climbShows(s) : shows(r.odd, r.pause !== null, s))
