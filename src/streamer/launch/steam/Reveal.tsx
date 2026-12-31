import { memo } from 'react'
import { add, smooth, turned, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { Logo } from '../../builds/titles/Logo'
import { pop, progress } from '../../builds/titles/frame'
import type { Loaded } from '../../builds/worldGame'
import { newWheel } from '../../world/ride/state'
import { heightAt } from '../../world/solid'
import { HOURS, lightAt } from '../../world/alp/hours'
import type { Eye, Look, MapDef, State, Style, World } from '../../world/types'
import { greg } from '../island/ox'
import { launch } from '../timing'

// The finished game, for the five seconds in which nobody says anything: seconds in, a picture out. Whoever has something finer to show changes this file and nothing else: `map` is the world it is of, `style` how it is
// painted, and `director` says for each second of the show who is where, and from where one looks.

export interface Shown { s: State; eye: Eye; look?: Look; more?: (sink: Sink) => void }
const RAD = Math.PI / 180
/** Where the great peak stands (draw/alp/peaks.ts), in degrees from the east over the south. */
const PEAK = 80
const sized = (f: Frame, k: number): Frame => ({ o: f.o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k] })
export const REVEALS: { map: () => Promise<MapDef>; style: Style; /** `life`: the same seconds, but these go on while the show waits for its button. */ director: (w: World, create: Loaded['create']) => (t: number, life: number, shape: number) => Shown } = {
  map: () => import('../../world/alp/map').then((m) => m.alp),
  style: 'alp',
  director(w, create) {
    // The place's own spot for whoever wants to look: whoever builds there keeps it free.
    const H = w.spots['edge.view']!.at, s = create(w, { seed: 3, bugs: [], ride: 'wheel', at: { at: H, yaw: -PEAK * RAD }, found: [] })
    const light = lightAt(HOURS.sunrise)
    Object.assign(s, { auto: true, held: 'launch', gear: { head: 'helmet' }, night: light.night })
    /** So far beside him, away from us, and off the ground that is there. */
    const by = (x: number, z: number, up: number): V3 => [H[0] + x, heightAt(w.land, H[0] + x, H[2] + z) + up, H[2] + z]
    const ox = by(15.5, 8, -0.5)
    // Out of the cloud in the south-west, over the sea of them; over the edge, low over the grass, and up behind him. Which way it looks, in degrees from the east over the south, and how far up.
    const way: readonly [V3, V3, V3, V3] = [[-336, -13, 262], [-236, 52, 306], [-66, 42, 132], by(-4.6, -11.2, 4.4)]
    const arrives = launch.title - 0.15
    return (t, life, shape) => {
      const u = 1 - (1 - smooth((t - launch.over + 0.35) / (arrives - launch.over + 0.35))) ** 1.35, v = 1 - u
      const at = [0, 1, 2].map((i) => way[0][i]! * v ** 3 + 3 * way[1][i]! * u * v * v + 3 * way[2][i]! * u * u * v + way[3][i]! * u ** 3) as unknown as V3
      const round = (60 + (PEAK + 2 - 60) * u * u) * RAD, up = (-1 - 12 * u * v - 6 * u) * RAD
      s.tick = 900 + Math.floor(life * 60)
      // Whoever stands about looks round for us by himself (hero/); whoever rolls looks where he goes: there he has seen something, and has forgotten that he has come to rest.
      s.ride = { ...newWheel({ at: H, yaw: -PEAK * RAD }), v: t > arrives ? 0.2 : 2.4, turn: 2.2 + 0.05 * Math.sin(life * 2.1), lean: 0.02 * Math.sin(life * 1.7) }
      // He has heard somebody come.
      s.act = t > arrives ? { kind: 'look', tick: 900 + Math.floor((arrives + life - t) * 60) } : null
      return {
        s, look: { hour: light },
        eye: { at, aim: add(at, [Math.cos(up) * Math.cos(round), Math.sin(up), Math.cos(up) * Math.sin(round)], 20), up: [0, 1, 0], wide: shape < 1.5 ? 1.05 : 0.86 },
        // He is large here, as an ox is to a mouse, and has seen it all before.
        more: (sink) => void greg(sink, sized(turned(ox, 2.5), 3.2), life * 0.6, null),
      }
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
