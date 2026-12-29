import { box, hex, mul, tube, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, face, ink } from '../../../roll/props/kit'
import { hash } from '../../land/noise'
import { sign, write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { LEGS } from './giantbody'
import { DOCK, HOLES, ROCK } from './plan'

// What somebody has left lying about on the beach, and written on.

const CARD = hex(0xd79a5f), INSIDE = hex(0xa86f42), TAPE = hex(0xf6e3ab), FOAM = hex(0xfdf3df)

/** The box it all came in, open, as big as a car. Foam has run out of it. */
function carton(s: Sink, site: Site): void {
  const [x, z] = [-9.6, -200.5]
  const y = site.land(x, z)
  const f = turned([x, y, z], 0.72)
  const [a, b, h] = [2.7, 1.8, 2.7]
  const p = (u: number, v: number, w: number): V3 => [f.o[0] + f.x[0] * u + f.z[0] * w, y + v, f.o[2] + f.x[2] * u + f.z[2] * w]
  const wall = (q: readonly V3[], n: V3): void => {
    s.quad(q[0]!, q[1]!, q[2]!, q[3]!, n, CARD, STUFF.card)
    s.quad(q[3]!, q[2]!, q[1]!, q[0]!, mul(n, -1), INSIDE, STUFF.card)
  }
  wall([p(a, -0.3, b), p(a, -0.3, -b), p(a, h, -b), p(a, h, b)], f.x)
  wall([p(-a, -0.3, -b), p(-a, -0.3, b), p(-a, h, b), p(-a, h, -b)], mul(f.x, -1))
  wall([p(-a, -0.3, b), p(a, -0.3, b), p(a, h, b), p(-a, h, b)], f.z)
  wall([p(a, -0.3, -b), p(-a, -0.3, -b), p(-a, h, -b), p(a, h, -b)], mul(f.z, -1))
  // Four flaps, each as it likes.
  wall([p(-a, h, b), p(a, h, b), p(a, h - 0.75, b + 1.35), p(-a, h - 0.75, b + 1.35)], [0, 0.8, 0.6])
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
  sign(site, 'beach is done. added flamingos. claude', 'card', 6.4, -199.5, { yaw: -Math.PI / 2 - 0.35, wide: 4, post: 1.2 })
  sign(site, 'fixed the holes. claude', 'card', DOCK.x - DOCK.half + 0.1, HOLES[0]![0] + 2.4, { yaw: -Math.PI / 2 - 0.2, y: DOCK.y, abs: true, wide: 2.4, high: 0.3, post: 0.9 })
  // LIGHTHOUSE, on tape round its leg, where one reads it from the pier.
  const [r, y] = [LEGS + 0.06, ROCK.y + 2.95]
  site.draw((s) => {
    const c: V3 = [ROCK.x, y, ROCK.z + 1]
    tube(s, [-0.42, 0.42].map((h) => ({ o: [c[0], c[1] + h, c[2]] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r, rz: r })), { c: TAPE, stuff: STUFF.paper, segs: 14, caps: false })
    // A strip of it stands off, so that the word fits.
    const g = { o: [c[0], c[1], c[2] + r + 0.05] as V3, x: [1, 0, 0] as V3, y: [0, 1, 0] as V3, z: [0, 0, 1] as V3 }
    block(s, g, [2.25, 0.44, 0.03], TAPE, 0.01, STUFF.paper)
    write(s, { ...g, o: [g.o[0], g.o[1], g.o[2] + 0.05] }, 'LIGHTHOUSE', { high: 0.52, colour: ink, middle: true })
  }, { seen: 500 })
}
