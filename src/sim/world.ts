// The walkable world as data: the places, how wide each is, the spots in them and what Up does at each, the links
// between places (doors and the stairwell), the numbers walking runs on, and the route finder. The sim's movement
// (sim/player.ts), the UI and the bot all read this module. docs/DESIGN.md, "The world", has the same map as a table.
//
// (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment. Ultimately when you go to buy
// Claude accounts from other people, you walk outside your apartment and you can walk to... I don't know. There's a
// little world for you to explore, not a big world."
// (user, 2026-11-28) "The guy lives in an apartment complex. He can go by apartment neighbors and stuff. Having a
// street is fine. A bodega or cafe, or some place to buy food, is fine but a lot of it is just him being in his
// apartment complex."
import { FOODS, GROCERIES } from '../content/food'
import { NEIGHBORS, PLAYER_UNIT, REGULARS } from '../content/neighbors'
import type { Place, PlayerState, Seat, SpotId, View } from './types'

// ---------- the numbers ----------

/** Paces a second. Desk to bed is 76 paces: 1.52 s. */
export const WALK_SPEED = 50
/** Sitting down at a laptop, hands busy. Standing up takes no time. */
export const SIT_SEC = 0.3
/** Through a door, hands busy. */
export const DOOR_SEC = 0.6
/** One flight of the stairwell, hands busy. The lift is out of order. */
export const STAIRS_SEC = 1.2
/** How near a spot must be, in paces, for Up to use it (a spot may say otherwise). */
export const REACH = 6

// ---------- the places ----------

export interface PlaceDef {
  name: string
  width: number // paces, from the left end
}

// The hallway ends at the stairwell and the lobby at its front door, each within the spot's reach: a held arrow "to
// the stairs at the end" stops where Up and Down take them.
export const PLACES: Record<Place, PlaceDef> = {
  room: { name: 'Apartment 4E', width: 100 },
  hallway: { name: 'Hallway', width: 228 + REACH },
  roof: { name: 'Roof', width: 140 },
  lobby: { name: 'Lobby', width: 140 + REACH },
  laundry: { name: 'Laundry room', width: 120 },
  street: { name: 'Street', width: 200 },
}
export const PLACE_IDS = Object.keys(PLACES) as Place[]
/** Every view: the two laptops, then the places. */
export const VIEW_IDS: readonly View[] = ['work', 'home', ...PLACE_IDS]
/** A number per view, all zero (or `fill`): for tallies. */
export function perView(fill = 0): Record<View, number> {
  return Object.fromEntries(VIEW_IDS.map((v) => [v, fill])) as Record<View, number>
}

/** The stairwell's levels, top to bottom. At a `stairs` spot Up climbs one level and Down descends one. */
export const STAIRWELL: readonly Place[] = ['roof', 'hallway', 'lobby', 'laundry']

/** The place a view stands for: the laptops are in the room. */
export function placeOf(view: View): Place {
  return view === 'work' || view === 'home' ? 'room' : view
}

export const isSeat = (view: View): view is Seat => view === 'work' || view === 'home'

/** True in your apartment, where both laptops' lights reach you. Outside it you see neither. */
export const inApartment = (view: View): boolean => placeOf(view) === 'room'

// ---------- the spots ----------

/**
 * What a shop sells, and for how much. `ready` food is eaten on the spot, taking its eating time; the rest goes to
 * your fridge.
 */
export interface StockLine {
  foodId: string
  price: number
  ready: boolean
}

/** What Up does at a spot. */
export type SpotUse =
  | { kind: 'sit'; seat: Seat } // sit at that laptop (SIT_SEC)
  | { kind: 'door'; to: SpotId } // through to the spot on the other side (DOOR_SEC)
  | { kind: 'stairs' } // one flight up, or with Down one down (STAIRS_SEC)
  | { kind: 'talk' } // knock on the door of the spot's `who`, or talk to the regular `who`
  | { kind: 'look' } // nothing of the sim's: the UI opens what is there (the 'spotUsed' event): the fridge, a shop

export interface Spot {
  id: SpotId
  place: Place
  key: string // the id's part after the place
  name: string // what the spot's prompt calls it: at most two words
  x: number // paces from the place's left end
  reach: number
  use: SpotUse
  stock: readonly StockLine[] // empty unless it is a shop
  /**
   * The neighbour found here: behind the hallway door, or the regular who stands here. At a talk spot Up talks to
   * them. A regular who keeps a shop (Gus at the bodega) leaves Up to the shop: you talk to them there with
   * neighbors/knock, so a dinner run never starts, or walks off on, a visit.
   */
  who: string | null
}

/** The bodega's ready food costs this much less than the same food delivered (user, 2026-12-02: "more expensive"). */
export const BODEGA_DISCOUNT = 0.4

const foodPrice = (id: string): number => {
  const f = FOODS.find((x) => x.id === id)
  if (!f) throw new Error(`world: no food ${id}`)
  return f.price
}
const ready = (foodId: string, price = foodPrice(foodId)): StockLine => ({ foodId, price, ready: true })

/** The vending machine: the energy drink and the protein bar, eaten on the spot. */
const VENDING: StockLine[] = [ready('energy_drink'), ready('protein_bar')]
/** Fogbottom Provisions: the burrito and the latte cheaper than delivered, eaten at the window; the fridge foods. */
const BODEGA: StockLine[] = [
  ready('delivery_burrito', Math.round(foodPrice('delivery_burrito') * (1 - BODEGA_DISCOUNT))),
  ready('oat_latte', Math.round(foodPrice('oat_latte') * (1 - BODEGA_DISCOUNT))),
  ...GROCERIES.map((f) => ({ foodId: f.id, price: f.price, ready: false })),
]

type SpotDef = Omit<Spot, 'id' | 'place' | 'reach' | 'stock' | 'who'> & { reach?: number; stock?: StockLine[]; who?: string }

const HALLWAY_DOOR_GAP = 20 // paces between hallway doors; the first is 20 from the left end
/** Your door's spot on the hallway side, and the room side. */
export const YOUR_DOOR: SpotId = `hallway/${PLAYER_UNIT}`
export const ROOM_DOOR: SpotId = 'room/door'

/** The hallway's doors in unit order, yours included: derived from the neighbour content, never listed twice. */
function hallwaySpots(): SpotDef[] {
  const units = [...NEIGHBORS.map((n) => n.unit), PLAYER_UNIT].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const doors = units.map((unit, i): SpotDef => {
    const x = HALLWAY_DOOR_GAP * (i + 1)
    if (unit === PLAYER_UNIT) return { key: unit, name: 'Your door', x, use: { kind: 'door', to: ROOM_DOOR } }
    const n = NEIGHBORS.find((d) => d.unit === unit)!
    return { key: unit, name: unit, x, use: { kind: 'talk' }, who: n.id }
  })
  // (The sign stays: every floor opens onto this hallway, do not ask the architect.)
  return [...doors, { key: 'stairs', name: 'Stairs', x: 228, use: { kind: 'stairs' } }]
}

const MAP: Record<Place, SpotDef[]> = {
  room: [
    { key: 'desk', name: 'Work laptop', x: 12, use: { kind: 'sit', seat: 'work' } },
    { key: 'fridge', name: 'Fridge', x: 36, use: { kind: 'look' } },
    { key: 'door', name: 'Hallway', x: 56, use: { kind: 'door', to: YOUR_DOOR } },
    { key: 'bed', name: 'Home laptop', x: 88, use: { kind: 'sit', seat: 'home' } },
  ],
  hallway: hallwaySpots(),
  roof: [
    { key: 'stairs', name: 'Stairs', x: 20, use: { kind: 'stairs' } },
    { key: 'chess', name: 'Chess table', x: 80, use: { kind: 'look' } },
    { key: 'planters', name: 'Planters', x: 115, use: { kind: 'look' } },
  ],
  lobby: [
    { key: 'stairs', name: 'Stairs', x: 20, use: { kind: 'stairs' } },
    { key: 'mail', name: 'Mailboxes', x: 55, use: { kind: 'look' } },
    { key: 'couch', name: 'Couch', x: 95, use: { kind: 'look' } },
    { key: 'front', name: 'Street', x: 140, use: { kind: 'door', to: 'street/entrance' } },
  ],
  laundry: [
    { key: 'stairs', name: 'Stairs', x: 20, use: { kind: 'stairs' } },
    { key: 'vending', name: 'Vending machine', x: 60, use: { kind: 'look' }, stock: VENDING },
    { key: 'washers', name: 'Washers', x: 95, use: { kind: 'look' } },
  ],
  street: [
    { key: 'entrance', name: 'Lobby', x: 50, use: { kind: 'door', to: 'lobby/front' } },
    { key: 'bodega', name: 'Bodega', x: 140, use: { kind: 'look' }, stock: BODEGA },
  ],
}

function buildSpots(): Spot[] {
  const out: Spot[] = []
  for (const place of PLACE_IDS) {
    for (const d of MAP[place]) out.push({ ...d, id: `${place}/${d.key}`, place, reach: d.reach ?? REACH, stock: d.stock ?? [], who: d.who ?? null })
  }
  // The regulars stand at their spot (a regular's content says where: RegularDef.at). Up there talks to them, unless
  // the spot is their shop: then Up stays the shop's.
  for (const r of REGULARS) {
    const sp = out.find((x) => x.id === r.at)
    if (!sp || sp.use.kind !== 'look' || sp.who !== null) throw new Error(`world: regular ${r.id} is at ${r.at}, which is not a free spot`)
    sp.who = r.id
    if (sp.stock.length === 0) sp.use = { kind: 'talk' }
  }
  for (const sp of out) if (sp.use.kind === 'talk' && sp.who === null) throw new Error(`world: nobody to talk to at ${sp.id}`)
  return out
}

/** Every spot of the world, place by place, left to right. */
export const SPOTS: readonly Spot[] = buildSpots()
const BY_ID = new Map(SPOTS.map((sp) => [sp.id, sp]))

/** The spot with this id, or undefined for one the map does not have (an action from outside). */
export function findSpot(id: string): Spot | undefined {
  return BY_ID.get(id as SpotId)
}
/** The spot with this id; throws for an id the map does not have. */
export function spot(id: SpotId): Spot {
  const sp = BY_ID.get(id)
  if (!sp) throw new Error(`world: no spot ${id}`)
  return sp
}
export function spotsIn(place: Place): Spot[] {
  return SPOTS.filter((sp) => sp.place === place)
}

/** The seat of each laptop. */
export const SEAT_SPOT: Record<Seat, SpotId> = { work: 'room/desk', home: 'room/bed' }
/** Where player/look takes you in each place: just inside your room's door, outside your door, off the stairs, out the front. */
export const ENTRY: Record<Place, SpotId> = {
  room: ROOM_DOOR,
  hallway: YOUR_DOOR,
  roof: 'roof/stairs',
  lobby: 'lobby/stairs',
  laundry: 'laundry/stairs',
  street: 'street/entrance',
}

/** Where to find a neighbour: their hallway door, or a regular's spot. */
export function neighborSpot(neighborId: string): Spot | undefined {
  return SPOTS.find((sp) => sp.who === neighborId)
}

/** True when your door, from either side. A delivery waits there. */
export const isYourDoor = (id: SpotId): boolean => id === ROOM_DOOR || id === YOUR_DOOR

// ---------- where you are ----------

export interface Where {
  place: Place
  x: number
}
export function whereOf(p: Pick<PlayerState, 'view' | 'x'>): Where {
  return { place: placeOf(p.view), x: p.x }
}

/** True when `w` is within the spot's reach. */
export function within(w: Where, sp: Spot): boolean {
  return w.place === sp.place && Math.abs(w.x - sp.x) <= sp.reach + 1e-9
}

/** The nearest spot within reach of `w`, the left one on a tie; null when none is. */
export function nearestSpot(w: Where): Spot | null {
  let best: Spot | null = null
  for (const sp of SPOTS) {
    if (!within(w, sp)) continue
    if (!best || Math.abs(w.x - sp.x) < Math.abs(w.x - best.x) - 1e-9) best = sp
  }
  return best
}

/** The shop within reach of `w` that stocks `foodId`, with its line. */
export function shopFor(w: Where, foodId: string): { spot: Spot; line: StockLine } | null {
  for (const sp of SPOTS) {
    if (!within(w, sp)) continue
    const line = sp.stock.find((l) => l.foodId === foodId)
    if (line) return { spot: sp, line }
  }
  return null
}

// ---------- the links ----------

/** Where going through a door, or one flight of stairs, takes you. way: 1 climbs, -1 descends. */
export function linkFrom(sp: Spot, way: 1 | -1 = 1): { to: Spot; sec: number; kind: 'door' | 'stairs' } | null {
  if (sp.use.kind === 'door') return { to: spot(sp.use.to), sec: DOOR_SEC, kind: 'door' }
  if (sp.use.kind !== 'stairs') return null
  const next = STAIRWELL[STAIRWELL.indexOf(sp.place) - way]
  if (!next) return null
  const to = spotsIn(next).find((x) => x.use.kind === 'stairs')
  return to ? { to, sec: STAIRS_SEC, kind: 'stairs' } : null
}

// ---------- the route finder ----------

/**
 * One leg of a route: walk to `spot` (`walkSec`), then, unless it is the end, go through it (`through`: a door, or a
 * flight up or down).
 */
export interface Leg {
  spot: Spot
  walkSec: number
  through: { way: 1 | -1; sec: number } | null
}

interface Node {
  spot: Spot
  sec: number
  prev: Node | null
  way: 1 | -1 // how `prev` was gone through to reach this node's place
}

/**
 * The shortest route from `from` to the spot `to`, through doors and stairs: the legs in order, the last one
 * ending at `to`. Null when there is no way there.
 */
export function route(from: Where, to: SpotId): Leg[] | null {
  spot(to) // throws for a spot the map does not have
  // Dijkstra over the spots that matter: the links of each place reached, and the target. Few enough to scan.
  const best = new Map<SpotId, number>()
  const open: Node[] = []
  const reach = (place: Place, x: number, sec: number, prev: Node | null, way: 1 | -1) => {
    for (const sp of spotsIn(place)) {
      if (sp.id !== to && sp.use.kind !== 'door' && sp.use.kind !== 'stairs') continue
      const t = sec + Math.abs(sp.x - x) / WALK_SPEED
      if (t < (best.get(sp.id) ?? Infinity) - 1e-9) {
        best.set(sp.id, t)
        open.push({ spot: sp, sec: t, prev, way })
      }
    }
  }
  reach(from.place, from.x, 0, null, 1)
  const done = new Set<SpotId>()
  while (open.length > 0) {
    open.sort((a, b) => a.sec - b.sec)
    const n = open.shift()!
    if (done.has(n.spot.id) || n.sec > (best.get(n.spot.id) ?? Infinity) + 1e-9) continue
    done.add(n.spot.id)
    if (n.spot.id === to) return legsOf(n, from)
    for (const way of [1, -1] as const) {
      const link = linkFrom(n.spot, way)
      if (!link) continue
      if (link.kind === 'door' && way === -1) continue // a door goes one way only: through
      reach(link.to.place, link.to.x, n.sec + link.sec, n, way)
    }
  }
  return null
}

function legsOf(end: Node, from: Where): Leg[] {
  const chain: Node[] = []
  for (let n: Node | null = end; n; n = n.prev) chain.unshift(n)
  const legs: Leg[] = []
  let at = from
  chain.forEach((n, i) => {
    const next = chain[i + 1]
    const link = next ? linkFrom(n.spot, next.way)! : null
    legs.push({ spot: n.spot, walkSec: Math.abs(n.spot.x - at.x) / WALK_SPEED, through: next && link ? { way: next.way, sec: link.sec } : null })
    if (link) at = { place: link.to.place, x: link.to.x }
  })
  return legs
}

/**
 * Seconds from `from` to standing at `to` (walks, doors, stairs), plus the sit when `to` is a seat and `sit` holds:
 * what a goTo there takes. Infinity when there is no way.
 */
export function tripSec(from: Where, to: SpotId, sit = true): number {
  const legs = route(from, to)
  if (!legs) return Infinity
  const sec = legs.reduce((t, l) => t + l.walkSec + (l.through?.sec ?? 0), 0)
  return sec + (sit && spot(to).use.kind === 'sit' ? SIT_SEC : 0)
}

/**
 * Seconds from one view's usual spot to another's, as player/look goes there: a laptop's seat, or a place's ENTRY
 * (just inside your room's door, just outside it in the hallway, off the stairs, out the front).
 */
export function viewTripSec(from: View, to: View): number {
  const at = (v: View): SpotId => (isSeat(v) ? SEAT_SPOT[v] : ENTRY[v])
  return tripSec(whereOf({ view: from, x: spot(at(from)).x }), at(to))
}
