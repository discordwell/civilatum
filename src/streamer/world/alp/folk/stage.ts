import { box, hex, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { hills } from '../../land/noise'
import type { Actor, MapDef, State } from '../../types'
import { alp } from '../map'
import { mown } from '../flora/sown'
import { ALP } from '../stuff'
import { drawCat } from './shapes/cat'
import { drawChick } from './shapes/chick'
import { layCat } from './cat'
import { chicks } from './chicks'
import { gregsBank, layGreg } from './greg'
import { cock, hen } from './hens'
import { drawGreg } from './shapes/ox'
import { COCK, drawHen, type Dress } from './shapes/hen'

// A piece of pasture of their own for the great ones, to look at them while one makes them: `?game=streamer&only=world&map=alp.folk&style=alp&still=1`. From a script
// `world.state().cast['stage.greg'].pose = { turn: 0.4 }` says what one does, and where: `at`, `yaw`.

type Pose = Record<string, number>
interface Poser { at: [number, number, number]; yaw: number; pose: Pose; gone: boolean }
const poser = (id: string, at: [number, number, number], yaw: number, draw: (s: Sink, f: Frame, p: Pose, st: State, me: object) => unknown): Actor<Poser> => ({
  id: `stage.${id}`, at, wakes: 900, seen: 900, begin: () => ({ at, yaw, pose: {}, gone: false }), step() {},
  draw(me, sink, s) { if (!me.gone) draw(sink, turned(me.at, me.yaw), me.pose, s, me) },
})
const flat = (x: number, z: number): number => 20 + hills(x / 40, z / 40, 5) * 0.7
/** One who does what he does, far from the others. */
const GREG = { at: [-60, flat(-60, -90), -90] as V3, yaw: -0.35 }, bank = gregsBank(GREG)
const land = (x: number, z: number): number => bank.land(x, z, flat(x, z))
export const stage: MapDef = {
  id: 'alp.folk', half: 256, sea: null, land, paint: () => ({ floor: 'grass', tint: [0.42, 0.6, 0.22] }), weather: alp.weather, start: { at: [40, 21, 30], yaw: 2 },
  places: [{
    id: 'stage', file: 'stage', x: 0, z: 0, rx: 0, rz: 0, flora: [mown(0, 0, 250)],
    build(site) {
      layGreg(site, GREG)
      // And a yard with all the others, who do as they like.
      const at = (x: number, z: number): V3 => [x, land(x, z), z]
      site.actor(hen({ id: 'white', at: at(-20, 90), yaw: 1, temper: 'greedy', dress: 'white' }))
      site.actor(hen({ id: 'speckled', at: at(-34, 100), yaw: 2, temper: 'coward', dress: 'speckled' }))
      site.actor(hen({ id: 'brown', at: at(-26, 112), yaw: 4, temper: 'mad', dress: 'brown' }))
      site.actor(chicks({ at: at(-40, 80), home: at(-50, 90) }))
      site.draw((s) => box(s, turned([-62, land(-62, 104) + 4, 104], 0.3), [3, 4, 3], hex(0x8a7c68), ALP.beam), { solid: true, floor: 'wood' })
      site.actor(cock({ at: [-62, land(-62, 104) + 8, 104], yaw: -0.4 }))
      const seat = land(-70, 60) + 7.5
      site.draw((s) => { box(s, turned([-70, seat - 0.2, 60], 0), [13.5, 0.2, 4.4], hex(0x9a8c78), ALP.board); for (const x of [-81, -59]) box(s, turned([x, seat - 4, 60], 0), [0.9, 3.8, 3.6], hex(0x8a7c68), ALP.beam) }, { solid: true, floor: 'wood' })
      layCat(site, { at: [-68, seat, 61.9], yaw: 0 })
      site.spot('yard', -8, 104, 3)
      site.spot('cat', -62, 74, 2.2)
      for (let i = 0; i < 5; i++) site.actor(poser(`chick${i}`, [70 + i * 2.6, land(70 + i * 2.6, 52), 52 + (i % 2)], 0.3 + i, (s, f, p, st) => drawChick(s, f, { ...p, seed: i, now: st.tick / 60 })))
      // The bench, as high and as deep as it is.
      const top = land(20, 60) + 7.5
      site.draw((s) => { for (const z of [-3, 0, 3]) box(s, turned([20, top - 0.2, 60 + z * 0.98], 0), [13.5, 0.2, 1.42], hex(0x9a8c78), ALP.board); for (const x of [9, 31]) box(s, turned([x, top - 4, 60], 0), [0.9, 3.8, 3.6], hex(0x8a7c68), ALP.beam) }, { solid: true, floor: 'wood' })
      site.actor(poser('cat', [22, top, 61.9], 0, (s, f, p, st) => drawCat(s, f, { ...p, now: st.tick / 60 })))
      const dresses: Dress[] = ['white', 'brown', 'speckled']
      dresses.forEach((dress, i) => site.actor(poser(`hen${i}`, [60 + i * 9, land(60 + i * 9, 40), 40], 0.4, (s, f, p, st) => drawHen(s, f, { ...p, dress, seed: i, now: st.tick / 60 }))))
      site.actor(poser('cock', [87, land(87, 40), 40], 0.4, (s, f, p, st) => drawHen(s, f, { ...p, now: st.tick / 60 }, COCK)))
      site.actor(poser('greg', [0, land(0, 0), 0], -0.35, (s, f, p, st) => drawGreg(s, f, { ...p, now: p.now ?? st.tick / 60 })))
    },
  }],
}
