// Whoever is shot in the pool of the baths. He goes under with a splash; for a moment there are only bubbles; then his legs come
// up, toes pointed, open, close, and go down again very slowly. He had been practising.
import { WATER } from '../baths'
import { GHOULS, SINK_SEC, drowns, type Ghoul } from '../bodies'
import type { Frame } from '../look'
import { X, Y, Z, PI, add, cos, mix, mul, sat, sides, sin, smooth, v, Batch, type Parts, type V } from './kit'
import { clothesOf } from './dead'
import { foam, ring, splash } from './water'

/** Seconds after the shot: his legs come up, have come up, begin to go, and are gone. */
const UP = [0.95, 1.3, 3.3, 4.4] as const

/** True once he is nothing but legs, and they are drawn here. */
export function drowned(b: Parts, g: Ghoul, f: Frame): boolean {
  if (!drowns(g)) return false
  const s = f.now - g.diedAt!
  const at = v(g.x, WATER, g.z)
  splash(b, at, s, 1)
  if (s < SINK_SEC) return false
  splash(b, at, s - UP[0], .6)
  bubbles(b, at, s)
  const r = smooth(sat((s - UP[0]) / (UP[1] - UP[0]))) * (1 - smooth(sat((s - UP[2]) / (UP[3] - UP[2]))))
  if (r <= 0) return true
  const size = GHOULS[g.kind].tall / 1.78
  const { skin, suit } = clothesOf(g)
  const turn = g.yaw + .8 * (s - UP[0])
  const side = v(cos(turn), 0, sin(turn))
  const fwd = v(side.z, 0, -side.x)
  const beat = sat((s - UP[1]) / (UP[2] - UP[1]))
  const open = .5 - .5 * cos(2 * PI * beat)
  const hips = v(g.x, WATER + (mix(-1.15, -.08, r)) * size, g.z)
  const from = (o: V, out: number, up: number, ahead = 0) => add(add(add(o, side, out * size), Y, up * size), fwd, ahead * size)
  Batch.light = 1.08
  b.taper.limb(from(hips, 0, -.1), from(hips, 0, .07), .4 * size, .3 * size, side, suit)
  for (const w of sides) {
    const hip = from(hips, .09 * w, .02)
    const knee = from(hip, w * (.02 + .2 * open), .42 - .04 * open, .02)
    const ankle = from(knee, w * (.01 + .2 * open), .39 - .05 * open)
    const toe = from(ankle, w * (.005 + .08 * open), .2, .03)
    b.taper.limb(hip, knee, .185 * size, .185 * size, fwd, skin, 6)
    b.oval.limb(from(knee, 0, -.08), from(knee, 0, .08), .14 * size, .15 * size, fwd, skin, 6)
    b.taper.limb(knee, ankle, .145 * size, .15 * size, fwd, skin, 6)
    b.taper.limb(from(ankle, 0, -.03), toe, .11 * size, .09 * size, fwd, skin, 6)
  }
  Batch.light = 1
  ring(b, at, .75 + .06 * sin(f.now * 5), .3 * r)
  return true
}

function bubbles(b: Parts, at: V, s: number) {
  if (s > UP[0] + .1 && s < UP[3]) return
  for (let i = 0; i < 7; i++) {
    const t = (s * 2.1 + i * .143) % 1
    if (s > UP[3] + 1.2 || t > .8) continue
    const d = .05 + .07 * t * (.5 + ((i * .37) % 1))
    b.oval.push(mul(X, d), mul(Y, d), mul(Z, d), v(at.x + .16 * sin(i * 2.4), WATER + .02 + .02 * t, at.z + .16 * cos(i * 2.4)), foam)
  }
}
