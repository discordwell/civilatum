// Very many of one thing that move by themselves (Actor.copies): boats, mice where the flamingos were. New frames in every picture.
import type { Herd, Many, MapDef, Prop, State, V3, World } from '../types'
import type { Planes } from './eye'
import type { Begin } from './goes'
import type { GL, Pass } from './gpu'
import type { Writing } from './reading'
import { copies, type Counted, type Drawing, type Much } from './still'

/** Everybody who comes in a herd (Actor.herds): the troupe draws them (troupe.ts). */
export const herdsOf = (w: World, s: State): readonly Herd[] => w.actors.flatMap((a) => (a.herds && s.cast[a.id] !== undefined ? a.herds(s.cast[a.id]) : []))

export function crowd(gl: GL, lays?: MapDef['lays']) {
  /** `n` of them are in this picture; `lies`: whose frames lie from which copy on. */
  interface Kind { all: ReturnType<typeof copies>; room: number; n: number; lies: Map<number, { at: Float32Array; n: number }>; first: number; last: number }
  const kinds = new Map<Prop, Kind>()
  const make = (prop: Prop, room: number): Kind => ({
    room, n: 0, lies: new Map(), first: Infinity, last: -1, all: copies(gl, [{ prop, n: room, place: new Uint8Array(room).fill(255), at: new Float32Array(room * 15).fill(1) }], false, lays),
  })
  return {
    /** `more`: those that are no actor's (Look.many). */
    follow(w: World, s: State, more: readonly Many[] = []) {
      for (const k of kinds.values()) k.n = 0
      const follows = ({ prop, at, n, same, who }: Many) => {
        let k = kinds.get(prop)
        if (!k || k.room < k.n + n) {
          k?.all.dispose()
          // Somebody else's of the same kind are lost for this one picture.
          kinds.set(prop, k = make(prop, Math.ceil(((k?.n ?? 0) + n) * 1.5)))
        }
        const was = k.lies.get(k.n)
        if (!same || was?.at !== at || was.n !== n) {
          k.all.lay(k.n, at, n)
          // Whoever lay there with some of his is gone.
          for (const [from, { n: many }] of k.lies) if (from < k.n + n && from + many > k.n) k.lies.delete(from)
          k.lies.set(k.n, { at, n })
          k.first = Math.min(k.first, k.n)
          k.last = Math.max(k.last, k.n + n)
        }
        if (who) k.all.names(k.n, who, n)
        k.n += n
      }
      for (const a of w.actors) {
        const me = s.cast[a.id]
        if (me !== undefined) a.copies?.(me).forEach(follows)
      }
      more.forEach(follows)
      for (const k of kinds.values()) if (k.last > 0) {
        k.all.sent(k.last, k.first)
        k.first = Infinity
        k.last = -1
      }
    },
    /** All that is written on them (reading.ts). */
    *says(): Generator<Writing> { for (const { all, n } of kinds.values()) if (n) yield* all.saysNow(n) },
    draw(p: Pass, see: Planes, eye: V3, near: Much, cost: Counted, how: Drawing, bind: (frames: WebGLTexture | null) => void) {
      for (const { all, n } of kinds.values()) if (n) {
        bind(all.frames())
        all.draw(p, see, eye, near, cost, { ...how, most: n })
      }
    },
    /** Whoever of them lies elsewhere than in the picture before (still.ts); and that this one is drawn. */
    went(p: Pass, begin: Begin, see: Planes, eye: V3, px: number, cost: Counted): void { for (const { all, n } of kinds.values()) if (n) all.went(p, begin, see, eye, px, cost, n) },
    remembers(): void { for (const { all } of kinds.values()) all.remembers() },
    dispose() { for (const { all } of kinds.values()) all.dispose() },
  }
}
