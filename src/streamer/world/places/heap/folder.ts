import { manila as inside, straw as yellow } from '../../things/packing'
import { add, box, cross, hex, mul, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { STUFF, type Frame, type RGB, type Road, type Site, type V3 } from '../../types'

// The yellow file that stands at the mountain's foot in the south, two punched holes for eyes and a label for a mouth. The slide
// comes out of its one eye. Whoever comes in from behind can look out of the other, where somebody left his tea.

const edge = hex(0x978859), white = hex(0xf4f1e6)

/** Its front, from the lower left corner: 42 m to the right and 28 up, leaning back by 30 degrees. */
const WIDE = 42, TALL = 27.8, THICK = 0.45
const LEAN = 30.3 * (Math.PI / 180)
const front: Frame = { o: [-24, 8, 86], x: [1, 0, 0], y: [0, Math.cos(LEAN), -Math.sin(LEAN)], z: [0, Math.sin(LEAN), Math.cos(LEAN)] }
/** Its holes, on it. */
const HOLES = [[9, 16.75], [32, 16.75]] as const
const R = 5.5
const on = (u: number, v: number, w = 0): V3 => add(add(add(front.o, front.x, u), front.y, v), front.z, w)

/** Behind the left hole: a floor of paper, level with its lower edge, and the way to it from the foot. */
const SILL = 16.9
export const tea: Road = { id: 'heap.tea', wide: 4.4, steep: 14, dish: 0, paint: { floor: 'paper', tint: [0.95, 0.93, 0.86] },
  points: [[-71, 60], [-62, 9.4, 59], [-49, 12.6, 64], [-37, 15.6, 69.5], [-28, SILL, 74], [-22, SILL, 76]] }

export function folder(site: Site): void {
  // Whoever rolls against it goes along it, and there the way up begins.
  site.way({ id: 'along', points: [[-20, 7, 93], [-6, 7, 91.8], [4, 7, 90.6], [12, 7.2, 88.6], [20, 8, 85.4], [30, 9.6, 78.5]], pull: 9 })
  site.draw((s) => {
    cover(s)
    // The back of it lies on the mountain; its side is folded like a fan.
    const spine = (x: number): V3 => [x, 8.1, 86]
    const at = (a: number, x: number, l = TALL): V3 => [x, 8.1 + Math.sin(a) * l, 86 - Math.cos(a) * l]
    const [low, high] = [34 * (Math.PI / 180), Math.PI / 2 - LEAN]
    // The paper that comes down here has torn off all of it that stood in its way.
    const long = [11, 12.5, 13.4, 14.2, 13.2, 14.6, 13.8, 15.5, 21, TALL]
    const n = long.length - 1
    for (let i = 0; i < n; i++) {
      const [a, b] = [low + ((high - low) * i) / n, low + ((high - low) * (i + 1)) / n]
      const [p, q] = [at(a, i % 2 ? 15.9 : 18.2, long[i]), at(b, i % 2 ? 18.2 : 15.9, long[i + 1])]
      const o = spine(17.4)
      const out = unit(cross(sub(q, o), sub(p, o)))
      const n1 = out[0] > 0 ? out : mul(out, -1)
      for (const [way, c] of [[n1, i % 2 ? yellow : inside], [mul(n1, -1), inside]] as const) {
        s.room(3)
        for (const v of [o, p, q]) s.corner(v[0] + way[0] * 0.03,
          v[1] + way[1] * 0.03, v[2] + way[2] * 0.03, way[0], way[1], way[2], c, STUFF.paper)
      }
    }
  }, { solid: true, floor: 'card', seen: 900 })
  // Sheets that look out over its edge.
  site.draw((s) => {
    for (const [u, tilt, high, back] of [[8, 0.09, 3.4, 1], [21, -0.05, 2.3, 1.7], [30, 0.12, 4.1, 2.5]] as const) {
      const c = on(u, TALL - 3.2 + high, -back)
      const [x, y]: V3[] = [add(mul(front.x, Math.cos(tilt)), front.y, Math.sin(tilt)), add(mul(front.y, Math.cos(tilt)), front.x, -Math.sin(tilt))]
      const f: Frame = { o: c, x, y, z: front.z }
      box(s, f, [6.5, 3.2, 0.06], white, STUFF.paper)
      for (let i = 0; i < 4; i++) box(s, { ...f, o: add(add(c, y, 2.4 - i * 1.1), front.z, 0.08) },
        [5.2 - (i % 3) * 0.9, 0.16, 0.02], hex(0x9ab0c9), STUFF.paper)
    }
  }, { seen: 700 })
  site.draw((s) => {
    const label: Frame = { ...front, o: on(20.6, 5, 0.32) }
    box(s, label, [8.6, 2.7, 0.1], edge, STUFF.folder)
    box(s, { ...label, o: add(label.o, front.z, 0.08) }, [8.3, 2.4, 0.1], white, STUFF.paper)
    write(s, { ...label, o: add(label.o, front.z, 0.2) }, 'misc', { high: 3, seed: 5, fat: 0.62 })
  }, { seen: 900 })
  // What is in it: paper, up to its two eyes and back to the mountain, so that nobody drops into the crack between the two.
  site.draw((s) => {
    for (const [x0, x1, top, z0] of [[-27, -19, SILL, 73.6], [-19, -2, SILL, 69.6], [-2, 4, SILL + 0.24, 68.4], [4, 15.7, SILL + 0.48, 67.6]] as const) {
      const [x, half] = [(x0 + x1) / 2, (x1 - x0) / 2]
      // The stack, and the two sheets on it that lie a little askew.
      box(s, turned([x, (top + 7.2) / 2, (z0 + 80.3) / 2], 0),
        [half, (top - 8) / 2, (80.3 - z0) / 2], hex(0xd9d6ea), STUFF.paper)
      box(s, turned([x, top - 0.2, (z0 + 80.6) / 2], 0), [half, 0.2, (80.6 - z0) / 2], white, STUFF.paper)
      box(s, turned([x, top - 0.62, (z0 + 80.4) / 2], 0.012), [half + 0.1, 0.16, (80.3 - z0) / 2], white, STUFF.paper)
    }
  }, { solid: true, floor: 'paper', seen: 300 })
}

/** The front with its two holes: round each of them a square of pieces, and strips between. */
function cover(s: Sink): void {
  const S = 7.6
  const quad = (a: V3, b: V3, c: V3, d: V3, n: V3, tint: RGB): void => s.quad(a, b, c, d, n, tint, STUFF.folder)
  for (const [w, n, tint] of [[THICK / 2, front.z, yellow], [-THICK / 2, mul(front.z, -1), inside]] as const) {
    const sheet = (u0: number, v0: number, u1: number, v1: number): void => {
      // In pieces of a few metres, so that nobody meets a triangle of 40.
      const [nu, nv] = [Math.max(1, Math.round((u1 - u0) / 10)), Math.max(1, Math.round((v1 - v0) / 10))]
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const [a, b] = [u0 + ((u1 - u0) * i) / nu, u0 + ((u1 - u0) * (i + 1)) / nu]
        const [c, d] = [v0 + ((v1 - v0) * j) / nv, v0 + ((v1 - v0) * (j + 1)) / nv]
        quad(on(a, c, w), on(b, c, w), on(b, d, w), on(a, d, w), n, tint)
      }
    }
    const [[a, v], [b]] = HOLES
    sheet(0, 0, WIDE, v - S)
    sheet(0, v + S, WIDE, TALL)
    sheet(0, v - S, a - S, v + S)
    sheet(a + S, v - S, b - S, v + S)
    sheet(b + S, v - S, WIDE, v + S)
    // The tab on its upper edge.
    sheet(4, TALL, 17, TALL + 3)
    for (const [u, v] of HOLES) ring(u, v, w, n, tint, S)
  }
  const m = 36
  for (const [u, v] of HOLES) for (let i = 0; i < m; i++) {
    const [a, b] = [(i / m) * 2 * Math.PI, ((i + 1) / m) * 2 * Math.PI]
    const p = (t: number, r: number, w: number): V3 => on(u + Math.cos(t) * r, v + Math.sin(t) * r, w)
    const back = add(mul(front.x, -Math.cos((a + b) / 2)), front.y, -Math.sin((a + b) / 2))
    quad(p(a, R, -THICK / 2), p(b, R, -THICK / 2), p(b, R, THICK / 2), p(a, R, THICK / 2), back, edge)
    // A white ring stuck round it, as on a page that has torn out once.
    quad(p(a, R, THICK / 2 + 0.05), p(b, R, THICK / 2 + 0.05), p(b, R + 1.35, THICK / 2 + 0.05), p(a, R + 1.35, THICK / 2 + 0.05), front.z, white)
  }
  for (const [u0, v0, u1, v1, n] of [[0, TALL, 4, TALL, front.y], [17, TALL, WIDE, TALL, front.y], [4, TALL + 3, 17, TALL + 3, front.y], [0, 0, 0, TALL, [-1, 0, 0]],
    [WIDE, 0, WIDE, TALL, [1, 0, 0]], [4, TALL, 4, TALL + 3, [-1, 0, 0]], [17, TALL, 17, TALL + 3, [1, 0, 0]]] as const)
    quad(on(u0, v0, -THICK / 2), on(u1, v1, -THICK / 2), on(u1, v1, THICK / 2), on(u0, v0, THICK / 2), n, edge)

  function ring(u: number, v: number, w: number, n: V3, tint: RGB, half: number): void {
    const q = 32
    const out = (t: number): V3 => {
      const k = half / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)))
      return on(u + Math.cos(t) * k, v + Math.sin(t) * k, w)
    }
    for (let i = 0; i < q; i++) {
      const [a, b] = [(i / q) * 2 * Math.PI, ((i + 1) / q) * 2 * Math.PI]
      const p = (t: number): V3 => on(u + Math.cos(t) * R, v + Math.sin(t) * R, w)
      quad(p(a), p(b), out(b), out(a), n, tint)
    }
  }
}
