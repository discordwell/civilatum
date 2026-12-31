import { turned } from '../../../deadwatch/ending/mesh'
import type { Actor, Eye, Place, Site, Sounds, State, V3, World } from '../../types'
import { drawLine } from './draw'
import { begun, known, lineOf, playing, stepLine } from './rules'
import type { LineDef, LineMe } from './types'

// `line(site, { id, voice, pieces, at, reach })`, called in a place's `build`: how to is in world/README.md.

export { onTop, rind } from './draw'
export { lineOf, onALine, playing } from './rules'
export { pack, seenAt, unpack } from './track'
export type { LineDef, LineMe, Piece, Room } from './types'

/** Half as wide as this is a roll for whoever runs into it. */
const WIDE = 1.1
const all = new WeakMap<World, LineDef[]>()
const defs = new Map<string, LineDef>()
/** Every line of this map, in the order in which the places set them down. */
export function linesOf(w: World): readonly LineDef[] {
  let l = all.get(w)
  if (!l) all.set(w, l = w.actors.flatMap((a) => (a.id.startsWith('line.') ? [defs.get(a.id.slice(5))!] : [])))
  return l
}

export function line(site: Site, def: LineDef): void {
  defs.set(def.id, def)
  known(def.id)
  const actor: Actor<LineMe> = {
    id: `line.${def.id}`, at: def.at, wakes: def.reach + 90, seen: def.reach + 170,
    begin: () => begun(def),
    step: (me, s, w) => stepLine(def, me, s, w),
    draw: (me, sink, s, shot, w) => drawLine(def, me, sink, s, w, shot),
    // Whoever steers into what is still rolled up does not get past it either.
    body: ({ roll }) => (roll ? [{ shape: 'box', f: turned(roll.at, roll.yaw), half: [roll.r, roll.r, WIDE], floor: 'cloth', gives: true }] : []),
    ...(def.shines && { shines: (me: LineMe) => (me.done ? def.shines!() : []) }),
    where: () => def.at,
  }
  site.actor(actor)
  // One for each piece: so the eye goes over softly from one to the next. One that does not ask for the shape of the window is made to fit it (ride/lent.ts).
  def.pieces.forEach((q, i) => {
    if (!q.eye) return
    const lends = (s: State, own?: Eye, shape?: number): Eye | null => {
      const me = lineOf(s, def.id)
      if (!me?.got || me.off || me.on < 0 || s.fall || i !== (me.won ? def.pieces.length - 1 : Math.min(me.on, me.got - 1))) return null
      return q.eye!(s, own!, shape!)
    }
    site.lens({ id: `line.${def.id}.${i}`, at: def.at, half: [def.reach, 60, def.reach], blend: 1.1, clear: !q.steady, eye: q.eye.length > 1 ? (s, shape, own) => lends(s, own, shape) : (s) => lends(s) })
  })
}

/** What is to be heard while a line plays: only it. For `Place.hear`. */
export function heardOnLine(s: State, id: string): Sounds | null {
  const me = lineOf(s, id), def = defs.get(id)
  if (!me?.got || !def) return null
  // After the plug has been pulled it is quiet for a while; then the band of the island comes back.
  if ((me.off && s.tick - me.off > 210) || (me.won && s.tick - me.won > 330)) return null
  return { band: 'line', line: { voice: def.voice, got: me.got, of: def.pieces.length, came: me.came, off: me.off, won: me.won, seed: me.tries } }
}
/** The same place, that hears its line. */
export const withLine = (p: Place, id = p.id): Place => ({ ...p, hear: (s) => heardOnLine(s, id) ?? p.hear?.(s) ?? null })
export const middle = (points: readonly V3[]): V3 => [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / points.length) as unknown as V3
