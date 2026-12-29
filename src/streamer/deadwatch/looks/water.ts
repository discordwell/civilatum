// What the pool of the baths does when something goes into it: whoever is shot there, a pellet that meets nobody, two legs.
import { WATER } from '../baths'
import { X, Y, Z, PI, cos, max, mul, rgb, sin, v, type Parts, type V } from './kit'

export const foam = rgb(0xe9fbf4)

/** A pale patch on it, `w` wide. */
export const ring = (b: Parts, at: V, w: number, k: number) => b.soft.push(mul(X, w * 1.5), mul(Z, w * 1.5), Y, v(at.x, WATER + .016, at.z), [.75 * k, .95 * k, .9 * k])

/** `n` drops thrown up `s` seconds ago, so fast and so far out, each as long as its way in `trail` seconds. */
function drops(b: Parts, at: V, s: number, n: number, k: number, up: number, out: number, trail = .022) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + at.x * 7
    const far = out * (.5 + .9 * ((i * .37) % 1))
    const lift = up * (.55 + .45 * ((i * .61) % 1))
    const p = (t: number) => v(at.x + cos(a) * far * t, WATER + lift * t - 4.9 * t * t, at.z + sin(a) * far * t)
    const here = p(s)
    if (here.y < WATER) continue
    const fat = k * (.022 + .03 * ((i * .53) % 1))
    b.oval.limb(p(max(0, s - trail)), here, fat, fat, X, foam)
  }
}

/** Somebody goes in: a ring, and drops. */
export function splash(b: Parts, at: V, s: number, k: number) {
  if (s < 0 || s > .75) return
  ring(b, at, k * (.6 + 3 * s), 1.1 * k * (1 - s / .75) ** 1.5)
  drops(b, at, s, 26, k, k * 4.7, k)
}

const SPOUT_SEC = .34
/** A pellet goes in: a thin spout with a wide foot that throws off drops and falls back into itself, and a ring that runs away from it. */
export function spout(b: Parts, at: V, s: number) {
  if (s > .8) return
  ring(b, at, .2 + .8 * s, .8 * (1 - s / .8))
  drops(b, at, s, 10, 1.05, 3.4, .6, .05)
  const u = s / SPOUT_SEC
  if (u >= 1) return
  const own = (at.x * 13.7 + at.z * 7.3) % 1
  const h = (.3 + .28 * own) * sin(PI * u ** .6)
  const p = (y: number) => v(at.x + (own - .5) * .3 * h * y, WATER + h * y, at.z)
  const fat = 1 - .55 * u
  // Pointed at the top, and the widest part of each is under water.
  b.oval.limb(p(-1), p(1.1), .075 * fat, .075 * fat, X, foam)
  b.oval.limb(p(-.8), p(.42), .16 * fat, .16 * fat, X, foam)
}
