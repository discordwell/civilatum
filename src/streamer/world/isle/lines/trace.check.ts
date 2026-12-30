// tsx .../trace.check.ts <line> <from tick> <to> <every> <hand:seed>... : runs, line by line. PUT=x,y,z,yaw GOT=n: from there, with so many bars of it.
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { Input, State, Wheel } from '../../types'
import { GOALS } from './goals'
import { hand, type Hand } from './hands'
import { lineOf } from './index'

const [id = 'exit', from = '0', to = '600', every = '15', ...runs] = process.argv.slice(2)
const w = buildNow(MAPS.island!), plan = GOALS[id]!
for (const run of runs) {
  const [who, seed] = run.split(':') as [Hand | 'W', string]
  console.log(run)
  const s = create(w, { seed: +seed, ride: 'wheel', at: plan.start })
  for (let i = 0; i < (+seed * 977) % 2400; i++) step(w, s)
  Object.assign(s.ride, { at: plan.start.at, yaw: plan.start.yaw, v: 3 })
  if (process.env.PUT) {
    const [x, y, z, yaw] = process.env.PUT.split(',').map(Number) as [number, number, number, number]
    Object.assign(s.ride, { at: [x, y, z], yaw, v: 0 })
    for (let i = 0; i < 40; i++) step(w, s)
    Object.assign(lineOf(s, id)!, { got: +(process.env.GOT ?? 1), came: s.tick, since: s.tick, on: +(process.env.GOT ?? 1) - 1 })
  }
  const me: (s: State) => Input = who === 'W' ? () => ({ drive: 1 }) : hand(who, +seed, (st) => plan.goal(st, w))
  for (let i = 0; i < +to; i++) {
    const k = me(s)
    step(w, s, k)
    const l = lineOf(s, id), r = s.ride as Wheel
    if (i < +from || i % +every) continue
    const car = id === 'exit' ? s.cast.family as { along: number; v: number; off: number; held: number } : null, train = id === 'trail' ? s.cast['trail.train'] as { d: number; v: number; on: number } : null
    console.log((i / 60).toFixed(1), r.at.map((v) => v.toFixed(1)).join(','), `y${r.yaw.toFixed(1)} v${r.v.toFixed(1)} l${r.lean.toFixed(1)}`, r.air ? 'air' : '', s.rail ? 'RAIL' + s.rail.along.toFixed(0) : '', s.fall ? 'FALL ' + s.fall.kind : '', `on${l?.on} got${l?.got}`, l?.off ? 'off' : l?.won ? 'WON' : '',
      `${k.drive === 1 ? 'w' : k.drive === -1 ? 's' : ''}${k.lean === 1 ? 'd' : k.lean === -1 ? 'a' : ''}${k.jump ? '_' : ''}`, 'to', plan.goal(s, w)?.to.map((v) => v.toFixed(0)).join(','), car ? `car ${car.along.toFixed(0)} v${car.v.toFixed(1)} off${car.off.toFixed(1)}` : '', train ? `train ${train.d?.toFixed(0)} v${train.v?.toFixed(1)} on${train.on}` : '')
  }
}
