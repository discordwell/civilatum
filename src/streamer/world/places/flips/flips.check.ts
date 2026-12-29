// tsx src/streamer/world/places/flips/flips.check.ts: does the park do what it should? The line with W alone, a minute on the canvas,
// the loop, the pipe, the cannon; in the car and on the cheese.
import { buildNow, MAPS } from '../../index'
import { create, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { CANVAS, F, PINS } from './plan'

const w = buildNow(MAPS.flips)
const go = (ride: 'stunt' | 'wheel', at: string, seed = 1): State => create(w, { seed, ride, at: w.spots[`flips.${at}`] })
const n = (v: number) => v.toFixed(1)
const where = (s: State) => `${n(s.ride.at[0])},${n(s.ride.at[1] - F)},${n(s.ride.at[2])}`

function watch(name: string, s: State, seconds: number, keys: (s: State, t: number) => Input, w2: World = w): State {
  let air = 0, top = 0
  const out: string[] = []
  let heard = 0
  for (let t = 0; t < seconds * 60; t++) {
    step(w2, s, keys(s, t))
    if (s.ride.air > 0 || s.held) top = Math.max(top, s.ride.at[1] - F)
    if (air > 8 && s.ride.air === 0) (out.push(`down at ${where(s)} from ${n(top)}`), (top = 0))
    air = s.ride.air
    for (const m of s.moments) if (m.tick === s.tick && m.weight > 1 && heard < 40) (heard++, out.push(`${(t / 60).toFixed(1)}s ${m.kind}${m.what ? `:${m.what}` : ''} ${m.power.toFixed(2)}`))
  }
  console.log(`\n${name}\n  ${out.join('; ')}\n  ends ${where(s)} v ${n(s.ride.v)}`)
  return s
}

for (const seed of [1, 2, 3]) watch(`line, W alone, seed ${seed}`, go('stunt', 'deck', seed), 12, () => ({ drive: 1 }))
watch('canvas, W to its middle, then nothing', go('stunt', 'deck'), 40, (s) => ({ drive: s.ride.at[0] < CANVAS.x - 20 ? 1 : 0 }))
watch('loop, car', go('stunt', 'loop'), 6, () => ({ drive: 1 }))
watch('loop, car from the deck', create(w, { seed: 1, ride: 'stunt', at: { at: [140, F + 9, -190.5], yaw: 0 } }), 8, () => ({ drive: 1 }))
watch('pipe, car across', create(w, { seed: 1, ride: 'stunt', at: { at: [196, F, -118], yaw: Math.PI / 2 } }), 14, () => ({ drive: 1 }))
watch('rim, car', create(w, { seed: 1, ride: 'stunt', at: { at: [215, F, -140.5], yaw: 0 } }), 8, () => ({ drive: 1 }))
watch('cannon, car', go('stunt', 'cannon'), 8, () => ({ drive: 0.6 }))
watch('line, cheese', go('wheel', 'deck'), 12, () => ({ drive: 1 }))
watch('canvas, cheese', create(w, { seed: 1, ride: 'wheel', at: { at: [195, F + 9, -150], yaw: 0 } }), 30, () => ({}))
watch('pipe, cheese', create(w, { seed: 1, ride: 'wheel', at: { at: [196, F, -118], yaw: Math.PI / 2 } }), 20, () => ({ drive: 1 }))
console.log(PINS.x)
