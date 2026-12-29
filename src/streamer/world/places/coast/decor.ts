import { box, hex, mul, sub, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, face, ink } from '../../../roll/props/kit'
import { hash } from '../../land/noise'
import { sign, write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { DOCK, HOLES } from './plan'

// What somebody has left lying about on the beach, and written on.

const CARD = hex(0xd79a5f), INSIDE = hex(0xa86f42), FOAM = hex(0xfdf3df)

/** The box it all came in, open, as big as a car. Foam has run out of it. */
function carton(s: Sink, site: Site): void {
  const [x, z] = [-9.6, -200.5]
  const y = site.land(x, z)
  const f = turned([x, y, z], 0.72)
  const [a, b, h] = [2.7, 1.8, 2.7]
  const p = (u: number, v: number, w: number): V3 => [f.o[0] + f.x[0] * u + f.z[0] * w, y + v, f.o[2] + f.x[2] * u + f.z[2] * w]
  const wall = (q: readonly V3[], n: V3): void => {
    s.quad(q[0]!, q[1]!, q[2]!, q[3]!, n, CARD, STUFF.card)
    // As thick as cardboard: two faces in one place flicker.
    const [a0, b0, c0, d0] = q.map((v) => sub(v, mul(n, 0.07))) as [V3, V3, V3, V3]
    s.quad(d0, c0, b0, a0, mul(n, -1), INSIDE, STUFF.card)
  }
  wall([p(a, -0.3, b), p(a, -0.3, -b), p(a, h, -b), p(a, h, b)], f.x)
  wall([p(-a, -0.3, -b), p(-a, -0.3, b), p(-a, h, b), p(-a, h, -b)], mul(f.x, -1))
  wall([p(-a, -0.3, b), p(a, -0.3, b), p(a, h, b), p(-a, h, b)], f.z)
  wall([p(a, -0.3, -b), p(-a, -0.3, -b), p(-a, h, -b), p(a, h, -b)], mul(f.z, -1))
  // Four flaps, each as it likes.
  wall([p(-a, h, b), p(a, h, b), p(a, h + 0.95, b + 1.05), p(-a, h + 0.95, b + 1.05)], [0, -0.7, 0.7])
  wall([p(a, h, -b), p(-a, h, -b), p(-a, h + 1.1, -b - 0.9), p(a, h + 1.1, -b - 0.9)], [0, 0.6, -0.8])
  wall([p(a, h, b), p(a, h, -b), p(a + 1.3, h - 0.2, -b), p(a + 1.3, h - 0.2, b)], [0.2, 1, 0])
  wall([p(-a, h, -b), p(-a, h, b), p(-a - 0.5, h + 1.2, b), p(-a - 0.5, h + 1.2, -b)], [-0.8, 0.4, 0])
  face(s, p(-a, h * 0.62, b), p(a, h * 0.62, b), p(a, h * 0.62, -b), p(-a, h * 0.62, -b), FOAM, STUFF.paper)
  const out = { o: p(0, 0, b + 0.02), x: f.x, y: [0, 1, 0] as V3, z: f.z }
  write(s, { ...out, o: p(0, 1.68, b + 0.03) }, 'FLAMINGO', { high: 0.72, wide: 4.8, colour: ink, middle: true })
  write(s, { ...out, o: p(0.9, 0.72, b + 0.03) }, '1 PC', { high: 0.62, colour: ink, middle: true })
  // A bar code nobody ever scanned.
  for (let k = 0; k < 13; k++) box(s, { ...out, o: p(-1.95 + k * 0.105, 0.72, b + 0.03) }, [k % 3 ? 0.018 : 0.036, 0.3, 0.008], ink)
  for (let k = 0; k < 46; k++) {
    const [r, a1] = [2.2 + hash(k, 1, 91) * 4.4, hash(k, 2, 91) * 2.6 - 0.5]
    const [px, pz] = [x + Math.cos(a1) * r * 1.1, z + Math.sin(a1) * r]
    const g = turned([px, site.land(px, pz) + 0.07, pz], hash(k, 3, 91) * 6, hash(k, 4, 91) * 2, hash(k, 5, 91) * 2)
    block(s, g, [0.17, 0.09, 0.09], FOAM, 0.05, STUFF.paper)
  }
}

export function decor(site: Site): void {
  site.draw((s) => carton(s, site), { seen: 300 })
  site.draw((s) => {
    const y = site.land(-9.6, -200.5)
    box(s, turned([-9.6, y + 1.2, -200.5], 0.72), [2.7, 1.5, 1.8], CARD)
  }, { solid: 'only', floor: 'card' })
  sign(site, 'beach is done. added flamingos. claude', 'card', -8.5, -213, { yaw: -Math.PI / 2 + 0.4, wide: 4, post: 1.9 })
  sign(site, 'fixed the holes. claude', 'card', DOCK.x - DOCK.half + 0.1, HOLES[0]![0] + 2.4, { yaw: -Math.PI / 2 - 0.2, y: DOCK.y, abs: true, wide: 2.4, high: 0.3, post: 0.9 })
}
