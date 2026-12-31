import { at, box, metal, white } from '../../cast/paint'
import { duck } from '../../cast'
import { turned, type Sink } from '../../../deadwatch/ending/mesh'
import { INK, write } from '../../signs'
import { CRATE, drawFourth, judges } from '../../isle/home/fourth'
import { lift, type LiftMe, type LiftPose } from '../../isle/lift'
import type { Site, State } from '../../types'
import { F } from '../flips/plan'
import { trackAt } from './line'

// Number 1, once he has been beaten. He has a clipboard, PROTEST, and wants to see the jury about it. His car drives on without him.

export const PROTEST = 'duck-one'
export function protest(site: Site): void {
  const t = trackAt(-3, -11.6)
  site.actor(lift({
    id: PROTEST, at: [t.at[0], t.at[2], t.yaw - Math.PI / 2], to: [CRATE.x, F + CRATE.high, CRATE.z], stays: [CRATE.x, CRATE.z, CRATE.yaw], near: 14, reach: 1.1, tall: 1.7, weight: 1.2, size: 0.82, want: paper, lives: judges,
    draw: (s, p) => (p.does === 'there' ? drawFourth(s, p) : number1(s, p)),
    // Until then he has no reason to stand here.
    step(me: LiftMe, s: State) {
      if (me.does === 'waits' && !s.found.includes('cone')) me.at = [me.at[0], -500, me.at[2]]
      else if (me.at[1] < -400 && me.at[1] > -600) me.at = [me.at[0], -1000, me.at[2]]
    },
  }))
}
/** He has got out of his car: it goes round alone. */
export const outOfHisCar = (s: State): boolean => s.found.includes('cone')

const OUT = {}
function number1(s: Sink, p: LiftPose): void {
  const flap = p.does === 'hops' || p.does === 'flies' || p.high > 0 ? Math.abs(Math.sin(p.now * 26)) : p.wave * (p.does === 'runs' ? 1 : 0.25) * Math.abs(Math.sin(p.now * 7))
  // In bends he leans the wrong way. He knows better.
  const f = turned([0, 0, 0], 0, p.lean * -1.3, 0)
  duck(s, f, { style: 5, look: p.does === 'rides' ? 0.25 * Math.sin(p.now * 0.8) : 0, flap: flap * 0.5, quack: p.wave * Math.max(0, Math.sin(p.now * 5)), nod: -0.12, live: { now: p.now, seed: 1, him: p.him ?? null, me: p.me ?? OUT }, mien: { brow: p.does === 'cross' ? -1 : -0.75 } })
  const g = at(f, [0.5, 0.72, 0.78], -0.35, 0, 0.2)
  board(s, g)
}
function board(s: Sink, g: ReturnType<typeof turned>): void {
  box(s, g, [0.03, 0.42, 0.33], [0.72, 0.47, 0.27])
  box(s, at(g, [0.035, -0.03, 0]), [0.01, 0.35, 0.28], white)
  box(s, at(g, [0.05, 0.38, 0]), [0.03, 0.05, 0.12], metal)
  const o = at(g, [0.05, 0.08, 0])
  write(s, { o: o.o, x: [-o.z[0], -o.z[1], -o.z[2]], y: o.y, z: o.x }, 'PROTEST', { high: 0.1, seed: 2, colour: INK, fat: 0.6 })
}
/** What is in his bubble: a sheet full of it. */
function paper(s: Sink): void {
  box(s, turned([0, 0, 0], 0), [0.36, 0.46, 0.01], white)
  write(s, { ...turned([0, 0.2, 0.02], 0) }, 'PROTEST', { high: 0.13, seed: 2, colour: INK, fat: 0.6 })
  for (let i = 0; i < 4; i++) box(s, turned([-0.03 * (i % 2), -0.02 - i * 0.11, 0.015], 0), [0.24 - 0.04 * (i % 2), 0.012, 0.004], INK)
}
