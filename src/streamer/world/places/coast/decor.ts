import { kraft, staple, strip } from '../../things/packing'
import { add, box, cross, hex, mul, sub, turned, unit, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, face, ink, puff, tri } from '../../../roll/props/kit'
import { hash } from '../../land/noise'
import { sign, write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { DOCK, HOLES } from './plan'

// What somebody has left lying about on the beach, and written on.

const INSIDE = hex(0x996f4c), FOAM = hex(0xfdf3df)

/** The box it all came in, open, as big as a car. Foam has run out of it. */
function carton(s: Sink, site: Site): void {
  const [x, z] = [-9.6, -200.5]
  const y = site.land(x, z)
  const f = turned([x, y, z], 0.72)
  // Carry the bottom of the drawing down into the sloping sand.
  const [a, b, h] = [2.7, 1.8, 2.7]
  const p = (u: number, v: number, w: number): V3 => [f.o[0] + f.x[0] * u + f.z[0] * w, y + v, f.o[2] + f.x[2] * u + f.z[2] * w]
  const wall = (l: V3, r: V3, u: V3, v: V3, flap = false, crushed = false) => {
    const n = unit(cross(sub(r, l), sub(v, l)))
    const back = (a: V3) => add(a, n, -0.07)
    const cut = (a: V3, b: V3) => {
      const out = unit(cross(sub(b, a), n))
      s.quad(a, b, back(b), back(a), out, hex(0xeec893), STUFF.card)
    }
    // Tip one corner back along a diagonal crease. Carry both liners and the cut round it.
    const top = crushed ? add(u, unit(sub(v, u)), 0.64) : u
    s.quad(l, r, top, v, n, kraft, STUFF.card)
    s.quad(back(v), back(top), back(r), back(l), mul(n, -1), INSIDE, STUFF.card)
    if (!flap) return
    cut(top, v)
    cut(v, l)
    if (!crushed) return cut(r, top)
    const side = add(u, unit(sub(r, u)), 0.52)
    const tip = add(add(u, n, -0.26), unit(sub(l, u)), 0.12)
    const fold = unit(cross(sub(tip, side), sub(top, side)))
    for (const [a, b, m] of [[r, side, n], [side, tip, fold]]) {
      tri(s, a, b, top, m, kraft, STUFF.liner)
      tri(s, back(top), back(b), back(a), mul(m, -1), INSIDE, STUFF.liner)
      cut(a, b)
    }
    cut(tip, top)
  }
  wall(p(a, -1.1, b), p(a, -1.1, -b), p(a, h, -b), p(a, h, b))
  wall(p(-a, -1.1, -b), p(-a, -1.1, b), p(-a, h, b), p(-a, h, -b))
  wall(p(-a, -1.1, b), p(a, -1.1, b), p(a, h, b), p(-a, h, b))
  wall(p(a, -1.1, -b), p(-a, -1.1, -b), p(-a, h, -b), p(a, h, -b))
  // Four flaps, each as it likes.
  wall(p(-a, h, b), p(a, h, b), p(a, h + 0.95, b + 1.05), p(-a, h + 0.95, b + 1.05), true, true)
  wall(p(a, h, -b), p(-a, h, -b), p(-a, h + 1.1, -b - 0.9), p(a, h + 1.1, -b - 0.9), true)
  wall(p(a, h, b), p(a, h, -b), p(a + 1.3, h - 0.2, -b), p(a + 1.3, h - 0.2, b), true)
  wall(p(-a, h, -b), p(-a, h, b), p(-a - 0.5, h + 1.2, b), p(-a - 0.5, h + 1.2, -b), true)
  strip(s, { ...f, o: p(a - 0.4, 0.67, b + 0.008) }, 0.816, 0.52, 'left')
  strip(s, { o: p(a + 0.008, 0.67, b - 0.68), x: mul(f.z, -1), y: f.y, z: f.x }, 1.376, 0.52, 'right')
  for (const x of [-2.38, 2.34]) staple(s, { ...f, o: p(x, 2.41, b + 0.005) })
  face(s, p(-a, h * 0.62, b), p(a, h * 0.62, b), p(a, h * 0.62, -b), p(-a, h * 0.62, -b), FOAM, STUFF.paper)
  const out = { o: p(0, 0, b + 0.02), x: f.x, y: [0, 1, 0] as V3, z: f.z }
  write(s, { ...out, o: p(0, 1.68, b + 0.03) }, 'FLAMINGO', { high: 0.72, wide: 4.8, colour: ink, middle: true, stuff: STUFF.marker })
  write(s, { ...out, o: p(0.9, 0.72, b + 0.03) }, '1 PC', { high: 0.62, colour: ink, middle: true, stuff: STUFF.marker })
  // A bar code nobody ever scanned.
  for (let k = 0; k < 13; k++) box(s, { ...out, o: p(-1.95 + k * 0.105, 0.72, b + 0.03) }, [k % 3 ? 0.018 : 0.036, 0.3, 0.008], ink)
  for (let k = 0; k < 46; k++) {
    const [r, a1] = [2.2 + hash(k, 1, 91) * 4.4, hash(k, 2, 91) * 2.6 - 0.5]
    const [px, pz] = [x + Math.cos(a1) * r * 1.1, z + Math.sin(a1) * r]
    const g = turned([px, site.land(px, pz) + 0.07, pz], hash(k, 3, 91) * 6, hash(k, 4, 91) * 2, hash(k, 5, 91) * 2)
    // A peanut of foam: two lumps that have run into one another.
    for (const u of [-1, 1]) puff(s, at(g, [u * 0.085, 0, u * 0.02]), [0.115, 0.09, 0.09], FOAM, 9, STUFF.paper, 5)
  }
}

export function decor(site: Site): void {
  site.draw((s) => carton(s, site), { seen: 300 })
  site.draw((s) => {
    const y = site.land(-9.6, -200.5)
    box(s, turned([-9.6, y + 1.2, -200.5], 0.72), [2.7, 1.5, 1.8], kraft)
  }, { solid: 'only', floor: 'card' })
  sign(site, 'beach is done. added flamingos. claude', 'card', -8.5, -213, { yaw: -Math.PI / 2 + 0.4, wide: 4, post: 1.9 })
  sign(site, 'fixed the holes. claude', 'card', DOCK.x - DOCK.half + 0.1, HOLES[0]![0] + 2.4, { yaw: -Math.PI / 2 - 0.2, y: DOCK.y, abs: true, wide: 2.4, high: 0.3, post: 0.9 })
}
