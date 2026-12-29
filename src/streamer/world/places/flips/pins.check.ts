import { buildNow, MAPS } from '../../index'
import { create, step } from '../../ride'
import { toFrame } from '../../ride/turns'
const w = buildNow(MAPS.flips)
const s = create(w, { seed: 1, ride: 'stunt', at: w.spots['flips.deck'] })
for (let t = 1; t < 600; t++) {
  step(w, s, { drive: 1 })
  if (t > 395 && t % 12 === 0) console.log(t, s.ride.at.map((v) => v.toFixed(1)).join(' '), s.ride.v.toFixed(1), s.loose.map((l) => `${l.i}:${l.at.map((v, k) => (v - w.loose[l.i].at[k]).toFixed(1)).join(',')} up${toFrame(l.q, l.at).y[1].toFixed(2)} v${Math.hypot(...l.v).toFixed(1)}`).join(' | '))
}
