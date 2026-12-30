import type { Actor, Lens, Place, Site, Sounds, State, V3, World } from '../../types'
import { drawLine } from './draw'
import { begun, lineOf, playing, stepLine } from './rules'
import type { LineDef, LineMe } from './types'

// `line(site, { id, voice, pieces, at, reach })`, called in a place's `build`: how to is in world/README.md.

export { onTop, rind } from './draw'
export { lineOf, playing } from './rules'
export { pack, seenAt, unpack } from './track'
export type { LineDef, LineMe, Piece, Room } from './types'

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
  let map: World | null = null
  const actor: Actor<LineMe> = {
    id: `line.${def.id}`, at: def.at, wakes: def.reach + 90, seen: def.reach + 170,
    begin: begun,
    step(me, s, w) {
      map = w
      stepLine(def, me, s, w)
    },
    draw(me, sink, s, shot) {
      if (map) drawLine(def, me, sink, s, map, shot)
    },
    where: () => def.at,
  }
  site.actor(actor)
  const eyes: Lens['eye'] = (s, shape, own) => {
    const me = lineOf(s, def.id)
    if (!me?.got || me.off || me.on < 0 || s.fall) return null
    return def.pieces[me.won ? def.pieces.length - 1 : Math.min(me.on, me.got - 1)]?.eye?.(s, own, shape) ?? null
  }
  site.lens({ id: `line.${def.id}`, at: def.at, half: [def.reach, 60, def.reach], blend: 1.1, clear: true, eye: eyes })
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
