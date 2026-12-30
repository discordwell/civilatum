import { manila as inside, straw as yellow } from '../../things/packing'
import { add, atIn, box, cross, hex, mul, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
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
  site.draw(used, { seen: 420 })
  site.draw(stuffed, { seen: 700 })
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

const coffee = hex(0xa97a45), stamped = hex(0xb8323a), masking = hex(0xd9c793), crease = hex(0xb08d3d), pinkish = hex(0xe58ea6), duckish = hex(0xf2c230), cream = hex(0xefe8d4), dark = hex(0x2f2a45)
/** Years on somebody's desk. It has got a stamp on its forehead, a mug has stood on its cheek, and its nose is a note. */
function used(s: Sink): void {
  /** A flat piece on the cover: its corners, so far out from it. */
  const piece = (pts: readonly (readonly [u: number, v: number])[], w: number, c: RGB, stuff: number): void => {
    s.room((pts.length - 2) * 3)
    for (let i = 2; i < pts.length; i++) for (const q of [pts[0]!, pts[i - 1]!, pts[i]!]) { const p = on(q[0], q[1], w); s.corner(p[0], p[1], p[2], front.z[0], front.z[1], front.z[2], c, stuff) }
  }
  const strip = (u: number, v: number, a: number, long: number, wide: number, w: number, c: RGB, stuff: number): void => {
    const [x, y] = [Math.cos(a), Math.sin(a)], q = (i: number, j: number): readonly [number, number] => [u + x * long * i - y * wide * j, v + y * long * i + x * wide * j]
    piece([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], w, c, stuff)
  }
  const disc = (u: number, v: number, r: number, w: number, c: RGB, n = 24): void => piece(Array.from({ length: n }, (_, i) => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)] as const), w, c, STUFF.gloss)
  // Where it was bent, and where the bend was bent back.
  for (const [u, v, a, l] of [[3, 25, -0.9, 4.2], [39.5, 2.6, 0.8, 3.4], [21, 27, 1.5, 1.8], [17.4, 21.4, 0.25, 2.8], [40, 14, 1.35, 5], [1.6, 9, 1.75, 5]] as const) {
    strip(u, v, a, l, 0.09, THICK / 2 + 0.03, crease, STUFF.folder)
    strip(u + 0.1, v + 0.16, a + 0.05, l * 0.8, 0.05, THICK / 2 + 0.03, inside, STUFF.folder)
  }
  // The mug, twice: once it was too full.
  for (const [u, v, r, wide, from, to] of [[36.9, 5.6, 3.1, 0.17, 0.05, 0.95], [35.5, 4.4, 3.05, 0.07, 0.42, 1.16]] as const) for (let i = 0; i < 64; i++) {
    // Thicker where it stood longest, and it runs out at both ends.
    const at = (k: number, side: number): readonly [number, number] => { const t = k / 64, a = (from + (to - from) * t) * 2 * Math.PI, k2 = r + side * wide * (0.55 + 0.5 * Math.sin(a * 2 + 1)) * Math.min(1, 9 * t, 9 * (1 - t)) + 0.05 * Math.sin(a * 5); return [u + k2 * Math.cos(a), v + k2 * Math.sin(a)] }
    piece([at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)], THICK / 2 + 0.04, coffee, STUFF.folder)
  }
  disc(31.6, 2, 0.32, THICK / 2 + 0.04, coffee, 12)
  for (const [u, v, a, l] of [[1.6, 26.4, 0.78, 2.7], [40.6, 26.2, -0.7, 2.5], [40.9, 1.5, 0.8, 2.2], [24.6, 26.2, 0.06, 2.6]] as const) strip(u, v, a, l, 0.62, THICK / 2 + 0.05, masking, STUFF.tape)
  // The stamp, a little askew, and not everywhere on the paper.
  const a = -0.07, [c, n] = [Math.cos(a), Math.sin(a)], x = add(mul(front.x, c), front.y, n), y = add(mul(front.y, c), front.x, -n)
  const o = on(20.6, 24.6, THICK / 2 + 0.06)
  write(s, { o, x, y, z: front.z }, 'DELETED', { high: 1.75, wide: 9.6, seed: 9, fat: 0.95, wobble: 0.2, colour: stamped, stuff: STUFF.folder })
  for (const [u, v, w, h] of [[0, 1.5, 5.9, 0.14], [0, -1.5, 5.9, 0.14], [-5.8, 0, 0.14, 1.6], [5.8, 0, 0.14, 1.6]] as const) box(s, { o: add(add(o, x, u), y, v), x, y, z: front.z }, [w, h, 0.02], stamped, STUFF.folder)
  // Between its eyes: somebody meant to look at it once more.
  const nose: Frame = { ...front, o: on(20.4, 15.2, THICK / 2 + 0.09), x: add(mul(front.x, 0.995), front.y, 0.1), y: add(mul(front.y, 0.995), front.x, -0.1) }
  for (let i = 0; i < 4; i++) {
    const p = (u: number, k: number): V3 => atIn(nose, [u * 2.2, 2.2 - k * 1.1, 0.05 + 0.09 * Math.max(0, k - 1.4) ** 2])
    s.quad(p(-1, i + 1), p(1, i + 1), p(1, i), p(-1, i), front.z, mul(pinkish, 1 - i * 0.02), STUFF.paper)
  }
  write(s, { ...nose, o: atIn(nose, [0, 0.35, 0.09]) }, 'look at later', { high: 0.72, wide: 3.7, lines: 3, seed: 4, colour: dark, stuff: STUFF.paper })
  // Stickers out of a packet of something.
  disc(3.9, 4.4, 2.5, THICK / 2 + 0.05, cream)
  disc(3.9, 4.4, 2.25, THICK / 2 + 0.07, hex(0x3b8fc4))
  disc(3.6, 3.9, 1.15, THICK / 2 + 0.09, duckish)
  disc(4.4, 5.1, 0.78, THICK / 2 + 0.1, duckish)
  piece([[5, 5.3], [6, 4.95], [5, 4.7]], THICK / 2 + 0.11, hex(0xe07a28), STUFF.gloss)
  disc(4.6, 5.3, 0.13, THICK / 2 + 0.12, dark, 8)
  piece([[10.6, 1], [14, 1.35], [12.05, 5]], THICK / 2 + 0.05, cream, STUFF.gloss)
  piece([[11.05, 1.3], [13.45, 1.55], [12.1, 4.5]], THICK / 2 + 0.07, hex(0xe8622a), STUFF.gloss)
  piece([[11.42, 2.3], [13.1, 2.42], [12.75, 3.1], [11.75, 3.05]], THICK / 2 + 0.09, cream, STUFF.gloss)
}
/** It does not shut any more. */
function stuffed(s: Sink): void {
  const sheet = (u: number, tilt: number, high: number, back: number, w: number, h: number, c: RGB, stuff: number): Frame => {
    const x = add(mul(front.x, Math.cos(tilt)), front.y, Math.sin(tilt)), y = add(mul(front.y, Math.cos(tilt)), front.x, -Math.sin(tilt)), f: Frame = { o: on(u, TALL - h + high, -back), x, y, z: front.z }
    box(s, f, [w, h, 0.07], c, stuff)
    return f
  }
  const face = (f: Frame, u: number, v: number, w: number, h: number, c: RGB, stuff: number): void => { const p = (i: number, j: number): V3 => atIn(f, [u + i * w, v + j * h, 0.1]); s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.z, c, stuff) }
  const chart = sheet(15.6, -0.13, 5.4, 0.9, 4, 4.4, cream, STUFF.paper)
  // From the terrace one sees all of them from behind.
  const back = (f: Frame): Frame => ({ o: add(f.o, f.z, -0.12), x: mul(f.x, -1), y: f.y, z: mul(f.z, -1) }), ruled = (f: Frame, w: number, h: number): void => {
    const g = back(f)
    for (let i = 0; i < 6; i++) { const y = h * (0.72 - i * 0.28), p = (u: number, v: number): V3 => atIn(g, [u * w * 0.92, y + v * 0.045, 0]); s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), g.z, hex(0x9ab0c9), STUFF.paper) }
  }
  ruled(chart, 4, 4.4)
  write(s, { ...back(chart), o: atIn(back(chart), [0, 1.2, 0.03]) }, 'other side', { high: 1.5, wide: 6.8, lines: 2, seed: 3, colour: stamped, stuff: STUFF.paper })
  // It went well for a while.
  for (const [i, k] of [0.5, 0.9, 1.5, 2.1, 0.25].entries()) face(chart, -2.6 + i * 1.3, -0.4 + k, 0.42, k, i === 4 ? stamped : hex(0x4f8fc4), STUFF.paper)
  const photo = sheet(36.6, 0.2, 4.6, 1.2, 3.1, 3.5, hex(0xe9e4d8), STUFF.gloss)
  face(photo, 0, 0.55, 2.7, 2.4, hex(0x6fb4dc), STUFF.gloss)
  face(photo, 0, -1.2, 2.7, 0.65, hex(0x74a85a), STUFF.gloss)
  write(s, { ...back(photo), o: atIn(back(photo), [0, 0.9, 0.03]) }, 'me (blurry)', { high: 0.9, wide: 5, lines: 2, seed: 8, colour: dark, stuff: STUFF.gloss })
  ruled(sheet(26.3, 0.07, 3.9, 2.1, 4.4, 4, hex(0xb9a37e), STUFF.card), 4.4, 4)
  ruled(sheet(3.4, -0.1, 2.6, 2.4, 3, 4, hex(0xc7d6de), STUFF.paper), 3, 4)
  ruled(sheet(31.8, -0.16, 3.1, 1.9, 2.6, 4, hex(0xe7c9cf), STUFF.paper), 2.6, 4)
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
