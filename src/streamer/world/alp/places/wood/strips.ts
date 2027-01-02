import { mix, type Plant } from '../../flora/leafage'

// How the plants of the wood are put together (sprigs.ts, fir.ts): what their parts are called, and the strips, sticks and leaves they are made of.

export type P3 = readonly [number, number, number]
export type RGB = readonly [number, number, number]
/**
 * The parts, for the painter: 0 to 5 are those of the flowers. Of `blade` to `veined` only a strip is here, and the painter cuts out of it, point by point, where the leaf ends (draw/alp/grove/cut.ts): so it is round and has its teeth from a hand's breadth away and from across the path, and costs four triangles or twenty and not
 * a hundred. `stem` and `berry` are strips too, and turn to whoever looks. `shoot` is a shoot of a fir seen from near by: its needles are cut out of its rim; from farther off it is a `needle`, whole.
 */
export const WOODEN_PART = { bark: 6, needle: 7, moss: 8, cap: 9, blade: 10, leaflets: 11, heart: 12, veined: 13, plume: 14, stem: 15, berry: 16, shoot: 17, spray: 18, deep: 19 } as const
/** 0 is seen from close by, 2 from far away. */
export type Near = 0 | 1 | 2
export interface Kind {
  draw(p: Plant, near: Near): void
  /** So many metres it is seen in its finest net, in its second one, and at all. (At the best quality nothing within six wheels has less than its finest: draw/alp/grove/index.ts, `SIX`.) */
  near: readonly [number, number, number]
  /** It lies down on the line from the eye to him, and moves in the wind: how much. */
  limp: number
  /** Far off there are fewer of it, and each is larger: how many are left at the end of its way. */
  thins?: number
}

/** A leaf out of nothing but its outline: from `o` along `to`, `side` across, `n` its upper side. */
export const leaf = (p: Plant, o: P3, to: P3, side: P3, wide: (v: number) => number, long: number, colour: RGB | ((u: number, v: number) => RGB), part: number, net: readonly [number, number], flex: readonly [number, number], { hang = 0, fold = 0, thin = 0.7, own = -1 } = {}): void => {
  const from = p.data.length, n: P3 = [side[1] * to[2] - side[2] * to[1], side[2] * to[0] - side[0] * to[2], side[0] * to[1] - side[1] * to[0]]
  p.sheet((u, v) => {
    const w = u * wide(v) * long, d = v * long, h = Math.abs(w) * fold
    return [o[0] + to[0] * d + side[0] * w + n[0] * h, o[1] + to[1] * d + side[1] * w + n[1] * h - hang * v * v * long, o[2] + to[2] * d + side[2] * w + n[2] * h]
  }, { part: 'leaf', net, colour, at: (v) => mix(flex[0], flex[1], v), thin })
  named(p, from, part, own)
}
/** What a sheet has been called: from corner `from` on it is one of the wood's own parts. `own`: a number from 0 to 1 for this leaf alone, for no two are cut alike; it is told beside how far along the leaf a corner is (cut.ts). */
export const named = (p: Plant, from: number, part: number, own = -1): void => { for (let i = from; i < p.data.length; i += 14) { p.data[i + 7] = part; if (own >= 0) p.data[i + 13]! += 0.5 + 2 * Math.floor(own * 15.99) } }
/** Leans a leaf over to its side by so much (radians): level, all leaves are lines for an eye as low as his. */
export const rolled = (to: P3, side: P3, a: number): P3 => { const n = cross(side, to), [c, s] = [Math.cos(a), Math.sin(a)]; return [side[0] * c + n[0] * s, side[1] * c + n[1] * s, side[2] * c + n[2] * s] }
/** Two triangles that turn to whoever looks, upright along `up`, or all round if there is none: the painter says what one sees on them. */
export const turning = (p: Plant, o: P3, r: number, up: P3 | null, flex: readonly [number, number], colour: RGB, part: number, own: number): void => {
  for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]] as const) p.data.push(o[0] + (up ? up[0] * v : 0), o[1] + (up ? up[1] * v : 0), o[2] + (up ? up[2] * v : 0), flex[v], r, 0, 0, part, ...colour, 0.8, u, v + 0.5 + 2 * Math.floor(own * 15.99))
}
export const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** A thin round thing through points: a stalk, a twig. */
export const stick = (p: Plant, points: readonly P3[], thick: (v: number, u: number) => number, colour: RGB | ((u: number, v: number) => RGB), part: number, flex: (v: number) => number, round = 4): void => {
  const n = points.length - 1, at = (v: number): P3 => { const f = Math.min(n - 1e-6, v * n), i = Math.floor(f), k = f - i; return [0, 1, 2].map((a) => mix(points[i]![a]!, points[i + 1]![a]!, k)) as unknown as P3 }
  const from = p.data.length
  p.sheet((u, v) => {
    const o = at(v), t = unit([0, 1, 2].map((a) => at(Math.min(1, v + 0.02))[a]! - at(Math.max(0, v - 0.02))[a]!) as unknown as P3), x = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(x, t), a = -u * Math.PI, r = thick(v, u) // (that way round its outer side is outside)
    return [o[0] + (x[0] * Math.cos(a) + y[0] * Math.sin(a)) * r, o[1] + (x[1] * Math.cos(a) + y[1] * Math.sin(a)) * r, o[2] + (x[2] * Math.cos(a) + y[2] * Math.sin(a)) * r]
  }, { part: 'stalk', net: [round, n], colour, at: flex, thin: part === M.bark ? 0 : 0.35 })
  named(p, from, part)
}
export const OUTLINE = (v: number): number => Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02)))) * (1 - 0.35 * v)
export const M = WOODEN_PART
