// Very many of one thing that move by themselves (Actor.copies): a beach full of flamingos. New frames in every picture.
import type { Many, Prop, State, V3, World } from '../types'
import type { Planes } from './eye'
import type { GL, Pass } from './gpu'
import { copies, type Counted } from './still'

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
        for (let i = 0; i < n; i++) k.all.move(k.n + i, at.subarray(i * 12, i * 12 + 12))
        k.n += n
      }
      for (const a of w.actors) {
        const me = s.cast[a.id]
        if (me !== undefined) a.copies?.(me).forEach(follows)
      }
      more.forEach(follows)
      for (const k of kinds.values()) if (k.n) k.all.sent()
    },
    draw(p: Pass, see: Planes, eye: V3, near: number, cost: Counted, bind: (frames: WebGLTexture | null) => void) {
      for (const { all, n } of kinds.values()) if (n) {
        bind(all.frames())
        all.draw(p, see, eye, near, cost, n)
      }
    },
    dispose() { for (const { all } of kinds.values()) all.dispose() },
  }
}
