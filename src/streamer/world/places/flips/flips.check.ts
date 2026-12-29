// tsx src/streamer/world/places/flips/flips.check.ts [part of a name]: does the park do what it should? One line for each toy, in the car and on the cheese.
import { buildNow, MAPS } from '../../index'
import { create, say, step } from '../../ride'
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import type { Input, State } from '../../types'
import type { CanvasState } from './canvas'
import { flipsThen } from './index'
import { BOX, CANVAS, F, LOOP, PINS, PIPE, SEESAW, SEESAWS } from './plan'
import { SPOT } from './sky-car'

const began = performance.now()
const later = buildNow(MAPS.flips)
const then = buildNow({ ...MAPS.flips, places: [flipsThen] })
console.log(`built in ${(performance.now() - began).toFixed(0)} ms, ${later.blocks.reduce((k, b) => k + b.data.length / FLOATS / 3, 0) + later.copies.reduce((k, c) => {
  const s = new Sink()
  c.prop.draw(s)
  return k + (s.n / FLOATS / 3) * c.n
}, 0)} still triangles`)
const only = process.argv[2] ?? ''
const n = (v: number) => v.toFixed(1)
const where = (s: State) => { const [x, y, z] = s.fall?.him.at ?? s.ride.at; return `${n(x)},${n(y - F)},${n(z)}` }

function watch(name: string, at: [number, number, number] | string, yaw: number, ride: 'stunt' | 'wheel', seconds: number, keys: (s: State, t: number) => Input, first?: (s: State) => void): void {
  if (!name.includes(only)) return
  const w = ride === 'stunt' ? then : later
  const s = create(w, { seed: 1, ride, at: typeof at === 'string' ? w.spots[at] : { at: [at[0], F + at[1], at[2]], yaw } })
  let [air, top] = [0, -99]
  const out: string[] = []
  let ms = 0
  for (let t = 0; t < seconds * 60; t++) {
    if (t === 1) first?.(s)
    const from = performance.now()
    step(w, s, keys(s, t))
    ms = Math.max(ms, t > 60 ? performance.now() - from : 0)
    top = Math.max(top, s.ride.at[1] - F)
    if (air > 8 && s.ride.air === 0) (out.push(`down at ${where(s)} from ${n(top)}`), (top = -99))
    air = s.ride.air
    for (const m of s.moments) if (m.tick === s.tick && (m.weight > 1 || m.kind === 'boing') && m.kind !== 'place' && out.length < 60) out.push(`${(t / 60).toFixed(1)}s ${m.kind}${m.what ? `:${m.what}` : ''} ${m.power.toFixed(2)}${m.kind === 'thrown' || m.kind === 'fall' ? ` at ${n(m.at[0])},${n(m.at[1] - F)},${n(m.at[2])}` : ''}`)
  }
  console.log(`\n${name}\n  ${out.join('; ')}\n  ends ${where(s)} v ${n(s.ride.v)} hats ${s.hats.join(' ')}  slowest tick ${ms.toFixed(1)} ms`)
}
const N = Math.PI / 2, W = { drive: 1 }
for (const late of [0, 20, 47, 75, 110]) watch(`line, W after ${late} ticks`, 'flips.deck', 0, 'stunt', 10, (_, t) => ({ drive: t < late ? 0 : 1 }))
watch('canvas, car, then nothing', 'flips.deck', 0, 'stunt', 30, (s) => ({ drive: s.ride.at[0] < CANVAS.x - 20 ? 1 : 0 }))
watch('loop, car', 'flips.loop', 0, 'stunt', 6, () => W)
watch('rim, car', [215, 0, -140.5], 0, 'stunt', 12, () => W)
watch('rim, car, slowly', [244, 0, -140.5], 0, 'stunt', 12, () => W)
watch('cannon, car', 'flips.cannon', 0, 'stunt', 8, () => ({ drive: 0.6 }))
watch('line, cheese', 'flips.deck', 0, 'wheel', 14, () => W)
watch('canvas, cheese, held to the right', [195, 9, -150], 0, 'wheel', 12, () => ({ lean: 1 }))
watch('canvas, cheese', [195, 9, -150], 0, 'wheel', 20, () => ({}))
watch('floor, cheese from 6 m', [170, 0, -161], 0, 'wheel', 6, () => ({}), (s) => { Object.assign(s.ride, { at: [170, F + 6, -161], v: 6, vy: 0, air: 14 }) })
watch('loop, cheese from the deck', [138, 9, LOOP.z0], 0, 'wheel', 12, () => W)
watch('loop, cheese, too slow', 'flips.loop', 0, 'wheel', 12, () => W)
watch('pipe, cheese', [PIPE.x0 + 20, 0, PIPE.z], -N, 'wheel', 30, () => W)
// He crouches along the bottom and lets go in the bend, and always goes the way he is rolling.
watch('pipe, cheese, pumped', [PIPE.x0 + 20, 0, PIPE.z], -N, 'wheel', 40, (s) => {
  const r = s.ride
  const [off, goes] = [Math.abs(r.at[2] - PIPE.z), (r.at[2] - PIPE.z) * r.v * -Math.sin(r.yaw)]
  return { drive: r.v >= 0 ? 1 : -1, jump: off < 5.5 || goes < 0 }
})
watch('seesaws, cheese, fast', [SEESAWS[1].x - 10.5, 0, SEESAW.z], 0, 'wheel', 12, () => W)
watch('seesaws, cheese, slowly', [SEESAWS[1].x - 9, 0, SEESAW.z], 0, 'wheel', 12, (s) => ({ drive: s.ride.v < 2.5 ? 1 : 0 }))
watch('ramp, seesaws, the anvil, W from the gate\'s side', [166, 0, SEESAW.z], 0, 'wheel', 14, () => W)
watch('under the car', [SPOT[0], 1.2, SPOT[1]], 0.6, 'wheel', 12, () => ({}))
watch('seesaw, the anvil', [SEESAWS[0].x + 12, 0, SEESAW.z], Math.PI, 'wheel', 8, () => W)
watch('box, cheese, four bumps', [BOX.x, 0, BOX.z + 8], N, 'wheel', 24, (s) => ({ drive: s.ride.at[2] > BOX.z + 6 || s.input.drive > 0 && s.ride.v > 0 ? 1 : s.ride.v < -1 ? -1 : 1 }))
watch('the secret', [CANVAS.x - 6, 1.2, CANVAS.z], 0, 'wheel', 40, (s) => ({ drive: s.tick < 325 ? 0 : s.ride.at[0] < 199.5 && s.tick < 500 ? 1 : 0 }), (s) => { (s.cast['flips.box'] as { dial: number }).dial = 30; (s.cast['flips.canvas'] as CanvasState).gives = 1.41; say(s, 'x', 0, [0, 0, 0]) })
watch('pins, cheese', [PINS.x - 20, 0, PINS.z], 0, 'wheel', 20, (_, t) => ({ drive: t < 300 ? 1 : -1 }))
