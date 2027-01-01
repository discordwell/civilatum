import { add, smooth, turned, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { progress } from '../../builds/titles/frame'
import type { Loaded } from '../../builds/worldGame'
import { newWheel } from '../../world/ride/state'
import { heightAt } from '../../world/solid'
import { drawGreg } from '../../world/alp/folk/shapes/ox'
import { HOURS, lightAt } from '../../world/alp/hours'
import type { Eye, Look, MapDef, State, Style, World } from '../../world/types'
import { launch } from '../timing'

// The finished game, for the five seconds in which nobody says anything: seconds in, a picture out. Whoever has something finer to show changes this file and nothing else: `map` is the world it is of, `style` how it is
// painted, and `director` says for each second of the show who is where, and from where one looks.

export interface Shown { s: State; eye: Eye; look?: Look; more?: (sink: Sink) => void }
const RAD = Math.PI / 180
/** Where the great peak stands (draw/alp/peaks.ts), in degrees from the east over the south. */
const PEAK = 80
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
    // Greg, as he is here (alp/folk/): on the island he was of felt. His head lies lower than his rump, for so does the ground.
    const ox = turned(by(46, 13.5, -2.4), Math.PI, 0, -0.12)
    // Out of the cloud in the south-west, over the sea of them; over the edge, low over the grass, and up behind him. Which way it looks, in degrees from the east over the south, and how far up.
    const way: readonly [V3, V3, V3, V3] = [[-336, -13, 262], [-236, 52, 306], [-66, 42, 132], by(-3.6, -9.8, 3.7)]
    const arrives = launch.title - 0.15
    return (t, life, shape) => {
      const u = 1 - (1 - smooth((t - launch.over + 0.35) / (arrives - launch.over + 0.35))) ** 1.35, v = 1 - u
      const at = [0, 1, 2].map((i) => way[0][i]! * v ** 3 + 3 * way[1][i]! * u * v * v + 3 * way[2][i]! * u * u * v + way[3][i]! * u ** 3) as unknown as V3
      const round = (60 + (PEAK - 7 - 60) * u * u) * RAD, up = (-1 - 12 * u * v - 6 * u) * RAD
      s.tick = 900 + Math.floor(life * 60)
      // Whoever stands about looks round for us by himself (hero/); whoever rolls looks where he goes: there he has seen something, and has forgotten that he has come to rest.
      s.ride = { ...newWheel({ at: H, yaw: -PEAK * RAD }), v: t > arrives ? 0.2 : 2.4, turn: 2.2 + 0.05 * Math.sin(life * 2.1), lean: 0.02 * Math.sin(life * 1.7) }
      // He has heard somebody come.
      s.act = t > arrives ? { kind: 'look', tick: 900 + Math.floor((arrives + life - t) * 60) } : null
      return {
        s, look: { hour: light },
        eye: { at, aim: add(at, [Math.cos(up) * Math.cos(round), Math.sin(up), Math.cos(up) * Math.sin(round)], 20), up: [0, 1, 0], wide: shape < 1.5 ? 1.05 : 0.86 },
        // He is large here, as an ox is to a mouse, and has seen it all before.
        more: (sink) => void drawGreg(sink, ox, { now: life, turn: -0.2 - 0.34 * smooth((t - arrives) / 1.6), nod: -0.55 + 0.05 * Math.sin(life * 0.7), chew: t > arrives ? 0 : 0.5 + 0.5 * Math.sin(life * 5), lids: 0.4, earR: 0.5 * smooth((t - arrives) / 0.4) }),
      }
    }
  },
}

/** Its title, as it has it itself (games/alp/Over.tsx), once everybody has seen enough: nothing on it any more that one could peel off. */
export function Title({ t }: { t: number }) {
  if (t < launch.title || t > launch.back + 0.4) return null
  const k = progress(t, launch.title, 0.7), goes = progress(t, launch.back, 0.3)
  return <p className="st-title" style={{ letterSpacing: `${0.2 + 0.05 * smooth(k)}em`, opacity: smooth(k) - goes }}>BIG CHEESE</p>
}
