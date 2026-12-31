// Very many of one thing that move by themselves (Actor.copies): boats, mice where the flamingos were. New frames in every picture.
import type { Herd, Many, Prop, State, V3, World } from '../types'
import type { Planes } from './eye'
import type { GL, Pass } from './gpu'
import type { Writing } from './reading'
import { copies, type Counted, type Much } from './still'

/** Everybody who comes in a herd (Actor.herds): the troupe draws them (troupe.ts). */
export const herdsOf = (w: World, s: State): readonly Herd[] => w.actors.flatMap((a) => (a.herds && s.cast[a.id] !== undefined ? a.herds(s.cast[a.id]) : []))

export function crowd(gl: GL) {
  const kinds = new Map<Prop, { all: ReturnType<typeof copies>; room: number; n: number }>()
  const make = (prop: Prop, room: number) => ({
    room, n: 0, all: copies(gl, [{ prop, n: room, place: new Uint8Array(room).fill(255), at: new Float32Array(room * 15).fill(1) }]),
  })
  return {
    /** `more`: those that are no actor's (Look.many). */
    follow(w: World, s: State, more: readonly Many[] = []) {
      for (const k of kinds.values()) k.n = 0
      const follows = ({ prop, at, n }: Many) => {
        let k = kinds.get(prop)
        if (!k || k.room < k.n + n) {
          k?.all.dispose()
          // Somebody else's of the same kind are lost for this one picture.
          kinds.set(prop, k = make(prop, Math.ceil(((k?.n ?? 0) + n) * 1.5)))
        }
        k.all.lay(k.n, at, n)
        k.n += n
      }
      for (const a of w.actors) {
        const me = s.cast[a.id]
        if (me !== undefined) a.copies?.(me).forEach(follows)
      }
      more.forEach(follows)
      for (const k of kinds.values()) if (k.n) k.all.sent(k.n)
    },
    /** All that is written on them (reading.ts). */
    *says(): Generator<Writing> { for (const { all, n } of kinds.values()) if (n) yield* all.saysNow(n) },
    draw(p: Pass, see: Planes, eye: V3, near: Much, cost: Counted, bind: (frames: WebGLTexture | null) => void) {
      for (const { all, n } of kinds.values()) if (n) {
        bind(all.frames())
        all.draw(p, see, eye, near, cost, n)
      }
    },
    dispose() { for (const { all } of kinds.values()) all.dispose() },
  }
}
