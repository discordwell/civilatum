import { blend, dice, mix, step } from '../../flora/leafage'
import { bough, branch, crown, snag, spray, stub, young } from './fir'
import { cross, leaf, M, named, OUTLINE, rolled, stick, turning, unit, type Kind, type P3, type RGB } from './strips'

// What grows in the wood, each as a net of its own (alp/flora/leafage.ts has the corners): true to life, one metre of it is a metre, its foot at the origin and up along y. How far a corner gives when somebody goes through it stands where a flower
// keeps how far up its stalk it is: 0 stiff, 1 its tip.

/** Haircap moss: a few stems close together, upright, on each a star of narrow leaves. From farther off the same stems, and fewer of them. */
const star: Kind = {
  near: [6.5, 17, 34], limp: 0.6, thins: 0.12,
  draw(p, near) {
    const r = dice(11)
    // One in the middle and the others round it, lower the farther out they stand: so a cushion is round on top.
    for (let i = 0; i < [9, 7, 4][near]!; i++) { const a = i * 2.39996 + r(), d = 0.21 * Math.sqrt(i / 9), h = 0.62 * mix(0.8, 1.12, r()) * (1 - 1.1 * d); turning(p, [Math.cos(a) * d, -0.06, Math.sin(a) * d], mix(0.1, 0.14, r()), [Math.cos(a) * d * 0.5, h, Math.sin(a) * d * 0.5], [0, 1], [0.4, 0.5, 0.14], M.stem, r()) }
  },
}
/** Feather moss: a frond that lies out over the others, and out of its back grows the next. */
const feather: Kind = {
  near: [6.5, 17, 34], limp: 0.6, thins: 0.12,
  draw(p, near) {
    const r = dice(29), fronds = near === 2 ? 2 : 3
    for (let k = 0; k < fronds; k++) {
      const a = (k / fronds) * 6.2832 + r(), c = Math.cos(a), s = Math.sin(a), long = mix(0.42, 0.62, r()), rise_ = mix(0.2, 0.36, r()), side: P3 = [-s, 0, c]
      if (near === 2) { leaf(p, [0, 0.12, 0], unit([c, 0.35, s]), side, (v) => 0.3 * OUTLINE(v), long, [0.33, 0.42, 0.1], M.moss, [1, 2], [0, 1], { hang: 0.4, thin: 0.7 }); continue }
      // (From across the path it is the same strip with one joint less.)
      const from = p.data.length, lean = mix(-0.5, 0.5, r())
      p.sheet((u, v) => { const w = u * 0.44 * long * mix(0.55, 1, step(0, 0.3, v)) * (1 - 0.45 * step(0.5, 1, v)), o = v * 1.12; return [c * long * o - s * w, 0.06 + rise_ * Math.sin(o * 2.2) - Math.abs(w) * 0.5 + w * lean, s * long * o + c * w] }, { part: 'leaf', net: [2, near ? 2 : 4], colour: (_, v) => blend([0.27, 0.36, 0.08], [0.5, 0.56, 0.15], v), at: (v) => v, thin: 0.8 })
      named(p, from, M.plume, r())
    }
  },
}
/** A fern, ten metres high: a funnel of fronds, each a feather of feathers, the longest in its lower third, and its tip hangs. */
const fern: Kind = {
  near: [15, 40, 190], limp: 1,
  draw(p, near) {
    const r = dice(47), more = dice(48), fronds = near === 2 ? 7 : 9
    for (let k = 0; k < fronds; k++) {
      const a = ((k + 0.5 * r()) / fronds) * 6.2832, c = Math.cos(a), s = Math.sin(a), long = mix(8.4, 11.2, r()), lie = mix(0.75, 1.15, r()), side: P3 = [-s, 0, c], tone = 0.85 + 0.3 * r()
      // Up out of the middle, over, and its tip hangs.
      const line = (v: number): P3 => { const t = v * lie; return [c * long * 0.72 * (t * 0.42 + t * t * 0.5), long * (0.98 * v - 0.52 * lie * v ** 2.6 - 0.07 * v ** 7), s * long * 0.72 * (t * 0.42 + t * t * 0.5)] }
      const way = (v: number): P3 => unit([0, 1, 2].map((i) => line(Math.min(1, v + 0.02))[i]! - line(Math.max(0, v - 0.02))[i]!) as unknown as P3)
      const broad = (v: number): number => long * 0.2 * step(0.1, 0.38, v) * (1 - Math.max(0, (v - 0.32) / 0.69) ** 1.7) + 0.03
      const green = (v: number, t: number): RGB => { const g = blend([0.2, 0.34, 0.08], [0.42, 0.56, 0.14], 0.35 * v + 0.65 * t); return [g[0] * tone, g[1] * tone, g[2] * tone] }
      if (near === 2) {
        // One strip, and its leaflets are cut out of that as those of a side leaf are, for from so far off it is as large as one. (Of twelve steps, one broad and one narrow, it was a leaf with four corners, side by side with real ones: two art directors, 2027-01-02.)
        const from = p.data.length
        p.sheet((u, v) => { const w = 0.1 + 0.9 * v, o = line(w), b = broad(w) * 1.08; return [o[0] + side[0] * u * b, o[1] - Math.abs(u) * b * 0.22, o[2] + side[2] * u * b] }, { part: 'leaf', net: [2, 10], colour: (_, v) => green(v, 0.5), at: (v) => v, thin: 0.75 })
        named(p, from, M.leaflets, more())
        continue
      }
      // (At its foot it is brown, for there it has scales.)
      stick(p, Array.from({ length: near ? 4 : 11 }, (_, i) => line(i / (near ? 3 : 10))), (v) => 0.1 * (1 - 0.96 * v), (_, v) => blend([0.34, 0.22, 0.11], [0.52, 0.56, 0.22], step(0, 0.3, v)), 0, (v) => v, near ? 3 : 5)
      const pairs = 23
      for (let i = 0; i < pairs; i++) for (const e of [-1, 1]) {
        const v = 0.13 + 0.86 * ((i + 0.25 * (e + 1)) / pairs), o = line(v), t = way(v), w = broad(v), to = unit([side[0] * e + t[0] * 0.42, t[1] * 0.42 - 0.18, side[2] * e + t[2] * 0.42]), n = unit(cross(side, t)), across = unit(cross(n, to))
        // A strip, and its leaflets are cut out of it (cut.ts). Each bends down over its own length, and no two by the same.
        const droop = mix(0.1, 0.3, more()), lean = 0.8 * (more() - 0.5)
        leaf(p, o, to, rolled(to, across, lean), (x) => 0.125 * (1 - 0.94 * x ** 1.5), w, (_, x) => green(v, x), M.leaflets, near ? [1, 1] : [2, 4], [v, v], { hang: droop, fold: -0.22, thin: 0.85, own: more() })
      }
    }
    // Last year's, brown, on the ground.
    if (near < 2) for (let k = 0; k < 3; k++) {
      const a = r() * 6.2832, c = Math.cos(a), s = Math.sin(a), long = mix(4, 6.5, r())
      const from = p.data.length
      p.sheet((u, v) => { const b = 0.9 * Math.sin(Math.PI * Math.min(1, v + 0.12)) * (Math.round(v * 14) % 2 ? 1 : 0.35); return [c * long * v - s * u * b, 0.35 * Math.sin(v * 3) + 0.12, s * long * v + c * u * b] }, { part: 'leaf', net: [2, near ? 7 : 14], colour: [0.36, 0.23, 0.12], at: 0, thin: 0.3 })
      named(p, from, 5)
    }
    // And two that are still rolled up: a stalk in brown scales, and on top of it a snail of green.
    if (near < 2) for (const [turn, high, size] of [[0.9, 3.9, 0.5], [3.7, 2.7, 0.4]] as const) {
      const c = Math.cos(turn), s = Math.sin(turn), turns = near ? 9 : 26, up = near ? 2 : 6
      const at = (i: number): P3 => {
        const q = Math.max(0, i - up) / (turns - up), a = q * 10.5, w = size * (1 - q) ** 0.8, x = 0.5 + 0.7 * Math.min(1, i / up) ** 1.5 + size - Math.cos(a) * w, y = high * Math.min(1, i / up) + Math.sin(a) * w
        return [c * x, y - 0.1, s * x]
      }
      stick(p, Array.from({ length: turns + 1 }, (_, i) => at(i)), (v) => mix(0.1, 0.045, v) * (1 + 0.5 * step(0.2, 0.45, v) * (1 - v)), (u, v) => blend(blend([0.34, 0.22, 0.11], [0.42, 0.5, 0.18], step(0.1, 0.4, v)), [0.5, 0.36, 0.18], near ? 0 : 0.55 * step(0.2, 0.9, Math.sin(v * 190 + u * 9))), 0, () => 0.15, near ? 3 : 5)
    }
  },
}
/** Bilberries: green twigs with corners, small bright leaves in two rows along them, and here and there a berry. */
const bilberry: Kind = {
  near: [13, 34, 110], limp: 0.8,
  draw(p, near) {
    for (let k = 0; k < (near === 2 ? 4 : 5); k++) {
      const r = dice(83 + k)
      let a = (k / 5) * 6.2832 + r(), o: P3 = [Math.cos(a) * 0.25, -0.1, Math.sin(a) * 0.25]
      const points: P3[] = [o], n = 6
      for (let i = 0; i < n; i++) { a += (i % 2 ? 1 : -1) * mix(0.3, 0.9, r()); o = [o[0] + Math.cos(a) * mix(0.28, 0.6, r()), o[1] + mix(0.55, 0.9, r()) * (1 - i * 0.05), o[2] + Math.sin(a) * mix(0.28, 0.6, r())]; points.push(o) }
      // It has edges, and where a twig goes off it is a little thicker.
      stick(p, points, (v, u) => 0.058 * (1 - 0.55 * v) * (near ? 1 : 1 + 0.25 * Math.cos(u * Math.PI * 4)), (_, v) => blend([0.3, 0.27, 0.13], [0.38, 0.47, 0.15], step(0, 0.35, v)), 0, (v) => v, [8, 3, 2][near]!)
      const leaves = [7, 5, 4][near]!
      for (let i = 1; i <= n; i++) for (let t = 0; t < (i < 3 ? 1 : 3); t++) {
        // (Each twig has dice of its own: so it is the same bush from wherever one sees it.)
        const own = dice(1000 + k * 64 + i * 8 + t), b = a + t * 2.2 + i * 1.3 + own(), q = points[i]!, long = mix(0.7, 1.3, own()), up = mix(0.15, 0.6, own()), lean = mix(0.25, 0.9, own()) * (own() > 0.5 ? 1 : -1), bears = own() > 0.52, ripe = ((k * 14 + i * 3 + t) * 0.618) % 1, more = dice(5000 + k * 64 + i * 8 + t)
        if (near === 2 && t) continue
        // At each leaf it goes off a little to the other side.
        const node = (l: number): number => (l + 0.6) / leaves, end = (v: number, l = -1): P3 => { const d = l < 0 ? 0 : (l % 2 ? -0.03 : 0.03) * long; return [q[0] + Math.cos(b) * long * v - Math.sin(b) * d, q[1] + long * (up * v - 0.12 * v * v), q[2] + Math.sin(b) * long * v + Math.cos(b) * d] }
        if (!near) stick(p, [q, ...Array.from({ length: leaves }, (_, l) => end(node(l), l))], (v) => 0.03 * (1 - 0.55 * v), [0.42, 0.5, 0.17], 0, () => i / n, 3)
        for (let l = 0; l < leaves; l++) {
          const v = node(l), c = near ? end(v) : end(v, l), e = b + (l % 2 ? 1 : -1) * mix(0.6, 1.1, more()), to = unit([Math.cos(e), mix(-0.15, 0.5, more()), Math.sin(e)]), size = mix(0.34, 0.52, more()) * (near === 2 ? 1.7 : near ? 1.2 : 1), g = more()
          leaf(p, c, to, rolled(to, unit(cross([0, 1, 0], to)), lean + 0.5 * (more() - 0.5)), () => 0.32, size, (_, x) => blend(blend([0.2, 0.36, 0.09], [0.45, 0.58, 0.17], g), g > 0.93 ? [0.62, 0.3, 0.12] : [0.36, 0.52, 0.16], x), M.blade, ([[2, 4], [1, 2], [1, 1]] as const)[near]!, [i / n, i / n], { fold: near ? 0.3 : 0.38, hang: near ? 0.12 : 0.24, thin: 0.75, own: g })
        }
        // A berry hangs under the twig, on a thread; one in six is still red, and one in ten green.
        if (bears) {
          const c = end(0.35), colour: RGB = ripe < 0.1 ? [0.42, 0.5, 0.2] : ripe < 0.27 ? [0.55, 0.1, 0.1] : [0.2, 0.24, 0.42]
          if (!near) stick(p, [c, [c[0] + 0.02, c[1] - 0.05, c[2]], [c[0], c[1] - 0.1, c[2]]], () => 0.014, [0.42, 0.44, 0.18], 0, () => i / n, 3)
          turning(p, [c[0], c[1] - 0.26, c[2]], 0.2 * mix(0.86, 1.1, ripe), null, [i / n, i / n], colour, M.berry, more())
        }
      }
    }
  },
}
/** Wood sorrel: three hearts on a red thread, each folded along its middle; and a white flower with violet veins that hangs its head a little. */
const sorrel: Kind = {
  near: [11, 28, 48], limp: 1, thins: 0.3,
  draw(p, near) {
    const r = dice(131), many = [4, 3, 2][near]!
    for (let k = 0; k < many; k++) {
      const a = r() * 6.2832, d = mix(0.1, 0.55, r()), high = mix(0.75, 1.35, r()), top: P3 = [Math.cos(a) * d * 1.6, high, Math.sin(a) * d * 1.6], turn = r() * 6
      if (near < 2) stick(p, [[Math.cos(a) * d * 0.4, 0, Math.sin(a) * d * 0.4], [Math.cos(a) * d * 1.1, high * 0.6, Math.sin(a) * d * 1.1], top], () => 0.012 + near * 0.01, (_, v) => blend([0.52, 0.27, 0.2], [0.5, 0.5, 0.22], v), 0, (v) => v, 3)
      for (let i = 0; i < 3; i++) {
        const b = turn + (i / 3) * 6.2832, c = Math.cos(b), s = Math.sin(b), size = mix(0.3, 0.4, r()) * (near === 2 ? 1.3 : 1), fold = mix(0.35, 0.8, r()), from = p.data.length
        p.sheet((u, v) => {
          const x = u * size * 0.84, y = v * size
          // Each half is a little vaulted, and towards its end it hangs: three flat kites had been nobody's leaf.
          return [top[0] + c * y - s * x, top[1] - Math.abs(x) * fold * (1 - 0.35 * Math.abs(u)) + 0.12 * y - 0.5 * y * v, top[2] + s * y + c * x]
        }, { part: 'leaf', net: near === 2 ? [2, 1] : near ? [2, 2] : [4, 3], colour: (u, v) => blend([0.33, 0.5, 0.14], [0.5, 0.64, 0.2], v * 0.6 + 0.3 * Math.abs(u)), at: 1, thin: 0.95 })
        named(p, from, M.heart, (k * 3 + i + 0.5) / 13)
      }
    }
    if (near < 2) {
      const high = 1.3, o: P3 = [0.12, high, -0.1], lean: P3 = [0.34, 0.9, -0.28]
      stick(p, [[0, 0, 0], [0.06, high * 0.6, -0.04], [0.1, high * 0.93, -0.08], o], () => 0.012, [0.6, 0.42, 0.32], 0, (v) => v, 3)
      // Five petals, each over the next: a bowl, and its rim turns out.
      const x = unit(cross(lean, [0, 0, 1])), z = cross(x, lean)
      for (let i = 0; i < 5; i++) {
        const b = (i / 5) * 6.2832, c = Math.cos(b), s = Math.sin(b), from = p.data.length, size = 0.3 * (1 + 0.07 * Math.sin(i * 2.7)), open = 1 + 0.16 * Math.sin(i * 4.1)
        p.sheet((u, v) => {
          const w = u * 0.19 * (0.35 + 0.65 * step(0, 0.6, v)), out = size * open * (0.28 * v + 0.72 * v * v), up = size * (0.86 * v - 0.42 * v ** 3) + 1.4 * w * w * v + (i % 2 ? 0.006 : 0), q = [c * out - s * w, up, s * out + c * w]
          return [o[0] + x[0] * q[0]! + lean[0] * q[1]! + z[0] * q[2]!, o[1] + x[1] * q[0]! + lean[1] * q[1]! + z[1] * q[2]!, o[2] + x[2] * q[0]! + lean[2] * q[1]! + z[2] * q[2]!]
        }, { part: 'petal', net: near ? [2, 2] : [4, 5], colour: [0.87, 0.85, 0.85], at: 1, thin: 0.9 })
        named(p, from, M.veined, (i + 0.5) / 5)
      }
      // What stands in it, yellow at its tips.
      if (!near) for (let i = 0; i < 6; i++) { const b = i * 1.0472, d = i ? 0.035 : 0; stick(p, [o, [o[0] + lean[0] * 0.16 + Math.cos(b) * d, o[1] + lean[1] * 0.16, o[2] + lean[2] * 0.16 + Math.sin(b) * d]], (v) => 0.006 + 0.008 * step(0.7, 0.9, v), (_, v) => blend([0.8, 0.84, 0.66], [0.9, 0.76, 0.3], step(0.6, 0.8, v)), 0, () => 1, 3) }
    }
  },
}
/** What lies about: a twig that has come down. It has bark, a knot where each of its side twigs went off, and an end where one sees how it broke: pale, in splinters. */
const litter: Kind = {
  near: [16, 36, 60], limp: 0, thins: 0.4,
  draw(p, near) {
    const r = dice(401), long = 1.9, a: P3 = [-long / 2, 0.05, 0], points: readonly P3[] = [a, [-0.3, 0.1, 0.12], [0.3, 0.07, -0.06], [long / 2, 0.14, 0.1]], bark: RGB = [0.41, 0.32, 0.25]
    // It bends and has no corners: through its four points goes one line.
    const line = (v: number): P3 => { const f = Math.min(2.999, v * 3), i = Math.floor(f), t = f - i, at = (k: number): P3 => points[Math.min(3, Math.max(0, k))]!; return [0, 1, 2].map((q) => { const [A, B, C, D] = [at(i - 1)[q]!, at(i)[q]!, at(i + 1)[q]!, at(i + 2)[q]!]; return 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3) }) as unknown as P3 }
    const side = Array.from({ length: 4 }, (_, i) => { const x = mix(-0.5, 0.8, r()), e = i % 2 ? 1 : -1, l = mix(0.25, 0.6, r()); return { v: (x + long / 2) / long, e, l } })
    const knots = (v: number): number => side.reduce((k, q) => k + 0.3 * Math.exp(-(((v - q.v) / 0.03) ** 2)), 0)
    stick(p, near ? points : Array.from({ length: 15 }, (_, i) => line(i / 14)), (v, u) => 0.06 * (1 - 0.6 * v) * (near ? 1 : 1 + knots(v) + 0.12 * Math.sin(u * 7 + v * 31) * Math.sin(v * 47)), bark, M.bark, () => 0, near ? 3 : 9)
    if (near < 2) for (const { v, e, l } of side) { const q = near ? ([v * long - long / 2, 0.09, 0] as P3) : line(v); stick(p, [q, ...(near ? [] : [[q[0] + 0.34 * l, q[1] + 0.05, q[2] + e * l * 0.45] as P3]), [q[0] + 0.6 * l, near ? 0.12 : q[1] + 0.02, q[2] + e * l]], (w) => 0.028 * (1 - 0.7 * w), bark, M.bark, () => 0, near ? 3 : 5) }
    if (near) return
    // Where it broke: a ring of splinters, each as long as it likes, and the pale wood in the middle of them.
    const from = p.data.length, end = line(0), pale: RGB = [0.72, 0.55, 0.35]
    p.sheet((u, v) => { const b = u * Math.PI, w = 0.06 * (1 - v), out = 0.11 * v * (1 - v) * 4 * (0.45 + 0.55 * Math.sin(b * 4 + 1) * Math.sin(b * 7)) - 0.03 * v; return [end[0] - out, end[1] + Math.cos(b) * w, end[2] + Math.sin(b) * w] }, { part: 'stalk', net: [14, 3], colour: (_, v) => blend([0.52, 0.38, 0.25], pale, step(0, 0.4, v)), at: 0, thin: 0.25 })
    named(p, from, 0)
  },
}
/** A small mushroom in a pointed cap, as high as he sits; where there is one there are more. They nod when he goes by. */
const bonnet: Kind = {
  near: [18, 44, 90], limp: 0.5,
  draw(p, near) {
    const r = dice(607), high = 1.45, R = 0.52, o: P3 = [0.07, high, 0.03]
    stick(p, near ? [[0, -0.1, 0], [0.05, high * 0.4, 0.02], [0.03, high * 0.75, 0], o] : Array.from({ length: 9 }, (_, i) => { const v = i / 8; return [0.07 * v + 0.05 * Math.sin(v * 5), -0.1 + (high + 0.1) * v, 0.03 * v] as P3 }), (v) => 0.062 * (1.15 - 0.35 * v) * (1 + 0.5 * (1 - step(0, 0.14, v))), (_, v) => blend([0.42, 0.27, 0.16], [0.7, 0.6, 0.46], step(0, 0.6, v)), M.cap, (v) => v * v, near ? 4 : 10)
    const [m, n] = [[48, 10], [16, 4], [8, 2]][near]!, from = p.data.length
    const bell = (v: number): readonly [number, number] => [R * Math.sin(v * 1.42) ** 0.9 * (1 + 0.06 * step(0.85, 1, v)), 0.62 * Math.cos(v * 1.5) ** 1.1 + 0.05 * step(0.35, 0, v)]
    // (Its stripes are where its leaves shine through from below: 24 of them, each a shallow fold.)
    p.sheet((u, v) => { const [q, y] = bell(v), a = u * Math.PI, k = 1 + (near ? 0 : 0.014 * Math.cos(a * 24) * v) + 0.022 * Math.sin(a * 3 + 1) * v * v; return [o[0] + Math.cos(a) * q * k, o[1] - 0.12 + y + (near ? 0 : 0.02 * Math.sin(a * 5) * v ** 6), o[2] + Math.sin(a) * q * k] }, { part: 'leaf', net: [m!, n!], colour: (u, v) => { const k = 0.95 - (near ? 0 : 0.1) * Math.cos(u * Math.PI * 24) * step(0.3, 0.9, v); return blend([0.5 * k, 0.29 * k, 0.15 * k], [0.8 * k, 0.62 * k, 0.4 * k], step(0.2, 1, v)) }, at: 1, thin: 0.75 })
    // Its leaves, seen from below: every other one only half as long.
    if (near < 2) for (let i = 0, many = near ? 10 : 40; i < many; i++) { const a = (i / many) * 6.2832 + 0.05 * r(), c = Math.cos(a), s = Math.sin(a), in_ = near || i % 2 ? 0.1 : 0.45; p.sheet((u, v) => { const [q, y] = bell(mix(in_, 0.98, v)); return [o[0] + c * q * 0.94, o[1] - 0.14 + y - (u + 1) * 0.06 * Math.sin(mix(0.35, 3.1, v)), o[2] + s * q * 0.94] }, { part: 'leaf', net: [1, near ? 2 : 4], colour: (u) => blend([0.6, 0.45, 0.32], [0.84, 0.72, 0.56], u * 0.5 + 0.5), at: 1, thin: 0.9 }) }
    named(p, from, M.cap)
  },
}

export const KINDS = { star, feather, fern, bilberry, sorrel, bough, branch, spray, crown, snag, stub, litter, young, bonnet } as const satisfies Record<string, Kind>
export type SprigKind = keyof typeof KINDS
