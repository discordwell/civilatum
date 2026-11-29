// Your body in the world: walking (the held arrow), going somewhere (goTo, look), Up at a spot, sitting down at a
// laptop and standing up, doors and stairs. The map and the route finder are sim/world.ts; core.ts calls these.
//
// (user, 2026-11-28) "I did want it to be a little bit less convenient to switch laptops. Maybe you have to walk
// between your computers or something." Distance is the cost: every trip takes the time its paces take at
// WALK_SPEED, plus the doors, the stairs and the sit.
// (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment."
import type { Action, Busy, GameState, OnArrival, Seat, SpotId, View } from './types'
import { emit, toast } from './util'
import { sitDownAtWork } from './systems/work'
import { errandHere } from './systems/neighbors'
import { ENTRY, PLACES, SEAT_SPOT, SIT_SEC, WALK_SPEED, findSpot, isSeat, isYourDoor, linkFrom, nearestSpot, placeOf, route, spot, spotsIn, tripSec, whereOf } from './world'
import type { Spot } from './world'

/** Hands an action to the systems (a knock, taking a delivery): core.ts passes its own dispatcher. */
export type Perform = (a: Action) => void

/** The busy kinds that move you: a door, the stairs, the sit. A goTo may be redirected while they last. */
const MOVING: ReadonlySet<Busy['kind']> = new Set(['sitting', 'door', 'stairs'])

/** True while you are on the way somewhere: a goTo under way, or a door, a flight of stairs or the sit. */
export function isMoving(s: GameState): boolean {
  const p = s.player
  return p.goTo !== null || (p.busy !== null && MOVING.has(p.busy.kind))
}

/**
 * The view a trip under way ends at: the laptop of a seat, or the place of any other spot. Null when you are not
 * on the way anywhere. While a held arrow walks you, null too: you can stop anywhere.
 */
export function headingTo(s: GameState): View | null {
  const p = s.player
  if (p.goTo) {
    const sp = spot(p.goTo.spot)
    return sp.use.kind === 'sit' && p.goTo.onArrival === 'use' ? sp.use.seat : sp.place
  }
  return p.busy && MOVING.has(p.busy.kind) ? p.busy.then : null
}

/** Seconds left on the trip under way: the goTo's route and the busy that is moving you. 0 when there is none. */
export function tripLeftSec(s: GameState): number {
  const p = s.player
  const sec = p.busy && MOVING.has(p.busy.kind) ? p.busy.remaining : 0
  if (!p.goTo) return sec
  const from = p.busy ? { place: placeOf(p.busy.then), x: p.busy.thenX } : whereOf(p)
  const rest = tripSec(from, p.goTo.spot, p.goTo.onArrival === 'use')
  return Number.isFinite(rest) ? sec + rest : sec
}

// ---------- standing up and sitting down ----------

/** Up from the laptop you sit at, onto your feet beside it. No time. */
function standUp(s: GameState): void {
  const p = s.player
  if (isSeat(p.view)) p.view = 'room'
}

function sitDown(s: GameState, seat: Seat): void {
  const p = s.player
  p.walk = 0 // the arrow got you there
  p.busy = { kind: 'sitting', label: seat === 'work' ? 'Sitting down at the work laptop' : 'Sitting down on the bed', remaining: SIT_SEC, total: SIT_SEC, then: seat, thenX: spot(SEAT_SPOT[seat]).x }
}

/**
 * A busy is over: you are where it put you. Back at the work laptop (sitting down, or a knock's favour answered
 * from it) you may meet its lock screen.
 */
function endBusy(s: GameState): void {
  const p = s.player
  const b = p.busy!
  p.view = b.then
  p.x = b.thenX
  p.busy = null
  if (p.view === 'work') sitDownAtWork(s)
}

// ---------- using a spot ----------

/**
 * Up at a spot: sit, go through the door (or open yours to whoever is knocking, or take a delivery waiting there),
 * take the stairs one flight `way`, knock or talk, or look (the UI opens what is there). An errand you owe at the spot
 * comes first: Up does it.
 */
function useSpot(s: GameState, sp: Spot, way: 1 | -1, perform: Perform): void {
  if (errandHere(s, sp.id)) return perform({ type: 'neighbors/errand' })
  switch (sp.use.kind) {
    case 'sit':
      return sitDown(s, sp.use.seat)
    case 'talk':
      if (sp.who) perform({ type: 'neighbors/knock', neighborId: sp.who })
      return
    case 'look':
      emit(s, { type: 'spotUsed', spot: sp.id })
      return
    case 'door':
      // Someone knocking: Up opens your door to them. Passing through on the way somewhere does not.
      if (isYourDoor(sp.id) && s.neighbors.knock && !s.neighbors.knock.open) return perform({ type: 'neighbors/openDoor' })
      return goThrough(s, sp, way, perform)
    case 'stairs':
      return goThrough(s, sp, way, perform)
  }
}

/** True when your food has come and waits at your door. */
export const deliveryWaits = (s: GameState): boolean => !!s.economy.delivery && s.economy.delivery.eta <= 0

/**
 * Through a door, or one flight of the stairs: hands busy, then you stand at the spot on the other side. At your own
 * door with your food waiting there you take it instead (a trip under way goes on after).
 */
function goThrough(s: GameState, sp: Spot, way: 1 | -1, perform: Perform): void {
  if (isYourDoor(sp.id) && deliveryWaits(s)) {
    perform({ type: 'economy/takeDelivery' })
    if (s.player.busy) return
  }
  const link = linkFrom(sp, way)
  if (!link) return
  const where = PLACES[link.to.place].name
  const label = link.kind === 'door' ? `To the ${where.toLowerCase()}` : `${way > 0 ? 'Up' : 'Down'} to the ${where.toLowerCase()}`
  s.player.busy = { kind: link.kind, label, remaining: link.sec, total: link.sec, then: link.to.place, thenX: link.to.x }
}

// ---------- each tick ----------

/**
 * The way you walk into a laptop to sit at it: toward the end of the room it stands at. The desk is the left end of
 * the room (walk left into it), the bed the right end (walk right into it).
 */
function seatSide(sp: Spot): -1 | 1 {
  return sp.x < PLACES[sp.place].width / 2 ? -1 : 1
}

/** After you reach a waypoint: go on with the tick (a busy started, the trip goes on), stop, or you got into bed. */
type Next = 'on' | 'stop' | 'bed'

interface Waypoint {
  x: number
  /** You got there. */
  arrive: () => Next
}

/** Where your feet are heading this tick, and what happens when they get there. Null: standing still. */
function waypoint(s: GameState, perform: Perform): Waypoint | null {
  const p = s.player
  const g = p.goTo
  if (g) {
    const sp = spot(g.spot)
    if (sp.use.kind === 'sit' && p.view === sp.use.seat) {
      p.goTo = null // already sitting there (the bed's laptop is on the bed: a trip to bed from it never starts)
      return null
    }
    standUp(s)
    const legs = route(whereOf(p), g.spot)
    const leg = legs?.[0]
    if (!leg) {
      p.goTo = null
      return null
    }
    return {
      x: leg.spot.x,
      arrive: () => {
        if (leg.through) {
          goThrough(s, leg.spot, leg.through.way, perform)
          return 'on'
        }
        p.goTo = null
        if (g.onArrival === 'sleep') return 'bed'
        if (g.onArrival === 'use') useSpot(s, leg.spot, 1, perform)
        return 'on'
      },
    }
  }
  if (p.walk === 0 || isSeat(p.view)) return null
  // The held arrow: on to the place's end, or into the laptop ahead, which sits you down.
  const dir = p.walk
  const place = placeOf(p.view)
  const seat = spotsIn(place)
    .filter((sp) => sp.use.kind === 'sit' && seatSide(sp) === dir && (sp.x - p.x) * dir >= -1e-9)
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
  if (seat && seat.use.kind === 'sit') {
    const to = seat.use.seat
    return { x: seat.x, arrive: () => (sitDown(s, to), 'on') }
  }
  return { x: dir < 0 ? 0 : PLACES[place].width, arrive: () => 'stop' }
}

/**
 * One tick of your body. The tick's time is spent in order: the busy under way, then walking, then whatever the
 * walk reaches (a door, the stairs, the sit, the spot you were going to), so a trip takes its map time to the tick.
 * Returns true when a trip to bed (clock/sleep) got you there: core ends the day once the tick is over.
 */
export function tickPlayer(s: GameState, dt: number, perform: Perform): boolean {
  let t = dt
  for (let guard = 0; guard < 16 && t > 1e-9; guard++) {
    const p = s.player
    if (p.busy) {
      if (p.busy.remaining > t + 1e-9) {
        p.busy.remaining -= t
        return false
      }
      t -= p.busy.remaining
      endBusy(s)
      continue
    }
    const wp = waypoint(s, perform)
    if (!wp) return false
    const dist = Math.abs(wp.x - p.x)
    const can = WALK_SPEED * t
    if (can < dist - 1e-9) {
      p.x += Math.sign(wp.x - p.x) * can
      return false
    }
    p.x = wp.x
    t -= dist / WALK_SPEED
    const next = wp.arrive()
    if (next !== 'on') return next === 'bed'
  }
  return false
}

// ---------- the actions ----------

/** Hands busy with something that is not a trip (eating, a favour, the door): the body actions are refused. */
function handsTied(s: GameState): boolean {
  const b = s.player.busy
  return b !== null && !MOVING.has(b.kind)
}

/** Start walking to a spot, standing up first. Already sitting at it, to use it: nothing to do. */
function goTo(s: GameState, id: SpotId, onArrival: OnArrival): void {
  const p = s.player
  const sp = findSpot(id)
  if (!sp) return
  if (sp.use.kind === 'sit' && p.view === sp.use.seat && onArrival === 'use') return
  p.walk = 0
  p.goTo = { spot: sp.id, onArrival }
  if (!p.busy) standUp(s)
}

/**
 * player/look, the shorthand: work and home go to that seat, room stands you up (from outside your apartment it
 * walks you back in), any other place walks you to its entry (the hallway: just outside your door), from inside that
 * place too.
 */
function look(s: GameState, view: View): void {
  const p = s.player
  if (isSeat(view)) return goTo(s, SEAT_SPOT[view], 'use')
  if (view === 'room' && placeOf(p.view) === 'room') {
    if (p.busy) return
    p.goTo = null
    p.walk = 0
    standUp(s)
    return
  }
  goTo(s, ENTRY[view], 'stand')
}

/** The held arrow. From a laptop it stands you up first, unless it points into the laptop you sit at. */
function walk(s: GameState, dir: -1 | 0 | 1): void {
  const p = s.player
  if (dir === 0) {
    p.walk = 0
    return
  }
  p.goTo = null
  if (isSeat(p.view) && !p.busy) {
    if (seatSide(spot(SEAT_SPOT[p.view])) === dir) return
    standUp(s)
  }
  p.walk = dir
}

/** Up (way 1), or Down at the stairs (way -1): the nearest spot in reach. A goTo under way is dropped for it. */
function use(s: GameState, way: 1 | -1, perform: Perform): void {
  const p = s.player
  if (p.busy || isSeat(p.view)) return
  const sp = nearestSpot(whereOf(p))
  p.goTo = null
  if (!sp) return
  if (way < 0 && sp.use.kind !== 'stairs') return
  useSpot(s, sp, way, perform)
}

const running = (s: GameState): boolean => s.clock.phase === 'day' && !s.clock.paused

/**
 * Free to set off, turn or redirect: a running day, hands not tied, and not halfway into a chair (the sit runs its
 * 0.3 s; an arrow pressed during it would otherwise be swallowed by the seat).
 */
function canMove(s: GameState): boolean {
  return running(s) && !handsTied(s) && s.player.busy?.kind !== 'sitting'
}

/** The player/* actions that move you: during a running day only. Returns false for any other action. */
export function handleMove(s: GameState, a: Action, perform: Perform): boolean {
  switch (a.type) {
    case 'player/walk':
      if (a.dir === 0 || canMove(s)) walk(s, a.dir)
      return true
    case 'player/use':
      if (running(s)) use(s, a.way ?? 1, perform)
      return true
    case 'player/goTo':
      if (canMove(s)) goTo(s, a.spot, a.use === false ? 'stand' : 'use')
      return true
    case 'player/look':
      if (canMove(s)) look(s, a.view)
      return true
    default:
      return false
  }
}

/**
 * clock/sleep away from the bed: walk there, and the day ends when you arrive (tickPlayer says so). Any move on the
 * way replaces the trip and with it the sleep. False when you cannot set off (hands busy, paused).
 */
export function goToBed(s: GameState): boolean {
  if (!canMove(s)) return false
  goTo(s, SEAT_SPOT.home, 'sleep')
  return true
}

/** Where a day starts, and where a new day puts you: sitting at the work laptop. */
export function atTheDesk(s: GameState): void {
  const p = s.player
  p.view = 'work'
  p.x = spot(SEAT_SPOT.work).x
  p.walk = 0
  p.goTo = null
  p.busy = null
}

/** Bedtime, wherever you are: nothing carries on. */
export function stopMoving(s: GameState): void {
  const p = s.player
  p.walk = 0
  p.goTo = null
  p.busy = null
}

/** A toast when clock/sleep cannot walk you to the bed yet: your hands are busy (eating, a favour, the door). */
export function notAtBed(s: GameState): void {
  toast(s, 'Finish up first, then bed.', 'info', 'room')
}
