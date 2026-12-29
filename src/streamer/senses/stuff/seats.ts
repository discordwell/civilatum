// Where each thing sits on whom: the point under its foot, in the units of a VTuber's drawing. The cartoon face is drawn in
// units of its own (Wearing.tsx brings them over), so he has seats here like the rest.
import type { StuffId } from './types'

/** What a thing moves with: his head, his shoulders, or nothing, because it stands before him, or walks over all of it. */
export type On = 'head' | 'body' | 'desk' | 'over'

export const ON: Record<StuffId, On> = {
  parrot: 'body',
  hat: 'head',
  violin: 'desk',
  fish: 'desk',
  gong: 'desk',
  sign: 'desk',
  fog: 'desk',
  cardboard: 'desk',
  lamp: 'body',
  horse: 'over',
}

export interface Frame {
  top: [number, number] // where a hat goes
  left: [number, number] // the screen's left shoulder, and the right one
  right: [number, number]
}

/** Drawn larger than it is: what is small has to be read too. */
export const SCALE: Partial<Record<StuffId, number>> = { violin: 1.28 }

/** How far each reaches to either side of its foot, in the units it is drawn in: whatever stands in a place of its own. */
const REACH: Partial<Record<StuffId, number>> = { parrot: 47, violin: 25, gong: 38, fish: 43, lamp: 18, fog: 25 }
/** A cut-out face begins there and is so wide (Vtuber.tsx CUT). */
const CUT = { x: 30, w: 340 }
const OUTLINE = 3

/** Where the lamp is: on his shoulder, but with a gong there on that, which is no good place for a lamp. */
export const onOf = (id: StuffId, ids: readonly StuffId[]): On => (id === 'lamp' && ids.includes('gong') ? 'desk' : ON[id])

/** The foot of what stands before him; with the sign there, the rest stands on it. */
export const DESK = 340
export const SIGN_TALL = 27
const GONG_TALL = 75

const FRAMES: Record<string, Frame> = {
  miso: { top: [200, 47], left: [74, 306], right: [334, 312] },
  lagsalot: { top: [196, 48], left: [78, 304], right: [334, 304] },
  gary: { top: [202, 38], left: [80, 326], right: [330, 330] },
  chum: { top: [200, 54], left: [74, 312], right: [336, 316] },
  bigTony: { top: [204, 24], left: [76, 312], right: [334, 312] },
  telly: { top: [200, 52], left: [78, 318], right: [334, 320] },
  you: { top: [201, 36], left: [84, 322], right: [326, 322] },
}
export const frameOf = (who: string): Frame => FRAMES[who] ?? FRAMES.you!

/**
 * Where a thing's foot is on him. The bird sits on the side of the stream, where its words have room: with his face in the left
 * corner everything stands the other way round (`flip`), seen in a mirror, for whoever looks at him looks at him then too.
 */
export function seat(id: StuffId, who: string, ids: readonly StuffId[], flip = false): [number, number] {
  // It walks from wherever the stream is (walk.ts).
  if (id === 'horse') return flip ? [400, 0] : [0, 0]
  if (flip) {
    const [x, y] = seat(id, who, ids)
    const f = frameOf(who)
    if (id === 'parrot') return f.right
    if (id === 'lamp' && !ids.includes('gong')) return f.left
    return [400 - x, y]
  }
  const f = frameOf(who)
  const row = ids.includes('sign') ? DESK - SIGN_TALL : DESK
  switch (id) {
    case 'parrot':
      return f.left
    case 'lamp':
      return ids.includes('gong') ? [336, row - GONG_TALL] : f.right
    case 'hat':
      return f.top
    case 'fish':
      return [ids.includes('gong') ? 212 : 296, row]
    case 'violin':
      return [138, row]
    case 'gong':
      return [314, row]
    case 'fog':
      return [66, row]
    case 'sign':
    case 'cardboard':
      return [200, DESK]
  }
}

/** From where to where a thing stands on a cut-out face, 0 to 1 of its width; null: over him, behind him, or as wide as he is. */
export function standsIn(id: StuffId, who: string, ids: readonly StuffId[], flip = false): [number, number] | null {
  const reach = REACH[id]
  if (reach === undefined) return null
  const [x] = seat(id, who, ids, flip)
  const half = reach * (SCALE[id] ?? 1) + OUTLINE
  return [(x - half - CUT.x) / CUT.w, (x + half - CUT.x) / CUT.w]
}
