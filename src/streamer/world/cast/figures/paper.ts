import { add, len, mul, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Skin } from '../craft/figure'

// A page of lined paper that somebody has crumpled up: little faces every way, worn white where they meet, its lines gone astray, and one corner that did not get balled up.
// Its middle is in the origin and it is one metre thick each way; whoever draws it says how large (places/heap/ball.ts).

/** A ball of twenty faces, each cut in four twice over; then every corner is pushed in or left out, and beside where it was. */
const faces = ((): readonly (readonly [V3, V3, V3])[] => {
  const g = (1 + Math.sqrt(5)) / 2, twelve = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => unit(v as unknown as V3))
  let all = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f) => f.map((i) => twelve[i]!))
  for (let k = 0; k < 2; k++) all = all.flatMap(([a, b, c]) => { const [d, e, f] = [unit(add(a!, b!)), unit(add(b!, c!)), unit(add(c!, a!))]; return [[a!, d, f], [d, b!, e], [f, e, c!], [d, e, f]] })
  // The same corner is pushed the same way in every face it belongs to.
  const pushed = (p: V3): V3 => {
    const own = (k: number): number => { const v = Math.sin(Math.round(p[0] * 97) * 12.9898 + Math.round(p[1] * 97) * 78.233 + Math.round(p[2] * 97) * 37.719 + k * 4.1) * 43758.5453; return v - Math.floor(v) }
    const deep = own(1) < 0.17 ? 0.66 : 0.8 + 0.2 * own(2)
    return mul(unit([p[0] + 0.17 * (own(3) - 0.5), p[1] + 0.17 * (own(4) - 0.5), p[2] + 0.17 * (own(5) - 0.5)]), deep)
  }
  return all.map((f) => f.map((p) => pushed(p!)) as unknown as [V3, V3, V3])
})()
const CORNER: V3 = [0.2, 0.86, 0.42]
const page: Skin<'ball', 'page' | 'line' | 'back'>[] = [
  { stuff: 'paper', paint: ['page', 'line'], folds: { faces, open: (p) => Math.min(1, 0.3 + 2.6 * Math.max(0, len(p) - 0.64)) } },
  // It stands off, with its margin and a dog-ear.
  { stuff: 'paper', paint: ['page', 'line'], aside: true, sheet: { at: CORNER, out: [0.5, 0.25, 0.83], up: [-0.42, 0.9, 0.1], outline: [[-0.36, -0.42], [-0.12, -0.44], [0.12, -0.43], [0.37, -0.42], [0.375, -0.1], [0.36, 0.2], [0.16, 0.41], [-0.1, 0.42], [-0.35, 0.41], [-0.36, 0.1]], thick: 0.014, bulge: 0.05 } },
  { stuff: 'paper', paint: 'back', aside: true, near: 1, sheet: { at: [0.335, 1.105, 0.52], out: [0.62, 0.32, 0.72], up: [-0.42, 0.9, 0.1], outline: [[-0.13, 0.08], [-0.1, -0.12], [0.09, -0.1]], thick: 0.012 } },
]
const PAPER = figure({ id: 'paper', cell: 0.052, reach: 1.5, bones: { ball: [0, 0, 0] }, paints: { page: 0xfff5d7, line: 0x86a0cc, back: 0xffcf87 }, skins: page })
/** `f` as large as half of it is. */
export const paper = (s: Sink, f: Frame, size = 1): void => show(s, PAPER, { ball: { o: f.o, x: mul(f.x, size), y: mul(f.y, size), z: mul(f.z, size) } })
