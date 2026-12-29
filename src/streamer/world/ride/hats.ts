import type { State, World } from '../types'
import { say } from './moments'
import { DT, G, clamp } from './tuning'

// The tower on his head. Each hat sways against the one below it: `sway` is how far, ahead and to the right, in metres.

const NEAR = 1.8

export function stepHats(w: World, s: State): void {
  const r = s.ride
  if (!s.fall) for (const h of w.hats) {
    if (Math.abs(h.at[0] - r.at[0]) > NEAR || Math.abs(h.at[2] - r.at[2]) > NEAR || s.found.includes(h.hat)) continue
    if (h.at[1] < r.at[1] - 1 || h.at[1] > r.at[1] + 4.2) continue
    s.found.push(h.hat)
    s.hats.push(h.hat)
    s.sway.push([0, 0])
    s.swayV.push([0, 0])
    say(s, 'hat', 4, h.at, 1, h.hat)
  }
  // What throws them about: the bend he is in, and how he gets going and stops; the higher, the later and the further.
  const wheel = r.kind === 'wheel' ? r : null
  const bend = wheel && !wheel.air ? -Math.tan(clamp(wheel.lean, -0.8, 0.8)) * G * 0.05 : 0
  const nod = wheel ? -wheel.shift * 0 - (s.input.drive * 0.12 - wheel.v * 0.008) : 0
  let [bx, bz] = [nod, bend]
  s.sway.forEach((at, i) => {
    const v = (s.swayV[i] ??= [0, 0])
    const stiff = 70 / (1 + i * 0.35)
    v[0] += ((bx * 0.4 - at[0]) * stiff - v[0] * 4) * DT
    v[1] += ((bz * 0.4 - at[1]) * stiff - v[1] * 4) * DT
    at[0] = clamp(at[0] + v[0] * DT, -0.35, 0.35)
    at[1] = clamp(at[1] + v[1] * DT, -0.35, 0.35)
    ;[bx, bz] = [at[0] * 1.6, at[1] * 1.6]
  })
}
