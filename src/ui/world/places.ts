// What the walkable world shows, derived from GameState: how each place is drawn (its scale, where feet go, the
// camera), the prompt at the spot you stand at, the pose you are in, and the dots on the building's cutaway. Pure, so
// it is tested. The map itself (the spots, their x, what Up does) is the sim's: sim/world.ts.
//
// (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment." (user, 2026-11-28) "Too many
// words. Having words at the beginning makes it hard.": a prompt is a key glyph and at most two words.
import { canKnock, errandHere, openErrand, visiting } from '../../sim/systems/neighbors'
import { deliveryWaits } from '../../sim/player'
import type { GameState, Place } from '../../sim/types'
import { STAIRWELL, isSeat, isYourDoor, linkFrom, nearestSpot, placeOf, whereOf } from '../../sim/world'
import type { Spot } from '../../sim/world'
import { AVATAR_SIZE } from './Avatar'
import type { AvatarPose } from './Avatar'
import { GROUND_Y, PERSON_H, VIEW } from './building'
import { HALL_EDGES } from './HallwayScene'
import { LAUNDRY_SIZE } from './LaundryScene'
import { LOBBY_SIZE } from './LobbyScene'
import { ROOF_SIZE } from './RoofScene'
import { GROUND_Y as STREET_GROUND, STREET_AVATAR_SIZE } from './StreetScene'

// ---------- how each place is drawn ----------

/** One place's drawing: px per pace, where standing feet go, how tall you are, and the drawing's left and right. */
export interface Scale {
  pxPerPace: number
  ground: number
  size: number
  left: number
  right: number
}

/** Where you stand in the apartment: the front of the floor, in front of the bed's foot and the desk. */
export const ROOM_GROUND = 792

export const SCALE: Record<Place, Scale> = {
  room: { pxPerPace: VIEW.w / 100, ground: ROOM_GROUND, size: AVATAR_SIZE.room, left: 0, right: VIEW.w },
  hallway: { pxPerPace: 10, ground: GROUND_Y, size: PERSON_H, ...HALL_EDGES },
  roof: { pxPerPace: 10, ground: GROUND_Y, size: PERSON_H, left: ROOF_SIZE.x, right: ROOF_SIZE.x + ROOF_SIZE.w },
  lobby: { pxPerPace: 10, ground: GROUND_Y, size: PERSON_H, left: LOBBY_SIZE.x, right: LOBBY_SIZE.x + LOBBY_SIZE.w },
  laundry: { pxPerPace: 10, ground: GROUND_Y, size: PERSON_H, left: LAUNDRY_SIZE.x, right: LAUNDRY_SIZE.x + LAUNDRY_SIZE.w },
  street: { pxPerPace: 8, ground: STREET_GROUND, size: STREET_AVATAR_SIZE, left: -200, right: 1800 },
}

/** A spot's x in its place's drawing, px. */
export const spotPx = (sp: Spot): number => sp.x * SCALE[sp.place].pxPerPace

/** The camera's centre for you at `x` paces, px: on you, kept inside the drawing. A place one screen wide stays put. */
export function cameraPx(place: Place, x: number): number {
  const sc = SCALE[place]
  const lo = sc.left + VIEW.w / 2
  const hi = sc.right - VIEW.w / 2
  if (hi <= lo) return (sc.left + sc.right) / 2
  return Math.min(hi, Math.max(lo, x * sc.pxPerPace))
}

/** Where a point of the drawing lands on the screen, px from the view's left, with the camera at `cam`. */
export const onScreen = (px: number, cam: number): number => px - cam + VIEW.w / 2

/** The walk cycle's speed in a place's px a second: the Avatar's `pxPerSec`, so the feet keep still on the floor. */
export const pxPerSec = (place: Place, walkSpeed: number): number => walkSpeed * SCALE[place].pxPerPace

// ---------- the prompt at your spot ----------

export type PromptKey = 'ArrowUp' | 'ArrowDown' | 't'
/** One key and what it does here, in at most two words. */
export interface PromptLine {
  key: PromptKey
  words: string
}
export interface Prompt {
  spot: Spot
  lines: PromptLine[]
}

/** What the stairwell's levels are called on a prompt. */
const LEVEL: Record<Place, string> = { roof: 'Roof', hallway: 'Hallway', lobby: 'Lobby', laundry: 'Laundry', street: 'Street', room: 'Home' }

/**
 * The spot you can use where you stand, and each key that does something there. Null while you sit, walk somewhere,
 * have your hands busy, or stand where nothing can be used. You sit by walking into a laptop, so a seat has no prompt.
 */
export function promptFor(s: GameState): Prompt | null {
  const p = s.player
  if (s.clock.phase !== 'day' || isSeat(p.view) || p.busy || p.goTo) return null
  const sp = nearestSpot(whereOf(p))
  if (!sp) return null
  const lines = linesAt(s, sp)
  return lines.length > 0 ? { spot: sp, lines } : null
}

function linesAt(s: GameState, sp: Spot): PromptLine[] {
  const up = (words: string): PromptLine => ({ key: 'ArrowUp', words })
  // An errand you owe here comes first: Up does it.
  if (errandHere(s, sp.id)) return [up(openErrand(s)!.ask.errand.do)]
  const knock = s.neighbors.knock
  switch (sp.use.kind) {
    case 'sit':
      return []
    case 'talk':
      // On a visit the conversation holds the keys; a door that would not open says nothing until you knock.
      if (visiting(s) || !sp.who || !canKnock(s, sp.who)) return []
      return [up(sp.place === 'hallway' ? 'Knock' : 'Talk')]
    case 'door': {
      if (isYourDoor(sp.id) && knock) return knock.open ? [] : [up('Open')]
      if (isYourDoor(sp.id) && deliveryWaits(s)) return [up('Food')]
      const to = linkFrom(sp)?.to
      return to ? [up(LEVEL[to.place])] : []
    }
    case 'stairs': {
      const lines: PromptLine[] = []
      const above = linkFrom(sp, 1)?.to
      const below = linkFrom(sp, -1)?.to
      if (above) lines.push(up(LEVEL[above.place]))
      if (below) lines.push({ key: 'ArrowDown', words: LEVEL[below.place] })
      return lines
    }
    case 'look': {
      if (sp.id === 'room/fridge') return [up('Fridge')]
      if (sp.stock.length === 0) return [] // the mailboxes, the planters, the washers: scenery until an errand sends you
      const lines = [up('Shop')]
      // A regular who keeps the shop: Up is the shop's, T talks to him (sim/world.ts, Spot.who).
      if (sp.who && !visiting(s) && canKnock(s, sp.who)) lines.push({ key: 't', words: 'Talk' })
      return lines
    }
  }
}

/** The prompt's line for `key`, if the spot you stand at does anything with it. */
export function promptKey(s: GameState, key: PromptKey): PromptLine | null {
  return promptFor(s)?.lines.find((l) => l.key === key) ?? null
}

// ---------- the pose ----------

export interface Pose {
  pose: AvatarPose
  /** On the stairs: up or down the flight. */
  climb?: 'up' | 'down'
}

/**
 * What your body is doing: what the sim keeps your hands busy with, else walking while the drawn body moves, the phone
 * at your ear while it is open, or standing.
 */
export function poseOf(s: GameState, moving: boolean, phone = false): Pose {
  const p = s.player
  const b = p.busy
  if (b?.kind === 'stairs') {
    const from = STAIRWELL.indexOf(placeOf(p.view))
    return { pose: 'stairs', climb: STAIRWELL.indexOf(placeOf(b.then)) < from ? 'up' : 'down' }
  }
  if (b?.kind === 'sitting' || isSeat(p.view)) return { pose: 'sit' }
  if (b?.kind === 'eating') return { pose: 'eat' }
  if (b?.kind === 'favor' || b?.kind === 'delivery') return { pose: 'knock' }
  if (moving || b?.kind === 'door') return { pose: 'walk' }
  if (phone) return { pose: 'phone' }
  return { pose: 'idle' }
}

// ---------- the building's cutaway ----------

/** The cutaway's levels, top to bottom: the roof, your floor (the hallway and your apartment), the lobby, the basement and the street out front. */
export type Level = 'roof' | 'floor' | 'lobby' | 'basement' | 'street'
export const LEVELS: readonly Level[] = ['roof', 'floor', 'lobby', 'basement', 'street']
export const LEVEL_OF: Record<Place, Level> = { roof: 'roof', hallway: 'floor', room: 'floor', lobby: 'lobby', laundry: 'basement', street: 'street' }

/** The dots on the cutaway: you, the errand you owe (where it sends you), and someone at your door. */
export interface MapDots {
  you: Level
  /** In your apartment, not out on your floor: the cutaway marks your door's side. */
  home: boolean
  errand: Level | null
  knock: boolean
}

export function mapDots(s: GameState): MapDots {
  const place = placeOf(s.player.view)
  const owed = openErrand(s)
  return {
    you: LEVEL_OF[place],
    home: place === 'room',
    errand: owed && !owed.errand.doing ? LEVEL_OF[placeOfSpot(owed.errand.spot)] : null,
    knock: s.neighbors.knock !== null,
  }
}

const placeOfSpot = (id: string): Place => id.split('/')[0] as Place
