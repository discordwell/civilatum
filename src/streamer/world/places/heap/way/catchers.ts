import { add, box, hex, mul, type Sink, turned } from '../../../../deadwatch/ending/mesh'
import { clamp } from '../../../ride/tuning'
import type { State, V3, World } from '../../../types'
import { ACTS, type ActId, type Referee } from './acts'
import { beside, locate, routeOf } from './route'
import type { Off } from './thrown'

// What lies under the outer edge of each act and has him: out of the same layer as the act.

export interface Catcher { d: number; /** Its top, where he lands. */ top: V3 }
/** How deep he sinks into each. */
export const GIVES: Record<ActId, number> = { crooked: 1, planks: 1.2, tyres: 0.9, gusts: 0.9, gutter: 1.2, cloud: 0.8, ramp: 1 }
const EVERY = 11
const OUT = 9, DOWN = 3

const all = new WeakMap<World, Catcher[][]>()
export function catchersOf(w: World, act: number): readonly Catcher[] {
  let has = all.get(w)
  if (!has) {
    const t = routeOf(w)!
    all.set(w, has = ACTS.map(({ from, to }) => {
      const n = Math.max(1, Math.round((to - from) / EVERY))
      return Array.from({ length: n }, (_, i): Catcher => {
        const d = from + 3 + ((i + 0.5) / n) * (to - from)
        return { d, top: beside(t, d, OUT, -DOWN) }
      })
    }))
  }
  return has[act]!
}
const worlds = new WeakMap<State, World>()
export const seenIn = (s: State, w: World): void => void worlds.set(s, w)
export function drawCatchers(sink: Sink, s: State, me: Referee): void {
  const w = worlds.get(s)
  if (!w) return
  const off = me.off as Off | null
  const t = off ? (s.tick - off.tick) / 60 : 0
  ACTS.forEach((_, k) => catchersOf(w, k).forEach((c, i) => {
    const his = off && off.act === k && off.catcher === i
    const sinks = !his ? 0 : [off.hit, off.lands].reduce((sum, at) => {
      const u = t - at
      return sum + (u < 0 ? 0 : u < 0.17 ? Math.sin((u / 0.17) * Math.PI) : -0.35 * Math.exp(-(u - 0.17) * 5) * Math.sin((u - 0.17) * 22))
    }, 0)
    const f = turned(add(c.top, [0, 1, 0], -1.2 - clamp(sinks, -0.5, 1) * 0.5), locate(routeOf(w)!, c.top)!.yaw)
    box(sink, { ...f, y: mul(f.y, 1) }, [2.4, 1.2 - 0.5 * clamp(sinks, -0.5, 1), 1.9], hex(0xef8a3a))
  }))
}
