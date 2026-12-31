import { memo } from 'react'
import { add, smooth, unit, type V3 } from '../../deadwatch/ending/mesh'
import { Logo } from '../../builds/titles/Logo'
import { pop, progress } from '../../builds/titles/frame'
import type { Loaded } from '../../builds/worldGame'
import { newWheel } from '../../world/ride/state'
import type { Eye, Look, MapDef, State, Style, World } from '../../world/types'
import { launch } from '../timing'

// The finished game, for the five seconds in which nobody says anything: seconds in, a picture out. Whoever has something finer to show changes this file and nothing else: `map` is the world it is of, `style` how it is
// painted, and `director` says for each second of the show who is where, and from where one looks.

export interface Shown { s: State; eye: Eye; look?: Look }
export const REVEALS: { map: () => Promise<MapDef>; style: Style; director: (w: World, create: Loaded['create']) => (t: number, shape: number) => Shown } = {
  map: () => import('../../world/alp/map').then((m) => m.alp),
  style: 'alp',
  director(w, create) {
    const path = w.ways['to-edge']!.points, long = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i]![0], p[2] - path[i]![2])), all = long.reduce((a, b) => a + b, 0)
    /** On the path out to the edge, so many metres before its end. */
    const at = (left: number): { at: V3; yaw: number } => {
      let d = Math.max(0, all - left), i = 0
      while (i < long.length - 1 && d > long[i]!) d -= long[i++]!
      const [a, b] = [path[i]!, path[i + 1]!], u = Math.min(1, d / long[i]!)
      return { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) }
    }
    const s = create(w, { seed: 3, bugs: [], ride: 'wheel', at: { at: at(60).at, yaw: at(60).yaw }, found: [] })
    Object.assign(s, { auto: true, held: 'launch', gear: { head: 'helmet' } })
    /** He rolls at an easy pace, and slows down where one sees everything. */
    const V = 6.4, stops = launch.title + 0.4
    const left = (t: number): number => 5 + (t < stops ? (stops - t) * V : 0)
    return (t, shape) => {
      const l = left(t), here = at(l), { yaw } = here, ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], side: V3 = [ahead[2], 0, -ahead[0]]
      const moves = t < stops
      s.tick = 900 + Math.floor(t * 60)
      s.ride = { ...newWheel({ at: here.at, yaw }), v: moves ? V : 0.3, turn: moves ? -l : -5 + 0.08 * Math.sin(t * 2), lean: 0.05 * Math.sin(t * 1.9) }
      // Out of the cloud, high over the edge; then down to where he is, and round until the sun stands behind him.
      const u = smooth((t - launch.over) / 3.6), k = u * u * (3 - 2 * u)
      const high: V3 = add(add(here.at, ahead, 62), [0, 1, 0], 26), near = add(add(add(here.at, ahead, 7.2), side, -5.4), [0, 1, 0], 1.7)
      const from: V3 = [high[0] + (near[0] - high[0]) * k, high[1] + (near[1] - high[1]) * k, high[2] + (near[2] - high[2]) * k]
      const aimed = add(add(here.at, [0, 1, 0], 2.2 + 7 * (1 - k)), side, 1.2 * k)
      return { s, eye: { at: from, aim: aimed, up: unit([0, 1, 0]), wide: shape < 1.5 ? 1.05 : 0.86 } }
    }
  },
}

const Words = memo(function Words() {
  return <Logo id="st-title" at={9} beta={false} narrow={false}/>
})
/** Its title, once everybody has seen enough. */
export function Title({ t }: { t: number }) {
  if (t < launch.title || t > launch.back + 0.4) return null
  const k = pop(progress(t, launch.title, 0.45)), goes = progress(t, launch.back, 0.3)
  return <svg className="st-title" viewBox="-30 -30 660 480" style={{ transform: `scale(${k})`, opacity: 1 - goes }} role="img" aria-label="Big Cheese"><Words/></svg>
}
