import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { lineOf } from './index'
import { GOALS } from './goals'
import { hand, type Hand } from './hands'
const [id = 'exit', who = 'average', seed = '1', from = '0', to = '600', every = '15'] = process.argv.slice(2)
const w = buildNow(MAPS.island!), plan = GOALS[id]!
const s = create(w, { seed: +seed, ride: 'wheel', at: plan.start }); s.ride.v = 3
for (let i = 0; i < (+seed * 977) % 2400; i++) step(w, s)
Object.assign(s.ride, { at: plan.start.at, yaw: plan.start.yaw, v: 3 })
const me = who === 'W' ? () => ({ drive: 1 }) : hand(who as Hand, +seed, (st) => plan.goal(st, w))
const t0 = s.tick
for (let i = 0; i < +to; i++) {
  const k = me(s); step(w, s, k)
  const l = lineOf(s, id), r = s.ride as any
  if (i >= +from && i % +every === 0) console.log((i / 60).toFixed(2), r.at.map((v: number) => v.toFixed(1)).join(','), 'yaw', r.yaw.toFixed(2), 'v', r.v.toFixed(1), 'lean', r.lean.toFixed(2), 'air', r.air, s.rail ? 'RAIL ' + s.rail.along.toFixed(1) : '', s.fall ? 'FALL ' + s.fall.kind : '', 'on', l?.on, 'got', l?.got, l?.off ? 'off' : '', 'keys', JSON.stringify(k), 'to', plan.goal(s, w)?.to.map((v) => v.toFixed(0)).join(','), id === 'exit' ? `car ${(s.cast.family as any)?.along.toFixed(0)} v ${(s.cast.family as any)?.v.toFixed(1)} off ${(s.cast.family as any)?.off.toFixed(1)}` : '')
}
