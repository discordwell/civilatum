import { add, along, atIn, box, cross, dice, hex, mul, tube, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { block, Distant } from '../../../../roll/props/kit'
import { say } from '../../../ride'
import { write } from '../../../signs'
import { smalls } from '../../../things/small'
import { STUFF, type Actor, type Prop, type Site } from '../../../types'
import { bear, slopeAt } from '../shape'
import { lies } from './index'

// Three things one sees from the other end of the island, one for each side that had no face: a keyboard in the south-west whose lights still run, a can somebody closed his hand round in the
// north-east, and beside the pad before the screen the mouse that belonged to it. It lies on its back. And the cables of all of it.

/** A level frame on the slope, its x to the right for whoever stands before the mountain, its y out of the slope. */
function onSlope(site: Site, b: number, y: number, lift: number): Frame {
  const a = (b * Math.PI) / 180, x: V3 = [Math.cos(a), 0, -Math.sin(a)], [px, , pz] = bear(b, slopeAt(y), 0)
  const n = unit([Math.sin(a) * 0.5, 0.87, Math.cos(a) * 0.5])
  return { o: add([px, site.land(px, pz), pz], n, lift), x, y: n, z: cross(x, n) }
}

// ---- the keyboard

const ROWS = ['`1234567890-=<', '>QWERTYUIOP[]|', '^ASDFGHJKL;"#', '^ZXCVBNM,./^', '^^^ ^^^^'] as const
const KEY = 2.7, DEEP = 7.2, WIDE = 19.2
const plastic = hex(0x2b2935), cap = hex(0x45424f), worn = hex(0x5b5764), print = hex(0xd8d4e4), his = hex(0xc8323a)
/** Where its keys are: middle along it, row, half as wide as each is. */
const KEYS = ROWS.flatMap((row, j) => {
  let x = -WIDE + 0.55
  const all = [...row].map((c, i) => {
    const wide = c === ' ' ? KEY * 5.6 : c === '^' || c === '>' ? KEY * (1.2 + 0.16 * j) : c === '<' ? KEY * 1.4 : KEY, key = { c, i, j, x: x + wide / 2, half: wide / 2 - 0.14 }
    x += wide
    return key
  })
  const k = (2 * WIDE - 1.1) / (x + WIDE - 0.55)
  return all.map((q) => ({ ...q, x: -WIDE + 0.55 + (q.x + WIDE - 0.55) * k, half: q.half * k }))
})
const keyboard: Prop = {
  id: 'heap.giant.keyboard', floor: 'metal', seen: 900, plain: 130,
  solid: (s) => box(s, turned([0, 0.2, 0], 0), [WIDE, 1.5, DEEP], plastic),
  draw(s) {
    const far = s instanceof Distant
    block(s, turned([0, -0.2, 0], 0), [WIDE + 0.5, 1.1, DEEP + 0.5], plastic, 0.35, STUFF.gloss)
    for (const { c, i, j, x, half } of KEYS) {
      // Two have gone, and one hangs loose.
      if ((j === 1 && i === 8) || (j === 3 && i === 9)) continue
      const z = -DEEP + 1.5 + j * 2.84, loose = j === 2 && i === 8, f = turned([x, loose ? 1.8 : 1.45, z], 0, loose ? 0.35 : 0, loose ? 0.25 : 0)
      const wasd = 'WASD'.includes(c) && c !== ' ', tint = wasd ? his : dice(i * 7 + j) < 0.2 ? worn : cap
      if (far) { box(s, f, [half, 0.55, 1.25], tint, STUFF.gloss); continue }
      const p = (u: number, v: number, top: boolean): V3 => atIn(f, [u * (half - (top ? 0.24 : 0)), top ? 0.55 : -0.6, v * (1.26 - (top ? 0.24 : 0)) - (top ? 0.06 : 0)])
      s.quad(p(-1, 1, true), p(1, 1, true), p(1, -1, true), p(-1, -1, true), f.y, tint, STUFF.gloss)
      for (const [a, b, n] of [[[-1, 1], [1, 1], [0, 0.25, 0.97]], [[1, 1], [1, -1], [0.97, 0.25, 0]], [[1, -1], [-1, -1], [0, 0.25, -0.97]], [[-1, -1], [-1, 1], [-0.97, 0.25, 0]]] as const)
        s.quad(p(a[0], a[1], false), p(b[0], b[1], false), p(b[0], b[1], true), p(a[0], a[1], true), n, mul(tint, 0.8), STUFF.gloss)
      if ('^<> '.includes(c)) continue
      write(s, { o: atIn(f, [0, 0.58, -0.06]), x: f.x, y: mul(f.z, -1), z: f.y }, c, { high: 1.15, seed: i + j, wobble: 0.15, far: 1, fat: 0.7, colour: wasd ? hex(0xffe9c8) : print, stuff: STUFF.gloss })
    }
  },
}
const hue = (u: number): RGB => [0, 1, 2].map((k) => Math.max(0, 0.5 + 0.62 * Math.cos((u - k / 3) * 2 * Math.PI))) as unknown as RGB
/** Its lights run on under the keys, whatever it lies on. */
const lights = (f: Frame): Actor<0> => ({
  id: 'heap.keyboard', at: f.o, wakes: 260, seen: 300, begin: () => 0, step() {},
  draw(_me, sink, s) {
    const n = 24, t = s.tick / 60
    for (let i = 0; i < n; i++) {
      const [a, b] = [-WIDE + (2 * WIDE * i) / n, -WIDE + (2 * WIDE * (i + 1)) / n], c = hue(i / n - t * 0.22)
      sink.quad(atIn(f, [a, 0.93, DEEP]), atIn(f, [b, 0.93, DEEP]), atIn(f, [b, 0.93, -DEEP]), atIn(f, [a, 0.93, -DEEP]), f.y, c, STUFF.glow)
    }
  },
})

// ---- the mouse on its back

const MOUSE = { b: 193.4, r: 80.5, size: 3.7 }
/** It leans against the mountain, so that whoever comes up to the pad sees its belly. */
const LEANS = unit([-0.12, 0.72, -0.69])
interface Dead { squeaked: number }
/** The red lamp in its belly is not quite out. Whoever squeaks gets an answer. */
const lamp = (f: Frame): Actor<Dead> => ({
  id: 'heap.mouse', at: f.o, wakes: 90, seen: 160, begin: () => ({ squeaked: -999 }), step() {}, hears: 24,
  heard(me, s) {
    me.squeaked = s.tick
    say(s, 'answers', 2, f.o, 0.7)
  },
  draw(me, sink, s) {
    const since = s.tick - me.squeaked, blinks = since < 95 && since % 32 < 18 ? 1 : 0, faint = 0.16 + 0.1 * Math.max(0, Math.sin(s.tick * 0.021)) * (dice(s.tick >> 3) > 0.25 ? 1 : 0.3)
    const c = mul([1.6, 0.22, 0.12], Math.max(blinks * 1.5, faint)), n = 10, p = (i: number, r: number): V3 => atIn(f, [Math.cos((i * Math.PI) / 5) * r, 0, Math.sin((i * Math.PI) / 5) * r])
    sink.room(n * 3)
    for (let i = 0; i < n; i++) for (const q of [f.o, p(i + 1, 0.42), p(i, 0.42)]) sink.corner(q[0], q[1], q[2], f.y[0], f.y[1], f.y[2], c, STUFF.glow)
  },
})

// ---- the cables

/** Where each runs, by bearing and metres from the axis, how thick it is and of what colour. */
const CABLES: readonly (readonly [colour: number, thick: number, points: readonly (readonly [b: number, r: number])[]])[] = [
  [0x3a3744, 0.3, [[193.5, 77], [195, 73], [199.5, 77], [203, 82], [199, 86], [204, 87], [207, 80], [203, 70], [198, 64]]],
  [0x2b2935, 0.36, [[322, 68], [326, 62], [320, 57], [324, 50], [317, 44], [319, 37], [313, 31]]],
  [0xb8352f, 0.22, [[203, 58], [213, 60], [218, 67], [227, 66], [231, 74], [239, 78], [243, 84]]],
  [0xd8d2c4, 0.22, [[203.5, 60], [212, 63], [219, 69.5], [226, 69], [233, 76], [238, 81], [246, 84]]],
  [0xd3a02c, 0.22, [[204, 62], [211, 66], [217, 72], [225, 72], [230, 78], [237, 84], [241, 87]]],
  [0x2f66b8, 0.26, [[84, 84], [80, 78], [86, 74], [93, 76], [99, 71], [107, 76], [113, 72]]],
  [0x4a4754, 0.28, [[330, 46], [336, 42], [346, 45], [352, 41], [349, 36]]],
]
function cable(s: Sink, site: Site, points: readonly (readonly [number, number])[], thick: number, c: RGB): void {
  const at: V3[] = []
  for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < 5; k++) {
    const g = (j: number): readonly [number, number] => points[Math.max(0, Math.min(points.length - 1, j))]!, t = k / 5, [p, q, u, v] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    const soft = (m: 0 | 1): number => 0.5 * (2 * q[m] + (u[m] - p[m]) * t + (2 * p[m] - 5 * q[m] + 4 * u[m] - v[m]) * t * t + (3 * q[m] - p[m] - 3 * u[m] + v[m]) * t * t * t)
    const [x, , z] = bear(soft(0), soft(1), 0)
    // It lies on what lies there, now and then in a bow.
    at.push([x, site.land(x, z) + thick + 0.45 + 0.7 * Math.max(0, Math.sin(i * 2.1 + k * 0.9)), z])
  }
  tube(s, along(at, () => thick, [0, 1, 0]), { c, segs: 6, stuff: STUFF.rubber })
  // The plug at its end.
  const [end, last] = [at.at(-1)!, at.at(-2)!], f = turned(end, Math.atan2(last[2] - end[2], end[0] - last[0]))
  block(s, { ...f, o: atIn(f, [thick * 1.6, 0, 0]) }, [thick * 2.6, thick * 1.5, thick * 2], c, thick * 0.4, STUFF.gloss)
  for (const z of [-0.8, 0.8]) box(s, { ...f, o: atIn(f, [thick * 5, 0, z * thick]) }, [thick * 1.2, thick * 0.24, thick * 0.3], hex(0xc9b26a), STUFF.metal)
}

export function giants(site: Site): void {
  const keys = onSlope(site, 316, 17.5, 1.1), sp = -keys.z[1]
  site.put(keyboard, keys.o[0], keys.o[2], { abs: true, y: keys.o[1], yaw: Math.atan2(keys.z[0], keys.z[2]), tilt: [Math.asin(sp), 0] })
  site.actor(lights(keys))
  const can = smalls.crushedCan!, [cx, , cz] = bear(143, 80.5, 0)
  site.put({ id: 'heap.giant.can', draw: can.draw, far: can.far, solid: can.solid, floor: 'metal', seen: 900, plain: 75 }, cx, cz, { size: 5.2, yaw: 2.5, tilt: [0.1, -0.16], y: -1.4 })
  const it = smalls.computerMouse!, [mx, , mz] = bear(MOUSE.b, MOUSE.r, 0), size = MOUSE.size
  const f = site.put({ id: 'heap.giant.mouse', draw: it.draw, far: it.far, solid: it.solid, floor: 'metal', seen: 420, plain: 60 }, mx, mz, { size, ...lies(LEANS, 0.35), y: 1.1 })
  site.actor(lamp({ ...f, o: add(atIn(f, [0.1 * size, 0, 0]), f.y, it.half[1] * 2 * size * 0.97) }))
  for (const [c, thick, points] of CABLES) site.draw((s) => cable(s, site, points, thick, hex(c)), { seen: 420 })
}
