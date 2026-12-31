import { turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { hills } from '../../land/noise'
import type { Actor, MapDef, State } from '../../types'
import { alp } from '../map'
import { drawGreg } from './greg'
import { COCK, drawHen, type Dress } from './hens'

// A piece of pasture of their own for the great ones, to look at them while one makes them: `?game=streamer&only=world&map=alp.folk&style=alp&still=1`. From a script
// `world.state().cast['stage.greg'].pose = { turn: 0.4 }` says what one does, and where: `at`, `yaw`.

type Pose = Record<string, number>
interface Poser { at: [number, number, number]; yaw: number; pose: Pose; gone: boolean }
const poser = (id: string, at: [number, number, number], yaw: number, draw: (s: Sink, f: Frame, p: Pose, st: State, me: object) => unknown): Actor<Poser> => ({
  id: `stage.${id}`, at, wakes: 900, seen: 900, begin: () => ({ at, yaw, pose: {}, gone: false }), step() {},
  draw(me, sink, s) { if (!me.gone) draw(sink, turned(me.at, me.yaw), me.pose, s, me) },
})
const land = (x: number, z: number): number => 20 + hills(x / 40, z / 40, 5) * 0.7
export const stage: MapDef = {
  id: 'alp.folk', half: 256, sea: null, land, paint: () => ({ floor: 'grass', tint: [0.42, 0.6, 0.22] }), weather: alp.weather, start: { at: [40, 21, 30], yaw: 2 },
  places: [{
    id: 'stage', file: 'stage', x: 0, z: 0, rx: 0, rz: 0,
    build(site) {
      const dresses: Dress[] = ['white', 'brown', 'speckled']
      dresses.forEach((dress, i) => site.actor(poser(`hen${i}`, [60 + i * 9, land(60 + i * 9, 40), 40], 0.4, (s, f, p, st) => drawHen(s, f, { ...p, dress, seed: i, now: st.tick / 60 }))))
      site.actor(poser('cock', [87, land(87, 40), 40], 0.4, (s, f, p, st) => drawHen(s, f, { ...p, now: st.tick / 60 }, COCK)))
      site.actor(poser('greg', [0, land(0, 0), 0], -0.35, (s, f, p, st) => drawGreg(s, f, { ...p, now: p.now ?? st.tick / 60 })))
    },
  }],
}
