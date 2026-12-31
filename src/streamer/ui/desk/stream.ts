// Where things are on the stream, in its own pixels: the one or two that share it, the column a guest and your face have
// beside them during a call, and your face, cut out, in a corner of the rest. What is under the face makes room for it.
import { afterwards } from '../../sim/afterwards'
import { isGamePane, onAir, shownOn } from '../../sim/systems/desk'
import type { DeskState, PaneId } from '../../sim/systems/desk/types'
import { termOf } from '../../sim/systems/agents'
import { readyShown, titleUp } from '../../sim/systems/build'
import { endingNow } from '../../sim/systems/deadwatch'
import { bigWinOn } from '../../sim/systems/gacha'
import { farewell } from '../../sim/systems/guests'
import { handsOnGame } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'
import { asking } from '../live/loud'
import { worn } from '../../sim/systems/stuff'
import { FACE_BIG, FACE_HATTED, FACE_HEAD, FACE_LADEN, FACE_WIDE, grid } from './grid'
import type { Grid } from './grid'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** How much of the stream a thing on it has: all, two thirds, half, a third. */
export type Form = 'whole' | 'wide' | 'half' | 'narrow'

export interface Slot extends Box {
  pane: PaneId
  form: Form
}

/** A guest is on call: they and your face have a column of the stream, and the rest makes room. */
export const peopleOn = (s: GameState): boolean => s.guests.visit !== null || farewell(s) !== null

const stickerWide = (tall: number): number => Math.round(tall * FACE_WIDE)

/** The width of the people's column, 0 with nobody on call. */
export const peopleWide = (s: GameState, g: Grid = grid()): number => (peopleOn(s) ? stickerWide(g.face) : 0)

const formOf = (share: number): Form => (share > 0.9 ? 'whole' : share > 0.6 ? 'wide' : share > 0.4 ? 'half' : 'narrow')

export function slotsOf(d: DeskState, wide: number, tall: number): Slot[] {
  const { panes } = onAir(d)
  let x = 0
  return shownOn(d).map((pane, i, all) => {
    const share = panes[pane]!
    const w = i === all.length - 1 ? wide - x : Math.round(wide * share)
    const at = { pane, form: formOf(share), x, y: 0, w, h: tall }
    x += w
    return at
  })
}

/** The slots now. */
export const slots = (s: GameState, g: Grid = grid()): Slot[] => slotsOf(s.desk, g.sw - peopleWide(s, g), g.sh)

/** What cannot write or play round a face: it is drawn beside it instead. */
const stiff = (p: PaneId | undefined): boolean => p === 'gacha' || p === 'inbox'

/** A big win, a match won or lost, a crash, a clean shot: it has its place on the stream to itself for a while. */
function onStage(s: GameState, p: PaneId): boolean {
  if (p === 'gacha') return bigWinOn(s) !== null
  if (p === 'deadwatch') return endingNow(s) !== null
  return p.startsWith('term:') && termOf(s, Number(p.slice(5)))?.scene != null
}

/** What nobody may cover now, of the things on the stream: what has it alone, what has the keys, what asks, and a scene. */
const wanted = (s: GameState): PaneId[] => {
  const asks = asking(s).map((a) => a.pane)
  return shownOn(s.desk).filter((p, _, { length }) => length === 1 || p === s.desk.focus || asks.includes(p) || onStage(s, p))
}

/** Your face is cut out over the stream, unless it has the stream or a half of it to itself; a new build's title lies over that too. */
export const faceCut = (s: GameState): boolean => !shownOn(s.desk).includes('facecam') || titleUp(s) !== null

/** He steers or shoots: the half of the picture beside him is where he looks. Once a match is lost his rage may fill it. */
export const steers = (s: GameState): boolean => {
  const game = handsOnGame(s)
  return game === 'roblox' || (game === 'deadwatch' && endingNow(s) === null)
}

/**
 * A light wants a face: it stands large, unless chat is walking out, a guest stands over it, or it would cover something
 * wanted on either side, or the road he is on: "covers the right half of the road for 10 s while I steer" (a stranger, 2026-12-29).
 */
export const faceBig = (s: GameState): boolean =>
  s.lights.on !== null && s.audience.deadSec === 0 && !peopleOn(s) && wanted(s).length < 2 && !steers(s)

/**
 * The corner your face stands in every day: the right one, but where only the thing on the left can make room for it. A
 * game or the mail with a third of the stream has no room to give, so the face is on the other two thirds then, and beside
 * the mail the machine keeps its width.
 */
function homeSide(s: GameState): 'left' | 'right' {
  const [left, right] = shownOn(s.desk)
  // A title keeps the right corner free for it.
  if (peopleOn(s) || titleUp(s) || !left || !right) return 'right'
  const shares = onAir(s.desk).panes
  const third = (p: PaneId): boolean => (isGamePane(p) || stiff(p)) && formOf(shares[p]!) === 'narrow'
  if (third(left) || third(right)) return third(left) ? 'right' : 'left'
  return stiff(right) && (!stiff(left) || right === 'gacha') ? 'left' : 'right'
}

/** The corner it stands in now: large, it goes over the one of two that is not wanted. */
export function faceSide(s: GameState): 'left' | 'right' {
  const [left, right] = shownOn(s.desk)
  const [want] = wanted(s)
  if (!right || !want || !faceBig(s)) return homeSide(s)
  return want === left ? 'right' : 'left'
}

/** How tall it stands: large under a light. */
const tallOf = (big: boolean, g: Grid): number => (big ? Math.round(g.sh * FACE_BIG) : g.face)

/** A box in a corner of the stream, its foot on the stream's. */
const corner = (side: 'left' | 'right', w: number, h: number, g: Grid): Box => ({ x: side === 'left' ? 0 : g.sw - w, y: g.sh - h, w, h })

/** Your face as drawn. */
export function faceBox(s: GameState, g: Grid = grid()): Box {
  const tall = tallOf(faceBig(s), g)
  return corner(faceSide(s), stickerWide(tall), tall, g)
}

/** What your face covers: the head's part of the sticker, the rest of it is air beside the shoulders. */
export const headBox = (g: Grid, side: 'left' | 'right' = 'right', big = false, on: Load = NOTHING): Box =>
  corner(side, Math.round(tallOf(big, g) * (on.side ? FACE_LADEN : FACE_HEAD)), Math.round(tallOf(big, g) * (on.top ? FACE_HATTED : 1)), g)

/** What he wears that takes room: the bird, the fog machine and the sign stand where the air was, and a hat stands out over him. */
interface Load {
  side: boolean
  top: boolean
}
const NOTHING: Load = { side: false, top: false }
function load(s: GameState): Load {
  const on = worn(s)
  return { side: on.some((id) => id === 'parrot' || id === 'fog' || id === 'sign'), top: on.includes('hat') }
}

/** How a thing on the stream makes room for your face: its body stands beside it, or plays and writes round `cover`. */
export interface Room {
  left: number
  right: number
  cover: Box | null // in the slot's pixels
}

const NO_ROOM: Room = { left: 0, right: 0, cover: null }

/** The part of `head` that lies over a slot, in the slot's pixels. */
function over(slot: Slot, head: Box): Box | null {
  const x = Math.max(head.x, slot.x)
  const w = Math.min(head.x + head.w, slot.x + slot.w) - x
  return w < 8 ? null : { ...head, x: x - slot.x, w }
}

/** With nobody in the chair a corner is free for words and readouts; the machine, the mail and a scene stay where they were. */
const freed = (s: GameState, { pane }: Slot): boolean => !faceCut(s) || (s.senses.expr === 'away' && !stiff(pane) && !onStage(s, pane))

/** What your face covers of a slot as it stands now, grown under a light or not. */
export const faceOver = (s: GameState, slot: Slot, g: Grid = grid()): Box | null =>
  freed(s, slot) ? null : over(slot, headBox(g, faceSide(s), faceBig(s), load(s)))

/** What your face covers of a slot every day, whether you are in the chair or not. */
export const faceHome = (s: GameState, slot: Slot, g: Grid = grid()): Box | null =>
  !faceCut(s) || peopleOn(s) ? null : over(slot, headBox(g, homeSide(s), false, load(s)))

/**
 * What a slot gives up for your face. A light makes the face grow for a while, and what is wanted makes room for that and
 * for the sign over it: a terminal and the machine stand beside it, the dead of Deadwatch write their words there, and the
 * mail finds a place for its letter itself. The rest keeps the room it always gives, so nothing jumps, least of all under a car being driven.
 */
export function roomIn(s: GameState, slot: Slot, g: Grid = grid()): Room {
  // During a call your face has a column of its own.
  if (freed(s, slot) || peopleOn(s)) return NO_ROOM
  const big = faceBig(s) && slot.pane !== 'roblox' && wanted(s).includes(slot.pane)
  const side = big ? faceSide(s) : homeSide(s)
  const head = over(slot, headBox(g, side, big, load(s)))
  if (!head) return NO_ROOM
  const { w } = head
  const cover = big ? { ...head, y: 0, h: g.sh } : head
  if (slot.pane === 'deadwatch' || slot.pane === 'inbox' || (!big && !stiff(slot.pane))) return { left: 0, right: 0, cover }
  return side === 'left' ? { left: w, right: 0, cover } : { left: 0, right: w, cover }
}

/** Where a light's sign stands: over your head where one thing fills the stream, else on your chest, clear of the rest. */
export const signOnChest = (s: GameState): boolean => shownOn(s.desk).length > 1 || peopleOn(s)

/** A playtest fills the stream, or Publish does, or the game comes out: the row goes dim, hands off the rest. */
export const playing = (s: GameState): boolean =>
  readyShown(s) || s.build.launch !== null || (!afterwards(s) && s.build.playtest !== null && isGamePane(s.desk.focus) && shownOn(s.desk).includes('roblox'))
