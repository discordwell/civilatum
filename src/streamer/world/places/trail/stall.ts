import { turned, type Sink } from '../../../deadwatch/ending/mesh'
import type { MapDef, Shot, State } from '../../types'
import * as T from './things'
import type { OxPose } from './things'

// Everything of Trail West on a table, to look at: ?game=streamer&only=world&map=trailthings

const poses: [string, OxPose][] = [
  ['greg', { daisy: true, scarf: true }], ['looks', { coat: 1, look: 0.9, nod: 0.2, ears: 1, lids: 0.1 }], ['walks', { coat: 2, stride: 1, nod: -0.1 }],
  ['loaf', { coat: 3, sit: 1 }], ['flat', { coat: 4, sit: 1, flat: 1, lids: 0 }], ['ball', { coat: 5, fat: 2 }], ['loaf ball', { coat: 6, sit: 1, fat: 1.8 }],
]
const still = (id: string, x: number, z: number, draw: (s: Sink, t: number, shot: Shot, run: State) => void) =>
  ({ id, at: [x, 0, z] as const, begin: () => 0, step() {}, draw: (_: unknown, s: Sink, run: State, shot: Shot) => draw(s, run.tick / 60, shot, run) })

export const trailthings: MapDef = {
  id: 'trailthings', half: 64, sea: null, land: () => 0, paint: () => ({ floor: 'dirt', tint: [0.96, 0.78, 0.42] }), start: { at: [0, 0, 30], yaw: Math.PI / 2 },
  weather: { top: [0.16, 0.62, 0.86], low: [1, 0.93, 0.74], sun: [-0.62, 0.55, 0.35], glow: [1.08, 1.02, 0.92], shade: [0.62, 0.55, 0.78], haze: [80, 420], clouds: 0.3, rain: 0 },
  places: [{
    id: 'stall', file: 'stall', x: 0, z: 0, rx: 64, rz: 64,
    build(site) {
      poses.forEach(([name, pose], i) => site.actor(still(name, i * 6 - 18, 0, (s, t) => {
        T.ox(s, turned([i * 6 - 18, 0, 0], -0.9), { ...pose, step: t * 9, chew: 0.5 - 0.5 * Math.cos(t * 5 + i) })
        T.ox(s, turned([i * 6 - 18, 0, -8], -0.9), { ...pose, step: t * 9 }, true)
      })))
      site.actor(still('tower', -26, 0, (s, t) => {
        for (let i = 0; i < 7; i++) T.ox(s, turned([-26, i * T.OX.on, 0], -0.7 + Math.sin(i * 2.4) * 0.16), { coat: i, sit: 1, chew: 0.5 - 0.5 * Math.cos(t * 5 + i * 0.7), daisy: !i, scarf: !i })
      }))
      site.actor(still('pegs', 0, 10, (s, t) => T.HATS.forEach((hat, i) => {
        const y = Math.max(0, Math.sin(t * 6 + i)) * 0.4
        T.peg(s, turned([i * 1.7 - 7, y, 10], -1.4), { colour: i, hat, squash: y > 0.02 ? -0.12 : 0.1, suitcase: i % 3 === 0, plaster: i === 1, moustache: i === 7 })
        T.peg(s, turned([i * 1.7 - 7, 0, 7], -1.4), { colour: i, hat }, true)
      })))
      const face = -Math.PI / 2
      site.draw((s) => {
        T.hotel(s, turned([-20, 0, -26], face))
        T.bank(s, turned([-10, 0, -26], face))
        T.undertaker(s, turned([0, 0, -26], face))
        T.saloon(s, turned([10, 0, -26], face))
        T.gate(s, turned([26, 0, -26], face))
        T.shed(s, turned([-16, 0, -46], face), 'HATS')
        T.shed(s, turned([-4, 0, -46], face), 'PIANOS', T.river)
        T.porch(s, turned([-10, 0, -46], face))
        T.trough(s, turned([42, 0, 0], 0), 10)
        T.haystack(s, turned([44, 0, 20], 0))
        T.piano(s, turned([20, 0, 14], face))
        T.bathtub(s, turned([25, 0, 14], face + 0.6))
        T.daisy(s, turned([30, 0, 14], face))
        T.plainDaisy(s, turned([32, 0, 14], face))
        T.theWest(s, turned([36, 0, -10], face))
        T.wagon(s, turned([-40, 0, 6], -0.6), 0.6)
        T.wagon(s, turned([-40, 0, -8], -0.6), 0, true)
        T.footbridge(s, turned([-50, 4, 40], 0), 30)
        T.gangway(s, turned([10, 0.3, 24], 0), 11)
      }, { solid: true, floor: 'wood' })
    },
  }],
}
